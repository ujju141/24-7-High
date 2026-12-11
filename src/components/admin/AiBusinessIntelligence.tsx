import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Upload,
  FileSpreadsheet,
  BrainCircuit,
  AlertTriangle,
  CheckCircle2,
  Download,
  Save,
  Send,
  Sparkles,
  BarChart3,
  ShieldAlert,
} from 'lucide-react';
import {
  DatasetProfile,
  parseDatasetFile,
  parseCsvString,
  profileDataset,
  SAMPLE_HOSPITALITY_SALES_CSV,
  SAMPLE_CUSTOMER_RETENTION_CSV,
} from '../../utils/dataProfiler';
import { exportBiPdfReport, GeminiAnalysisResult } from '../../utils/pdfReport';
import { useVenue } from '../../context/VenueContext';
import { useAuth } from '../../context/AuthContext';

const CHART_COLORS = ['#D4AF37', '#9333EA', '#10B981', '#F59E0B', '#38BDF8', '#EC4899', '#A855F7'];

export const AiBusinessIntelligence: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { saveAnalyticsReport, logUploadedDatasetMeta } = useVenue();

  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'parsing' | 'ready' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);

  const [businessContext, setBusinessContext] = useState(
    '24x7 HIGH luxury bar, lounge, and restaurant revenue, beverage mix, and customer retention optimization'
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);

  // Interactive visualization selectors
  const [activeChartTab, setActiveChartTab] = useState<'bar' | 'histogram' | 'pie' | 'line' | 'scatter' | 'heatmap'>('bar');
  const [selectedCatCol, setSelectedCatCol] = useState<string>('');
  const [selectedNumCol, setSelectedNumCol] = useState<string>('');
  const [scatterX, setScatterX] = useState<string>('');
  const [scatterY, setScatterY] = useState<string>('');

  // Q&A Follow-up
  const [advisorQ, setAdvisorQ] = useState('');
  const [advisorHistory, setAdvisorHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [askingAdvisor, setAskingAdvisor] = useState(false);

  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const applyProfiledData = async (
    rows: Array<Record<string, unknown>>,
    meta: { fileName: string; fileFormat: string; fileSizeBytes: number }
  ) => {
    const prof = profileDataset(rows, meta);
    setProfile(prof);
    setAnalysis(null);
    setAiError(null);
    setAdvisorHistory([]);
    setSaveMsg(null);
    setSelectedCatCol(prof.categoricalColumns[0] || prof.columns[0]?.name || '');
    setSelectedNumCol(prof.numericColumns[0] || '');
    setScatterX(prof.numericColumns[0] || '');
    setScatterY(prof.numericColumns[1] || prof.numericColumns[0] || '');
    setUploadStatus('ready');

    if (firebaseUser) {
      await logUploadedDatasetMeta({
        fileName: prof.fileName,
        fileFormat: prof.fileFormat,
        fileSizeBytes: prof.fileSizeBytes,
        rowCount: prof.rowCount,
        columnCount: prof.columnCount,
        qualityScore: prof.qualityScore,
      });
    }
  };

  const handleFile = async (file: File) => {
    setUploadStatus('parsing');
    setUploadError(null);
    try {
      const { rows, fileFormat } = await parseDatasetFile(file);
      await applyProfiledData(rows, {
        fileName: file.name,
        fileFormat,
        fileSizeBytes: file.size,
      });
    } catch (err) {
      setUploadStatus('error');
      setUploadError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFile(file);
  };

  const loadSampleDataset = async (kind: 'sales' | 'retention') => {
    setUploadStatus('parsing');
    setUploadError(null);
    try {
      const csv = kind === 'sales' ? SAMPLE_HOSPITALITY_SALES_CSV : SAMPLE_CUSTOMER_RETENTION_CSV;
      const fileName =
        kind === 'sales'
          ? '24x7_HIGH_Q4_Bar_Lounge_Transactions.csv'
          : '24x7_HIGH_Guest_Loyalty_Retention.csv';
      const rows = parseCsvString(csv);
      await applyProfiledData(rows, {
        fileName,
        fileFormat: 'CSV',
        fileSizeBytes: new Blob([csv]).size,
      });
    } catch (err) {
      setUploadStatus('error');
      setUploadError(err instanceof Error ? err.message : 'Failed loading sample dataset.');
    }
  };

  const runGeminiAnalysis = async () => {
    if (!profile) return;
    setAnalyzing(true);
    setAiError(null);
    try {
      // Privacy-conscious statistical profile payload (never sending raw PII rows)
      const payload = {
        fileName: profile.fileName,
        fileFormat: profile.fileFormat,
        fileSizeBytes: profile.fileSizeBytes,
        rowCount: profile.rowCount,
        columnCount: profile.columnCount,
        duplicateRowCount: profile.duplicateRowCount,
        completenessPercent: profile.completenessPercent,
        qualityFlags: profile.qualityFlags,
        topCorrelations: profile.topCorrelations,
        columns: profile.columns.map((c) => ({
          name: c.name,
          inferredType: c.inferredType,
          nonNullCount: c.nonNullCount,
          missingCount: c.missingCount,
          missingPercent: c.missingPercent,
          uniqueCount: c.uniqueCount,
          mean: c.mean,
          median: c.median,
          mode: c.mode,
          stdDev: c.stdDev,
          min: c.min,
          max: c.max,
          q1: c.q1,
          q3: c.q3,
          outlierCount: c.outlierCount,
          topCategories: c.topCategories,
        })),
      };

      const res = await fetch('/api/ai/analyze-dataset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: payload, businessContext }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server error (${res.status})`);
      }
      setAnalysis(data.analysis as GeminiAnalysisResult);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze dataset via Gemini API.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAskAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !advisorQ.trim()) return;
    const question = advisorQ.trim();
    setAskingAdvisor(true);
    try {
      const res = await fetch('/api/ai/ask-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          executiveSummary: analysis?.executiveSummary || '',
          profileSummary: {
            fileName: profile.fileName,
            rowCount: profile.rowCount,
            columnCount: profile.columnCount,
            columns: profile.columns.map((c) => ({
              name: c.name,
              type: c.inferredType,
              mean: c.mean,
              median: c.median,
              min: c.min,
              max: c.max,
              topCategories: c.topCategories.slice(0, 4),
            })),
            topCorrelations: profile.topCorrelations.slice(0, 8),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Advisor request failed');
      setAdvisorHistory((prev) => [...prev, { q: question, a: data.answer }]);
      setAdvisorQ('');
    } catch (err) {
      setAdvisorHistory((prev) => [
        ...prev,
        { q: question, a: `Error: ${err instanceof Error ? err.message : 'Request failed'}` },
      ]);
    } finally {
      setAskingAdvisor(false);
    }
  };

  const handleSaveReport = async () => {
    if (!profile || !analysis) return;
    setSaveMsg(null);
    try {
      await saveAnalyticsReport({
        datasetName: profile.fileName,
        rowCount: profile.rowCount,
        columnCount: profile.columnCount,
        primaryObjective: analysis.analyticalObjectives[0]?.objective || 'Exploratory Profiling',
        topAlgorithm: analysis.algorithmRecommendations[0]?.algorithmName || 'Statistical Profiling',
        executiveSummary: analysis.executiveSummary,
      });
      setSaveMsg('Report summary archived in Cloud Firestore (Reports module).');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Sign in with a verified account to save to Firestore.');
    }
  };

  // Chart derived series
  const categoryBarData = useMemo(() => {
    if (!profile || !selectedCatCol) return [];
    const col = profile.columns.find((c) => c.name === selectedCatCol);
    return col?.topCategories || [];
  }, [profile, selectedCatCol]);

  const histogramData = useMemo(() => {
    if (!profile || !selectedNumCol) return [];
    const col = profile.columns.find((c) => c.name === selectedNumCol);
    return col?.histogramBins || [];
  }, [profile, selectedNumCol]);

  const lineTrendData = useMemo(() => {
    if (!profile || !selectedNumCol) return [];
    return profile.rawRows.slice(0, 60).map((r, idx) => {
      const raw = String(r[selectedNumCol] ?? '').replace(/[₹$,%]/g, '').replace(/,/g, '');
      const val = Number(raw);
      return {
        index: profile.dateColumns[0] ? String(r[profile.dateColumns[0]] || `#${idx + 1}`) : `#${idx + 1}`,
        value: Number.isFinite(val) ? val : 0,
      };
    });
  }, [profile, selectedNumCol]);

  const scatterData = useMemo(() => {
    if (!profile || !scatterX || !scatterY) return [];
    return profile.rawRows
      .slice(0, 120)
      .map((r) => {
        const x = Number(String(r[scatterX] ?? '').replace(/[₹$,%]/g, '').replace(/,/g, ''));
        const y = Number(String(r[scatterY] ?? '').replace(/[₹$,%]/g, '').replace(/,/g, ''));
        return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
      })
      .filter((pt): pt is { x: number; y: number } => pt !== null);
  }, [profile, scatterX, scatterY]);

  return (
    <div className="space-y-8">
      {/* Module Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-medium tracking-widest uppercase text-purple-300">
            Academic & Enterprise Data Science Suite
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100 mt-1">
            24×7 HIGH – AI BUSINESS INTELLIGENCE
          </h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            Upload any CSV or Excel (.xlsx/.xls) dataset for automated statistical profiling, data quality auditing, dynamic Gemini ML algorithm ranking, interactive visualizations, and PDF reporting.
          </p>
        </div>

        {profile && analysis && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveReport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 hover:border-amber-500 text-xs font-semibold text-zinc-100 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-amber-400" />
              Save to Firestore
            </button>
            <button
              type="button"
              onClick={() => exportBiPdfReport(profile, analysis)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export PDF Report
            </button>
          </div>
        )}
      </div>

      {saveMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{saveMsg}</span>
        </div>
      )}

      {/* STEP 1: DATASET UPLOAD */}
      <section className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">01. Dataset Upload (CSV / Excel XLSX)</h2>
            <p className="text-xs text-zinc-400">
              Original uploaded data is profiled read-only and never silently altered.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadSampleDataset('sales')}
              className="px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-amber-500 text-xs text-zinc-200 cursor-pointer"
            >
              Load Sample: Bar & Lounge Sales CSV
            </button>
            <button
              type="button"
              onClick={() => loadSampleDataset('retention')}
              className="px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-purple-500 text-xs text-zinc-200 cursor-pointer"
            >
              Load Sample: Guest Retention CSV
            </button>
          </div>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`block border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
            dragActive ? 'border-amber-400 bg-amber-500/10' : 'border-zinc-800 bg-zinc-950/70 hover:border-zinc-700'
          }`}
        >
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          <Upload className="w-8 h-8 text-amber-400 mx-auto mb-3" />
          <div className="text-sm font-medium text-zinc-100">
            {uploadStatus === 'parsing'
              ? 'Parsing and profiling dataset...'
              : 'Drag and drop a .CSV, .XLSX, or .XLS file here, or click to browse'}
          </div>
          <div className="text-xs text-zinc-500 mt-1">
            Supports multi-column numeric, categorical, boolean, and date/time variables
          </div>
        </label>

        {uploadError && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-xs text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {profile && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">File Name</div>
              <div className="text-xs font-medium text-zinc-100 truncate mt-1" title={profile.fileName}>
                {profile.fileName}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">Format</div>
              <div className="text-xs font-mono text-amber-400 mt-1">{profile.fileFormat}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">File Size</div>
              <div className="text-xs font-mono text-zinc-100 mt-1 tabular-nums">
                {(profile.fileSizeBytes / 1024).toFixed(1)} KB
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">Rows</div>
              <div className="text-xs font-mono text-zinc-100 mt-1 tabular-nums">{profile.rowCount}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">Columns</div>
              <div className="text-xs font-mono text-zinc-100 mt-1 tabular-nums">{profile.columnCount}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-xs text-zinc-500">Status</div>
              <div className="text-xs font-semibold text-emerald-400 mt-1">Profiled Ready</div>
            </div>
          </div>
        )}
      </section>

      {profile && (
        <>
          {/* Raw Data Preview (Read-Only) */}
          <section className="bg-[#121216] border border-zinc-800/90 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <FileSpreadsheet className="w-4 h-4 text-amber-400" />
                Original Dataset Preview (First {profile.previewRows.length} Rows · Unmodified)
              </div>
              <span className="text-xs font-mono text-zinc-400">
                Completeness: {profile.completenessPercent}% · Duplicates: {profile.duplicateRowCount}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    {profile.columns.map((c) => (
                      <th key={c.name} className="py-2.5 px-3 whitespace-nowrap font-medium">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {profile.previewRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-zinc-900/40">
                      {profile.columns.map((c) => (
                        <td key={c.name} className="py-2 px-3 whitespace-nowrap font-mono text-zinc-300">
                          {String(row[c.name] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* STEP 2 & 3: AUTOMATIC PROFILING & DATA QUALITY */}
          <section className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">
                  02 & 03. Automatic Data Profiling, Descriptive Statistics & Quality Audit
                </h2>
                <p className="text-xs text-zinc-400">
                  {profile.numericColumns.length} Numerical · {profile.categoricalColumns.length} Categorical · {profile.dateColumns.length} Date/Time variables
                </p>
              </div>
              <div className="text-xs font-mono text-amber-400">
                Data Completeness: {profile.completenessPercent}% · Duplicates: {profile.duplicateRowCount}
              </div>
            </div>

            {profile.qualityFlags.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-700/40 space-y-1.5">
                <div className="text-xs font-semibold text-amber-300">Automated Quality Flags Detected</div>
                {profile.qualityFlags.map((flag, i) => (
                  <div key={i} className="text-xs text-zinc-300">• {flag}</div>
                ))}
              </div>
            )}

            <div className="overflow-x-auto border border-zinc-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="py-2.5 px-3">Column</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3 text-right">Missing</th>
                    <th className="py-2.5 px-3 text-right">Unique</th>
                    <th className="py-2.5 px-3 text-right">Mean</th>
                    <th className="py-2.5 px-3 text-right">Median</th>
                    <th className="py-2.5 px-3 text-right">Mode</th>
                    <th className="py-2.5 px-3 text-right">Std Dev</th>
                    <th className="py-2.5 px-3 text-right">Min / Max</th>
                    <th className="py-2.5 px-3 text-right">Q1 / Q3</th>
                    <th className="py-2.5 px-3 text-right">Outliers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono">
                  {profile.columns.map((c) => (
                    <tr key={c.name} className="hover:bg-zinc-900/40">
                      <td className="py-2.5 px-3 font-sans font-medium text-zinc-100">{c.name}</td>
                      <td className="py-2.5 px-3 font-sans text-purple-300 capitalize">{c.inferredType}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-300 tabular-nums">
                        {c.missingCount} ({c.missingPercent}%)
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-300 tabular-nums">{c.uniqueCount}</td>
                      <td className="py-2.5 px-3 text-right text-amber-300 tabular-nums">{c.mean ?? '—'}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-300 tabular-nums">{c.median ?? '—'}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-400 truncate max-w-[100px]">{String(c.mode ?? '—')}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-300 tabular-nums">{c.stdDev ?? '—'}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-400 tabular-nums">
                        {c.min !== null && c.max !== null ? `${c.min} / ${c.max}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-400 tabular-nums">
                        {c.q1 !== null && c.q3 !== null ? `${c.q1} / ${c.q3}` : '—'}
                      </td>
                      <td className={`py-2.5 px-3 text-right tabular-nums ${c.outlierCount > 0 ? 'text-red-400' : 'text-zinc-500'}`}>
                        {c.outlierCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* STEP 9: INTERACTIVE VISUALIZATION STUDIO */}
          <section className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-400" />
                  09. Visual Data Exploration & Correlation Matrix
                </h2>
                <p className="text-xs text-zinc-400">
                  Explore distributions, category frequencies, numeric scatter relationships, and Pearson correlation heatmaps.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
                {(
                  [
                    ['bar', 'Bar Chart'],
                    ['histogram', 'Histogram'],
                    ['pie', 'Pie Chart'],
                    ['line', 'Line Trend'],
                    ['scatter', 'Scatter Plot'],
                    ['heatmap', 'Correlation Heatmap'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveChartTab(key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                      activeChartTab === key ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Axis / Column selectors */}
            <div className="flex flex-wrap items-center gap-4 text-xs">
              {(activeChartTab === 'bar' || activeChartTab === 'pie') && profile.columns.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Category Column:</span>
                  <select
                    value={selectedCatCol}
                    onChange={(e) => setSelectedCatCol(e.target.value)}
                    className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100"
                  >
                    {profile.columns.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {(activeChartTab === 'histogram' || activeChartTab === 'line') && profile.numericColumns.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Numerical Column:</span>
                  <select
                    value={selectedNumCol}
                    onChange={(e) => setSelectedNumCol(e.target.value)}
                    className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100"
                  >
                    {profile.numericColumns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              )}

              {activeChartTab === 'scatter' && profile.numericColumns.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-zinc-400">X Axis:</span>
                  <select value={scatterX} onChange={(e) => setScatterX(e.target.value)} className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100">
                    {profile.numericColumns.map((col) => <option key={col} value={col}>{col}</option>)}
                  </select>
                  <span className="text-zinc-400">Y Axis:</span>
                  <select value={scatterY} onChange={(e) => setScatterY(e.target.value)} className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100">
                    {profile.numericColumns.map((col) => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>
              )}
            </div>

            {/* Chart Viewport */}
            <div className="h-72 bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4">
              {activeChartTab === 'bar' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis dataKey="value" stroke="#71717A" fontSize={11} />
                    <YAxis stroke="#71717A" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                    <Bar dataKey="count" name="Frequency" fill="#D4AF37" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}

              {activeChartTab === 'histogram' && (
                histogramData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                    Select a numerical variable with non-zero variance to render its histogram.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={histogramData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                      <XAxis dataKey="range" stroke="#71717A" fontSize={11} />
                      <YAxis stroke="#71717A" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                      <Bar dataKey="count" name="Bin Count" fill="#9333EA" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )
              )}

              {activeChartTab === 'pie' && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryBarData} dataKey="count" nameKey="value" innerRadius={55} outerRadius={95} paddingAngle={3}>
                      {categoryBarData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}

              {activeChartTab === 'line' && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis dataKey="index" stroke="#71717A" fontSize={10} />
                    <YAxis stroke="#71717A" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                    <Line type="monotone" dataKey="value" name={selectedNumCol} stroke="#D4AF37" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {activeChartTab === 'scatter' && (
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis type="number" dataKey="x" name={scatterX} stroke="#71717A" fontSize={11} />
                    <YAxis type="number" dataKey="y" name={scatterY} stroke="#71717A" fontSize={11} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                    <Scatter data={scatterData} fill="#D4AF37" />
                  </ScatterChart>
                </ResponsiveContainer>
              )}

              {activeChartTab === 'heatmap' && (
                profile.numericColumns.length < 2 ? (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                    At least 2 numerical columns are required to compute a Pearson correlation heatmap.
                  </div>
                ) : (
                  <div className="h-full overflow-auto">
                    <table className="text-xs font-mono border-collapse w-full">
                      <thead>
                        <tr>
                          <th className="p-2 text-left text-zinc-500">Variable</th>
                          {Object.keys(profile.correlationMatrix).map((col) => (
                            <th key={col} className="p-2 text-center text-zinc-300 whitespace-nowrap">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(profile.correlationMatrix).map(([rowCol, vals]) => (
                          <tr key={rowCol}>
                            <td className="p-2 font-medium text-zinc-200 whitespace-nowrap">{rowCol}</td>
                            {Object.entries(vals).map(([colB, r]) => {
                              const absR = Math.abs(r);
                              const bg =
                                r >= 0
                                  ? `rgba(212, 175, 55, ${Math.max(0.08, absR * 0.65)})`
                                  : `rgba(147, 51, 234, ${Math.max(0.08, absR * 0.65)})`;
                              return (
                                <td
                                  key={colB}
                                  style={{ backgroundColor: bg }}
                                  className="p-2 text-center text-zinc-100 border border-zinc-900 tabular-nums"
                                >
                                  {r.toFixed(2)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          </section>

          {/* STEP 4–8: DYNAMIC GEMINI ADVISORY ENGINE */}
          <section className="bg-[#121216] border border-purple-500/30 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs font-medium text-purple-300 mb-1">
                  <BrainCircuit className="w-4 h-4" />
                  Google Gemini Server-Side Analytical Engine
                </div>
                <h2 className="text-lg font-display font-semibold text-zinc-100">
                  04–08. Dynamic Objective Detection, ML Algorithm Ranking & Business Insights
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Sends only privacy-safe statistical profiles & column schemas (never raw PII) to Gemini to dynamically recommend algorithms tailored to this exact file.
                </p>
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={runGeminiAnalysis}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {analyzing ? 'Analyzing Dataset with Gemini...' : 'Run Gemini AI Dataset Analysis'}
              </button>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Business Context & Advisory Focus (Optional)</label>
              <input
                type="text"
                value={businessContext}
                onChange={(e) => setBusinessContext(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            {aiError && (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-800 text-xs text-red-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Gemini Analysis Error</div>
                  <div className="mt-0.5">{aiError}</div>
                </div>
              </div>
            )}

            {analysis && (
              <div className="space-y-6 pt-3 border-t border-zinc-800">
                {/* Executive Summary & Readiness */}
                <div className="p-5 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-400">Executive Summary</span>
                    <span className="text-xs font-mono text-purple-300">
                      Readiness: {analysis.dataQualityAssessment.overallReadiness}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">{analysis.executiveSummary}</p>
                </div>

                {/* Preprocessing Recommendations */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-100">Data Quality & Preprocessing Recommendations</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysis.dataQualityAssessment.preprocessingRecommendations.map((p, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1">
                        <div className="font-semibold text-amber-300">{p.step} · {p.technique}</div>
                        <div className="text-zinc-400 font-mono">Columns: {p.targetColumns}</div>
                        <p className="text-zinc-300">{p.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step 4: Analytical Objectives */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-100">04. Identified Analytical Objectives & Variables</h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {analysis.analyticalObjectives.map((obj, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-100">{obj.objective}</span>
                          <span className="text-purple-300 font-mono">{obj.feasibility}</span>
                        </div>
                        <div className="text-amber-400">Category: {obj.category}</div>
                        <div className="font-mono text-zinc-300">
                          Target (y): <span className="text-emerald-300">{obj.targetVariable}</span>
                        </div>
                        <div className="font-mono text-zinc-400">
                          Inputs (X): {obj.inputVariables.join(', ') || 'Unsupervised / Feature Matrix'}
                        </div>
                        <p className="text-zinc-400 leading-relaxed">{obj.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step 5 & 6: Ranked ML Algorithms */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      05 & 06. Ranked Machine Learning Algorithm Recommendations
                    </h3>
                    <div className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Pre-Training Recommendations Only (No Unverified Accuracy Claims)
                    </div>
                  </div>
                  <div className="space-y-4">
                    {analysis.algorithmRecommendations
                      .slice()
                      .sort((a, b) => a.rank - b.rank)
                      .map((alg) => (
                        <div key={`${alg.rank}-${alg.algorithmName}`} className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-base font-bold text-amber-400">#{alg.rank}</span>
                              <div>
                                <div className="text-sm font-semibold text-zinc-100">{alg.algorithmName}</div>
                                <div className="text-purple-300">{alg.family} · {alg.linkedObjective}</div>
                              </div>
                            </div>
                            <span className="font-mono text-zinc-400">{alg.modelEvaluationStatus}</span>
                          </div>

                          <p className="text-zinc-300 leading-relaxed">
                            <strong className="text-zinc-100">Selection Reason:</strong> {alg.reasonForSelection}
                          </p>
                          <p className="text-zinc-400">
                            <strong className="text-zinc-200">Dataset Fit:</strong> {alg.supportingDatasetCharacteristics}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-zinc-300 bg-[#121216] p-3 rounded-lg border border-zinc-800/80">
                            <div>Target: {alg.targetVariable}</div>
                            <div>Inputs: {alg.inputVariables.join(', ')}</div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <div className="font-semibold text-emerald-300 mb-1">Advantages</div>
                              {alg.advantages.map((a, i) => <div key={i} className="text-zinc-400">• {a}</div>)}
                            </div>
                            <div>
                              <div className="font-semibold text-amber-300 mb-1">Limitations</div>
                              {alg.limitations.map((l, i) => <div key={i} className="text-zinc-400">• {l}</div>)}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-zinc-800 text-zinc-200">
                            <strong>Expected Business Outcome:</strong> {alg.expectedBusinessOutcome}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Step 7: Statistical Analysis */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-100">07. Recommended Statistical Techniques</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {analysis.statisticalTechniques.map((st, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1">
                        <div className="font-semibold text-amber-400">{st.techniqueName}</div>
                        <div className="font-mono text-zinc-400">{st.applicableColumns}</div>
                        <p className="text-zinc-300 pt-1">{st.relevanceReason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step 8: Business Insights */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-100">08. Grounded Hospitality & Business Insights</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysis.businessInsights.map((b, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1.5">
                        <div className="font-semibold text-zinc-100">{b.title}</div>
                        <div className="text-zinc-400"><strong>Evidence:</strong> {b.evidenceFromData}</div>
                        <div className="text-amber-300"><strong>Action:</strong> {b.hospitalityRecommendation}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Limitations & Final AI Recommendations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1.5">
                    <div className="font-semibold text-zinc-100">Dataset Limitations & Caveats</div>
                    {analysis.limitationsAndCaveats.map((l, i) => <div key={i} className="text-zinc-400">• {l}</div>)}
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1.5">
                    <div className="font-semibold text-amber-400">Final AI Advisor Recommendations</div>
                    {analysis.finalAiRecommendations.map((r, i) => <div key={i} className="text-zinc-300">{i + 1}. {r}</div>)}
                  </div>
                </div>

                {/* Interactive Follow-Up Q&A */}
                <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                  <div className="text-sm font-semibold text-zinc-100">Ask Gemini AI Advisor About This Dataset</div>
                  <form onSubmit={handleAskAdvisor} className="flex gap-2">
                    <input
                      type="text"
                      value={advisorQ}
                      onChange={(e) => setAdvisorQ(e.target.value)}
                      placeholder="e.g. Which feature engineering steps will best improve demand forecasting?"
                      className="flex-1 px-3.5 py-2.5 bg-[#121216] border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-purple-500"
                    />
                    <button
                      type="submit"
                      disabled={askingAdvisor || !advisorQ.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {askingAdvisor ? 'Thinking...' : 'Ask'}
                    </button>
                  </form>
                  {advisorHistory.length > 0 && (
                    <div className="space-y-3 pt-2">
                      {advisorHistory.map((item, i) => (
                        <div key={i} className="p-3 rounded-lg bg-[#121216] border border-zinc-800 text-xs space-y-1">
                          <div className="font-semibold text-amber-300">Q: {item.q}</div>
                          <div className="text-zinc-300 whitespace-pre-wrap leading-relaxed">{item.a}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
