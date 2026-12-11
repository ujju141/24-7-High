import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export type InferredColumnType = 'numerical' | 'categorical' | 'datetime' | 'boolean' | 'identifier';

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  nonNullCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  invalidEntriesCount: number;
  mean: number | null;
  median: number | null;
  mode: string | number | null;
  stdDev: number | null;
  min: number | null;
  max: number | null;
  q1: number | null;
  q3: number | null;
  iqr: number | null;
  outlierCount: number;
  topCategories: Array<{ value: string; count: number }>;
  histogramBins?: Array<{ range: string; count: number }>;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  pearsonR: number;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: string;
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  completenessPercent: number;
  qualityScore: number;
  columns: ColumnProfile[];
  numericColumns: string[];
  categoricalColumns: string[];
  dateColumns: string[];
  correlationMatrix: Record<string, Record<string, number>>;
  topCorrelations: CorrelationPair[];
  qualityFlags: string[];
  previewRows: Array<Record<string, unknown>>;
  rawRows: Array<Record<string, unknown>>;
}

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '' || trimmed === 'null' || trimmed === 'na' || trimmed === 'n/a' || trimmed === 'nan' || trimmed === 'undefined';
  }
  if (typeof val === 'number') return Number.isNaN(val);
  return false;
}

function toNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/[₹$,%]/g, '').replace(/,/g, '');
    if (cleaned === '') return null;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function isDateLike(val: unknown): boolean {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return true;
  if (typeof val !== 'string') return false;
  const s = val.trim();
  if (s.length < 6 || /^\d+$/.test(s)) return false;
  const isoOrCommon = /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
  if (!isoOrCommon.test(s) && !s.includes('T')) return false;
  const parsed = Date.parse(s);
  return !Number.isNaN(parsed);
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return 0;
  return Number((num / den).toFixed(3));
}

export async function parseDatasetFile(file: File): Promise<{
  rows: Array<Record<string, unknown>>;
  fileFormat: string;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'csv' || file.type === 'text/csv') {
    return new Promise((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        complete: (res) => {
          if (res.errors.length > 0 && res.data.length === 0) {
            reject(new Error(res.errors[0].message || 'Failed to parse CSV file.'));
            return;
          }
          resolve({ rows: res.data, fileFormat: 'CSV' });
        },
        error: (err) => reject(new Error(err.message)),
      });
    });
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('The uploaded Excel workbook contains no sheets.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    return { rows, fileFormat: ext.toUpperCase() };
  }

  throw new Error('Unsupported file format. Please upload a .CSV, .XLSX, or .XLS dataset.');
}

export function parseCsvString(csvText: string): Array<Record<string, unknown>> {
  const res = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });
  return res.data;
}

export function profileDataset(
  rows: Array<Record<string, unknown>>,
  meta: { fileName: string; fileFormat: string; fileSizeBytes: number }
): DatasetProfile {
  if (!rows || rows.length === 0) {
    throw new Error('Dataset contains 0 data rows.');
  }

  const colNames = Array.from(
    rows.reduce((set, r) => {
      Object.keys(r).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  if (colNames.length === 0) {
    throw new Error('No column headers detected in dataset.');
  }

  const rowCount = rows.length;
  const columnCount = colNames.length;

  // Duplicate row detection
  const seenRows = new Set<string>();
  let duplicateRowCount = 0;
  for (const r of rows) {
    const key = colNames.map((c) => String(r[c] ?? '').trim()).join('||');
    if (seenRows.has(key)) duplicateRowCount++;
    else seenRows.add(key);
  }

  let totalCells = rowCount * columnCount;
  let totalMissing = 0;
  const qualityFlags: string[] = [];

  const columns: ColumnProfile[] = colNames.map((col) => {
    const nonNullVals: unknown[] = [];
    let missingCount = 0;

    for (const r of rows) {
      const v = r[col];
      if (isMissing(v)) {
        missingCount++;
      } else {
        nonNullVals.push(v);
      }
    }
    totalMissing += missingCount;

    const nonNullCount = nonNullVals.length;
    const missingPercent = Number(((missingCount / rowCount) * 100).toFixed(1));
    const stringSet = new Set(nonNullVals.map((v) => String(v).trim()));
    const uniqueCount = stringSet.size;

    // Infer type
    let numericCount = 0;
    let dateCount = 0;
    let boolCount = 0;
    const parsedNums: number[] = [];

    for (const v of nonNullVals) {
      const s = String(v).trim().toLowerCase();
      if (s === 'true' || s === 'false' || s === 'yes' || s === 'no') {
        boolCount++;
      }
      const num = toNumber(v);
      if (num !== null) {
        numericCount++;
        parsedNums.push(num);
      } else if (isDateLike(v)) {
        dateCount++;
      }
    }

    let inferredType: InferredColumnType = 'categorical';
    let invalidEntriesCount = 0;

    if (nonNullCount > 0) {
      const numRatio = numericCount / nonNullCount;
      const dateRatio = dateCount / nonNullCount;
      const boolRatio = boolCount / nonNullCount;

      if (boolRatio >= 0.9) {
        inferredType = 'boolean';
      } else if (dateRatio >= 0.7) {
        inferredType = 'datetime';
        invalidEntriesCount = nonNullCount - dateCount;
      } else if (numRatio >= 0.75) {
        const lowerName = col.toLowerCase();
        if ((lowerName.endsWith('id') || lowerName === 'id') && uniqueCount === nonNullCount && rowCount > 10) {
          inferredType = 'identifier';
        } else {
          inferredType = 'numerical';
        }
        invalidEntriesCount = nonNullCount - numericCount;
      } else if (uniqueCount === nonNullCount && rowCount > 15 && col.toLowerCase().includes('id')) {
        inferredType = 'identifier';
      } else {
        inferredType = 'categorical';
      }
    }

    // Frequency map
    const freqMap = new Map<string, number>();
    for (const v of nonNullVals) {
      const key = String(v).trim();
      freqMap.set(key, (freqMap.get(key) || 0) + 1);
    }
    const sortedFreq = Array.from(freqMap.entries()).sort((a, b) => b[1] - a[1]);
    const modeVal = sortedFreq[0]?.[0] ?? null;

    let mean: number | null = null;
    let median: number | null = null;
    let stdDev: number | null = null;
    let min: number | null = null;
    let max: number | null = null;
    let q1: number | null = null;
    let q3: number | null = null;
    let iqr: number | null = null;
    let outlierCount = 0;
    let histogramBins: Array<{ range: string; count: number }> | undefined;

    if (inferredType === 'numerical' && parsedNums.length > 0) {
      const sorted = [...parsedNums].sort((a, b) => a - b);
      const n = sorted.length;
      const sum = sorted.reduce((a, b) => a + b, 0);
      mean = Number((sum / n).toFixed(2));
      median = Number(quantile(sorted, 0.5).toFixed(2));
      min = Number(sorted[0].toFixed(2));
      max = Number(sorted[n - 1].toFixed(2));
      q1 = Number(quantile(sorted, 0.25).toFixed(2));
      q3 = Number(quantile(sorted, 0.75).toFixed(2));
      iqr = Number((q3 - q1).toFixed(2));

      const variance = sorted.reduce((acc, x) => acc + (x - (mean as number)) ** 2, 0) / n;
      stdDev = Number(Math.sqrt(variance).toFixed(2));

      const lowFence = q1 - 1.5 * iqr;
      const highFence = q3 + 1.5 * iqr;
      outlierCount = sorted.filter((x) => x < lowFence || x > highFence).length;

      // 6-bin histogram
      const binCount = 6;
      const span = max - min;
      if (span > 0) {
        const step = span / binCount;
        histogramBins = Array.from({ length: binCount }, (_, idx) => {
          const lo = min! + idx * step;
          const hi = idx === binCount - 1 ? max! + 0.0001 : min! + (idx + 1) * step;
          const count = sorted.filter((v) => v >= lo && (idx === binCount - 1 ? v <= max! : v < hi)).length;
          return {
            range: `${Math.round(lo)}–${Math.round(min! + (idx + 1) * step)}`,
            count,
          };
        });
      }
    }

    if (missingPercent > 5) {
      qualityFlags.push(`Column "${col}" has ${missingPercent}% missing values (${missingCount} rows).`);
    }
    if (invalidEntriesCount > 0) {
      qualityFlags.push(`Column "${col}" contains ${invalidEntriesCount} non-conforming entries for inferred type ${inferredType}.`);
    }
    if (outlierCount > 0) {
      qualityFlags.push(`Column "${col}" shows ${outlierCount} statistical outliers outside the 1.5×IQR fence.`);
    }

    return {
      name: col,
      inferredType,
      nonNullCount,
      missingCount,
      missingPercent,
      uniqueCount,
      invalidEntriesCount,
      mean,
      median,
      mode: inferredType === 'numerical' && modeVal !== null ? toNumber(modeVal) ?? modeVal : modeVal,
      stdDev,
      min,
      max,
      q1,
      q3,
      iqr,
      outlierCount,
      topCategories: sortedFreq.slice(0, 8).map(([value, count]) => ({ value, count })),
      histogramBins,
    };
  });

  if (duplicateRowCount > 0) {
    qualityFlags.push(`Detected ${duplicateRowCount} exact duplicate rows (${((duplicateRowCount / rowCount) * 100).toFixed(1)}%).`);
  }

  const numericColumns = columns.filter((c) => c.inferredType === 'numerical').map((c) => c.name);
  const categoricalColumns = columns.filter((c) => c.inferredType === 'categorical' || c.inferredType === 'boolean').map((c) => c.name);
  const dateColumns = columns.filter((c) => c.inferredType === 'datetime').map((c) => c.name);

  // Compute Pearson Correlation Matrix across numeric columns (up to 12)
  const corrCols = numericColumns.slice(0, 12);
  const correlationMatrix: Record<string, Record<string, number>> = {};
  const topCorrelations: CorrelationPair[] = [];

  for (const colA of corrCols) {
    correlationMatrix[colA] = {};
    for (const colB of corrCols) {
      if (colA === colB) {
        correlationMatrix[colA][colB] = 1;
        continue;
      }
      if (correlationMatrix[colB]?.[colA] !== undefined) {
        correlationMatrix[colA][colB] = correlationMatrix[colB][colA];
        continue;
      }
      const xs: number[] = [];
      const ys: number[] = [];
      for (const r of rows) {
        const a = toNumber(r[colA]);
        const b = toNumber(r[colB]);
        if (a !== null && b !== null) {
          xs.push(a);
          ys.push(b);
        }
      }
      const rVal = pearsonCorrelation(xs, ys);
      correlationMatrix[colA][colB] = rVal;
      topCorrelations.push({ colA, colB, pearsonR: rVal });
    }
  }

  topCorrelations.sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));

  const completenessPercent = Number((((totalCells - totalMissing) / totalCells) * 100).toFixed(1));
  const duplicatePenalty = (duplicateRowCount / rowCount) * 20;
  const invalidPenalty = columns.reduce((s, c) => s + c.invalidEntriesCount, 0) / totalCells * 30;
  const qualityScore = Math.max(25, Math.min(100, Math.round(completenessPercent - duplicatePenalty - invalidPenalty)));

  return {
    fileName: meta.fileName,
    fileFormat: meta.fileFormat,
    fileSizeBytes: meta.fileSizeBytes,
    rowCount,
    columnCount,
    duplicateRowCount,
    completenessPercent,
    qualityScore,
    columns,
    numericColumns,
    categoricalColumns,
    dateColumns,
    correlationMatrix,
    topCorrelations: topCorrelations.slice(0, 20),
    qualityFlags,
    previewRows: rows.slice(0, 10),
    rawRows: rows,
  };
}

export const SAMPLE_HOSPITALITY_SALES_CSV = `order_date,hour_of_day,day_type,item_category,beverage_type,item_name,quantity,unit_price,cost_price,discount_pct,net_revenue,table_zone,payment_method,guest_loyalty_tier
2026-11-01,18,Weekend,Cocktail,Alcoholic,24x7 Smoked Old Fashioned,2,950,240,10,1710,VIP,Card,Platinum
2026-11-01,20,Weekend,Whisky,Alcoholic,Highland Reserve 18Y Single Malt,3,1650,510,0,4950,Rooftop Seating,Card,Black
2026-11-01,21,Weekend,Food,Non-Alcoholic,Charcoal-Smoked Chicken Tikka,2,620,190,0,1240,Rooftop Seating,UPI,Gold
2026-11-01,22,Weekend,Mocktail,Non-Alcoholic,Hibiscus & Yuzu Botanical Cooler,4,390,75,15,1326,Premium,UPI,Silver
2026-11-02,14,Weekday,Food,Non-Alcoholic,Wild Mushroom & Burrata Pizza,2,740,210,0,1480,Regular,UPI,Bronze
2026-11-02,18,Weekday,Cocktail,Alcoholic,Velvet Espresso Martini,3,890,210,20,2136,Couple Seating,Card,Gold
2026-11-02,19,Weekday,Beer,Alcoholic,Midnight Hops Craft IPA,5,450,140,20,1800,Outdoor Seating,UPI,Regular
2026-11-03,13,Weekday,Other Beverages,Non-Alcoholic,Single-Origin Nitro Cold Coffee,3,320,65,0,960,Regular,Cash,Bronze
2026-11-03,20,Weekday,Gin,Alcoholic,Saffron & Bergamot Botanical Gin,2,780,220,0,1560,Premium,Card,Gold
2026-11-03,21,Weekday,Food,Non-Alcoholic,Old Delhi Smoked Butter Chicken,2,780,230,0,1560,Premium,Card,Gold
2026-11-04,19,Weekday,Wine,Alcoholic,Etoile Brut Vintage Champagne,2,1350,460,0,2700,VIP,Online Gateway,Black
2026-11-04,21,Weekday,Cocktail,Alcoholic,Barrel-Aged Negroni,2,850,205,10,1530,Couple Seating,Card,Silver
2026-11-05,22,Weekday,Tequila,Alcoholic,Oaxaca Gold Reposado Tequila,4,920,280,0,3680,Group Seating,Card,Platinum
2026-11-05,22,Weekday,Food,Non-Alcoholic,Smoked Jalapeno Cheese Nachos,3,460,115,0,1380,Group Seating,UPI,Platinum
2026-11-06,21,Weekend,Cocktail,Alcoholic,24x7 Smoked Old Fashioned,5,950,240,0,4750,VIP,Card,Black
2026-11-06,22,Weekend,Whisky,Alcoholic,Kyoto Mist Harmony Whisky,3,1450,480,0,4350,VIP,Card,Black
2026-11-06,23,Weekend,Shots,Alcoholic,Sub-Zero Jagermeister Shot,8,490,145,0,3920,Group Seating,UPI,Gold
2026-11-07,18,Weekend,Mocktail,Non-Alcoholic,Garden Mint Virgin Mojito,4,340,65,15,1156,Outdoor Seating,UPI,Silver
2026-11-07,21,Weekend,Food,Non-Alcoholic,Awadhi Saffron Chicken Biryani,3,720,225,0,2160,Regular,Card,Silver
2026-11-07,23,Weekend,Cocktail,Alcoholic,Velvet Espresso Martini,6,890,210,0,5340,Rooftop Seating,Online Gateway,Platinum
2026-11-08,17,Weekend,Non-Alcoholic Beer,Non-Alcoholic,Zero-Proof Craft Hop Lager,4,350,110,0,1400,Outdoor Seating,UPI,Bronze
2026-11-08,20,Weekend,Food,Non-Alcoholic,Saffron Malai Paneer Tikka,3,540,160,0,1620,Premium,Card,Gold
2026-11-09,19,Weekday,Rum,Alcoholic,Solera 12Y Aged Dark Rum,2,760,235,20,1216,Regular,Cash,Silver
2026-11-10,21,Weekday,Cognac,Alcoholic,Maison Noir XO Cognac,2,2100,720,0,4200,Private Party,Card,Black
2026-11-11,20,Weekday,Cocktail,Alcoholic,24x7 Smoked Old Fashioned,4,950,240,10,3420,VIP,Card,Platinum
2026-11-12,22,Weekday,Beer,Alcoholic,Midnight Hops Craft IPA,6,450,140,0,2700,Group Seating,UPI,Gold
2026-11-13,22,Weekend,Whisky,Alcoholic,Highland Reserve 18Y Single Malt,4,1650,510,0,6600,VIP,Online Gateway,Black
2026-11-14,21,Weekend,Food,Non-Alcoholic,Espresso Noir Tiramisu,4,490,120,0,1960,Couple Seating,Card,Gold`;

export const SAMPLE_CUSTOMER_RETENTION_CSV = `customer_segment,monthly_visits,avg_spend_inr,happy_hour_orders,weekend_ratio,loyalty_points,nps_score,preferred_category,retained_90d
Premium,9,6800,2,0.78,4200,9,Whisky,1
Regular,4,2900,3,0.55,1450,8,Cocktails,1
New,1,1650,1,0.50,180,7,Mocktails,0
Inactive,1,1200,0,0.20,90,5,Food,0
Premium,11,8400,1,0.82,5800,10,Wine,1
Regular,5,3400,2,0.60,1920,8,Beer,1
New,2,2100,1,0.50,410,8,Cocktails,1
Inactive,1,950,0,0.10,65,4,Soft Drinks,0
Premium,8,6100,2,0.75,3750,9,Cocktails,1
Regular,3,2450,2,0.45,1120,7,Food,1
Inactive,1,1100,1,0.00,110,5,Mocktails,0
Premium,12,9200,0,0.88,6400,10,Whisky,1
Regular,4,3100,3,0.62,1600,8,Gin,1
New,2,1850,1,0.50,350,7,Beer,1
Inactive,1,850,0,0.25,50,4,Food,0
Premium,7,5400,2,0.70,3100,9,Wine,1`;
