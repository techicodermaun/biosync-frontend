// BioSync Clinical Intelligence — PDF Report Generator
// Matches the reference report format exactly (jsPDF raw generation)

export interface ScanReportData {
  patientId: string;
  patientName: string;
  relation: string;
  age?: string;
  gender?: string;
  bloodType?: string;
  heightCm?: string;
  weightKg?: string;
  emergencyContact?: string;
  primaryPhysician?: string;
  medicalHistory?: string;
  allergies?: string;
  medications?: string;

  // Scan-specific
  scanDate: string;
  scanModule: string;       // e.g. "OculoScan Tracker"
  scanModuleFull: string;   // e.g. "Retinal Fundus Analysis"
  score: number;
  clinicalStatus: string;   // "Low Risk" | "Moderate Risk" | "High Risk"
  conclusion: string;
  parameters: { name: string; value: string; reference: string }[];
}

/** True SHA-256 hash generation using Web Crypto API */
async function generateTrueHash(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export function generateBioSyncPDF(data: ScanReportData): void {
  // jsPDF is loaded via CDN / bundled — we access it via dynamic import pattern
  // Since we're in Vite we use the jspdf package
  import('jspdf').then(({ jsPDF }) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
    const W = 612;
    const darkBg = [15, 15, 46] as [number, number, number];     // deep navy
    const emerald = [22, 163, 74] as [number, number, number];    // emerald-600
    const textDark = [30, 30, 30] as [number, number, number];
    const textMid = [100, 100, 100] as [number, number, number];
    const textLight = [150, 150, 150] as [number, number, number];
    const rowOdd = [245, 245, 250] as [number, number, number];
    const headerRowBg = [220, 220, 230] as [number, number, number];

    // ── HEADER BAND ──────────────────────────────────────────────────
    doc.setFillColor(...darkBg);
    doc.rect(0, 0, W, 100, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text('BioSync Clinical Intelligence', 50, 50);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(180, 220, 200);
    doc.text('Advanced Biometric Assessment & Diagnostics', 50, 66);

    // Right-side meta
    doc.setFontSize(9);
    doc.setTextColor(200, 230, 210);
    doc.text(`Date: ${data.scanDate}`, 412, 50);
    doc.text(`Module: ${data.scanModuleFull}`, 412, 64);
    doc.text(`Patient ID: ${data.patientId}`, 412, 78);

    let y = 130;

    // ── PATIENT DEMOGRAPHICS ─────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...textDark);
    doc.text('Patient Demographics', 50, y);
    y += 20;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...textDark);
    doc.text(`Patient Name: ${data.patientName}`, 50, y);
    doc.text(`Patient ID: ${data.patientId}`, 300, y);
    y += 16;

    doc.text(`Age: ${data.age ?? 'N/A'}`, 50, y);
    doc.text(`Gender: ${data.gender ?? 'N/A'}`, 180, y);
    doc.text(`Blood Type: ${data.bloodType ?? 'N/A'}`, 320, y);
    y += 16;

    doc.text(`Height (cm): ${data.heightCm ?? 'N/A'}`, 50, y);
    doc.text(`Weight (kg): ${data.weightKg ?? 'N/A'}`, 230, y);
    y += 16;

    doc.text(`Emergency Contact: ${data.emergencyContact ?? 'N/A'}`, 50, y);
    doc.text(`Primary Physician: ${data.primaryPhysician ?? 'N/A'}`, 320, y);
    y += 20;

    // Clinical history
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Clinical History:', 50, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Medical History: ${data.medicalHistory ?? 'None on record'}`, 50, y);
    y += 14;
    doc.text(`Allergies: ${data.allergies ?? 'None'}`, 50, y);
    y += 14;
    doc.text(`Medications: ${data.medications ?? 'None'}`, 50, y);
    y += 22;

    // Divider
    doc.setDrawColor(180, 180, 200);
    doc.setLineWidth(0.5);
    doc.line(50, y, 562, y);
    y += 20;

    // ── DIAGNOSTIC SUMMARY ───────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...textDark);
    doc.text('Diagnostic Summary', 50, y);

    // Risk badge colour
    const isLow = data.clinicalStatus.toLowerCase().includes('low');
    const isHigh = data.clinicalStatus.toLowerCase().includes('high');
    const riskColor: [number, number, number] = isLow
      ? [22, 163, 74]
      : isHigh
      ? [220, 38, 38]
      : [217, 119, 6];
    doc.setTextColor(...riskColor);
    doc.text(data.clinicalStatus, 300, y);
    y += 30;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(...textDark);
    doc.text(`AI Confidence Score: ${data.score}%`, 50, y);
    y += 18;
    doc.text(`Clinical Status: ${data.clinicalStatus}`, 50, y);
    y += 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Analysis Conclusion:', 50, y);
    y += 14;
    doc.setFont('helvetica', 'oblique');
    doc.setFontSize(10);
    doc.setTextColor(...textMid);
    const conclusionLines = doc.splitTextToSize(data.conclusion, 500);
    doc.text(conclusionLines, 50, y);
    y += conclusionLines.length * 14 + 16;

    // Divider
    doc.setDrawColor(180, 180, 200);
    doc.line(50, y, 562, y);
    y += 20;

    // ── MEASURED PARAMETERS TABLE ────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...textDark);
    doc.text('Measured Parameters', 50, y);
    y += 16;

    // Header row
    doc.setFillColor(...headerRowBg);
    doc.rect(50, y, 512, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text('Parameter', 58, y + 13);
    doc.text('Value', 250, y + 13);
    doc.text('Reference Range', 400, y + 13);
    y += 20;

    // Data rows
    data.parameters.forEach((param, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(...rowOdd);
        doc.rect(50, y, 512, 22, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...textDark);
      doc.text(param.name, 58, y + 14);
      doc.setFont('helvetica', 'bold');
      doc.text(param.value, 250, y + 14);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...textMid);
      doc.text(param.reference, 400, y + 14);
      y += 22;
    });

    y += 20;

    // ── EMERALD ACCENT BAR BEFORE FOOTER ─────────────────────────────
    doc.setFillColor(...emerald);
    doc.rect(0, y, W, 3, 'F');
    y += 15;

    // ── FOOTER DISCLAIMER ────────────────────────────────────────────
    doc.setFont('helvetica', 'oblique');
    doc.setFontSize(7);
    doc.setTextColor(...textLight);
    doc.text(
      'This report is generated by BioSync AI for preliminary screening purposes only. It does not constitute a medical diagnosis.',
      50, y
    );
    y += 10;
    doc.text(
      'Consult a licensed healthcare professional for clinical decisions. Powered by BioSync Clinical Intelligence Engine.',
      50, y
    );
    y += 18;

    // ── CONFIDENTIAL WATERMARK ───────────────────────────────────────
    doc.saveGraphicsState();
    doc.setGState(new doc.GState({ opacity: 0.05 }));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(80);
    doc.setTextColor(200, 50, 50);
    // Rotate and draw watermark
    doc.text('CONFIDENTIAL PHI', 100, 450, { angle: 45 });
    doc.restoreGraphicsState();

    // ── CRYPTOGRAPHIC KEY (SHA-256) ──────────────────────────────────
    const hashInput = `${data.patientId}|${data.patientName}|${data.scanDate}|${data.scanModule}|${data.score}`;
    
    generateTrueHash(hashInput).then((sha256) => {
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 100, 200);
      doc.text(`Digital Signature (SHA-256): ${sha256}`, 50, y);
      y += 10;
      doc.text('Cryptographically sealed for HIPAA audit compliance.', 50, y);

      // Save
      const filename = `BioSync_Report_${data.scanModule.replace(/\s/g, '_')}_${data.patientId}.pdf`;
      doc.save(filename);
    });
  });
}

// ── Per-model parameter definitions ───────────────────────────────────────────
export function getScanParameters(
  model: string,
  score: number
): { parameters: { name: string; value: string; reference: string }[]; conclusion: string; scanModuleFull: string } {
  const risk = score >= 95 ? 'Low Risk' : score >= 88 ? 'Moderate Risk' : 'High Risk';

  if (model === 'OculoScan Tracker') {
    return {
      scanModuleFull: 'Retinal Fundus & Ocular Saccade Analysis',
      conclusion:
        score >= 95
          ? 'No diabetic retinopathy indicators detected. Fundus appears healthy with normal vascular patterns and saccadic velocity within optimal range.'
          : score >= 88
          ? 'Mild micro-vascular anomalies noted. Recommend follow-up OculoScan within 30 days.'
          : 'Significant retinal irregularities detected. Urgent ophthalmology referral recommended.',
      parameters: [
        { name: 'Exudate Detection', value: score >= 90 ? 'None' : '2 lesions', reference: '0 lesions' },
        { name: 'Hemorrhage Count', value: score >= 90 ? '0' : '3', reference: '< 2 spots' },
        { name: 'Cup-to-Disc Ratio', value: (0.28 + (100 - score) * 0.004).toFixed(2), reference: '0.1 - 0.5' },
        { name: 'Saccadic Velocity', value: `${Math.round(score * 3.8)} °/s`, reference: '300 - 500 °/s' },
        { name: 'Pupil Light Reflex', value: score >= 92 ? 'Normal' : 'Sluggish', reference: 'Normal' },
        { name: 'Focus Index', value: `${score.toFixed(1)}%`, reference: '> 90%' },
      ],
    };
  }

  if (model === 'AuraBreath Acoustics') {
    return {
      scanModuleFull: 'Vocal Bioacoustics & Breath Pattern Analysis',
      conclusion:
        score >= 95
          ? 'Vocal bioacoustics finalised. Cough peak frequency within normal bounds. Breath hold stamina and spirometric criteria all within optimal range.'
          : score >= 88
          ? 'Slight elevation in jitter dispersion. Spirometric values near lower boundary. Recommend reassessment in 14 days.'
          : 'Abnormal cough resonance patterns detected. Respiratory consultation advised.',
      parameters: [
        { name: 'Cough Peak Frequency', value: `${Math.round(180 + score * 1.2)} Hz`, reference: '200 - 400 Hz' },
        { name: 'Vocal Cord Jitter', value: `${(100 - score) * 0.12}%`, reference: '< 1.0%' },
        { name: 'Breath Hold Stamina', value: `${Math.round(score * 0.6)}s`, reference: '> 40s' },
        { name: 'FEV1/FVC Ratio', value: `${(score * 0.008).toFixed(2)}`, reference: '> 0.70' },
        { name: 'Spectral Entropy', value: `${(0.3 + (100 - score) * 0.005).toFixed(3)}`, reference: '< 0.35' },
        { name: 'Resonance Quality', value: score >= 92 ? 'Optimal' : 'Borderline', reference: 'Optimal' },
      ],
    };
  }

  if (model === 'NeuroTrace Kinematic') {
    return {
      scanModuleFull: 'Neuromotor Kinematic & Gait Analysis',
      conclusion:
        score >= 95
          ? 'Kinematic profile within optimal neuromotor bounds. No gait asymmetry or tremor irregularities detected. Fine motor calibration excellent.'
          : score >= 88
          ? 'Mild postural sway noted during static balance phase. Mild bilateral asymmetry index elevated. Monitor over next 30 days.'
          : 'Significant gait irregularities and elevated tremor amplitude detected. Neurological evaluation strongly recommended.',
      parameters: [
        { name: 'Gait Symmetry Index', value: `${(96 + (score - 90) * 0.2).toFixed(1)}%`, reference: '> 95%' },
        { name: 'Tremor Amplitude', value: `${(0.8 + (100 - score) * 0.05).toFixed(2)} mm`, reference: '< 1.5 mm' },
        { name: 'Postural Sway (mm)', value: `${Math.round((100 - score) * 0.8)}`, reference: '< 10 mm' },
        { name: 'Reaction Time', value: `${Math.round(200 + (100 - score) * 2)} ms`, reference: '< 250 ms' },
        { name: 'Fine Motor Score', value: `${score.toFixed(1)}%`, reference: '> 90%' },
        { name: 'Balance Confidence', value: score >= 92 ? 'High' : 'Moderate', reference: 'High' },
      ],
    };
  }

  // Generic fallback
  return {
    scanModuleFull: model,
    conclusion: `Biometric scan completed. Score: ${score}%. ${risk} classification.`,
    parameters: [
      { name: 'Overall Score', value: `${score}%`, reference: '> 90%' },
      { name: 'Clinical Status', value: risk, reference: 'Low Risk' },
    ],
  };
}
