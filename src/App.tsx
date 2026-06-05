import { useState, useMemo } from "react";
import { useAuth } from "@clerk/clerk-react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import EpidemiologyView from "./views/EpidemiologyView";
import EyeScanView from "./views/EyeScanView";
import AudioScanView from "./views/AudioScanView";
import KinematicScanView from "./views/KinematicScanView";
import DashboardOverview from "./views/DashboardOverview";
import FamilyLedgerView from "./views/FamilyLedgerView";
import RecordsView from "./views/RecordsView";
import SupportView from "./views/SupportView";
import ProfileView from "./views/ProfileView";
import SignInView from "./views/SignInView";
import GlobalChatBot from "./components/GlobalChatBot";
import { Tab, Patient } from "./types";
import { INITIAL_PATIENTS } from "./data";
import { ArrowLeft } from "lucide-react";

export default function App() {
  const { isLoaded, isSignedIn } = useAuth();

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [patients, setPatients] = useState<Patient[]>(INITIAL_PATIENTS);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("P-1092");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const [activeModule, setActiveModule] = useState<
    "eye" | "audio" | "kinematic" | null
  >(null);

  const activePatient = useMemo(() => {
    return patients.find((p) => p.id === selectedPatientId) || patients[0];
  }, [patients, selectedPatientId]);

  const handleUpdatePatientStatus = (
    patientId: string,
    status: "Stable" | "Observation" | "Critical",
  ) => {
    setPatients((prevList) =>
      prevList.map((p) => {
        if (p.id === patientId) {
          const heartRate =
            status === "Critical" ? 98 : status === "Observation" ? 74 : 64;
          const temperature =
            status === "Critical"
              ? 38.8
              : status === "Observation"
                ? 37.1
                : 36.6;
          const oxygenLevel =
            status === "Critical" ? 93 : status === "Observation" ? 97 : 99;
          const bloodPressure =
            status === "Critical"
              ? "148/94"
              : status === "Observation"
                ? "120/78"
                : "112/70";

          return {
            ...p,
            status,
            vitals: {
              ...p.vitals,
              heartRate,
              temperature,
              oxygenLevel,
              bloodPressure,
            },
          };
        }
        return p;
      }),
    );
  };

  const handleUpdatePatientScan = (
    patientId: string,
    scanType: "eye" | "audio" | "kinematic",
    metrics: any,
  ) => {
    setPatients((prevList) =>
      prevList.map((p) => {
        if (p.id === patientId) {
          return {
            ...p,
            scans: {
              ...p.scans,
              [scanType]: metrics,
            },
          };
        }
        return p;
      }),
    );
  };

  const handleSelectModule = (mod: "eye" | "audio" | "kinematic") => {
    setActiveModule(mod);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExitModule = () => {
    setActiveModule(null);
  };

  const renderActiveView = () => {
    if (activeTab === "dashboard" && activeModule) {
      const handleBackBtn = (
        <button
          onClick={handleExitModule}
          className="mb-6 flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-emerald-600 border border-slate-200 hover:border-emerald-600/20 rounded-lg text-xs font-label font-bold cursor-pointer transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to System Clinics
        </button>
      );

      switch (activeModule) {
        case "eye":
          return (
            <div className="space-y-4 animate-fade-in">
              {handleBackBtn}
              <EyeScanView
                selectedPatient={activePatient}
                onUpdatePatientScan={handleUpdatePatientScan}
              />
            </div>
          );
        case "audio":
          return (
            <div className="space-y-4 animate-fade-in">
              {handleBackBtn}
              <AudioScanView
                selectedPatient={activePatient}
                onUpdatePatientScan={handleUpdatePatientScan}
              />
            </div>
          );
        case "kinematic":
          return (
            <div className="space-y-4 animate-fade-in">
              {handleBackBtn}
              <KinematicScanView
                selectedPatient={activePatient}
                onUpdatePatientScan={handleUpdatePatientScan}
              />
            </div>
          );
      }
    }

    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardOverview
            selectedPatient={activePatient}
            setActiveTab={setActiveTab}
            onUpdatePatientStatus={handleUpdatePatientStatus}
            onSelectModule={handleSelectModule}
          />
        );
      case "ledger":
        return <FamilyLedgerView />;
      case "records":
        return <RecordsView />;
      case "epidemiology":
        return <EpidemiologyView searchTerm={searchTerm} />;
      case "support":
        return <SupportView />;
      case "profile":
        return <ProfileView />;
      default:
        return (
          <DashboardOverview
            selectedPatient={activePatient}
            setActiveTab={setActiveTab}
            onUpdatePatientStatus={handleUpdatePatientStatus}
            onSelectModule={handleSelectModule}
          />
        );
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────────
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
            Initialising BioSync...
          </span>
        </div>
      </div>
    );
  }

  // ── Auth gate ────────────────────────────────────────────────────────────────
  if (!isSignedIn) {
    return <SignInView />;
  }

  // ── Authenticated app ────────────────────────────────────────────────────────
  return (
    <div className="bg-white text-slate-900 min-h-screen flex flex-col font-sans overflow-x-hidden antialiased relative">
      {/* Absolute Neon Glow Mesh Canvas */}
      <div className="mesh-bg animate-pulse duration-[8s] z-0" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:32px_32px]" />

      {/* Global Floating BioSync Assistant — visible on every page */}
      <GlobalChatBot />

      {/* Top Header Navigation */}
      <div className="relative z-20">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          patients={patients}
          selectedPatientId={selectedPatientId}
          setSelectedPatientId={setSelectedPatientId}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onExitModule={handleExitModule}
          onSelectModule={handleSelectModule}
        />
      </div>

      {/* Main Core Container */}
      <div className="flex-1 flex flex-col min-h-screen pb-20 relative z-10 w-full pl-0">
        <main className="flex-1 p-6 md:px-10 max-w-[1500px] w-full mx-auto">
          {renderActiveView()}
        </main>

        <Footer />
      </div>
    </div>
  );
}
