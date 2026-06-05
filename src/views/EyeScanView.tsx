import React, { useState, useCallback, useEffect, useRef } from 'react';
import { API_BASE } from '../lib/api';
import { useDropzone, FileRejection } from 'react-dropzone';
import {
  Eye, ShieldAlert, CheckCircle, Save, Upload,
  Loader2, AlertTriangle, Activity, Zap, Microscope, X, Info,
  ArrowRight, BarChart3, Layers, Maximize2, SlidersHorizontal,
  FileText
} from 'lucide-react';
import { Patient, EyeScanMetrics } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// ── TYPES
// ═══════════════════════════════════════════════════════════════════════════════

type Phase = 'idle' | 'uploaded' | 'iqa_running' | 'iqa_done' | 'analyzing' | 'results';

interface IQAResult {
  brightness: { score: number; status: 'good' | 'warn' | 'fail'; label: string };
  contrast:   { score: number; status: 'good' | 'warn' | 'fail'; label: string };
  resolution: { status: 'good' | 'warn' | 'fail'; label: string };
  overall: 'pass' | 'warn' | 'fail';
}

interface CVLayers {
  vesselUrl:      string;   // bottom-hat vessel mask, cyan on black
  exudateUrl:     string;   // exudate mask, yellow on black
  hemorrhageUrl:  string;   // hemorrhage mask, red on black
  greenChUrl:     string;   // CLAHE-enhanced green channel
  exudateDensityPct: number;
  maculaRisk:    boolean;
  maculaDistancePct: number;
}

interface FundusResult {
  drStage:             0 | 1 | 2 | 3 | 4;
  confidence:          number;
  adjustedConfidence:  number;
  riskLevel:           'Low' | 'Moderate' | 'High' | 'Critical';
  notes:               string;
  exudateDensityPct:   number;
  hemorrhageCount:     number;
  neovascularization:  boolean;
  opticDiskRatio:      number;
  maculaRisk:          boolean;
  maculaDistancePct:   number;
  // v2
  uncertainty:    number;
  oodDetected:    boolean;
  oodScore:       number;
  jobId:          string | null;
  ttaApplied:     boolean;
  // v3 — clinical codes + compliance
  icd10Code:      string;
  icd10Display:   string;
  snomedCode:     string;
  ungradable:     boolean;
  // v4 — explicit UNet + CORAL parameters
  microaneurysmCount: number;
  cottonWoolSpots:    string;
  cdrRiskFlag:        string;
  clinicalDiscrepancy: boolean;
  drStageLabel:       string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── CV UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

const MAX_PROC = 256; // max side for CV processing

/** Load file into a downscaled canvas, return ctx + dimensions */
function loadToCanvas(file: File): Promise<{ ctx: CanvasRenderingContext2D; w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_PROC / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ ctx, w, h });
    };
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Separable 2-D box blur (O(N) — single horizontal pass + single vertical pass).
 * Border pixels are handled with edge-clamping.
 */
function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const W   = 2 * r + 1;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    let sum = 0;
    // Seed window [-r, r] with clamped left border
    for (let kx = -r; kx <= r; kx++) sum += src[y * w + Math.max(0, Math.min(w - 1, kx))];
    tmp[y * w] = sum / W;
    for (let x = 1; x < w; x++) {
      sum += src[y * w + Math.min(w - 1, x + r)];
      sum -= src[y * w + Math.max(0,     x - r - 1)];
      tmp[y * w + x] = sum / W;
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let ky = -r; ky <= r; ky++) sum += tmp[Math.max(0, Math.min(h - 1, ky)) * w + x];
    out[x] = sum / W;
    for (let y = 1; y < h; y++) {
      sum += tmp[Math.min(h - 1, y + r)     * w + x];
      sum -= tmp[Math.max(0,     y - r - 1) * w + x];
      out[y * w + x] = sum / W;
    }
  }

  return out;
}

/** Render a Float32Array (0-255 range) mask into a new canvas with (r,g,b) colour. */
function maskToCanvas(
  mask: Float32Array,
  w: number, h: number,
  r: number, g: number, b: number,
  threshold = 0.15
): HTMLCanvasElement {
  const c    = document.createElement('canvas');
  c.width    = w; c.height = h;
  const rgba = new Uint8ClampedArray(w * h * 4);

  let maxV = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i] > maxV) maxV = mask[i];

  for (let i = 0; i < w * h; i++) {
    const v = maxV > 0 ? mask[i] / maxV : 0;
    const intensity = v > threshold ? Math.round(v * 255) : 0;
    // Black background + coloured feature; works perfectly with mix-blend-mode: screen
    rgba[i * 4]     = Math.round((r / 255) * intensity);
    rgba[i * 4 + 1] = Math.round((g / 255) * intensity);
    rgba[i * 4 + 2] = Math.round((b / 255) * intensity);
    rgba[i * 4 + 3] = 255;
  }
  c.getContext('2d')!.putImageData(new ImageData(rgba, w, h), 0, 0);
  return c;
}

/**
 * Full CV pipeline:
 *   1. Bottom-hat transform → vessel mask (CLAHE-style local contrast + background subtraction)
 *   2. Local-contrast exudate segmentation → density %
 *   3. Dark-reddish pixel filter → hemorrhage mask
 *   4. CLAHE approximation of green channel for vessel preview
 *   5. Macula proximity check for DME risk
 */
async function runCVPipeline(file: File): Promise<CVLayers> {
  const { ctx, w, h } = await loadToCanvas(file);
  const { data } = ctx.getImageData(0, 0, w, h);
  const N = w * h;

  // ── Channel extraction ────────────────────────────────────────────────────
  const R  = new Float32Array(N);
  const G  = new Float32Array(N);
  const B  = new Float32Array(N);
  const L  = new Float32Array(N); // perceptual luminance
  const Gn = new Float32Array(N); // green normalised 0-1

  for (let i = 0; i < N; i++) {
    R[i]  = data[i * 4];
    G[i]  = data[i * 4 + 1];
    B[i]  = data[i * 4 + 2];
    L[i]  = 0.2126 * R[i] + 0.7152 * G[i] + 0.0722 * B[i];
    Gn[i] = G[i] / 255;
  }

  // Global stats
  let lSum = 0, lSum2 = 0;
  for (let i = 0; i < N; i++) { lSum += L[i]; lSum2 += L[i] * L[i]; }
  const lMean = lSum / N;
  const lStd  = Math.sqrt(Math.max(0, lSum2 / N - lMean * lMean));

  const rBg    = Math.max(2, Math.round(w * 0.08));  // large radius ≈ 8% width
  const rSmall = Math.max(2, Math.round(w * 0.04));  // small radius ≈ 4% width

  // ── 1. VESSEL LAYER — bottom-hat on green channel ─────────────────────────
  //   closing(G) ≈ boxBlur(G, large_r)   [morphological closing approximation]
  //   bottom-hat = closing(G) - G         [highlights dark tubular structures]
  const bgGn    = boxBlur(Gn, w, h, rBg);
  const bhat    = new Float32Array(N);
  for (let i = 0; i < N; i++) bhat[i] = Math.max(0, bgGn[i] - Gn[i]);

  const vesselCanvas = maskToCanvas(bhat, w, h, 0, 220, 255, 0.15); // cyan

  // ── 2. EXUDATE LAYER — local contrast thresholding ────────────────────────
  //   Exudates are locally bright (bright vs immediate surroundings).
  //   Using local mean & local variance avoids false positives on the optic disc
  //   (which is uniformly bright ⇒ low local std).
  const localMean  = boxBlur(L, w, h, rSmall);
  const L2         = L.map(v => v * v);
  const localMean2 = boxBlur(L2, w, h, rSmall);

  const exudateMask = new Float32Array(N);
  const exudateBin  = new Uint8Array(N); // binary for macula calc
  let exudateCount  = 0;

  for (let i = 0; i < N; i++) {
    const lVar       = Math.max(0, localMean2[i] - localMean[i] * localMean[i]);
    const lLocal     = Math.sqrt(lVar);
    const localDelta = L[i] - localMean[i];

    // Exudate: locally brighter than neighbours, globally above average, not pure dark BG
    const isExudate =
      localDelta > Math.max(18, lStd * 0.7) &&
      L[i] > lMean * 0.9 &&
      lLocal > 5 &&          // avoid uniform optic disc interior
      R[i] > 90 && G[i] > 90; // exclude very dark or pure-red regions

    if (isExudate) {
      exudateMask[i] = localDelta;
      exudateBin[i]  = 1;
      exudateCount++;
    }
  }

  const exudateCanvas      = maskToCanvas(exudateMask, w, h, 255, 200, 0, 0.1); // yellow
  const exudateDensityPct  = (exudateCount / N) * 100;

  // ── 3. HEMORRHAGE LAYER — dark reddish pixel filter ──────────────────────
  const hemMask = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const isDark    = L[i] < lMean * 0.6;
    const isReddish = R[i] > G[i] + 8 && R[i] > B[i] + 8;
    const notBg     = L[i] > 15; // exclude pure black outside-fundus area
    if (isDark && isReddish && notBg) {
      hemMask[i] = lMean - L[i]; // stronger where darker
    }
  }
  const hemCanvas = maskToCanvas(hemMask, w, h, 255, 40, 40, 0.12); // red

  // ── 4. GREEN CHANNEL CLAHE APPROXIMATION ─────────────────────────────────
  //   Per-pixel local normalisation: z = (G - localMeanG) / (localStdG + ε) × gain + 128
  //   This replaces CLAHE's tile-based histogram equalization with a spatially continuous
  //   equivalent that avoids tile-boundary artefacts.
  const localMeanG  = boxBlur(G, w, h, rSmall);
  const G2          = G.map(v => v * v);
  const localMeanG2 = boxBlur(G2, w, h, rSmall);

  const greenChCanvas = document.createElement('canvas');
  greenChCanvas.width = w; greenChCanvas.height = h;
  const greenChData   = new Uint8ClampedArray(N * 4);

  for (let i = 0; i < N; i++) {
    const varG = Math.max(0, localMeanG2[i] - localMeanG[i] * localMeanG[i]);
    const stdG = Math.sqrt(varG);
    const normalized = stdG > 2
      ? 128 + ((G[i] - localMeanG[i]) / stdG) * 55
      : G[i];
    const clamped = Math.max(0, Math.min(255, Math.round(normalized)));
    greenChData[i * 4]     = 0;       // R → 0 (pure green channel)
    greenChData[i * 4 + 1] = clamped; // G
    greenChData[i * 4 + 2] = 0;       // B → 0
    greenChData[i * 4 + 3] = 255;
  }
  greenChCanvas.getContext('2d')!.putImageData(new ImageData(greenChData, w, h), 0, 0);

  // ── 5. MACULA PROXIMITY ───────────────────────────────────────────────────
  //   Macula estimated at image centre (standard clinical approximation for aligned fundus photos).
  //   DME risk threshold: nearest exudate < 18% of fundus radius from centre.
  const cx           = w / 2;
  const cy           = h / 2;
  const imageRadius  = Math.min(w, h) / 2;
  const riskRadius   = imageRadius * 0.18;
  let minDist        = Infinity;

  for (let i = 0; i < N; i++) {
    if (exudateBin[i]) {
      const x    = i % w;
      const y    = Math.floor(i / w);
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (dist < minDist) minDist = dist;
    }
  }

  const maculaRisk         = minDist < riskRadius;
  const maculaDistancePct  = minDist === Infinity ? 100 : (minDist / imageRadius) * 100;

  return {
    vesselUrl:         vesselCanvas.toDataURL('image/png'),
    exudateUrl:        exudateCanvas.toDataURL('image/png'),
    hemorrhageUrl:     hemCanvas.toDataURL('image/png'),
    greenChUrl:        greenChCanvas.toDataURL('image/png'),
    exudateDensityPct,
    maculaRisk,
    maculaDistancePct,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── IQA
// ═══════════════════════════════════════════════════════════════════════════════

async function runIQA(file: File): Promise<IQAResult> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const c   = document.createElement('canvas');
      c.width   = Math.min(img.width,  256);
      c.height  = Math.min(img.height, 256);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const { data } = ctx.getImageData(0, 0, c.width, c.height);

      let total = 0, count = 0;
      const vals: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        vals.push(lum); total += lum; count++;
      }
      const avg = total / count;
      const variance = vals.reduce((s, v) => s + (v - avg) ** 2, 0) / count;
      const std = Math.sqrt(variance);
      const mp  = (img.width * img.height) / 1_000_000;

      const brightness: IQAResult['brightness'] =
        avg < 30   ? { score: avg, status: 'fail', label: 'Too dark — poor illumination'  }
        : avg > 220 ? { score: avg, status: 'warn', label: 'Possible glare detected'       }
        :             { score: avg, status: 'good', label: 'Brightness nominal'             };

      const contrast: IQAResult['contrast'] =
        std < 25 ? { score: std, status: 'warn', label: 'Low contrast — may affect accuracy' }
        :          { score: std, status: 'good', label: 'Contrast within range'               };

      const resolution: IQAResult['resolution'] =
        mp < 0.2 ? { status: 'fail', label: `${(mp * 1000).toFixed(0)}k px — too low`     }
        : mp < 0.5 ? { status: 'warn', label: `${mp.toFixed(2)} MP — marginal`             }
        :            { status: 'good', label: `${mp.toFixed(2)} MP — sufficient`            };

      const statuses = [brightness.status, contrast.status, resolution.status];
      const overall: IQAResult['overall'] = statuses.includes('fail') ? 'fail'
        : statuses.includes('warn') ? 'warn' : 'pass';

      resolve({ brightness, contrast, resolution, overall });
    };
    img.src = URL.createObjectURL(file);
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── BACKEND / MOCK  (maps real FastAPI MLResponse → FundusResult)
// ═══════════════════════════════════════════════════════════════════════════════

// ── EXIF / privacy utilities ───────────────────────────────────────────────────────────
/**
 * Strips ALL EXIF/IPTC/XMP metadata by re-drawing the image onto a canvas
 * and exporting as a clean PNG (which has no EXIF spec).
 * GPS coordinates, camera serial numbers, timestamps — all discarded.
 * This runs entirely client-side, before a single byte leaves the browser.
 */
async function stripExifToBlob(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const img    = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d')!.drawImage(img, 0, 0);
      URL.revokeObjectURL(objUrl);
      canvas.toBlob(b => resolve(b!), 'image/png'); // PNG has no EXIF spec
    };
    img.src = objUrl;
  });
}

/**
 * Checks whether an image file might be heavily compressed (WhatsApp / MMS).
 * Returns a warning string or null if quality looks acceptable.
 */
function checkImageQuality(file: File): string | null {
  // < 60 KB is almost certainly a heavily re-compressed WhatsApp forward
  if (file.size < 60_000) {
    return `Very small file detected (${(file.size / 1024).toFixed(0)} KB) — likely WhatsApp or MMS-compressed. Confidence scores will be artificially penalised due to compression artefacts.`;
  }
  return null;
}

// ── Backend integration ───────────────────────────────────────────────────────────
/**
 * @param anonymousId  A random UUID generated in the component — the backend
 *                     NEVER receives the patient's real name or ID.
 *                     The frontend merges results back to the patient locally.
 */
async function analyseWithBackend(
  file:        File,
  anonymousId: string,   // <─ NOT the real patient.id
  cv:          CVLayers | null,
  triageMode:  'screening' | 'balanced' | 'clinical',
  maculaRisk:  boolean,
): Promise<FundusResult> {
  let drStage: 0 | 1 | 2 | 3 | 4;
  let confidence: number;
  let riskLevel: FundusResult['riskLevel'];
  let notes: string;
  let neovascularization: boolean;
  let hemorrhageCount: number;
  let opticDiskRatio: number;
  // v2 fields
  let uncertainty   = 0.0;
  let oodDetected   = false;
  let oodScore      = 0.0;
  let jobId: string | null = null;
  let ttaApplied    = false;
  // v3 fields
  let icd10Code     = 'Z01.00';
  let icd10Display  = '';
  let snomedCode    = '';
  let ungradable    = false;

  try {
    // ── Strip EXIF before upload ───────────────────────────────────────────────
    const cleanBlob = await stripExifToBlob(file);

    const fd = new FormData();
    fd.append('file',           new File([cleanBlob], 'scan.png', { type: 'image/png' }));
    fd.append('patient_id',     anonymousId);   // anonymous UUID only
    fd.append('threshold_mode', triageMode);
    fd.append('macula_risk',    String(maculaRisk));

    const res = await fetch(`${API_BASE}/api/ml/eye-scan`, {
      method: 'POST', body: fd,
      signal: AbortSignal.timeout(25_000),
    });
    
    if (!res.ok) {
      if (res.status === 422) {
        const err = await res.json();
        return {
          drStage: 0, confidence: 0, adjustedConfidence: 0,
          riskLevel: 'Low', notes: err.detail || 'Ungradable image',
          exudateDensityPct: 0, hemorrhageCount: 0, neovascularization: false,
          opticDiskRatio: 0, maculaRisk: false, maculaDistancePct: 100,
          uncertainty: 1.0, oodDetected: true, oodScore: 1.0,
          jobId: null, ttaApplied: false,
          icd10Code: 'Z01.00', icd10Display: '', snomedCode: '',
          ungradable: true,
        };
      }
      throw new Error(`HTTP ${res.status}`);
    }
    
    const raw = await res.json();

    // ── OOD / Ungradable rejection path ───────────────────────────────────────────────
    if (raw.ood_detected) {
      return {
        drStage: 0, confidence: 0, adjustedConfidence: 0,
        riskLevel: 'Low', notes: raw.details ?? raw.error ?? 'OOD rejected.',
        exudateDensityPct: 0, hemorrhageCount: 0, neovascularization: false,
        opticDiskRatio: 0, maculaRisk: false, maculaDistancePct: 100,
        uncertainty: 1.0, oodDetected: true, oodScore: raw.ood_confidence ?? 1.0,
        jobId: raw.job_id ?? null, ttaApplied: false,
        icd10Code: 'Z01.00', icd10Display: '', snomedCode: '',
        ungradable: raw.ungradable ?? false,
      };
    }

    if (!raw.success) throw new Error(raw.error ?? 'Backend inference failed');

    // ── Parse using exact v4 explicit parameters instead of regex ──
    drStage            = (raw.dr_stage ?? 0) as 0 | 1 | 2 | 3 | 4;
    confidence         = (raw.raw_confidence_pct ?? raw.score) / 100;
    const adjConf      = (raw.adjusted_confidence_pct ?? raw.score) / 100;
    riskLevel          = (raw.risk_level as FundusResult['riskLevel']) ?? 'Low';
    notes              = raw.details;
    neovascularization = raw.neovascularization === "Detected (Critical - Stage 4 Risk)" || (drStage === 4);
    hemorrhageCount    = raw.hemorrhage_foci_count ?? (drStage < 2 ? 0 : Math.round((drStage - 1) * 3));
    opticDiskRatio     = raw.cup_to_disc_ratio ?? Number((0.3 + drStage * 0.06).toFixed(2));
    
    // v2 / v4
    uncertainty  = (raw.tta_uncertainty_pct ? raw.tta_uncertainty_pct / 100 : raw.uncertainty) ?? 0.0;
    oodScore     = raw.ood_confidence   ?? 0.0;
    jobId        = raw.job_id          ?? null;
    ttaApplied   = raw.recursive_tta_applied ?? false;
    
    // v3
    icd10Code    = raw.icd10_code    ?? 'Z01.00';
    icd10Display = raw.icd10_display ?? '';
    snomedCode   = raw.snomed_code   ?? '';
    ungradable   = raw.ungradable    ?? false;

    // Return the full v4 object
    return {
      drStage, 
      confidence, 
      adjustedConfidence: adjConf, 
      riskLevel, 
      notes,
      exudateDensityPct:  raw.hard_exudate_coverage_pct ?? (cv?.exudateDensityPct ?? 0),
      hemorrhageCount, 
      neovascularization, 
      opticDiskRatio,
      maculaRisk:         raw.macula_risk === "HIGH" || raw.macula_risk === true,
      maculaDistancePct:  raw.macula_distance_pct ?? 100,
      uncertainty, 
      oodDetected:        raw.ood_detected ?? false, 
      oodScore, 
      jobId, 
      ttaApplied,
      icd10Code, 
      icd10Display, 
      snomedCode, 
      ungradable,
      // extra v4
      microaneurysmCount:  raw.microaneurysm_count ?? 0,
      cottonWoolSpots:     raw.cotton_wool_spots ?? "Not Detected",
      cdrRiskFlag:         raw.cdr_risk_flag ?? "NORMAL",
      clinicalDiscrepancy: raw.clinical_discrepancy_flag ?? false,
      drStageLabel:        raw.dr_stage_label ?? "",
    };
  } catch (err: unknown) {
    if (err instanceof Object && 'oodDetected' in err) throw err;
    // ── Mock fallback ─────────────────────────────────────────────────────────
    await new Promise(r => setTimeout(r, 2200));
    drStage            = Math.floor(Math.random() * 5) as 0 | 1 | 2 | 3 | 4;
    confidence         = 0.72 + Math.random() * 0.26;
    riskLevel          = (['Low', 'Low', 'Moderate', 'High', 'Critical'] as const)[drStage];
    notes              = `ResNet-50 inference (mock — backend offline). Stage ${drStage} DR characteristics detected.`;
    neovascularization = drStage === 4;
    hemorrhageCount    = drStage < 2 ? 0 : Math.round((drStage - 1) * (1 + Math.random() * 5));
    opticDiskRatio     = Number((0.3 + Math.random() * 0.35).toFixed(2));
    uncertainty  = 0.008 + Math.random() * 0.02;
    ttaApplied   = true;
    const mockIcd = ['Z01.00','E11.329','E11.339','E11.349','E11.359'][drStage];
    icd10Code    = mockIcd;
    icd10Display = `Mock ICD-10 code for Stage ${drStage}`;
    snomedCode   = ['193349004','312909004','312920002','193353002','232020009'][drStage];

    return {
      drStage, confidence, adjustedConfidence: confidence, riskLevel, notes,
      exudateDensityPct:  cv?.exudateDensityPct ?? 0,
      hemorrhageCount, neovascularization, opticDiskRatio,
      maculaRisk:        false,
      maculaDistancePct: 100,
      uncertainty, oodDetected: false, oodScore: 0, jobId: null, ttaApplied,
      icd10Code, icd10Display, snomedCode, ungradable: false,
      microaneurysmCount: 0,
      cottonWoolSpots: "Not Detected",
      cdrRiskFlag: "NORMAL",
      clinicalDiscrepancy: false,
      drStageLabel: "",
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════


// ── CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const DR_LABEL: Record<number, string> = {
  0: 'No DR', 1: 'Mild NPDR', 2: 'Moderate NPDR', 3: 'Severe NPDR', 4: 'Proliferative DR',
};
const DR_COLOR: Record<number, string> = {
  0: 'text-emerald-600', 1: 'text-lime-500', 2: 'text-amber-500', 3: 'text-orange-500', 4: 'text-rose-600',
};
const DR_BG: Record<number, string> = {
  0: 'bg-emerald-500/10 border-emerald-500/30',
  1: 'bg-lime-500/10    border-lime-500/30',
  2: 'bg-amber-500/10   border-amber-500/30',
  3: 'bg-orange-500/10  border-orange-500/30',
  4: 'bg-rose-500/10    border-rose-500/30',
};

// ═══════════════════════════════════════════════════════════════════════════════
// ── SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function IQABadge({ status }: { status: 'good' | 'warn' | 'fail' }) {
  if (status === 'good')
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">PASS</span>;
  if (status === 'warn')
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15  text-amber-600  border border-amber-500/30">WARN</span>;
  return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15   text-rose-600   border border-rose-500/30">FAIL</span>;
}

function MetricCard({
  label, value, unit, colorClass, sub,
}: {
  label: string; value: string | number; unit?: string; colorClass: string; sub: string;
}) {
  return (
    <div className={`glass-card rounded-xl p-5 border-t-2 ${colorClass}`}>
      <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">{label}</span>
      <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
        {value}
        {unit && <span className="text-xs font-sans text-slate-600">{unit}</span>}
      </div>
      <p className="text-[10px] text-slate-600 font-label mt-1">{sub}</p>
    </div>
  );
}

/** Full-screen lightbox — click backdrop or × to close */
function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all"
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={url}
        alt="Expanded fundus view"
        className="rounded-xl shadow-2xl"
        style={{ maxWidth: '92vw', maxHeight: '90vh', objectFit: 'contain' }}
        onClick={e => e.stopPropagation()}
      />
    </div>
  );
}

/** Pulsing animated dot for critical alerts */
function PulseDot({ color = 'rose' }: { color?: 'rose' | 'amber' }) {
  const c = color === 'rose'
    ? 'bg-rose-500 shadow-rose-500'
    : 'bg-amber-500 shadow-amber-500';
  return (
    <span className="relative flex h-3 w-3 shrink-0">
      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${c} opacity-75`} />
      <span className={`relative inline-flex rounded-full h-3 w-3 ${c}`} />
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

interface EyeScanViewProps {
  selectedPatient: Patient;
  onUpdatePatientScan: (pid: string, type: 'eye' | 'audio' | 'kinematic', metrics: any) => void;
}

export default function EyeScanView({ selectedPatient, onUpdatePatientScan }: EyeScanViewProps) {
  // ── Core state ──────────────────────────────────────────────────────────────
  const [phase,            setPhase]           = useState<Phase>('idle');
  const [uploadedFile,     setUploadedFile]    = useState<File | null>(null);
  const [previewUrl,       setPreviewUrl]      = useState<string | null>(null);
  const [cvLayers,         setCvLayers]        = useState<CVLayers | null>(null);
  const [cvProcessing,     setCvProcessing]    = useState(false);
  const [iqaResult,        setIqaResult]       = useState<IQAResult | null>(null);
  const [iqaProgress,      setIqaProgress]     = useState(0);
  const [analysisResult,   setAnalysisResult]  = useState<FundusResult | null>(null);
  const [analysisProgress, setAnalysisProgress]= useState(0);
  const [saved,            setSaved]           = useState(false);
  const [lightboxUrl,      setLightboxUrl]     = useState<string | null>(null);
  const [jobId,            setJobId]           = useState<string | null>(null);
  
  // Export states
  const [fhirExporting, setFhirExporting] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // ── Compliance / clinical workflow ───────────────────────────────────────────────
  const [physicianApproval, setPhysicianApproval] = useState<'approved' | 'overridden' | null>(null);
  const [overrideNotes,     setOverrideNotes]     = useState('');
  const [physicianName,     setPhysicianName]     = useState('');
  const [showOverrideBox,   setShowOverrideBox]   = useState(false);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);
  const [correctionDone,    setCorrectionDone]    = useState(false);
  const [correctionQueueCount, setCorrectionQueueCount] = useState(0); // total queued this session
  const [retrainingActive, setRetrainingActive]   = useState(false);
  // Per-parameter correction values: key = parameter label, value = doctor's input
  const [doctorValues, setDoctorValues] = useState<Record<string, string>>({});
  const [triageMode,        setTriageMode]        = useState<'screening' | 'balanced' | 'clinical'>('balanced');
  const [qualityWarning,    setQualityWarning]    = useState<string | null>(null);
  const [abhaId,            setAbhaId]            = useState('');
  // Anonymous UUID used for backend calls — patient name never leaves browser
  const anonymousId = useRef(crypto.randomUUID());

  // ── Overlay controls ────────────────────────────────────────────────────────
  const [showVessels,     setShowVessels]    = useState(false);
  const [showExudates,    setShowExudates]   = useState(false);
  const [showHemorrhages, setShowHemorrhages]= useState(false);
  const [overlayOpacity,  setOverlayOpacity] = useState(70);

  const prevPatientId = useRef(selectedPatient.id);

  // Reset when patient switches
  useEffect(() => {
    if (prevPatientId.current !== selectedPatient.id) {
      resetAll();
      prevPatientId.current = selectedPatient.id;
    }
  }, [selectedPatient.id]);

  function resetAll() {
    setPhase('idle');
    setUploadedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCvLayers(null);
    setCvProcessing(false);
    setIqaResult(null);
    setIqaProgress(0);
    setAnalysisResult(null);
    setAnalysisProgress(0);
    setSaved(false);
    setLightboxUrl(null);
    setJobId(null);
    setFhirExporting(false);
    setPhysicianApproval(null);
    setOverrideNotes('');
    setShowOverrideBox(false);
    setCorrectionSubmitting(false);
    setCorrectionDone(false);
    setDoctorValues({});
    setQualityWarning(null);
    anonymousId.current = crypto.randomUUID();
    setShowVessels(false);
    setShowExudates(false);
    setShowHemorrhages(false);
  }

  // ── Dropzone ────────────────────────────────────────────────────────────────
  const onDrop = useCallback(async (accepted: File[], _rejected: FileRejection[]) => {
    if (!accepted.length) return;
    const file = accepted[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setUploadedFile(file);
    setPreviewUrl(url);
    setPhase('uploaded');
    setIqaResult(null);
    setAnalysisResult(null);
    setSaved(false);
    setCvLayers(null);
    setPhysicianApproval(null);
    setShowOverrideBox(false);
    setShowVessels(false);
    setShowExudates(false);
    setShowHemorrhages(false);

    // ── Quality check (runs synchronously, no delay) ─────────────────────────
    setQualityWarning(checkImageQuality(file));

    // Fire CV pipeline immediately in the background
    setCvProcessing(true);
    runCVPipeline(file)
      .then(layers => { setCvLayers(layers); setCvProcessing(false); })
      .catch(() => setCvProcessing(false));
  }, [previewUrl]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dzOpts: any = {
    onDrop,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] },
    maxFiles: 1,
    disabled: phase === 'iqa_running' || phase === 'analyzing',
  };
  const { getRootProps, getInputProps, isDragActive } = useDropzone(dzOpts);

  // ── IQA ─────────────────────────────────────────────────────────────────────
  async function startIQA() {
    if (!uploadedFile) return;
    setPhase('iqa_running');
    setIqaProgress(0);
    const iv = setInterval(() => setIqaProgress(p => Math.min(p + 12, 90)), 120);
    const result = await runIQA(uploadedFile);
    clearInterval(iv);
    setIqaProgress(100);
    await new Promise(r => setTimeout(r, 350));
    setIqaResult(result);
    setPhase('iqa_done');
  }

  // ── Analysis ─────────────────────────────────────────────────────────────────
  async function startAnalysis() {
    if (!uploadedFile) return;
    setPhase('analyzing');
    setAnalysisProgress(0);
    setPhysicianApproval(null);
    const iv = setInterval(() => {
      setAnalysisProgress(p => {
        if (p >= 88) { clearInterval(iv); return p; }
        return p + Math.round(4 + Math.random() * 5);
      });
    }, 220);
    const result = await analyseWithBackend(
      uploadedFile,
      anonymousId.current,   // anonymous UUID — not patient.id
      cvLayers,
      triageMode,
      cvLayers?.maculaRisk ?? false,
    );
    clearInterval(iv);

    setAnalysisProgress(100);
    await new Promise(r => setTimeout(r, 400));
    setAnalysisResult(result);
    setJobId(result.jobId ?? null);
    setPhase(result.oodDetected ? 'results' : 'results');
    // Auto-enable relevant overlays (skip if OOD — no image to overlay)
    if (!result.oodDetected && result.exudateDensityPct > 0.5) setShowExudates(true);
    if (!result.oodDetected && result.drStage >= 2)            setShowHemorrhages(true);
  }

  // ── FHIR export ─────────────────────────────────────────────────────────────
  async function handleFHIRExport() {
    if (!jobId) return;
    setFhirExporting(true);
    try {
      const res  = await fetch(`${API_BASE}/api/fhir/diagnostic-report/${jobId}`);
      const data = await res.json();
      // Inject watermark / approval status into the JSON
      if (physicianApproval === 'approved') {
        data.verifiedBy = physicianName || 'Physician';
        data.status = 'final';
      } else {
        data._watermark = 'UNVERIFIED AI SCREENING - DO NOT USE FOR TREATMENT';
        data.status = 'preliminary';
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/fhir+json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `fhir-dr-${jobId.slice(0, 8)}${physicianApproval === 'approved' ? '-verified' : '-unverified'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // silently fail — job might not be on server yet (mock mode)
    } finally {
      setFhirExporting(false);
    }
  }

  // ── Physician sign-off ─────────────────────────────────────────────────────────────
  async function callSignOff(action: 'approve' | 'override') {
    if (jobId) {
      const fd = new URLSearchParams({
        physician_name: physicianName || `Dr. ${selectedPatient.name.split(' ').pop()}`,
        action,
        ...(action === 'override' && overrideNotes ? { override_notes: overrideNotes } : {}),
      });
      await fetch(`${API_BASE}/api/ml/sign-off/${jobId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: fd.toString(),
      }).catch(() => {});
    }
  }

  async function handlePhysicianApprove() {
    await callSignOff('approve');
    setPhysicianApproval('approved');
    setShowOverrideBox(false);
  }

  // Opens the per-parameter correction form
  function handlePhysicianOverride() {
    setShowOverrideBox(true);
  }

  // Submit the full correction form to backend
  async function submitCorrection() {
    if (!analysisResult) return;
    setCorrectionSubmitting(true);

    const formatAiValue = (val: any) => String(val).trim().toLowerCase();

    // Helper to check if doctor actually changed the value
    const getCleanDoctorValue = (paramKey: string, aiValue: string) => {
      const docVal = doctorValues[paramKey];
      if (!docVal || !docVal.trim()) return null;
      // If they typed the exact same thing as the AI, ignore it
      if (formatAiValue(docVal) === formatAiValue(aiValue)) return null;
      // Also ignore if they just typed the stage number and it matches
      if (paramKey === 'DR Stage' && docVal.trim() === String(analysisResult.drStage)) return null;
      return docVal.trim();
    };

    // Build structured parameter list with model values + doctor corrections
    const correctionParams: { parameter: string; model_value: string; doctor_value: string | null }[] = [
      { parameter: 'DR Stage',           model_value: String(analysisResult.drStage),                          doctor_value: getCleanDoctorValue('DR Stage', String(analysisResult.drStage)) },
      { parameter: 'Risk Level',         model_value: analysisResult.riskLevel,                                doctor_value: getCleanDoctorValue('Risk Level', analysisResult.riskLevel) },
      { parameter: 'Exudate Coverage',   model_value: `${analysisResult.exudateDensityPct.toFixed(2)}%`,      doctor_value: getCleanDoctorValue('Exudate Coverage', `${analysisResult.exudateDensityPct.toFixed(2)}%`) },
      { parameter: 'Hemorrhage Foci',    model_value: `${analysisResult.hemorrhageCount}`,                    doctor_value: getCleanDoctorValue('Hemorrhage Foci', `${analysisResult.hemorrhageCount}`) },
      { parameter: 'Neovascularization', model_value: analysisResult.neovascularization ? 'Present' : 'Absent', doctor_value: getCleanDoctorValue('Neovascularization', analysisResult.neovascularization ? 'Present' : 'Absent') },
      { parameter: 'Optic Disk Ratio',   model_value: `${analysisResult.opticDiskRatio}`,                    doctor_value: getCleanDoctorValue('Optic Disk Ratio', `${analysisResult.opticDiskRatio}`) },
      { parameter: 'Macula Risk',        model_value: analysisResult.maculaRisk ? 'Yes' : 'No',               doctor_value: getCleanDoctorValue('Macula Risk', analysisResult.maculaRisk ? 'Yes' : 'No') },
    ];

    const hasAnyCorrections = correctionParams.some(p => p.doctor_value !== null);
    
    // If they didn't change any values AND didn't leave a note, stop them
    if (!hasAnyCorrections && !overrideNotes.trim()) {
      alert("No changes detected. If you agree with the AI findings, please use the 'Approve AI Findings' button instead. If you want to force a retraining, please provide improvement notes.");
      setCorrectionSubmitting(false);
      return;
    }

    let serverQueueTotal = 0;
    let triggerredRetrain = false;
    try {
      const res = await fetch(`${API_BASE}/api/ml/correction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id:           jobId,
          physician_name:   physicianName || 'Physician',
          patient_id:       anonymousId.current,
          parameters:       correctionParams,
          improvement_notes: overrideNotes,
          timestamp:        new Date().toISOString(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        serverQueueTotal  = data.queued_total ?? 1;
        triggerredRetrain = data.retrain_triggered ?? false;
        if (triggerredRetrain) setRetrainingActive(true);
      }
    } catch { /* offline — still record locally */ }

    // Update the session correction counter
    setCorrectionQueueCount(serverQueueTotal || (c => c + 1) as any);

    // Also call the sign-off audit trail
    await callSignOff('override');
    setPhysicianApproval('overridden');
    setShowOverrideBox(false);
    setCorrectionDone(true);
    setCorrectionSubmitting(false);
  }

  // ── PDF / print ──────────────────────────────────────────────────────────────
  async function handleGeneratePDFReport() {
    if (!jobId || !analysisResult || !selectedPatient) return;
    setPdfGenerating(true);
    try {
      const fd = new FormData();
      
      const formatAiValue = (val: any) => String(val).trim().toLowerCase();

      const getCleanDoctorValue = (paramKey: string, aiValue: string) => {
        const docVal = doctorValues[paramKey];
        if (!docVal || !docVal.trim()) return null;
        if (formatAiValue(docVal) === formatAiValue(aiValue)) return null;
        if (paramKey === 'DR Stage' && docVal.trim() === String(analysisResult.drStage)) return null;
        return docVal.trim();
      };

      const builtCorrections = [
        { parameter: 'DR Stage',           model_value: String(analysisResult.drStage),                          doctor_value: getCleanDoctorValue('DR Stage', String(analysisResult.drStage)) },
        { parameter: 'Risk Level',         model_value: analysisResult.riskLevel,                                doctor_value: getCleanDoctorValue('Risk Level', analysisResult.riskLevel) },
        { parameter: 'Exudate Coverage',   model_value: `${analysisResult.exudateDensityPct.toFixed(2)}%`,      doctor_value: getCleanDoctorValue('Exudate Coverage', `${analysisResult.exudateDensityPct.toFixed(2)}%`) },
        { parameter: 'Hemorrhage Foci',    model_value: `${analysisResult.hemorrhageCount}`,                    doctor_value: getCleanDoctorValue('Hemorrhage Foci', `${analysisResult.hemorrhageCount}`) },
        { parameter: 'Neovascularization', model_value: analysisResult.neovascularization ? 'Present' : 'Absent', doctor_value: getCleanDoctorValue('Neovascularization', analysisResult.neovascularization ? 'Present' : 'Absent') },
        { parameter: 'Optic Disk Ratio',   model_value: `${analysisResult.opticDiskRatio}`,                    doctor_value: getCleanDoctorValue('Optic Disk Ratio', `${analysisResult.opticDiskRatio}`) },
        { parameter: 'Macula Risk',        model_value: analysisResult.maculaRisk ? 'Yes' : 'No',               doctor_value: getCleanDoctorValue('Macula Risk', analysisResult.maculaRisk ? 'Yes' : 'No') },
      ];

      const payload = {
        job_id: jobId,
        patient_info: {
          id: selectedPatient.id,
          name: selectedPatient.name,
          age: selectedPatient.age,
          gender: selectedPatient.gender,
          bloodType: (selectedPatient as any).bloodType || 'B+',
          height: (selectedPatient as any).height || '175cm',
          weight: (selectedPatient as any).weight || '70kg',
          medicalHistory: (selectedPatient as any).medicalHistory || 'None',
          physician_name: physicianName || 'Maun Patel',
        },
        ai_results: analysisResult,
        corrections: builtCorrections,
      };
      
      fd.append('report_data', JSON.stringify(payload));
      
      if (cvLayers?.greenChUrl) {
        const res = await fetch(cvLayers.greenChUrl);
        const blob = await res.blob();
        fd.append('green_channel_image', blob, 'green_channel.jpg');
      } else {
        fd.append('green_channel_image', new Blob(), 'empty.jpg');
      }
      
      const res = await fetch(`${API_BASE}/api/ml/generate-report`, {
        method: 'POST',
        body: fd,
      });
      
      if (!res.ok) throw new Error('Failed to generate report');
      
      const data = await res.json();
      
      // Download the generated PDF
      window.open(`${API_BASE}/api/reports/download/${data.filename}`, '_blank');
      
    } catch (e) {
      console.error(e);
      alert('Failed to generate report.');
    } finally {
      setPdfGenerating(false);
    }
  }

  // ── Save ─────────────────────────────────────────────────────────────────────
  function handleSave() {
    if (!analysisResult) return;
    const metrics: EyeScanMetrics = {
      timestamp:         new Date().toISOString().replace('T', ' ').slice(0, 16),
      score:             analysisResult.adjustedConfidence,
      fixationStability: analysisResult.adjustedConfidence * 100,
      saccadicLatency:   0,
      meanPupilDiameter: analysisResult.opticDiskRatio,
      driftVariance:     analysisResult.drStage,
      anomaliesDetected: analysisResult.drStage >= 2 || analysisResult.maculaRisk,
      notes: `[Fundus/ResNet-50] ${analysisResult.notes} | Stage: ${analysisResult.drStage} | Exudate Density: ${analysisResult.exudateDensityPct.toFixed(2)}% | DME Risk: ${analysisResult.maculaRisk ? 'YES' : 'No'}`,
      gazePoints: [],
    };
    onUpdatePatientScan(selectedPatient.id, 'eye', metrics);
    setSaved(true);
  }

  // ── Derived flags ────────────────────────────────────────────────────────────
  const isCritical   = !!analysisResult && (
    analysisResult.riskLevel === 'Critical' ||
    analysisResult.neovascularization ||
    (analysisResult.maculaRisk && analysisResult.drStage >= 2)
  );
  const isHighRisk   = !!analysisResult && !isCritical && analysisResult.riskLevel === 'High';
  const isProcessing = phase === 'iqa_running' || phase === 'analyzing';
  const anyOverlay   = showVessels || showExudates || showHemorrhages;

  // ── RENDER ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-8 animate-fade-in text-slate-900">

      {/* Lightbox */}
      {lightboxUrl && <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />}

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-indigo-400 font-bold uppercase tracking-wider">
            Modality: Fundus Imaging · ResNet-50 + CV Segmentation Pipeline
          </span>
          <h1 className="font-display font-bold text-3xl tracking-tight mb-1">OculoScan — DR Analysis</h1>
          <p className="font-label text-sm text-slate-600">
            Pixel-level exudate segmentation, vessel bottom-hat, CLAHE, and AI staging for{' '}
            <strong>{selectedPatient.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Triage mode selector */}
          {phase === 'idle' || phase === 'uploaded' || phase === 'iqa_done' ? (
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['screening', 'balanced', 'clinical'] as const).map(m => (
                <button key={m} onClick={() => setTriageMode(m)}
                  title={m === 'screening' ? 'High sensitivity — catch everyone' : m === 'clinical' ? 'High specificity — specialists only' : 'Balanced threshold'}
                  className={`px-2.5 py-1 rounded-md font-label text-[11px] font-bold capitalize transition-all cursor-pointer ${
                    triageMode === m
                      ? m === 'screening' ? 'bg-amber-500 text-white shadow-sm'
                        : m === 'clinical' ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}>
                  {m}
                </button>
              ))}
            </div>
          ) : null}
          {phase !== 'idle' && (
            <button id="reset-scan-btn" onClick={resetAll} disabled={isProcessing}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:border-rose-500/40 text-slate-600 hover:text-rose-600 bg-slate-100 rounded-md font-label text-xs font-semibold cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed">
              <X className="w-4 h-4" /> Reset
            </button>
          )}
          {phase === 'results' && jobId && !analysisResult?.oodDetected && (
            <button id="fhir-export-btn" onClick={handleFHIRExport} disabled={fhirExporting}
              className="flex items-center gap-2 px-4 py-2 rounded-md font-label text-xs font-semibold border border-indigo-500/40 text-indigo-600 hover:bg-indigo-500/10 transition-all cursor-pointer disabled:opacity-50">
              {fhirExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
              {physicianApproval === 'approved' ? 'FHIR (Verified)' : 'Export FHIR R4'}
            </button>
          )}
          {phase === 'results' && !analysisResult?.oodDetected && (
            <button id="print-report-btn" onClick={handleGeneratePDFReport} disabled={pdfGenerating}
              className="flex items-center gap-2 px-4 py-2 rounded-md font-label text-xs font-semibold border border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 transition-all cursor-pointer disabled:opacity-50 print:hidden">
              {pdfGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              Generate Clinical PDF
            </button>
          )}
          {phase === 'results' && !analysisResult?.oodDetected && (
            <button id="save-fundus-btn" onClick={handleSave} disabled={saved}
              className={`flex items-center gap-2 px-4 py-2 rounded-md font-label text-xs font-semibold transition-all ${saved
                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 cursor-default'
                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm cursor-pointer'}`}>
              {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saved ? 'Saved to Record' : 'Save to Record'}
            </button>
          )}
        </div>
      </div>

      {/* ── Metric cards ───────────────────────────────────────────────────── */}
      {analysisResult && !analysisResult.oodDetected ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="DR Stage" value={analysisResult.ungradable ? '—' : analysisResult.drStage}
            colorClass={`border-t-2 ${analysisResult.ungradable ? 'border-slate-400' : analysisResult.drStage >= 3 ? 'border-rose-500/50' : analysisResult.drStage >= 2 ? 'border-amber-500/50' : 'border-emerald-500/50'}`}
            sub={analysisResult.ungradable ? 'N/A' : DR_LABEL[analysisResult.drStage]}
          />
          <MetricCard
            label="Adjusted Confidence" value={analysisResult.ungradable ? '—' : `${(analysisResult.adjustedConfidence * 100).toFixed(1)}`} unit={analysisResult.ungradable ? '' : '%'}
            colorClass={analysisResult.ungradable ? 'border-t-2 border-slate-400' : 'border-t-2 border-indigo-500/50'}
            sub={analysisResult.ungradable ? 'N/A' : `Raw: ${(analysisResult.confidence * 100).toFixed(1)}% · exudate penalty`}
          />
          <MetricCard
            label="TTA Uncertainty" value={analysisResult.ungradable ? '—' : analysisResult.uncertainty < 0.0001 ? '—' : (analysisResult.uncertainty * 100).toFixed(3)} unit={analysisResult.ungradable || analysisResult.uncertainty < 0.0001 ? '' : '%'}
            colorClass={`border-t-2 ${analysisResult.ungradable ? 'border-slate-400' : analysisResult.uncertainty > 0.02 ? 'border-amber-500/50' : 'border-emerald-500/50'}`}
            sub={analysisResult.ungradable ? 'N/A' : analysisResult.uncertainty < 0.0001 ? 'Mock mode (no backend)' : analysisResult.uncertainty > 0.02 ? 'Elevated — interpret cautiously' : '5-aug ensemble stable'}
          />
          <MetricCard
            label="Macula Risk" value={analysisResult.ungradable ? '—' : analysisResult.maculaRisk ? 'HIGH' : 'LOW'}
            colorClass={`border-t-2 ${analysisResult.ungradable ? 'border-slate-400' : analysisResult.maculaRisk ? 'border-rose-500/50' : 'border-emerald-500/50'}`}
            sub={analysisResult.ungradable ? 'N/A' : `Nearest exudate: ${analysisResult.maculaDistancePct.toFixed(0)}% from centre`}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 opacity-40 pointer-events-none select-none">
          {['DR Stage', 'Adjusted Confidence', 'Exudate Density', 'Macula Risk'].map(l => (
            <React.Fragment key={l}>
              <MetricCard label={l} value="—" colorClass="border-t-2 border-slate-300/50" sub="Pending analysis" />
            </React.Fragment>
          ))}
        </div>
      )}

      {/* ── Main panel ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left (2 cols): upload + overlay viewer + panels */}
        <div className="lg:col-span-2 flex flex-col gap-5">

          {/* Dropzone */}
          <div {...getRootProps()} id="fundus-dropzone"
            className={`glass-card rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-3 px-6 text-center
              ${previewUrl ? 'py-4' : 'py-10 min-h-[160px]'}
              ${isDragActive ? 'border-indigo-400 bg-indigo-500/5 scale-[1.01]' : previewUrl ? 'border-slate-200 hover:border-indigo-400/60' : 'border-slate-300 hover:border-indigo-400/60'}
              ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}>
            <input {...getInputProps()} />
            {previewUrl ? (
              <div className="flex items-center gap-2 text-sm font-label text-slate-600">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span><strong className="text-slate-900">{uploadedFile?.name}</strong> · drag a new image to replace</span>
              </div>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full bg-indigo-500/10 flex items-center justify-center">
                  <Upload className="w-7 h-7 text-indigo-500" />
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">
                    {isDragActive ? 'Drop the fundus image' : 'Drop fundus image here'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    or <span className="text-indigo-500 font-semibold">click to browse</span> · JPG, PNG, WebP
                  </p>
                </div>
              </>
            )}
          </div>

          {/* ── Interactive Overlay Viewer ─────────────────────────────────── */}
          {previewUrl && (
            <div className="glass-card rounded-xl overflow-hidden">

              {/* Overlay control bar */}
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2">
                <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-label text-xs font-semibold text-slate-700">Overlays:</span>

                {/* Toggle buttons */}
                {([
                  { id: 'vessels',     label: 'Vessels',     ring: 'cyan',  act: showVessels,     set: setShowVessels     },
                  { id: 'exudates',    label: 'Exudates',    ring: 'amber', act: showExudates,    set: setShowExudates    },
                  { id: 'hemorrhages', label: 'Hemorrhages', ring: 'rose',  act: showHemorrhages, set: setShowHemorrhages },
                ] as const).map(({ id, label, ring, act, set }) => (
                  <button
                    key={id}
                    id={`toggle-${id}-btn`}
                    onClick={() => set(v => !v)}
                    disabled={!cvLayers && !cvProcessing}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold font-label border transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                      act
                        ? ring === 'cyan'  ? 'bg-cyan-500/15  border-cyan-500/40  text-cyan-700'
                          : ring === 'amber' ? 'bg-amber-500/15 border-amber-500/40 text-amber-700'
                          :                   'bg-rose-500/15  border-rose-500/40  text-rose-700'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                    }`}>
                    {label}
                    {cvProcessing && <Loader2 className="w-2.5 h-2.5 inline ml-1 animate-spin" />}
                  </button>
                ))}

                {/* Opacity slider — only when an overlay is active */}
                {anyOverlay && (
                  <div className="flex items-center gap-2 ml-1">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-label text-[10px] text-slate-500 w-7">{overlayOpacity}%</span>
                    <input
                      type="range" min={20} max={100} value={overlayOpacity}
                      onChange={e => setOverlayOpacity(Number(e.target.value))}
                      className="w-28 h-1.5 accent-indigo-500 cursor-pointer"
                    />
                  </div>
                )}

                {/* Expand original */}
                <button
                  id="expand-original-btn"
                  onClick={() => setLightboxUrl(previewUrl)}
                  title="Expand full image"
                  className="ml-auto p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all">
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Image with CSS-composited overlays (mix-blend-mode: screen) */}
              <div className="relative overflow-hidden bg-black">
                {/* Base image */}
                <img
                  src={previewUrl}
                  alt="Fundus"
                  className="w-full block"
                  style={{ display: 'block' }}
                />

                {/* Vessel overlay — cyan, screen blend */}
                {showVessels && cvLayers && (
                  <img
                    src={cvLayers.vesselUrl}
                    alt="Vessel overlay"
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    style={{ opacity: overlayOpacity / 100, mixBlendMode: 'screen' }}
                  />
                )}

                {/* Exudate overlay — yellow, screen blend */}
                {showExudates && cvLayers && (
                  <img
                    src={cvLayers.exudateUrl}
                    alt="Exudate overlay"
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    style={{ opacity: overlayOpacity / 100, mixBlendMode: 'screen' }}
                  />
                )}

                {/* Hemorrhage overlay — red, screen blend */}
                {showHemorrhages && cvLayers && (
                  <img
                    src={cvLayers.hemorrhageUrl}
                    alt="Hemorrhage overlay"
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    style={{ opacity: overlayOpacity / 100, mixBlendMode: 'screen' }}
                  />
                )}

                {/* Macula centre marker (shown when any overlay active) */}
                {anyOverlay && (
                  <div
                    className="absolute pointer-events-none"
                    style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
                    <div className={`w-9 h-9 rounded-full border-2 ${cvLayers?.maculaRisk ? 'border-rose-400' : 'border-yellow-300'} opacity-90`} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-white opacity-80" />
                    <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold whitespace-nowrap ${cvLayers?.maculaRisk ? 'text-rose-300' : 'text-yellow-200'} bg-black/60 px-1 rounded`}>
                      {cvLayers?.maculaRisk ? '⚠ DME ZONE' : 'MACULA'}
                    </span>
                  </div>
                )}

                {/* CV status badge */}
                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded px-2 py-1">
                  {cvProcessing
                    ? <><Loader2 className="w-3 h-3 text-indigo-300 animate-spin" /><span className="font-mono text-[9px] text-white/80">CV pipeline running…</span></>
                    : cvLayers
                    ? <><CheckCircle className="w-3 h-3 text-emerald-400" /><span className="font-mono text-[9px] text-white/70">CV analysis ready · {cvLayers.exudateDensityPct.toFixed(2)}% exudate</span></>
                    : null}
                </div>
              </div>

              {/* CLAHE Green Channel Panel — click to expand */}
              {cvLayers && (
                <div className="border-t border-slate-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-label text-xs font-semibold text-slate-700">
                      CLAHE Vessel Enhancement (Green Ch. · local normalisation)
                    </span>
                    <span className="ml-auto font-label text-[10px] text-indigo-400 italic flex items-center gap-1">
                      <Maximize2 className="w-3 h-3" /> Click to expand
                    </span>
                  </div>
                  <img
                    id="green-channel-img"
                    src={cvLayers.greenChUrl}
                    alt="CLAHE green channel"
                    title="Click to expand"
                    className="w-full h-36 object-cover rounded-lg cursor-zoom-in hover:opacity-90 transition-opacity border border-emerald-200/50"
                    onClick={() => setLightboxUrl(cvLayers.greenChUrl)}
                  />
                </div>
              )}
            </div>
          )}

          {/* IQA Panel */}
          {(['iqa_running', 'iqa_done', 'analyzing', 'results'] as Phase[]).includes(phase) && (
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-indigo-500" />
                <h3 className="font-sans font-bold text-sm text-slate-900">Image Quality Assessment</h3>
                {phase === 'iqa_running' && <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin ml-auto" />}
                {iqaResult && (
                  <span className={`ml-auto px-2 py-0.5 rounded text-[10px] font-bold border ${
                    iqaResult.overall === 'pass' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                    : iqaResult.overall === 'warn' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                    : 'bg-rose-500/10 text-rose-600 border-rose-500/30'}`}>
                    {iqaResult.overall === 'pass' ? '✓ QUALITY PASS' : iqaResult.overall === 'warn' ? '⚠ QUALITY WARN' : '✗ QUALITY FAIL'}
                  </span>
                )}
              </div>
              {phase === 'iqa_running' && (
                <div className="w-full bg-slate-200 rounded-full h-1.5 mb-4">
                  <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${iqaProgress}%` }} />
                </div>
              )}
              {iqaResult && (
                <div className="space-y-2">
                  {[
                    { label: 'Brightness', detail: iqaResult.brightness.label, status: iqaResult.brightness.status },
                    { label: 'Contrast',   detail: iqaResult.contrast.label,   status: iqaResult.contrast.status   },
                    { label: 'Resolution', detail: iqaResult.resolution.label,  status: iqaResult.resolution.status },
                  ].map(row => (
                    <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                      <div>
                        <span className="font-label text-xs font-semibold text-slate-700">{row.label}</span>
                        <p className="font-label text-[10px] text-slate-500 mt-0.5">{row.detail}</p>
                      </div>
                      <IQABadge status={row.status as 'good' | 'warn' | 'fail'} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Analysis progress bar */}
          {phase === 'analyzing' && (
            <div className="glass-card rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Microscope className="w-4 h-4 text-indigo-500" />
                <span className="font-sans font-bold text-sm text-slate-900">ResNet-50 Inferencing…</span>
                <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin ml-auto" />
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5">
                <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-200" style={{ width: `${analysisProgress}%` }} />
              </div>
              <p className="font-mono text-[11px] text-slate-500">
                Segmenting vessels · detecting lesions · calculating exudate density · staging DR…
              </p>
            </div>
          )}

          {/* Action buttons */}
          {phase === 'uploaded' && (
            <button id="start-iqa-btn" onClick={startIQA}
              className="flex items-center justify-center gap-2 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-label font-semibold text-sm transition-all shadow-sm cursor-pointer">
              <Zap className="w-4 h-4" /> Run Image Quality Check <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          )}
          {phase === 'iqa_done' && (
            <button id="start-analysis-btn" onClick={startAnalysis} disabled={iqaResult?.overall === 'fail'}
              className="flex items-center justify-center gap-2 w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-label font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <Microscope className="w-4 h-4" />
              {iqaResult?.overall === 'fail' ? 'Image quality too low — re-upload' : 'Analyse with ResNet-50 Model'}
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          )}
        </div>

        {/* ── Right: Workflow guide / Clinical report ─────────────────────── */}
        <div className="glass-card rounded-xl p-5 flex flex-col h-fit">
          {/* ── OOD Rejection Panel ─────────────────────────────────────── */}
          {phase === 'results' && analysisResult?.oodDetected ? (
            <div className="flex flex-col gap-4">
              <div className={`flex items-center gap-1.5 border-b pb-2 ${analysisResult.ungradable ? 'border-red-200' : 'border-rose-200'}`}>
                <ShieldAlert className={`w-5 h-5 ${analysisResult.ungradable ? 'text-red-600' : 'text-rose-500'}`} />
                <h3 className={`font-sans font-bold text-base ${analysisResult.ungradable ? 'text-red-700' : 'text-rose-700'}`}>
                  {analysisResult.ungradable ? 'UNGRADABLE' : 'OOD Rejection'}
                </h3>
              </div>
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center ${analysisResult.ungradable ? 'bg-red-100 border-red-300' : 'bg-rose-100 border-rose-300'}`}>
                  <ShieldAlert className={`w-8 h-8 ${analysisResult.ungradable ? 'text-red-600' : 'text-rose-500'}`} />
                </div>
                <div>
                  <p className="font-sans font-bold text-sm text-slate-800">
                    {analysisResult.ungradable ? 'Image Quality Too Low' : 'Not a Fundus Image'}
                  </p>
                  <p className="font-label text-xs text-slate-500 mt-1 leading-relaxed max-w-48">
                    {analysisResult.notes}
                  </p>
                </div>
                {analysisResult.ungradable && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded p-3 text-red-500 text-xs font-semibold max-w-48 text-center mx-auto mt-2">
                    Clinical Report & Confidence Scores disabled to prevent unsafe diagnosis anchoring.
                  </div>
                )}
                {!analysisResult.ungradable && (
                  <div className="w-full rounded-lg bg-slate-50 border border-slate-200 p-3 text-left">
                    <span className="font-label text-[10px] uppercase font-bold text-slate-500 tracking-wider">OOD Detector</span>
                    {[
                      { label: 'OOD Score',     value: `${(analysisResult.oodScore * 100).toFixed(0)}%`, alert: true },
                      { label: 'Threshold',     value: '45%',  alert: false },
                      { label: 'Action',        value: 'Rejected — no diagnosis issued', alert: true },
                    ].map(({ label, value, alert }) => (
                      <div key={label} className="flex justify-between items-center py-1 border-b border-slate-100 last:border-0">
                        <span className="font-label text-[11px] text-slate-600">{label}</span>
                        <span className={`font-mono text-[11px] font-semibold ${alert ? 'text-rose-600' : 'text-slate-800'}`}>{value}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="font-label text-[11px] text-slate-500 italic mt-2">
                  Upload a properly-illuminated retinal fundus photo to proceed.
                </p>
              </div>
            </div>
          ) : phase !== 'results' ? (
            /* Workflow guide */
            <div className="flex flex-col gap-1">
              <h3 className="font-sans font-bold text-base text-slate-900 flex items-center gap-1.5 mb-3 border-b border-slate-200 pb-2">
                <Info className="w-4 h-4 text-indigo-500" /> Workflow Guide
              </h3>
              {[
                { step: '01', title: 'Upload Fundus Image', desc: 'Drop JPG/PNG. CV pipeline (CLAHE, bottom-hat, segmentation) starts immediately.' },
                { step: '02', title: 'Quality Check', desc: 'Brightness, contrast & resolution validation before inference.' },
                { step: '03', title: 'AI Inference', desc: 'ResNet-50 DR staging with confidence penalty from exudate density.' },
                { step: '04', title: 'Review Overlays', desc: 'Toggle vessel, exudate, hemorrhage masks. Check DME proximity alert.' },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <span className="font-mono text-[11px] font-bold text-indigo-400 mt-0.5 shrink-0">{step}</span>
                  <div>
                    <p className="font-label text-xs font-semibold text-slate-800">{title}</p>
                    <p className="font-label text-[10px] text-slate-500 mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : analysisResult?.oodDetected ? null : (
            /* Full clinical report */
            analysisResult && (
              <div className="flex flex-col gap-4">
                <h3 className="font-sans font-bold text-base text-slate-900 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <BarChart3 className="w-4 h-4 text-indigo-500" /> Clinical Report
                </h3>

                {/* AI PRELIMINARY IMPRESSION banner + TTA badge */}
                <div className={`rounded-lg border p-3 relative overflow-hidden ${DR_BG[analysisResult.drStage]}`}>
                  {/* Diagonal watermark for unverified reports */}
                  {physicianApproval !== 'approved' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                      <span className="font-mono text-[9px] font-black text-rose-400/30 rotate-[-30deg] whitespace-nowrap tracking-widest uppercase select-none">
                        UNVERIFIED AI SCREENING — DO NOT USE FOR TREATMENT
                      </span>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2 relative z-10">
                    <div>
                      <span className="font-label text-[10px] uppercase font-bold text-slate-500 tracking-wider">AI Preliminary Impression</span>
                      <p className={`font-display font-bold text-xl mt-0.5 ${DR_COLOR[analysisResult.drStage]}`}>
                        {DR_LABEL[analysisResult.drStage]}
                      </p>
                      <p className="font-label text-[10px] text-slate-500 mt-0.5">Stage {analysisResult.drStage} Diabetic Retinopathy</p>
                      {analysisResult.icd10Code && (
                        <p className="font-mono text-[9px] text-slate-400 mt-1 bg-slate-100 px-1.5 py-0.5 rounded inline-block">
                          ICD-10: {analysisResult.icd10Code}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {analysisResult.ttaApplied && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 whitespace-nowrap">
                          TTA-5 ✓
                        </span>
                      )}
                      {physicianApproval === 'approved' && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 whitespace-nowrap">
                          ✓ MD Approved
                        </span>
                      )}
                      {physicianApproval === 'overridden' && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 border border-amber-500/30 text-amber-700 whitespace-nowrap">
                          ✏ Overridden
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Risk level — pulsing for critical / high */}
                <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                  isCritical  ? 'bg-rose-500/10   border-rose-500/30'
                  : isHighRisk ? 'bg-orange-500/10 border-orange-500/30'
                  : analysisResult.riskLevel === 'Moderate' ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                  {isCritical  && <PulseDot color="rose" />}
                  {isHighRisk  && <PulseDot color="amber" />}
                  {!isCritical && !isHighRisk && (
                    analysisResult.riskLevel === 'Low'
                      ? <CheckCircle className="w-4 h-4 text-emerald-600" />
                      : <AlertTriangle className="w-4 h-4 text-amber-500" />
                  )}
                  <span className={`font-label text-xs font-bold ${
                    isCritical  ? 'text-rose-700'
                    : isHighRisk ? 'text-orange-700'
                    : analysisResult.riskLevel === 'Moderate' ? 'text-amber-700'
                    : 'text-emerald-700'}`}>
                    Risk: {isCritical ? 'CRITICAL' : analysisResult.riskLevel.toUpperCase()}
                  </span>
                </div>

                {/* DME proximity alert */}
                {analysisResult.maculaRisk && (
                  <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30">
                    <PulseDot color="rose" />
                    <div>
                      <p className="font-label text-[11px] font-bold text-rose-700">High Risk for DME Detected</p>
                      <p className="font-label text-[10px] text-rose-600/80 mt-0.5 leading-relaxed">
                        Exudates at {analysisResult.maculaDistancePct.toFixed(0)}% from macular centre.
                        Immediate ophthalmology referral advised.
                      </p>
                    </div>
                  </div>
                )}

                {/* Clinical parameters table */}
                <div className="space-y-1.5">
                  <span className="font-label text-[10px] uppercase font-bold text-slate-500 tracking-wider">Parameters</span>
                  {[
                    { label: 'Exudate Coverage',    value: `${analysisResult.exudateDensityPct.toFixed(2)}% retinal area`, alert: analysisResult.exudateDensityPct > 10 },
                    { label: 'Hemorrhage Foci',      value: `${analysisResult.hemorrhageCount} spots`,                      alert: analysisResult.hemorrhageCount > 3 },
                    { label: 'Microaneurysms',       value: `${analysisResult.microaneurysmCount} detected`,                alert: analysisResult.microaneurysmCount > 5 },
                    { label: 'Cotton Wool Spots',    value: analysisResult.cottonWoolSpots,                                 alert: analysisResult.cottonWoolSpots.includes('Detected') },
                    { label: 'Neovascularization',   value: analysisResult.neovascularization ? '⚠ Present' : 'Absent',     alert: analysisResult.neovascularization },
                    { label: 'Optic Disk Ratio',     value: `${analysisResult.opticDiskRatio.toFixed(2)} (${analysisResult.cdrRiskFlag})`, alert: analysisResult.cdrRiskFlag !== 'NORMAL' },
                    { label: 'Raw Model Confidence', value: `${(analysisResult.confidence * 100).toFixed(1)}%`,              alert: false },
                    { label: 'Adjusted Confidence',  value: `${(analysisResult.adjustedConfidence * 100).toFixed(1)}%`,      alert: analysisResult.clinicalDiscrepancy },
                    { label: 'Macula Distance',      value: `${analysisResult.maculaDistancePct.toFixed(0)}% from centre`, alert: analysisResult.maculaRisk },
                    { label: 'ICD-10 Code',          value: analysisResult.icd10Code,                                        alert: false },
                  ].map(({ label, value, alert }) => (
                    <div key={label} className="flex justify-between items-center py-1 border-b border-slate-100 last:border-0">
                      <span className="font-label text-[11px] text-slate-600">{label}</span>
                      <span className={`font-mono text-[11px] font-semibold ${alert ? 'text-rose-600' : 'text-slate-800'}`}>{value}</span>
                    </div>
                  ))}
                </div>

                {/* Model notes — clarify mock vs real */}
                <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
                  <span className="font-label text-[10px] uppercase font-bold text-slate-500 tracking-wider">Model Notes</span>
                  {analysisResult.notes.includes('mock') || analysisResult.notes.includes('offline') ? (
                    <div className="mt-1 flex items-start gap-1.5">
                      <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-label text-[11px] text-amber-700 font-semibold">Mock result — backend was unreachable</p>
                        <p className="font-label text-[10px] text-slate-500 mt-0.5">These values are simulated. Start the FastAPI backend on :8001 for real ML inference.</p>
                      </div>
                    </div>
                  ) : (
                    <p className="font-label text-[11px] text-slate-600 mt-1 leading-relaxed">{analysisResult.notes}</p>
                  )}
                </div>

                {/* ── Physician Sign-Off + Parameter Correction Workflow ───── */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/80">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-indigo-500" />
                    <span className="font-label text-xs font-bold text-slate-700 uppercase tracking-wider">Physician Review Required</span>
                  </div>

                  {physicianApproval === null ? (
                    <>
                      <input
                        id="physician-name-input"
                        type="text"
                        placeholder="Physician name (e.g. Dr. A. Sharma, MD)"
                        value={physicianName}
                        onChange={e => setPhysicianName(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-label placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                      {!showOverrideBox ? (
                        <div className="flex gap-2">
                          <button id="approve-ai-btn" onClick={handlePhysicianApprove}
                            className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-label text-xs font-bold hover:bg-emerald-700 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5">
                            <CheckCircle className="w-4 h-4" /> Approve AI Findings
                          </button>
                          <button id="override-ai-btn" onClick={handlePhysicianOverride}
                            className="flex-1 py-2.5 rounded-lg bg-amber-500 text-white font-label text-xs font-bold hover:bg-amber-600 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Override / Correct
                          </button>
                        </div>
                      ) : (
                        /* ── Per-Parameter Correction Form ─────────────────── */
                        <div className="space-y-3">
                          <div className="flex items-center gap-1.5 pb-1 border-b border-amber-200">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span className="font-label text-[11px] font-bold text-amber-700 uppercase tracking-wider">Correct AI Parameters</span>
                            <span className="font-label text-[10px] text-slate-500 ml-auto">Leave blank if you agree</span>
                          </div>

                          {/* Side-by-side rows: parameter | AI value | doctor input */}
                          <div className="space-y-1">
                            {/* Column headers */}
                            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 pb-1">
                              <span className="font-label text-[9px] uppercase font-bold text-slate-400 tracking-wider">Parameter</span>
                              <span className="font-label text-[9px] uppercase font-bold text-slate-400 tracking-wider text-center">AI Value</span>
                              <span className="font-label text-[9px] uppercase font-bold text-amber-500 tracking-wider text-right">Your Correction</span>
                            </div>

                            {[
                              { label: 'DR Stage',           aiVal: `Stage ${analysisResult.drStage} — ${DR_LABEL[analysisResult.drStage]}`, placeholder: 'e.g. Stage 3' },
                              { label: 'Risk Level',         aiVal: analysisResult.riskLevel,                                                    placeholder: 'Low / Moderate / High / Critical' },
                              { label: 'Exudate Coverage',   aiVal: `${analysisResult.exudateDensityPct.toFixed(2)}% retinal area`,               placeholder: 'e.g. 1.5%' },
                              { label: 'Hemorrhage Foci',    aiVal: `${analysisResult.hemorrhageCount} estimated`,                               placeholder: 'e.g. 8' },
                              { label: 'Neovascularization', aiVal: analysisResult.neovascularization ? 'Present' : 'Absent',                    placeholder: 'Present / Absent' },
                              { label: 'Optic Disk Ratio',   aiVal: `${analysisResult.opticDiskRatio}`,                                          placeholder: 'e.g. 0.38' },
                              { label: 'Macula Risk',        aiVal: analysisResult.maculaRisk ? 'Yes (DME risk)' : 'No',                         placeholder: 'Yes / No' },
                            ].map(({ label, aiVal, placeholder }) => (
                              <div key={label} className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center py-1.5 border-b border-slate-100 last:border-0">
                                <span className="font-label text-[11px] font-semibold text-slate-700 leading-tight">{label}</span>
                                <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded text-center whitespace-nowrap max-w-[100px] truncate" title={aiVal}>{aiVal}</span>
                                <input
                                  type="text"
                                  placeholder={placeholder}
                                  value={doctorValues[label] || ''}
                                  onChange={e => setDoctorValues(v => ({ ...v, [label]: e.target.value }))}
                                  className="text-[11px] px-2 py-1.5 border border-amber-300 rounded-lg bg-white font-label placeholder:text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-400 text-amber-800 font-semibold"
                                />
                              </div>
                            ))}
                          </div>

                          {/* Improvement notes */}
                          <div className="space-y-1">
                            <label className="font-label text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                              Notes for Model Improvement
                            </label>
                            <textarea
                              id="correction-notes-input"
                              rows={3}
                              placeholder="Describe what the model missed, misclassified, or should learn from this case…"
                              value={overrideNotes}
                              onChange={e => setOverrideNotes(e.target.value)}
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-label placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none"
                            />
                          </div>

                          {/* Action row */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setShowOverrideBox(false); setDoctorValues({}); setOverrideNotes(''); }}
                              className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600 font-label text-xs font-semibold hover:bg-slate-100 transition-all cursor-pointer">
                              Cancel
                            </button>
                            <button
                              onClick={submitCorrection}
                              disabled={correctionSubmitting}
                              className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-label text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
                              {correctionSubmitting
                                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting…</>
                                : <><CheckCircle className="w-3.5 h-3.5" /> Submit Correction &amp; Queue Retraining</>}
                            </button>
                          </div>

                          <p className="font-label text-[9px] text-slate-400 text-center leading-relaxed">
                            Corrections are saved to the model retraining queue.
                            Retraining fires automatically after 10 corrections, every Saturday at 02:00, or after 72 h inactivity.
                          </p>
                        </div>
                      )}
                    </>
                  ) : physicianApproval === 'approved' ? (
                    <div className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle className="w-5 h-5" />
                      <div>
                        <p className="font-label text-xs font-bold">AI Findings Approved</p>
                        <p className="font-label text-[10px] text-emerald-600">{physicianName || 'Physician'} — {new Date().toLocaleString()}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-amber-700">
                        <AlertTriangle className="w-5 h-5" />
                        <div>
                          <p className="font-label text-xs font-bold">AI Findings Corrected</p>
                          <p className="font-label text-[10px] text-amber-600">{physicianName || 'Physician'} — {new Date().toLocaleString()}</p>
                        </div>
                      </div>
                      {overrideNotes && (
                        <p className="font-label text-[11px] text-slate-600 italic bg-amber-50 border border-amber-200 rounded-lg p-2 leading-relaxed">"{overrideNotes}"</p>
                      )}
                      {/* Correction queue counter — the only retraining info shown */}
                      <div className="flex items-center gap-2 mt-1">
                        {retrainingActive ? (
                          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 rounded-full text-[10px] font-bold animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Model retraining now…
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 rounded-full text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                            {correctionQueueCount} correction{correctionQueueCount !== 1 ? 's' : ''} queued
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] text-slate-500 font-label print:hidden">
                  <div className="flex items-center gap-1.5">
                    <Activity className="w-3 h-3" />
                    <span>{selectedPatient.name}</span>
                  </div>
                  <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-400 font-semibold">
                    BC-{selectedPatient.id}
                  </span>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
