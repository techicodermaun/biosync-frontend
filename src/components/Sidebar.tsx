import { LayoutDashboard, Globe, Eye, Mic, Accessibility } from 'lucide-react';
import { Tab } from '../types';

interface SidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const navItems = [
    { id: 'dashboard' as Tab, label: 'Patient Console', icon: LayoutDashboard },
    { id: 'epidemiology' as Tab, label: 'Epidemiology', icon: Globe },
    { id: 'eye' as Tab, label: 'Eye Scan', icon: Eye },
    { id: 'audio' as Tab, label: 'Audio Scan', icon: Mic },
    { id: 'kinematic' as Tab, label: 'Kinematic Scan', icon: Accessibility },
  ];

  return (
    <nav className="bg-slate-100 hover:bg-slate-200 backdrop-blur-xl border-r border-slate-200 h-screen fixed left-0 top-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] group hover:w-64 w-16 z-50 flex flex-col justify-between py-5 px-3">
      <div className="flex flex-col h-full">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8 px-1 overflow-hidden whitespace-nowrap">
          {/* Logo container */}
          <div className="w-8 h-8 flex-shrink-0 bg-gradient-to-tr from-emerald-600 to-emerald-500 rounded-lg flex items-center justify-center border border-slate-200 shadow-md shadow-emerald-600/10">
            <svg 
              className="w-5 h-5 text-slate-900" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <path d="M4.5 16.5c-1.5 1.26-2.5 3.19-2.5 5.5h20c0-2.31-1-4.24-2.5-5.5" />
              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z" />
              <path d="M8 12h8" />
              <path d="M12 8v8" />
            </svg>
          </div>
          <div className="flex flex-col transition-opacity duration-300 opacity-0 group-hover:opacity-100">
            <span className="font-sans text-sm font-bold text-slate-900 tracking-tight">BioSync Enterprise</span>
            <span className="font-label text-xs text-slate-600">Medical AI Platform</span>
          </div>
        </div>

        {/* Primary Navigation Item List */}
        <ul className="flex flex-col gap-2">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <li key={item.id}>
                <button
                  id={`nav-btn-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-4 p-2.5 rounded-lg transition-all active:scale-98 duration-150 cursor-pointer ${
                    isActive
                      ? 'text-emerald-600 font-semibold bg-slate-200 hover:bg-slate-300 border border-slate-200 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:bg-slate-200 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <IconComponent className="w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105" />
                  <span className="font-label text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sidebar Footer with Developer context */}
      <div className="flex items-center gap-3 px-1 overflow-hidden pointer-events-none border-t border-slate-200 pt-4">
        <div className="w-8 h-8 rounded-full bg-emerald-600/10 flex items-center justify-center border border-emerald-600/25 flex-shrink-0">
          <span className="text-[10px] font-mono text-emerald-600 font-bold animate-pulse">BS</span>
        </div>
        <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
          <span className="font-label text-[10px] text-slate-600">Operator Cons.</span>
          <span className="font-mono text-[9px] text-emerald-600">ONLINE 12ms</span>
        </div>
      </div>
    </nav>
  );
}
