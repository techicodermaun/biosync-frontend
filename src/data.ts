import { Patient, EpicenterMetric, ModalityBreakdown } from './types';

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'P-1092',
    name: 'Eleanor Vance',
    age: 42,
    gender: 'Female',
    clinicalId: 'BC-9204A',
    admitDate: '2026-05-10',
    status: 'Observation',
    vitals: {
      heartRate: 72,
      bloodPressure: '118/75',
      temperature: 37.1,
      oxygenLevel: 98,
    },
    scans: {
      eye: {
        timestamp: '2026-05-18 10:24',
        score: 0.912,
        fixationStability: 89.2,
        saccadicLatency: 210,
        meanPupilDiameter: 3.8,
        driftVariance: 4.2,
        anomaliesDetected: false,
        notes: 'Mild tracking divergence under cyclic target movement. Fixed on central drift recovery.',
        gazePoints: [
          { x: 50, y: 50, time: 0 },
          { x: 51, y: 49, time: 100 },
          { x: 50, y: 52, time: 200 },
          { x: 48, y: 50, time: 300 },
          { x: 52, y: 51, time: 400 },
        ],
      },
      audio: {
        timestamp: '2026-05-18 10:45',
        score: 0.884,
        coughPeakFrequency: 182,
        voiceJitter: 0.85,
        harmonicNoiseRatio: 22.4,
        breathHoldDuration: 24,
        respiratoryIndex: 0.91,
        anomaliesDetected: false,
        notes: 'Slight resonance damping in the vocal tract. Spirometric baseline normal.',
        spectrumData: [20, 35, 68, 85, 45, 30, 15, 8],
      },
      kinematic: {
        timestamp: '2026-05-18 11:12',
        score: 0.955,
        tremorAmplitude: 0.8,
        reactionTime: 245,
        trajectoryEntropy: 1.12,
        nodesCaptured: 8,
        totalNodes: 8,
        variancePct: 3.4,
        timeSeriesData: [
          { time: 100, displacement: 0.4 },
          { time: 200, displacement: 0.6 },
          { time: 300, displacement: 0.8 },
          { time: 400, displacement: 0.7 },
          { time: 500, displacement: 0.5 },
        ],
      },
    }
  },
  {
    id: 'P-3081',
    name: 'Devon Miller',
    age: 58,
    gender: 'Male',
    clinicalId: 'BC-3091F',
    admitDate: '2026-05-14',
    status: 'Critical',
    vitals: {
      heartRate: 98,
      bloodPressure: '142/91',
      temperature: 38.6,
      oxygenLevel: 94,
    },
    scans: {
      eye: {
        timestamp: '2026-05-20 08:15',
        score: 0.685,
        fixationStability: 64.5,
        saccadicLatency: 340,
        meanPupilDiameter: 4.8,
        driftVariance: 18.5,
        anomaliesDetected: true,
        notes: 'Pronounced saccadic intrusions and ocular muscle fatigue. Pupil constriction latency delayed.',
        gazePoints: [
          { x: 50, y: 50, time: 0 },
          { x: 62, y: 35, time: 100 },
          { x: 45, y: 68, time: 200 },
          { x: 30, y: 40, time: 300 },
          { x: 55, y: 55, time: 400 },
        ],
      },
      audio: {
        timestamp: '2026-05-20 08:32',
        score: 0.542,
        coughPeakFrequency: 310,
        voiceJitter: 2.14,
        harmonicNoiseRatio: 12.8,
        breathHoldDuration: 11,
        respiratoryIndex: 0.58,
        anomaliesDetected: true,
        notes: 'Inspiratory stridor suspected. Reduced voice harmonics indicate vocal cord tension.',
        spectrumData: [45, 92, 120, 110, 85, 60, 40, 25],
      },
    }
  },
  {
    id: 'P-9831',
    name: 'Sonia Alvarez',
    age: 29,
    gender: 'Female',
    clinicalId: 'BC-1102C',
    admitDate: '2026-05-19',
    status: 'Stable',
    vitals: {
      heartRate: 64,
      bloodPressure: '110/68',
      temperature: 36.6,
      oxygenLevel: 99,
    },
    scans: {}
  }
];

export const INITIAL_EPICENTERS: EpicenterMetric[] = [
  {
    region: 'North America',
    totalScans: 554321,
    highRiskCount: 1240,
    meanScore: 0.948,
    alerts: 4,
    isTrendUp: true,
    lastUpdated: '04m ago',
  },
  {
    region: 'Europe',
    totalScans: 412550,
    highRiskCount: 1150,
    meanScore: 0.941,
    alerts: 5,
    isTrendUp: false,
    lastUpdated: '12m ago',
  },
  {
    region: 'Asia-Pacific',
    totalScans: 210840,
    highRiskCount: 885,
    meanScore: 0.938,
    alerts: 3,
    isTrendUp: true,
    lastUpdated: '15m ago',
  },
  {
    region: 'Latin America',
    totalScans: 71221,
    highRiskCount: 216,
    meanScore: 0.929,
    alerts: 2,
    isTrendUp: false,
    lastUpdated: '1h ago',
  }
];

export const REGIONAL_MODALITY_BREAKDOWN: ModalityBreakdown[] = [
  { region: 'NA', kinematic: 45, audio: 30, eye: 25 },
  { region: 'EU', kinematic: 35, audio: 40, eye: 25 },
  { region: 'APAC', kinematic: 60, audio: 20, eye: 20 },
  { region: 'LATAM', kinematic: 50, audio: 30, eye: 20 }
];

export interface TrendDataPoint {
  date: string;
  accuracy: number;
  expected: number;
}

export const EPIDEMIOLOGY_TREND_DATA: { [key: string]: TrendDataPoint[] } = {
  '30': [
    { date: '01/10', accuracy: 0.75, expected: 0.78 },
    { date: '04/10', accuracy: 0.77, expected: 0.79 },
    { date: '08/10', accuracy: 0.81, expected: 0.80 },
    { date: '12/10', accuracy: 0.84, expected: 0.82 },
    { date: '15/10', accuracy: 0.89, expected: 0.84 },
    { date: '19/10', accuracy: 0.87, expected: 0.85 },
    { date: '22/10', accuracy: 0.91, expected: 0.87 },
    { date: '25/10', accuracy: 0.93, expected: 0.89 },
    { date: '29/10', accuracy: 0.942, expected: 0.91 }
  ],
  '90': [
    { date: 'Mar 26', accuracy: 0.68, expected: 0.70 },
    { date: 'Apr 09', accuracy: 0.72, expected: 0.74 },
    { date: 'Apr 23', accuracy: 0.76, expected: 0.78 },
    { date: 'May 07', accuracy: 0.84, expected: 0.82 },
    { date: 'May 21', accuracy: 0.942, expected: 0.86 }
  ],
  '365': [
    { date: 'Jun 25', accuracy: 0.55, expected: 0.60 },
    { date: 'Sep 25', accuracy: 0.63, expected: 0.68 },
    { date: 'Dec 25', accuracy: 0.78, expected: 0.76 },
    { date: 'Mar 26', accuracy: 0.85, expected: 0.81 },
    { date: 'May 26', accuracy: 0.942, expected: 0.85 }
  ]
};
