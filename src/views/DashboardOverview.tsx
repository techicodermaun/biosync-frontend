import { useState } from "react";
import {
  Eye,
  Wind,
  Activity,
  ArrowRight,
  BrainCircuit,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Patient, Tab } from "../types";

interface DashboardOverviewProps {
  selectedPatient: Patient;
  setActiveTab: (tab: Tab) => void;
  onUpdatePatientStatus: (
    patientId: string,
    status: "Stable" | "Observation" | "Critical",
  ) => void;
  onSelectModule: (module: "eye" | "audio" | "kinematic") => void;
}

export default function DashboardOverview({
  selectedPatient,
  setActiveTab,
  onUpdatePatientStatus,
  onSelectModule,
}: DashboardOverviewProps) {
  const [assistedQuery, setAssistedQuery] = useState("");
  const [insightResponse, setInsightResponse] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const insightsPresets = [
    {
      label: "Symptom Trajectory",
      query: `Analyze motor tremor amplitude vs vocal coordinate metrics.`,
    },
    {
      label: "Differential Prognosis",
      query: `Generate standard neural assessment differentials for Eleanor Vance.`,
    },
    {
      label: "Calibrate Risk Index",
      query: `Synthesize vitals drift metrics and establish patient risk hazard.`,
    },
  ];

  const handleQuerySubmit = (queryText: string) => {
    if (!queryText.trim()) return;
    setIsGenerating(true);
    setInsightResponse(null);

    setTimeout(() => {
      let result = "";
      const name = selectedPatient.name;
      const age = selectedPatient.age;
      const bloodP = selectedPatient.vitals.bloodPressure;

      if (
        queryText.toLowerCase().includes("tremor") ||
        queryText.toLowerCase().includes("motor")
      ) {
        result = `[BIOSYNC CLINICAL DECISION ENGINE - DIAGNOSTIC REPORT]
        SUBJECT: ${name} (Age ${age}) | ID: BC-${selectedPatient.id}
        PARAMETER: Kinematic deviation map vs coordination entropy.
        
        ANALYSIS REPORT:
        1. Neuromuscular tremors average 0.8 mm (baseline standard < 1.0 mm).
        2. Saccadic latency tracks at 210 ms (excellent reflexive recovery bounds).
        3. Trajectory coordination entropy registers at 1.12 index (Normal bounds).
        
        OUTCOME: Minimal motor pathway degradation observed. Pathological tracking is currently absent.`;
      } else {
        result = `[BIOSYNC CLINICAL DECISION ENGINE - DIAGNOSTIC REPORT]
        SUBJECT: ${name} (Age ${age}) | ID: BC-${selectedPatient.id}
        VITALS MAP: Heart Rate: ${selectedPatient.vitals.heartRate} bpm | SpO2: ${selectedPatient.vitals.oxygenLevel}%
        
        ANALYSIS REPORT:
        1. Vascular metrics: Blood Pressure is stably maintained at ${bloodP} mmHg.
        2. Core temperature registers at steady ${selectedPatient.vitals.temperature}°C bounds.
        3. Diagnosis category defined as active "${selectedPatient.status}".
        
        ADVISORY: Vitals indicators represent standard physiological state. Maintain periodic screening loop.`;
      }
      setInsightResponse(result);
      setIsGenerating(false);
    }, 1100);
  };

  return (
    <div className="space-y-12 animate-fade-in text-slate-900 pb-10">
      {/* Hero Section */}
      <div className="relative w-full grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        
        {/* Left Column */}
        <div className="col-span-1 xl:col-span-5 flex flex-col gap-8">
          {/* Top Dark Area (Hero Content) */}
          <div className="relative z-20 flex flex-col justify-center p-10 md:p-12 lg:p-14 bg-gradient-to-b from-[#0c2a23] to-[#04120e] rounded-[2rem] shadow-xl border border-[#1a4a3e] overflow-hidden">
            <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:24px_24px]"></div>

            <h1 className="relative z-10 w-[120%] text-[40px] md:text-5xl lg:text-[64px] font-black leading-[1.0] tracking-tight text-white mb-6">
              THE<br/>
              <span className="text-[#34d399]">AI DIAGNOSTIC</span><br/>
              ENGINE FOR<br/>
              PRIMARY CARE.
            </h1>
            <p className="relative z-10 text-[16px] font-medium leading-[1.7] text-emerald-50/80 mb-8 pr-6">
              See retinal pathologies. Hear respiratory anomalies. Trace neurological tremors.<br/><br/>
              BioSync runs <span className="text-emerald-300 font-semibold">OculoScan</span>, <span className="text-emerald-300 font-semibold">AuraBreath</span>, and <span className="text-emerald-300 font-semibold">NeuroTrace</span> — three edge-compute AI modules that give clinicians clinical-grade answers in minutes, not days.
            </p>

            <div className="relative z-10 flex flex-col gap-5">
              <div className="flex flex-col lg:flex-row gap-4 items-start">
                <button
                  onClick={() => window.open('https://www.youtube.com/watch?v=BIOSYNC_DEMO_URL', '_blank')}
                  className="whitespace-nowrap px-8 py-3.5 bg-[#6345ed] hover:bg-[#5235cc] text-white font-sans font-bold rounded-lg transition-all shadow-lg text-[15px] w-full lg:w-auto"
                >
                  Watch a Demo
                </button>
                <button
                  onClick={() => {
                    const el = document.getElementById('scan-modules');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      el.classList.add('ring-2', 'ring-emerald-400', 'ring-offset-4');
                      setTimeout(() => el.classList.remove('ring-2', 'ring-emerald-400', 'ring-offset-4'), 2000);
                    }
                  }}
                  className="whitespace-nowrap px-8 py-3.5 bg-[#0c2a23] border-2 border-[#6345ed] hover:bg-white/5 text-[#b4a6ff] font-sans font-bold rounded-lg transition-all shadow-sm text-[15px] w-full lg:w-auto"
                >
                  Explore Modules
                </button>
              </div>

              {/* Stat chips — fill empty space to the right of buttons */}
              <div className="flex flex-wrap gap-2">
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[11px] font-mono text-emerald-300 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  3 AI Scan Modules
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[11px] font-mono text-emerald-300 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  95.2% Avg Confidence
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[11px] font-mono text-emerald-300 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  HIPAA Compliant
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Image Area */}
        <div className="relative z-10 flex flex-col justify-center min-h-[600px] xl:min-h-[750px] col-span-1 xl:col-span-7 bg-slate-100 overflow-hidden rounded-[2rem] border border-slate-200 shadow-xl">
          <img
            src="/dna-bg.png"
            alt="AI DNA visualization"
            className="absolute inset-0 w-full h-full object-cover object-[center_30%] md:object-center opacity-95"
            referrerPolicy="no-referrer"
          />

          {/* Overlays styling */}
          <div className="absolute top-[8%] right-[5%] z-20 w-[230px] rounded-xl border border-white/40 bg-white/80 p-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 border-b border-slate-200/50 pb-2 mb-2">
              <span className="h-1.5 w-1.5 flex-shrink-0 animate-pulse rounded-full bg-emerald-500"></span>
              <span className="font-mono text-[9px] font-bold text-emerald-600 uppercase tracking-widest">LIVE · OCULOSCAN AI</span>
            </div>
            <div className="mb-2 text-[14px] font-bold leading-tight text-slate-800">
              Retinal Fundus<br />Intelligence Engine
            </div>
            <div className="text-[10px] text-slate-500 font-mono mb-2">Saccadic tracking · early pathology flags</div>
            <div className="flex items-end justify-between mt-2">
              <div className="flex items-center gap-[2px] bg-slate-800 px-2 py-1.5 rounded">
                {[3, 6, 8, 4, 10, 5, 8, 4].map((v, i) => (
                  <div key={i} className="w-[1.5px] bg-emerald-400" style={{ height: `${v * 1.5}px` }}></div>
                ))}
              </div>
              <div className="flex items-end gap-1 h-[24px]">
                {[30, 45, 70, 40, 90, 100].map((v, i) => (
                  <div key={i} className="w-[3px] bg-emerald-500 rounded-sm" style={{ height: `${v}%` }}></div>
                ))}
              </div>
            </div>
          </div>

          <div className="absolute top-[20%] left-[20%] z-10 rounded border border-white bg-white/80 p-2 shadow-md backdrop-blur-md">
            <div className="text-[13px] font-bold text-emerald-700">OculoScan</div>
            <div className="text-[10px] text-slate-500 font-mono">Retinal fundus · saccadic latency</div>
          </div>

          <div className="absolute top-[42%] left-[10%] z-10 rounded border border-white bg-white/80 p-2.5 shadow-md backdrop-blur-md min-w-[140px]">
             <div className="flex items-center gap-1.5 mb-1.5 text-[9px] font-mono text-slate-500 tracking-wider">
               <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
               MFCC · 22 BANDS
             </div>
             <div className="text-[13px] font-bold text-emerald-700 leading-none mb-1">AuraBreath</div>
             <div className="text-[10px] text-slate-500 font-mono mb-2">Pulmonary acoustics · anomaly scan</div>
             <div className="h-[4px] w-full bg-slate-200 rounded-full overflow-hidden">
               <div className="bg-emerald-500 w-[60%] h-full"></div>
             </div>
          </div>

          <div className="absolute top-[48%] right-[5%] z-20 w-[230px] rounded-xl border border-white/40 bg-white/80 p-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 pb-1.5">
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500"></span>
              <span className="font-mono text-[9px] font-bold text-slate-500 uppercase tracking-widest">AURABREATH · FFT</span>
            </div>
            <div className="mb-1 text-[14px] font-bold leading-tight text-slate-800">Pulmonary Acoustic<br />Anomaly Detection</div>
            <div className="text-[9px] font-mono text-slate-500 mb-3 tracking-wider">MFCC analysis · respiratory biomarkers</div>
            <div className="w-full bg-slate-200 h-[5px] rounded-md overflow-hidden flex shadow-inner">
              <div className="bg-emerald-400 w-[78%] h-full"></div>
            </div>
          </div>

          <div className="absolute bottom-[25%] left-[20%] z-10 rounded border border-white bg-white/80 p-2.5 shadow-md backdrop-blur-md">
            <div className="text-[14px] font-bold text-emerald-700">NeuroTrace</div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">Spiral draw · tremor amplitude map</div>
            {/* mini graph */}
            <div className="mt-2 h-[12px] w-full flex items-end justify-between">
               {[40, 20, 60, 80, 50, 90, 70].map((v, i) => (
                  <div key={i} className={`w-[2px] rounded-t-[1px] ${i%2===0?'bg-slate-400':'bg-emerald-500'}`} style={{ height: `${v}%` }}></div>
               ))}
            </div>
          </div>

          <div className="absolute bottom-[10%] left-[30%] z-10 rounded border border-white bg-white/80 px-2.5 py-1 shadow-md backdrop-blur-md">
             <div className="text-[10px] text-emerald-600 font-mono font-bold">HIPAA · GDPR COMPLIANT</div>
          </div>



          <div className="absolute bottom-[8%] right-[5%] z-20 w-[230px] rounded-xl border border-white/40 bg-white/80 p-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 pb-1.5">
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500"></span>
              <span className="font-mono text-[9px] font-bold text-slate-500 uppercase tracking-widest">NEUROTRACE · KINEMATIC</span>
            </div>
            <div className="mb-1 text-[14px] font-bold leading-tight text-slate-800">Motor Tremor &amp;<br />Neural Profiling</div>
            <div className="text-[9px] font-mono text-slate-500 mb-3 tracking-wider">Spiral draw · amplitude · degradation map</div>
            <div className="flex items-end justify-end gap-1 h-[20px]">
               {[40, 55, 75, 45, 90, 80, 100].map((v, i) => (
                 <div key={i} className={`w-[4px] rounded-sm ${i > 3 ? 'bg-emerald-500' : 'bg-slate-300'}`} style={{ height: `${v}%` }}></div>
               ))}
            </div>
          </div>

        </div>
      </div>

      {/* Full-width Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-200 border border-slate-200 bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col items-center justify-center py-6 px-4 gap-1 hover:bg-slate-50 transition-colors">
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Scans Completed</span>
          <span className="font-sans font-black text-[32px] text-slate-900 leading-none">2</span>
          <span className="font-mono text-[10px] text-emerald-600 uppercase tracking-wider">OculoScan · AuraBreath</span>
        </div>
        <div className="flex flex-col items-center justify-center py-6 px-4 gap-1 hover:bg-slate-50 transition-colors">
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Avg Confidence</span>
          <span className="font-sans font-black text-[32px] text-emerald-600 leading-none">95.2<span className="text-[18px]">%</span></span>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-wider">Across all modules</span>
        </div>
        <div className="flex flex-col items-center justify-center py-6 px-4 gap-1 hover:bg-slate-50 transition-colors">
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Modules Active</span>
          <span className="font-sans font-black text-[32px] text-slate-900 leading-none">3</span>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-wider">OculoScan · AuraBreath · NeuroTrace</span>
        </div>
        <div className="flex flex-col items-center justify-center py-6 px-4 gap-1 hover:bg-slate-50 transition-colors">
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-1">Security</span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-500" />
            <span className="font-sans font-black text-[18px] text-emerald-600 leading-none">Active</span>
          </span>
          <span className="font-mono text-[10px] text-emerald-600 uppercase tracking-wider">End-to-End Encrypted</span>
        </div>
      </div>

      {/* Grid of 3 Diagnostic Modules */}
      <div id="scan-modules" className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 rounded-2xl transition-all duration-500">
        {/* Module 1: OculoScan */}
        <div
          onClick={() => onSelectModule("eye")}
          className="group cursor-pointer rounded-3xl bg-white hover:bg-slate-50 shadow-sm border border-slate-200 p-8 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 flex flex-col justify-between min-h-[280px] relative"
        >
          <span className="absolute top-8 right-8 font-mono text-[9px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-100 uppercase tracking-wider">
            V3.2 TENSOR
          </span>
          <div>
            <div className="flex items-start mb-6">
              <div className="w-14 h-14 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
                <Eye className="w-6 h-6" />
              </div>
            </div>
            <h3 className="font-sans font-bold text-[20px] text-slate-900 mb-2">OculoScan</h3>
            <p className="font-sans text-[14px] text-slate-500 leading-relaxed font-medium">
              Fundus imaging analysis for early detection of retinal pathologies. High-confidence Tensor evaluation.
            </p>
          </div>
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
            <span className="font-mono text-[11px] text-slate-400 uppercase tracking-wider">Last: <span className="text-emerald-600 font-bold">98.4%</span></span>
            <span className="flex items-center gap-1 text-[13px] font-bold text-emerald-600 group-hover:gap-2 transition-all">
              Launch Scan <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Module 2: AuraBreath */}
        <div
          onClick={() => onSelectModule("audio")}
          className="group cursor-pointer rounded-3xl bg-white hover:bg-slate-50 shadow-sm border border-slate-200 p-8 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 flex flex-col justify-between min-h-[280px] relative"
        >
          <span className="absolute top-8 right-8 font-mono text-[9px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-100 uppercase tracking-wider">
            EDGE FFT
          </span>
          <div>
            <div className="flex items-start mb-6">
              <div className="w-14 h-14 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
                <Wind className="w-6 h-6" />
              </div>
            </div>
            <h3 className="font-sans font-bold text-[20px] text-slate-900 mb-2">AuraBreath</h3>
            <p className="font-sans text-[14px] text-slate-500 leading-relaxed font-medium">
              Pulmonary acoustic analysis utilizing MFCCs for respiratory health monitoring and anomaly detection.
            </p>
          </div>
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
            <span className="font-mono text-[11px] text-slate-400 uppercase tracking-wider">Last: <span className="text-emerald-600 font-bold">92.1%</span></span>
            <span className="flex items-center gap-1 text-[13px] font-bold text-emerald-600 group-hover:gap-2 transition-all">
              Launch Scan <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Module 3: NeuroTrace */}
        <div
          onClick={() => onSelectModule("kinematic")}
          className="group cursor-pointer rounded-3xl bg-white hover:bg-slate-50 shadow-sm border border-slate-200 p-8 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 flex flex-col justify-between min-h-[280px] relative"
        >
          <span className="absolute top-8 right-8 font-mono text-[9px] text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded border border-amber-100 uppercase tracking-wider">
            CALIBRATING
          </span>
          <div>
            <div className="flex items-start mb-6">
              <div className="w-14 h-14 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
                <Activity className="w-6 h-6" />
              </div>
            </div>
            <h3 className="font-sans font-bold text-[20px] text-slate-900 mb-2">NeuroTrace</h3>
            <p className="font-sans text-[14px] text-slate-500 leading-relaxed font-medium">
              Kinematic spiral Edge-Compute analysis for neurological tremor and motor degradation detection.
            </p>
          </div>
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
            <span className="font-mono text-[11px] text-slate-400 uppercase tracking-wider">Status: <span className="text-amber-500 font-bold">Calibrating</span></span>
            <span className="flex items-center gap-1 text-[13px] font-bold text-emerald-600 group-hover:gap-2 transition-all">
              Launch Scan <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>

      {/* Recent Diagnostic Scans Timeline Container */}
      <div className="border border-slate-200 bg-slate-100 hover:bg-slate-50 transition-colors rounded-2xl p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600/10 text-emerald-600 border border-emerald-600/20 rounded-full flex items-center justify-center">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold text-emerald-600 block uppercase tracking-wider">
                COHORT CONTEXT: {selectedPatient.name}
              </span>
              <h2 className="font-sans font-bold text-lg text-slate-900 mt-0.5 tracking-tight">
                Recent Diagnostic Activity
              </h2>
            </div>
          </div>
        </div>

        {/* Clean Data Table approach */}
        <div className="overflow-x-auto pb-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider font-sans">
                <th className="pb-3 pl-4">Scan ID</th>
                <th className="pb-3">Modality</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 pr-4">Confidence Score</th>
              </tr>
            </thead>
            <tbody className="text-sm font-mono text-slate-800">
              <tr className="border-b border-slate-100 hover:bg-white transition-colors">
                <td className="py-4 pl-4 font-semibold">#882-A</td>
                <td className="py-4 font-sans">OculoScan</td>
                <td className="py-4">
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-sans font-bold text-[11px] uppercase tracking-wider rounded-md border border-emerald-200">
                    Completed
                  </span>
                </td>
                <td className="py-4 pr-4">98.4%</td>
              </tr>
              <tr className="border-b border-slate-100 hover:bg-white transition-colors">
                <td className="py-4 pl-4 font-semibold">#883-B</td>
                <td className="py-4 font-sans">AuraBreath</td>
                <td className="py-4">
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-sans font-bold text-[11px] uppercase tracking-wider rounded-md border border-emerald-200">
                    Completed
                  </span>
                </td>
                <td className="py-4 pr-4">92.1%</td>
              </tr>
              <tr className="hover:bg-white transition-colors">
                <td className="py-4 pl-4 font-semibold">#884-C</td>
                <td className="py-4 font-sans">NeuroTrace</td>
                <td className="py-4">
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-sans font-bold text-[11px] uppercase tracking-wider rounded-md border border-amber-200">
                    Calibrating
                  </span>
                </td>
                <td className="py-4 pr-4 text-slate-400">N/A</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Telemetry Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 md:!mt-0 pt-5 text-[10.5px] font-mono text-slate-500 uppercase tracking-widest bg-slate-200/50 px-5 py-3 rounded-xl border border-slate-200">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-600" /> NODE:
              KARNAVATI-01
            </span>
            <span className="hidden sm:inline">|</span>
            <span>LATENCY: 12MS</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-emerald-600 font-bold">
              END-TO-END ENCRYPTION: ACTIVE
            </span>
          </div>
        </div>
      </div>


    </div>
  );
}
