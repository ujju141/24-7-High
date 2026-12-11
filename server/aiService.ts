import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, Type } from '@google/genai';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
}

export async function readJsonBody(req: ServerlessRequest, maxBytes = 2 * 1024 * 1024): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Request payload exceeds 2MB limit.');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
}

export function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export interface DatasetColumnSummary {
  name: string;
  inferredType: string;
  nonNullCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  mean?: number | null;
  median?: number | null;
  mode?: string | number | null;
  stdDev?: number | null;
  min?: number | null;
  max?: number | null;
  q1?: number | null;
  q3?: number | null;
  outlierCount?: number;
  topCategories?: Array<{ value: string; count: number }>;
  sampleValues?: string[];
}

export interface DatasetProfilePayload {
  fileName: string;
  fileFormat: string;
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  completenessPercent: number;
  columns: DatasetColumnSummary[];
  topCorrelations: Array<{ colA: string; colB: string; pearsonR: number }>;
  qualityFlags: string[];
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: 'Concise executive summary grounded strictly in the profiled dataset dimensions, columns, and statistics.',
    },
    dataQualityAssessment: {
      type: Type.OBJECT,
      properties: {
        overallReadiness: { type: Type.STRING, description: 'Readiness level e.g. Production-Ready, Needs Cleaning, Exploratory Only' },
        keyIssues: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        preprocessingRecommendations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              step: { type: Type.STRING },
              targetColumns: { type: Type.STRING },
              technique: { type: Type.STRING },
              rationale: { type: Type.STRING },
            },
            required: ['step', 'targetColumns', 'technique', 'rationale'],
          },
        },
      },
      required: ['overallReadiness', 'keyIssues', 'preprocessingRecommendations'],
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective: { type: Type.STRING },
          category: { type: Type.STRING, description: 'e.g. Revenue Prediction, Sales Forecasting, Customer Segmentation, Anomaly Detection, Product Performance' },
          feasibility: { type: Type.STRING, description: 'High, Medium, Low, or Not Feasible (Explain Limitation)' },
          targetVariable: { type: Type.STRING, description: 'Exact column name from dataset or None / Unsupervised / Limitation Explained' },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          explanation: { type: Type.STRING },
        },
        required: ['objective', 'category', 'feasibility', 'targetVariable', 'inputVariables', 'explanation'],
      },
    },
    algorithmRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          algorithmName: { type: Type.STRING },
          family: { type: Type.STRING, description: 'Regression, Classification, Clustering, Time Series, Anomaly Detection, Association Analysis, or Other' },
          linkedObjective: { type: Type.STRING },
          reasonForSelection: { type: Type.STRING },
          supportingDatasetCharacteristics: { type: Type.STRING },
          targetVariable: { type: Type.STRING },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          advantages: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          limitations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedBusinessOutcome: { type: Type.STRING },
          modelEvaluationStatus: {
            type: Type.STRING,
            description: 'Must explicitly state Recommendation Only - Not Yet Trained or Evaluated',
          },
        },
        required: [
          'rank',
          'algorithmName',
          'family',
          'linkedObjective',
          'reasonForSelection',
          'supportingDatasetCharacteristics',
          'targetVariable',
          'inputVariables',
          'advantages',
          'limitations',
          'expectedBusinessOutcome',
          'modelEvaluationStatus',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          applicableColumns: { type: Type.STRING },
          relevanceReason: { type: Type.STRING },
        },
        required: ['techniqueName', 'applicableColumns', 'relevanceReason'],
      },
    },
    businessInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          evidenceFromData: { type: Type.STRING },
          hospitalityRecommendation: { type: Type.STRING },
        },
        required: ['title', 'evidenceFromData', 'hospitalityRecommendation'],
      },
    },
    limitationsAndCaveats: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    finalAiRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'executiveSummary',
    'dataQualityAssessment',
    'analyticalObjectives',
    'algorithmRecommendations',
    'statisticalTechniques',
    'businessInsights',
    'limitationsAndCaveats',
    'finalAiRecommendations',
  ],
};

function validateAnalysisShape(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.executiveSummary === 'string' &&
    typeof obj.dataQualityAssessment === 'object' &&
    Array.isArray(obj.analyticalObjectives) &&
    Array.isArray(obj.algorithmRecommendations) &&
    Array.isArray(obj.statisticalTechniques) &&
    Array.isArray(obj.businessInsights) &&
    Array.isArray(obj.limitationsAndCaveats) &&
    Array.isArray(obj.finalAiRecommendations)
  );
}

export async function analyzeDatasetProfile(body: Record<string, unknown> | undefined) {
  const profile = body?.profile as DatasetProfilePayload | undefined;
  const businessContext =
    typeof body?.businessContext === 'string'
      ? body.businessContext.slice(0, 500)
      : '24x7 HIGH luxury bar, lounge, and restaurant operations';

  if (
    !profile ||
    !Array.isArray(profile.columns) ||
    profile.columns.length === 0 ||
    typeof profile.rowCount !== 'number'
  ) {
    return {
      status: 400,
      payload: {
        error: 'Invalid dataset profile payload. Upload and profile a valid CSV or Excel file first.',
      },
    };
  }

  const sanitizedProfile = {
    fileName: String(profile.fileName || 'dataset').slice(0, 140),
    fileFormat: String(profile.fileFormat || 'CSV').slice(0, 20),
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    duplicateRowCount: profile.duplicateRowCount,
    completenessPercent: profile.completenessPercent,
    qualityFlags: Array.isArray(profile.qualityFlags) ? profile.qualityFlags.slice(0, 20) : [],
    topCorrelations: Array.isArray(profile.topCorrelations) ? profile.topCorrelations.slice(0, 25) : [],
    columns: profile.columns.slice(0, 60).map((c) => ({
      name: String(c.name).slice(0, 80),
      inferredType: String(c.inferredType).slice(0, 30),
      nonNullCount: c.nonNullCount,
      missingCount: c.missingCount,
      missingPercent: c.missingPercent,
      uniqueCount: c.uniqueCount,
      mean: c.mean ?? null,
      median: c.median ?? null,
      mode: c.mode ?? null,
      stdDev: c.stdDev ?? null,
      min: c.min ?? null,
      max: c.max ?? null,
      q1: c.q1 ?? null,
      q3: c.q3 ?? null,
      outlierCount: c.outlierCount ?? 0,
      topCategories: Array.isArray(c.topCategories) ? c.topCategories.slice(0, 6) : [],
    })),
  };

  try {
    const ai = getGeminiClient();

    const systemInstruction = [
      'You are the Principal Data Scientist and Hospitality Business Intelligence Advisor for "24x7 HIGH" (a luxury bar, lounge, and restaurant).',
      'You are analyzing statistical metadata and column profiles of a real uploaded dataset (CSV/XLSX).',
      'STRICT GROUNDING RULES:',
      '1. Base EVERY analytical objective, algorithm recommendation, statistical test, and business insight strictly on the actual columns, data types, distributions, missingness, correlations, and row counts provided.',
      '2. Never invent columns, metrics, or trends that are not supported by the profiled columns.',
      '3. If the dataset lacks a suitable target variable for supervised prediction (e.g., no revenue/churn/demand target), explicitly explain that limitation in analyticalObjectives and recommend unsupervised/statistical approaches instead.',
      '4. Clearly distinguish between pre-training algorithm RECOMMENDATIONS and trained/validated models. NEVER claim a model has high accuracy or R2 without actual validation results. Always set modelEvaluationStatus to "Recommendation Only - Not Yet Trained or Evaluated".',
      '5. Recommend algorithms dynamically across Regression, Classification, Clustering, Time Series, Anomaly Detection, Association Analysis, or other suitable methods based on the actual feature structure.',
      '6. Keep hospitality insights practical and tailored to 24x7 HIGH when beverage/food/sales/customer columns exist; if the uploaded dataset is from another domain, adapt both the ML recommendations and business insights accurately to that dataset domain while noting any hospitality parallels.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this profiled dataset and generate a complete dynamic Business Intelligence & Machine Learning Advisory report.\n\nContext: ${businessContext}\n\nDataset Statistical Profile:\n${JSON.stringify(sanitizedProfile, null, 2)}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: analysisResponseSchema,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        status: 502,
        payload: { error: 'Gemini returned an empty response. Please retry.' },
      };
    }

    const parsed = JSON.parse(rawText);
    if (!validateAnalysisShape(parsed)) {
      return {
        status: 502,
        payload: { error: 'Gemini response failed structural schema validation.' },
      };
    }

    return {
      status: 200,
      payload: { analysis: parsed, analyzedAt: new Date().toISOString() },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error during Gemini analysis';
    console.error('Gemini dataset analysis error:', message);
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    return { status, payload: { error: message } };
  }
}

export async function askAdvisorQuestion(body: Record<string, unknown> | undefined) {
  const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 800) : '';
  const profileSummary = body?.profileSummary;
  const previousSummary =
    typeof body?.executiveSummary === 'string' ? body.executiveSummary.slice(0, 1500) : '';

  if (!question || !profileSummary) {
    return {
      status: 400,
      payload: { error: 'Question and dataset profile summary are required.' },
    };
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Dataset Profile:\n${JSON.stringify(profileSummary).slice(0, 12000)}\n\nPrior Executive Summary:\n${previousSummary}\n\nUser Question:\n${question}`,
      config: {
        systemInstruction:
          'You are the 24x7 HIGH AI Data Analytics Advisor. Answer clearly and concisely using only evidence from the provided dataset profile. Never fabricate unverified model accuracy metrics or unseen columns.',
      },
    });

    return {
      status: 200,
      payload: { answer: response.text ?? 'No response generated.' },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reach Gemini advisor';
    console.error('Gemini advisor Q&A error:', message);
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    return { status, payload: { error: message } };
  }
}
