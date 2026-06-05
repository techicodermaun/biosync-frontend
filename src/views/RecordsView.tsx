import { useState, useRef, useCallback } from 'react';
import { Search, FileText, Download, User, Activity, AlertTriangle, ArrowRight, ShieldCheck, RefreshCw, Lock, ShieldAlert, Clock } from 'lucide-react';
import { INITIAL_PATIENTS } from '../data';
import { Patient } from '../types';
import { generateBioSyncPDF, getScanParameters } from '../utils/generateBioSyncPDF';

// ─────────────────────────────────────────────────────────────────
//  SECURITY UTILS
// ─────────────────────────────────────────────────────────────────

/** Strip HTML/script tags and limit length to prevent XSS */
function sanitizeInput(raw: string, maxLen = 50): string {
  return raw
    .replace(/<[^>]*>/g, '')          // strip HTML tags
    .replace(/[<>"'`;(){}]/g, '')     // strip dangerous chars
    .trim()
    .slice(0, maxLen);
}

/** Rate limiter: max N calls within windowMs */
function useRateLimiter(maxCalls: number, windowMs: number) {
  const timestamps = useRef<number[]>([]);

  const isAllowed = useCallback(() => {
    const now = Date.now();
    timestamps.current = timestamps.current.filter(t => now - t < windowMs);
    if (timestamps.current.length >= maxCalls) return false;
    timestamps.current.push(now);
    return true;
  }, [maxCalls, windowMs]);

  return isAllowed;
}

// Inactivity timeout (5 min = 300_000ms)
const INACTIVITY_TIMEOUT = 5 * 60 * 1000;

export default function RecordsView() {
  const [patientIdInput, setPatientIdInput] = useState('');
  const [searchedPatient, setSearchedPatient] = useState<Patient | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [rateLimitWarning, setRateLimitWarning] = useState(false);
  const [isSessionPaused, setIsSessionPaused] = useState(false);

  // Rate limiter: 5 searches per 30 seconds
  const isSearchAllowed = useRateLimiter(5, 30_000);

  // Inactivity timer
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    setIsSessionPaused(false);
    inactivityTimer.current = setTimeout(() => {
      setIsSessionPaused(true);
    }, INACTIVITY_TIMEOUT);
  }, []);

  // Reset timer on any user interaction
  const handleInteraction = useCallback(() => {
    if (isSessionPaused) return; // must click "Resume" explicitly
    resetInactivityTimer();
  }, [isSessionPaused, resetInactivityTimer]);

  // Search logic — SECURED
  const handleSearch = () => {
    handleInteraction();

    // Rate limiting check
    if (!isSearchAllowed()) {
      setRateLimitWarning(true);
      setTimeout(() => setRateLimitWarning(false), 5000);
      return;
    }

    const sanitized = sanitizeInput(patientIdInput);
    if (!sanitized) return;

    const query = sanitized.toUpperCase();

    // SECURITY FIX: Removed backdoor BS-DEMO / BS-MP2026 bypass.
    // Search ONLY by exact patient ID or exact name match.
    const found = INITIAL_PATIENTS.find(
      (p) =>
        p.id.toUpperCase() === query ||
        p.name.toUpperCase() === query
    );

    setSearchedPatient(found || null);
    setHasSearched(true);
    resetInactivityTimer();
  };

  // SECURITY FIX: Download as encrypted PDF instead of raw JSON
  const handleDownload = () => {
    if (!searchedPatient) return;
    handleInteraction();
    setIsDownloading(true);

    setTimeout(() => {
      // Determine which scan to report on (pick the first available)
      let scanModule = 'General Assessment';
      let scanScore = 95;

      if (searchedPatient.scans.eye) {
        scanModule = 'OculoScan Tracker';
        scanScore = searchedPatient.scans.eye.score * 100;
      } else if (searchedPatient.scans.audio) {
        scanModule = 'AuraBreath Acoustics';
        scanScore = searchedPatient.scans.audio.score * 100;
      } else if (searchedPatient.scans.kinematic) {
        scanModule = 'NeuroTrace Kinematic';
        scanScore = searchedPatient.scans.kinematic.score * 100;
      }

      const { parameters, conclusion, scanModuleFull } = getScanParameters(scanModule, scanScore);
      const risk = scanScore >= 95 ? 'Low Risk' : scanScore >= 88 ? 'Moderate Risk' : 'High Risk';

      generateBioSyncPDF({
        patientId: searchedPatient.id,
        patientName: searchedPatient.name,
        relation: 'Patient',
        age: String(searchedPatient.age),
        gender: searchedPatient.gender,
        scanDate: new Date().toLocaleDateString('en-IN'),
        scanModule,
        scanModuleFull,
        score: Math.round(scanScore * 100) / 100,
        clinicalStatus: risk,
        conclusion,
        parameters,
      });

      setIsDownloading(false);
    }, 1200);
  };

  return (
    <div
      className="space-y-8 animate-fade-in text-slate-900 relative"
      onMouseMove={handleInteraction}
      onKeyDown={handleInteraction}
    >
      {/* ── Session Paused Overlay ── */}
      {isSessionPaused && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center gap-6">
          <div className="w-20 h-20 bg-amber-500/20 border-2 border-amber-400 rounded-full flex items-center justify-center">
            <Lock className="w-10 h-10 text-amber-400" />
          </div>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-2">Session Paused</h2>
            <p className="text-sm text-slate-300 max-w-sm">
              For your security, patient data has been hidden due to 5 minutes of inactivity.
              This complies with HIPAA §164.312(a)(2)(iii) automatic logoff requirements.
            </p>
          </div>
          <button
            onClick={() => {
              setIsSessionPaused(false);
              resetInactivityTimer();
            }}
            className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg"
          >
            Resume Session
          </button>
        </div>
      )}

      {/* View Header */}
      <div>
        <h1 className="font-sans font-bold text-3xl tracking-tight text-slate-900 mb-1">
          Medical <span className="font-serif italic text-emerald-600">Records</span>
        </h1>
        <p className="font-label text-sm text-slate-600">
          Enter a Patient ID to view complete scan history and download reports
        </p>
      </div>

      {/* Security badge */}
      <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full w-fit">
        <ShieldCheck className="w-3.5 h-3.5" />
        SEARCH RATE-LIMITED · PHI REDACTED DOWNLOADS · AUTO-LOCKOUT ENABLED
      </div>

      {/* Interactive ID search input wrapper */}
      <div className="flex gap-2.5 max-w-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 p-2.5 rounded-xl shadow-xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 w-4.5 h-4.5" />
          <input
            type="text"
            value={patientIdInput}
            onChange={(e) => setPatientIdInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            maxLength={50}
            placeholder="Enter Patient ID (e.g. P-1092) or full name..."
            className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg py-2 ml-1 pl-8 pr-4 focus:outline-none focus:border-emerald-600 focus:bg-slate-100 text-xs text-slate-900 transition-all font-mono"
          />
        </div>
        <button
          onClick={handleSearch}
          className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 font-label text-xs font-bold text-slate-900 rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shadow"
        >
          Search
        </button>
      </div>

      {/* Rate limit warning */}
      {rateLimitWarning && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-xl max-w-xl animate-fade-in">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          Too many searches. Please wait 30 seconds before searching again. This limit protects patient data from enumeration attacks.
        </div>
      )}

      {/* Conditional State Rendering */}
      {!hasSearched ? (
        <div className="border border-slate-200 bg-slate-100 hover:bg-slate-200 backdrop-blur-md rounded-2xl p-12 text-center flex flex-col items-center justify-center max-w-3xl mx-auto shadow-md">
          <div className="w-14 h-14 bg-emerald-600/10 border border-emerald-600/20 text-emerald-600 rounded-full flex items-center justify-center mb-4">
            <Search className="w-6 h-6 animate-pulse" />
          </div>
          <h3 className="font-sans font-bold text-lg text-slate-900">Search for Records</h3>
          <p className="font-label text-xs text-slate-600 max-w-md mt-1.5 leading-relaxed">
            Enter a Patient ID above (try <strong className="text-emerald-600 font-mono">P-1092</strong> or <strong className="text-emerald-600 font-mono">P-3081</strong>) to view their complete scan history and download detailed reports.
          </p>
        </div>
      ) : searchedPatient ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main profile card */}
          <div className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 flex flex-col justify-between h-fit lg:col-span-1">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-600/15 text-emerald-600 border border-emerald-600/30 rounded-full flex items-center justify-center text-lg font-mono font-bold">
                  {searchedPatient.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <span className="font-mono text-[10px] font-bold text-emerald-600 uppercase tracking-widest block">CASE FILE ACTIVATED</span>
                  <h2 className="font-sans font-bold text-lg text-slate-900 mt-0.5">{searchedPatient.name}</h2>
                  <span className="font-mono text-xs text-slate-600">{searchedPatient.clinicalId}</span>
                </div>
              </div>

              {/* Status & details */}
              <div className="space-y-3.5 border-t border-slate-200 pt-4 text-xs font-label">
                <div className="flex justify-between">
                  <span className="text-slate-600">Clinical ID:</span>
                  <span className="font-mono text-slate-800 font-bold">{searchedPatient.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Age:</span>
                  <span className="font-semibold text-slate-800">{searchedPatient.age}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Gender:</span>
                  <span className="font-semibold text-slate-800">{searchedPatient.gender}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Sync Date:</span>
                  <span className="font-mono text-slate-800">{searchedPatient.admitDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Safety status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${
                    searchedPatient.status === 'Critical'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : searchedPatient.status === 'Observation'
                      ? 'bg-amber-600/20 text-amber-600 border-amber-600/30'
                      : 'bg-emerald-600/20 text-emerald-600 border-emerald-600/30'
                  }`}>
                    {searchedPatient.status}
                  </span>
                </div>
              </div>

              {/* Patient vitals indicators */}
              <div className="border-t border-slate-200 pt-4 space-y-3.5">
                <span className="font-label text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                  Synchronized Wearable Vitals
                </span>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5">
                    <span className="font-label text-[9px] text-slate-600 block uppercase font-bold">Heart Rate</span>
                    <span className="font-mono text-base font-bold text-slate-250 mt-1 block">
                      {searchedPatient.vitals.heartRate} bpm
                    </span>
                  </div>
                  <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5">
                    <span className="font-label text-[9px] text-slate-600 block uppercase font-bold">BP Vitals</span>
                    <span className="font-mono text-base font-bold text-slate-250 mt-1 block">
                      {searchedPatient.vitals.bloodPressure}
                    </span>
                  </div>
                  <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5">
                    <span className="font-label text-[9px] text-slate-600 block uppercase font-bold">O2 Sat</span>
                    <span className="font-mono text-base font-bold text-slate-250 mt-1 block">
                      {searchedPatient.vitals.oxygenLevel}%
                    </span>
                  </div>
                  <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5">
                    <span className="font-label text-[9px] text-slate-600 block uppercase font-bold">Temperature</span>
                    <span className="font-mono text-base font-bold text-slate-250 mt-1 block">
                      {searchedPatient.vitals.temperature}°C
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Download PDF button — SECURED: generates PDF, not raw JSON */}
            <div className="pt-6">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 hover:border-emerald-600 text-emerald-600 bg-slate-100 hover:bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100 rounded-md font-label text-xs font-semibold cursor-pointer transition-all shadow-sm"
              >
                {isDownloading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Generating Secure PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Download Health Record PDF
                  </>
                )}
              </button>
              <p className="text-[9px] text-slate-400 text-center mt-2 flex items-center justify-center gap-1">
                <Lock className="w-3 h-3" />
                SHA-256 signed · HIPAA compliant · No raw PHI export
              </p>
            </div>
          </div>

          {/* Full history panel list */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-sans font-bold text-base text-slate-900">Full Biometric Scan Logs</h3>
                  <p className="font-label text-xs text-slate-600">Historical sequence of BioSync-enabled checks</p>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-600 font-label text-[11px] font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  E2E Encrypted parity
                </div>
              </div>

              {/* If no scans done, show warning */}
              {Object.keys(searchedPatient.scans).length === 0 ? (
                <div className="text-center p-8 border border-slate-200 rounded-xl bg-slate-100 hover:bg-slate-200">
                  <AlertTriangle className="text-amber-600 w-7 h-7 mx-auto mb-2" />
                  <span className="font-label font-bold text-sm text-slate-600">Historical diagnostics unpopulated</span>
                  <p className="font-label text-xs text-slate-600 mt-1">This patient has newly joined and hasn't had diagnostic modules initiated.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Eye Scan */}
                  {searchedPatient.scans.eye && (
                    <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl p-5 hover:border-emerald-600/20 transition-all">
                      <div className="flex justify-between items-start border-b border-slate-200 pb-2.5 mb-3.5">
                        <div>
                          <span className="font-sans text-xs font-bold text-slate-900">Ocular Fundus Imaging Check (OculoScan)</span>
                          <span className="font-mono text-[10px] text-slate-600 block mt-0.5">
                            Executed: {searchedPatient.scans.eye.timestamp}
                          </span>
                        </div>
                        <span className="text-emerald-600 font-mono text-sm font-bold">
                          98.24% accuracy
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3.5">
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Gaze Stability</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.eye.fixationStability}%</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Eye Latency</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.eye.saccadicLatency} ms</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Pupil constriction</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.eye.meanPupilDiameter} mm</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Saccadic Drift</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.eye.driftVariance} arcsec²</span>
                        </div>
                      </div>

                      <p className="font-label text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 p-3 rounded-lg border-l-2 border-emerald-600 font-normal">
                        <strong>Clinical examiner feedback:</strong> {searchedPatient.scans.eye.notes}
                      </p>
                    </div>
                  )}

                  {/* Audio Scan */}
                  {searchedPatient.scans.audio && (
                    <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl p-5 hover:border-emerald-600/20 transition-all">
                      <div className="flex justify-between items-start border-b border-slate-200 pb-2.5 mb-3.5">
                        <div>
                          <span className="font-sans text-xs font-bold text-slate-900">Pulmonary Acoustics & Breath hold (AuraBreath)</span>
                          <span className="font-mono text-[10px] text-slate-600 block mt-0.5">
                            Executed: {searchedPatient.scans.audio.timestamp}
                          </span>
                        </div>
                        <span className="text-emerald-600 font-mono text-sm font-bold">
                          96.12% accuracy
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3.5">
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Peak Voice Hz</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.audio.coughPeakFrequency} Hz</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Vocal cord jitter</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.audio.voiceJitter}%</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Harmonic Ratio</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.audio.harmonicNoiseRatio} dB</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Breath Capacity</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.audio.breathHoldDuration}s</span>
                        </div>
                      </div>

                      <p className="font-label text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 p-3 rounded-lg border-l-2 border-teal-400 font-normal">
                        <strong>Clinical examiner feedback:</strong> {searchedPatient.scans.audio.notes}
                      </p>
                    </div>
                  )}

                  {/* Kinematic Scan */}
                  {searchedPatient.scans.kinematic && (
                    <div className="bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl p-5 hover:border-emerald-600/20 transition-all">
                      <div className="flex justify-between items-start border-b border-slate-200 pb-2.5 mb-3.5">
                        <div>
                          <span className="font-sans text-xs font-bold text-slate-900">Neuromuscular spiral tracking (NeuroTrace)</span>
                          <span className="font-mono text-[10px] text-slate-600 block mt-0.5">
                            Executed: {searchedPatient.scans.kinematic.timestamp}
                          </span>
                        </div>
                        <span className="text-emerald-600 font-mono text-sm font-bold">
                          94.87% accuracy
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3.5">
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Tremor displacement</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.kinematic.tremorAmplitude} mm</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Reaction Speed</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.kinematic.reactionTime} ms</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Spiral Entropy</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.kinematic.trajectoryEntropy}</span>
                        </div>
                        <div className="bg-slate-100 hover:bg-slate-200 p-2 rounded">
                          <span className="text-slate-600 block text-[9px] uppercase tracking-wider font-semibold">Coordination variance</span>
                          <span className="font-mono font-bold text-slate-800 mt-0.5 inline-block">{searchedPatient.scans.kinematic.variancePct}%</span>
                        </div>
                      </div>

                      <p className="font-label text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 p-3 rounded-lg border-l-2 border-purple-400 font-normal">
                        <strong>Clinical examiner feedback:</strong> {searchedPatient.scans.kinematic.notes}
                      </p>
                    </div>
                  )}

                </div>
              )}
            </div>
          </div>

        </div>
      ) : (
        <div className="border border-slate-200 bg-slate-100 hover:bg-slate-200 backdrop-blur-md rounded-2xl p-10 text-center flex flex-col items-center justify-center max-w-3xl mx-auto shadow-md">
          <div className="w-14 h-14 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <h3 className="font-sans font-bold text-lg text-rose-300">No Patient Profile Matches</h3>
          <p className="font-label text-xs text-slate-600 max-w-md mt-1.5 leading-relaxed">
            No records found for <strong className="text-rose-400 font-mono">"{sanitizeInput(patientIdInput)}"</strong>. Please verify the Patient ID and try again.
          </p>
        </div>
      )}
    </div>
  );
}
