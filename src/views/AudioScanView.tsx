import { useState, useEffect, useRef } from 'react';
import { Mic, ShieldAlert, Heart, Play, Square, Save, Activity, Volume2 } from 'lucide-react';
import { Patient, AudioScanMetrics } from '../types';

interface AudioScanViewProps {
  selectedPatient: Patient;
  onUpdatePatientScan: (patientId: string, scanType: 'eye' | 'audio' | 'kinematic', metrics: any) => void;
}

export default function AudioScanView({ selectedPatient, onUpdatePatientScan }: AudioScanViewProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [coughHz, setCoughHz] = useState<number>(selectedPatient.scans.audio?.coughPeakFrequency || 180);
  const [voiceJitter, setVoiceJitter] = useState<number>(selectedPatient.scans.audio?.voiceJitter || 0.85);
  const [harmonicRatio, setHarmonicRatio] = useState<number>(selectedPatient.scans.audio?.harmonicNoiseRatio || 21.4);
  const [breathHold, setBreathHold] = useState<number>(selectedPatient.scans.audio?.breathHoldDuration || 22);
  const [anomalies, setAnomalies] = useState<boolean>(selectedPatient.scans.audio?.anomaliesDetected || false);
  
  // Interactive Respiratory hold simulator variables
  const [isHoldingBreath, setIsHoldingBreath] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  
  // Animated vocal spectrum visualizer state
  const [bars, setBars] = useState<number[]>(selectedPatient.scans.audio?.spectrumData || [10, 20, 30, 40, 30, 20, 10, 5]);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (selectedPatient.scans.audio) {
      setCoughHz(selectedPatient.scans.audio.coughPeakFrequency);
      setVoiceJitter(selectedPatient.scans.audio.voiceJitter);
      setHarmonicRatio(selectedPatient.scans.audio.harmonicNoiseRatio);
      setBreathHold(selectedPatient.scans.audio.breathHoldDuration);
      setBars(selectedPatient.scans.audio.spectrumData || [20, 45, 80, 110, 75, 45, 25, 12]);
      setAnomalies(selectedPatient.scans.audio.anomaliesDetected);
    } else {
      // Set typical normal baseline
      setCoughHz(155);
      setVoiceJitter(0.65);
      setHarmonicRatio(24.5);
      setBreathHold(18);
      setBars([15, 30, 55, 40, 28, 16, 8, 4]);
      setAnomalies(false);
    }
    setIsRecording(false);
    setIsHoldingBreath(false);
    setHoldProgress(0);
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
    }
  }, [selectedPatient.id]);

  // Voice recording spectrum animation loop
  useEffect(() => {
    if (isRecording) {
      const runSpectrumAnimation = () => {
        setBars(() =>
          Array.from({ length: 12 }, () => Math.floor(Math.random() * 105) + 15)
        );
        animationRef.current = requestAnimationFrame(runSpectrumAnimation);
      };
      animationRef.current = requestAnimationFrame(runSpectrumAnimation);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      // Return parameters to a steady resting spectrum
      setBars(selectedPatient.scans.audio?.spectrumData || [20, 40, 65, 80, 50, 35, 20, 10]);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRecording]);

  // Handle Voice Test complete
  const handleToggleRecord = () => {
    if (isRecording) {
      // Just stopped vocal analysis - generate simulated calculations
      setIsRecording(false);
      const finalCough = Math.round(130 + Math.random() * 210);
      const finalJitter = Number((0.4 + Math.random() * 1.8).toFixed(2));
      const finalHarmonic = Number((14.0 + Math.random() * 12.0).toFixed(1));
      const finalAnomalies = finalJitter > 1.2 || finalHarmonic < 16.5;

      setCoughHz(finalCough);
      setVoiceJitter(finalJitter);
      setHarmonicRatio(finalHarmonic);
      setAnomalies(finalAnomalies);
    } else {
      setIsRecording(true);
    }
  };

  // Breath capacity holding game trigger
  const handleStartBreathTest = () => {
    setIsHoldingBreath(true);
    setHoldProgress(0);
    
    let seconds = 0;
    holdTimerRef.current = window.setInterval(() => {
      seconds += 1;
      setHoldProgress(seconds);
      
      // Gradually simulate real throat spectrum compression as breath hold lengthens
      setBars((prev) => prev.map((v) => Math.max(v - 4, 3)));
    }, 1000);
  };

  // Breath capacity hold released
  const handleStopBreathTest = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
    }
    setIsHoldingBreath(false);
    setBreathHold(holdProgress);
    
    // Smooth spectrum recovery animation
    setBars([25, 50, 95, 120, 85, 55, 30, 15]);
  };

  // Saves simulated metrics down to patient data state
  const handleSaveAudioScan = () => {
    const updatedMetrics: AudioScanMetrics = {
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      score: Number(((harmonicRatio / 30) * 0.5 + (breathHold / 40) * 0.5).toFixed(3)),
      coughPeakFrequency: coughHz,
      voiceJitter,
      harmonicNoiseRatio: harmonicRatio,
      breathHoldDuration: breathHold,
      respiratoryIndex: Number((Math.min(breathHold / 30, 1.0)).toFixed(2)),
      anomaliesDetected: anomalies,
      notes: `Vocal bioacoustics finalized. Cough peak frequency registered at ${coughHz} Hz. Vocal cord jitter dispersion of ${voiceJitter}%. Breath hold stamina of ${breathHold}s completes spirometric criteria.`,
      spectrumData: bars,
    };

    onUpdatePatientScan(selectedPatient.id, 'audio', updatedMetrics);
    alert(`Respiratory acoustic metrics mapped securely into ${selectedPatient.name}'s diagnostic file!`);
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-900">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-indigo-400 font-bold uppercase tracking-wider">Modality Selection: Bioacoustic Mic</span>
          <h1 className="font-display font-bold text-3xl tracking-tight mb-1">Respiratory Audio Scan Console</h1>
          <p className="font-label text-sm text-slate-600">
            Throat acoustic spectral response and respiratory hold capacity mapping for <strong>{selectedPatient.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="vocal-recording-btn"
            onClick={handleToggleRecord}
            className={`flex items-center gap-2 px-4 py-2 rounded-md font-label text-xs font-semibold hover:shadow-sm cursor-pointer transition-all ${
              isRecording 
                ? 'bg-rose-600 text-slate-900 hover:bg-rose-700 animate-pulse' 
                : 'bg-indigo-600 text-slate-900 hover:bg-indigo-700'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-4 h-4 fill-white" />
                Complete Analysis
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Analyze Throat Mic
              </>
            )}
          </button>
          <button
            id="save-audio-btn"
            onClick={handleSaveAudioScan}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:border-emerald-600 text-emerald-600 hover:bg-emerald-600/10 bg-slate-100 hover:bg-slate-200 rounded-md font-label text-xs font-semibold cursor-pointer transition-all shadow-3xs"
          >
            <Save className="w-4 h-4" />
            Save to Record
          </button>
        </div>
      </div>

      {/* Audio Metric Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-amber-550/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Voice Jitter</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {voiceJitter}%
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Short-term vocal cord frequency variation</p>
        </div>
        {/* Metric 2 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-indigo-500/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Cough Resonance</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {coughHz} <span className="text-xs font-sans text-slate-600">Hz</span>
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Symptomatic involuntary cough peak</p>
        </div>
        {/* Metric 3 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-emerald-600/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Harmonic-Noise (HNR)</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {harmonicRatio} <span className="text-xs font-sans text-slate-600">dB</span>
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Spectral index representing glottal efficiency</p>
        </div>
        {/* Metric 4 */}
        <div className="glass-card rounded-xl p-5 border-t-2 border-purple-500/50">
          <span className="font-label text-[10px] uppercase font-bold text-slate-600 tracking-wider">Breath Hold Capacity</span>
          <div className="font-mono text-3xl font-bold mt-1 text-slate-900 flex items-baseline gap-1">
            {breathHold} <span className="text-xs font-sans text-slate-600">sec</span>
          </div>
          <p className="text-[10px] text-slate-600 font-label mt-1">Simulated spirometric lung endurance</p>
        </div>
      </div>

      {/* Interactive Spectrometer Visualization Bento Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Bio-dynamic wave spectrometer chart */}
        <div className="lg:col-span-2 glass-card rounded-xl p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="font-sans font-bold text-lg text-slate-900">Throat Spectrogram Array</h2>
              <p className="font-label text-xs text-slate-600 mt-0.5">
                {isRecording 
                  ? 'Actively processing micro-acoustic input signals...' 
                  : 'Speak into throat microphone or trigger coughing peak resonance analysis.'
                }
              </p>
            </div>
            {anomalies && (
              <span className="px-2.5 py-0.5 bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded text-[10px] font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                DIAGNOSTIC EXCURSION
              </span>
            )}
          </div>

          {/* Interactive animated spectrum visual representation */}
          <div className="flex-1 w-full bg-grid-pattern border border-slate-200 rounded-lg flex items-end justify-between p-6 relative overflow-hidden transition-all duration-300">
            {/* Ambient Sine wave background overlay if recording */}
            {isRecording && (
              <div className="absolute inset-0 z-0 flex items-center justify-center opacity-25">
                <svg className="w-full h-32 text-indigo-400" viewBox="0 0 400 100" preserveAspectRatio="none">
                  <path
                    d={`M0,50 Q100,${20 + Math.random() * 40} 200,50 T400,50`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                  <path
                    d={`M0,50 Q100,${80 - Math.random() * 40} 200,50 T400,50`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="5,5"
                  />
                </svg>
              </div>
            )}

            {/* Simulated bar wave levels */}
            <div className="w-full h-full flex items-end justify-between gap-2.5 z-10 max-h-[220px]">
              {bars.map((height, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  {/* Digital decimal counter */}
                  <span className="font-mono text-[9px] text-slate-600 select-none">
                    {height}
                  </span>
                  {/* Dynamic Height bars */}
                  <div
                    style={{ height: `${height}px` }}
                    className={`w-full rounded-t-md transition-all duration-150 ${
                      isRecording 
                        ? 'bg-gradient-to-t from-indigo-500 to-emerald-600 shadow-[0_0_8px_rgba(99,102,241,0.2)]' 
                        : 'bg-indigo-500/20'
                    }`}
                  />
                  {/* Frequency label bands */}
                  <span className="font-mono text-[8px] text-slate-600 select-none border-t border-slate-200 pt-1 w-full text-center">
                    {(i * 120) + 120}H
                  </span>
                </div>
              ))}
            </div>

            <Volume2 className={`absolute top-4 right-4 w-6 h-6 text-slate-600/35 ${isRecording ? 'animate-bounce text-indigo-400' : ''}`} />
          </div>
        </div>

        {/* Right side: Spirometric Breath Stamina Test (Holding trigger) */}
        <div className="glass-card rounded-xl p-6 flex flex-col justify-between h-[400px]">
          <div>
            <h3 className="font-sans font-bold text-base mb-2 flex items-center gap-1.5 border-b border-slate-200 pb-2 text-slate-900">
              <Heart className="text-rose-500 w-4.5 h-4.5" />
              Spirometric Calibration
            </h3>
            <p className="font-label text-xs text-slate-600 mt-1 leading-relaxed">
              Have the patient inhale deeply, then press and <strong>hold down</strong> the trigger button below to map chest wall expansion. Release immediately upon exhaustion.
            </p>
          </div>

          {/* Interactive hold target sphere */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
            <button
              id="breath-hold-test-btn"
              onMouseDown={handleStartBreathTest}
              onMouseUp={handleStopBreathTest}
              onMouseLeave={isHoldingBreath ? handleStopBreathTest : undefined}
              onTouchStart={handleStartBreathTest}
              onTouchEnd={handleStopBreathTest}
              className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-200 outline-none ${
                isHoldingBreath
                  ? 'bg-rose-500/10 border-rose-500 shadow-[0_0_24px_rgba(239,68,68,0.2)] scale-95 text-rose-350 font-semibold'
                  : 'bg-slate-100 hover:bg-slate-200 border-indigo-500 hover:bg-slate-200 hover:bg-slate-300 hover:scale-102 shadow-sm text-slate-800'
              }`}
            >
              <Activity className={`w-6 h-6 ${isHoldingBreath ? 'text-rose-500 animate-spin' : 'text-indigo-400'}`} />
              <span className="font-label text-[10px] font-bold mt-1 uppercase tracking-wider text-center leading-tight">
                {isHoldingBreath ? 'HOLDING...' : 'HOLD TO TEST'}
              </span>
            </button>

            {/* Display time score live */}
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-slate-900">
                {holdProgress} <span className="text-xs font-sans text-slate-600">seconds</span>
              </div>
              <span className="font-label text-[10px] text-slate-600">Passive lung expansion threshold</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 text-[11px] text-slate-600 font-label flex items-center justify-between">
            <span>Peak capacity registered:</span>
            <span className="font-mono text-indigo-400 font-bold">{breathHold} sec</span>
          </div>
        </div>
      </div>
    </div>
  );
}
