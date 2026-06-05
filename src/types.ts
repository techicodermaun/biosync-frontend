export type Tab = 'dashboard' | 'ledger' | 'records' | 'epidemiology' | 'support' | 'profile';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  clinicalId: string;
  admitDate: string;
  status: 'Stable' | 'Observation' | 'Critical';
  vitals: {
    heartRate: number;
    bloodPressure: string;
    temperature: number;
    oxygenLevel: number;
  };
  scans: {
    eye?: EyeScanMetrics;
    audio?: AudioScanMetrics;
    kinematic?: KinematicScanMetrics;
  };
}

export interface EyeScanMetrics {
  timestamp: string;
  score: number;
  fixationStability: number; // percentage
  saccadicLatency: number; // ms
  meanPupilDiameter: number; // mm
  driftVariance: number; // arcsec^2
  anomaliesDetected: boolean;
  notes: string;
  gazePoints: { x: number; y: number; time: number }[];
}

export interface AudioScanMetrics {
  timestamp: string;
  score: number;
  coughPeakFrequency: number; // Hz
  voiceJitter: number; // percentage
  harmonicNoiseRatio: number; // dB
  breathHoldDuration: number; // seconds
  respiratoryIndex: number; // 0-1
  anomaliesDetected: boolean;
  notes: string;
  spectrumData: number[];
}

export interface KinematicScanMetrics {
  timestamp: string;
  score: number;
  tremorAmplitude: number; // mm
  reactionTime: number; // ms
  trajectoryEntropy: number; // entropy index
  nodesCaptured: number; // count
  totalNodes: number;
  variancePct: number;
  timeSeriesData: { time: number; displacement: number }[];
}

export interface EpicenterMetric {
  region: string;
  totalScans: number;
  highRiskCount: number;
  meanScore: number;
  alerts: number;
  isTrendUp: boolean;
  lastUpdated: string;
}

export interface ModalityBreakdown {
  region: string;
  kinematic: number;
  audio: number;
  eye: number;
}

export interface TrendDataPoint {
  date: string;
  accuracy: number;
  expected: number;
}
