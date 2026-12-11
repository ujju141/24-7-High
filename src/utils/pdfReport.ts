import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DatasetProfile } from './dataProfiler';

export interface GeminiAnalysisResult {
  executiveSummary: string;
  dataQualityAssessment: {
    overallReadiness: string;
    keyIssues: string[];
    preprocessingRecommendations: Array<{
      step: string;
      targetColumns: string;
      technique: string;
      rationale: string;
    }>;
  };
  analyticalObjectives: Array<{
    objective: string;
    category: string;
    feasibility: string;
    targetVariable: string;
    inputVariables: string[];
    explanation: string;
  }>;
  algorithmRecommendations: Array<{
    rank: number;
    algorithmName: string;
    family: string;
    linkedObjective: string;
    reasonForSelection: string;
    supportingDatasetCharacteristics: string;
    targetVariable: string;
    inputVariables: string[];
    advantages: string[];
    limitations: string[];
    expectedBusinessOutcome: string;
    modelEvaluationStatus: string;
  }>;
  statisticalTechniques: Array<{
    techniqueName: string;
    applicableColumns: string;
    relevanceReason: string;
  }>;
  businessInsights: Array<{
    title: string;
    evidenceFromData: string;
    hospitalityRecommendation: string;
  }>;
  limitationsAndCaveats: string[];
  finalAiRecommendations: string[];
}

export function exportBiPdfReport(profile: DatasetProfile, analysis: GeminiAnalysisResult) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Header Banner
  doc.setFillColor(12, 12, 16);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('24x7 HIGH — AI BUSINESS INTELLIGENCE REPORT', 40, 38);
  doc.setTextColor(200, 200, 210);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Where Every Hour Becomes an Experience  |  Generated: ${new Date().toLocaleString()}`, 40, 58);
  doc.text(`Dataset: ${profile.fileName} (${profile.fileFormat})  |  Dimensions: ${profile.rowCount} rows × ${profile.columnCount} columns`, 40, 73);

  y = 112;

  const addSectionTitle = (title: string) => {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(180, 130, 20);
    doc.text(title, 40, y);
    y += 6;
    doc.setDrawColor(212, 175, 55);
    doc.line(40, y, pageWidth - 40, y);
    y += 14;
  };

  const addParagraph = (text: string, fontSize = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(35, 35, 45);
    const lines = doc.splitTextToSize(text, pageWidth - 80);
    ensureSpace(lines.length * 13 + 8);
    doc.text(lines, 40, y);
    y += lines.length * 12 + 8;
  };

  // 1. Dataset Overview & Executive Summary
  addSectionTitle('1. Dataset Overview & Executive Summary');
  addParagraph(
    `File: ${profile.fileName} (${(profile.fileSizeBytes / 1024).toFixed(1)} KB, ${profile.fileFormat}) | Rows: ${profile.rowCount} | Columns: ${profile.columnCount} | Completeness: ${profile.completenessPercent}% | Duplicates: ${profile.duplicateRowCount} | Quality Score: ${profile.qualityScore}/100`
  );
  addParagraph(analysis.executiveSummary);

  // 2. Data Quality Assessment
  addSectionTitle('2. Data Quality Assessment & Preprocessing');
  addParagraph(`Overall Readiness: ${analysis.dataQualityAssessment.overallReadiness}`);
  analysis.dataQualityAssessment.keyIssues.forEach((issue) => addParagraph(`• ${issue}`, 9));

  if (analysis.dataQualityAssessment.preprocessingRecommendations.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Step', 'Target Columns', 'Technique', 'Rationale']],
      body: analysis.dataQualityAssessment.preprocessingRecommendations.map((p) => [
        p.step,
        p.targetColumns,
        p.technique,
        p.rationale,
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [24, 24, 30], textColor: [212, 175, 55] },
      margin: { left: 40, right: 40 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 18;
  }

  // 3. Descriptive Statistics
  addSectionTitle('3. Descriptive Statistics Summary');
  autoTable(doc, {
    startY: y,
    head: [['Column', 'Type', 'Missing %', 'Unique', 'Mean', 'Median', 'Std Dev', 'Min / Max', 'Outliers']],
    body: profile.columns.map((c) => [
      c.name,
      c.inferredType,
      `${c.missingPercent}%`,
      String(c.uniqueCount),
      c.mean !== null ? String(c.mean) : '—',
      c.median !== null ? String(c.median) : '—',
      c.stdDev !== null ? String(c.stdDev) : '—',
      c.min !== null && c.max !== null ? `${c.min} / ${c.max}` : '—',
      String(c.outlierCount),
    ]),
    styles: { fontSize: 7.5, cellPadding: 3 },
    headStyles: { fillColor: [24, 24, 30], textColor: [212, 175, 55] },
    margin: { left: 40, right: 40 },
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 18;

  // 4. Analytical Objectives & Variables
  addSectionTitle('4. Analytical Objectives, Target & Input Variables');
  autoTable(doc, {
    startY: y,
    head: [['Objective', 'Category', 'Feasibility', 'Target (y)', 'Inputs (X)']],
    body: analysis.analyticalObjectives.map((obj) => [
      obj.objective,
      obj.category,
      obj.feasibility,
      obj.targetVariable,
      obj.inputVariables.join(', '),
    ]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [24, 24, 30], textColor: [212, 175, 55] },
    margin: { left: 40, right: 40 },
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 18;

  // 5 & 6. Ranked Machine Learning Algorithms
  addSectionTitle('5. Recommended & Ranked Machine Learning Algorithms (Pre-Training)');
  addParagraph(
    'Note: Algorithm rankings below represent analytical recommendations based on dataset structure and statistical properties. No models have been trained or evaluated for accuracy on this dataset.'
  );
  autoTable(doc, {
    startY: y,
    head: [['Rank', 'Algorithm', 'Family', 'Target / Inputs', 'Selection Reason & Expected Outcome', 'Status']],
    body: analysis.algorithmRecommendations.map((alg) => [
      `#${alg.rank}`,
      alg.algorithmName,
      alg.family,
      `Target: ${alg.targetVariable}\nInputs: ${alg.inputVariables.join(', ')}`,
      `${alg.reasonForSelection}\nOutcome: ${alg.expectedBusinessOutcome}`,
      alg.modelEvaluationStatus,
    ]),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: [24, 24, 30], textColor: [212, 175, 55] },
    margin: { left: 40, right: 40 },
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 18;

  // 7. Statistical Analysis Techniques
  addSectionTitle('6. Recommended Statistical Analysis Techniques');
  autoTable(doc, {
    startY: y,
    head: [['Technique', 'Applicable Columns', 'Relevance Justification']],
    body: analysis.statisticalTechniques.map((s) => [s.techniqueName, s.applicableColumns, s.relevanceReason]),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [24, 24, 30], textColor: [212, 175, 55] },
    margin: { left: 40, right: 40 },
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 18;

  // 8. Business Insights
  addSectionTitle('7. Grounded Business Insights & Hospitality Applications');
  analysis.businessInsights.forEach((b) => {
    addParagraph(`${b.title}: ${b.evidenceFromData} -> Action: ${b.hospitalityRecommendation}`, 9);
  });

  // 9. Limitations & Final Recommendations
  addSectionTitle('8. Limitations & Final AI Recommendations');
  analysis.limitationsAndCaveats.forEach((lim) => addParagraph(`Limitation: ${lim}`, 9));
  analysis.finalAiRecommendations.forEach((rec, i) => addParagraph(`${i + 1}. ${rec}`, 9));

  const safeName = profile.fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`24x7_HIGH_AI_Report_${safeName}.pdf`);
}
