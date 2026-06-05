import {
  Search,
} from "lucide-react";
import { UserButton } from "@clerk/clerk-react";
import { Tab, Patient } from "../types";

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  patients: Patient[];
  selectedPatientId: string;
  setSelectedPatientId: (id: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  onExitModule?: () => void;
  onSelectModule?: (mod: "eye" | "audio" | "kinematic") => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  patients,
  selectedPatientId,
  setSelectedPatientId,
  searchTerm,
  setSearchTerm,
  onExitModule,
  onSelectModule,
}: HeaderProps) {
  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const navigationTabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "ledger", label: "Family Ledger" },
    { id: "records", label: "Medical Records" },
    { id: "epidemiology", label: "Epidemiology" },
    { id: "support", label: "Support" },
    { id: "profile", label: "Clinical Profile" },
  ];

  const handleTabClick = (tabId: Tab) => {
    setActiveTab(tabId);
    if (onExitModule) {
      onExitModule();
    }
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const term = searchTerm.toLowerCase().trim();
      if (!term) return;

      if (term.includes("oculo") || term.includes("eye")) {
        if (onSelectModule) onSelectModule("eye");
        setSearchTerm("");
        return;
      }
      if (term.includes("aura") || term.includes("audio") || term.includes("breath")) {
        if (onSelectModule) onSelectModule("audio");
        setSearchTerm("");
        return;
      }
      if (term.includes("neuro") || term.includes("kinematic") || term.includes("trace")) {
        if (onSelectModule) onSelectModule("kinematic");
        setSearchTerm("");
        return;
      }

      const tabMatch = navigationTabs.find(
        (t) => t.label.toLowerCase().includes(term) || t.id.toLowerCase().includes(term)
      );
      if (tabMatch) {
        handleTabClick(tabMatch.id);
        setSearchTerm("");
        return;
      }

      const patientMatch = patients.find((p) =>
        p.name.toLowerCase().includes(term)
      );
      if (patientMatch) {
        setSelectedPatientId(patientMatch.id);
        setSearchTerm("");
        return;
      }
      
      // Default fallback: switch to epidemiology to search diseases
      if (activeTab !== "epidemiology") {
        handleTabClick("epidemiology");
      }
    }
  };

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-45 w-full transition-colors duration-200">
      <div className="flex flex-col lg:flex-row lg:items-center px-6 lg:px-10 py-5 gap-6 max-w-[1600px] mx-auto relative">
        {/* Left Side: Brand Logo and Title */}
        <div 
          onClick={() => window.location.href = '/'}
          className="font-sans font-black text-[24px] tracking-wide text-emerald-600 uppercase relative z-10 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        >
          BIOSYNC.
        </div>

        {/* Center: Clean Text Navigation Tabs */}
        <nav className="flex flex-col gap-1 flex-1 lg:ml-8 xl:ml-12 lg:mb-2">
          <div className="flex items-center gap-6 md:gap-10">
            <span
              onClick={() => handleTabClick("dashboard")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "dashboard"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Dashboard
            </span>
            <span
              onClick={() => handleTabClick("ledger")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "ledger"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Family Ledger
            </span>
            <span
              onClick={() => handleTabClick("records")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "records"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Medical Records
            </span>
          </div>
          <div className="flex items-center gap-6 md:gap-10 mt-3">
            <span
              onClick={() => handleTabClick("epidemiology")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "epidemiology"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Epidemiology
            </span>
            <span
              onClick={() => handleTabClick("support")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "support"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Support
            </span>
            <span
              onClick={() => handleTabClick("profile")}
              className={`text-[16px] font-sans pb-0.5 cursor-pointer ${
                activeTab === "profile"
                  ? "font-bold text-slate-900 border-b-[2px] border-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-900"
              }`}
            >
              Clinical Profile
            </span>
          </div>
        </nav>

        {/* Right Side: Search and Patient switcher styled as action button */}
        <div className="flex items-center gap-4 shrink-0 mb-4 lg:mb-0 lg:-mt-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearch}
              className="bg-slate-50 border border-slate-200 rounded-lg pl-4 pr-10 py-2.5 text-[14px] w-[220px] focus:outline-none focus:border-slate-300 xl:block text-slate-800 placeholder:text-slate-400 shadow-sm transition-all focus:w-[240px]"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 xl:block pointer-events-none" />
          </div>

          <div className="flex items-center">
            <button className="bg-[#6345ed] hover:bg-[#5235cc] text-white font-sans text-[14px] font-medium py-2.5 px-6 rounded-lg outline-none transition-all cursor-pointer shadow-md ml-2 whitespace-nowrap">
              Active: {selectedPatient?.name || "Eleanor Vance"}
            </button>
          </div>

          {/* Clinician Avatar — Clerk UserButton (sign out, manage account) */}
          <div className="relative ml-1">
            <UserButton
              appearance={{
                elements: {
                  userButtonAvatarBox: "w-10 h-10 border border-slate-200 shadow-sm",
                  userButtonPopoverCard: "shadow-xl border border-slate-200 rounded-xl",
                },
              }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
