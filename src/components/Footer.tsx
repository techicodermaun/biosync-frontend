import { Mail, Facebook, Instagram, Linkedin, Twitter, Youtube, Hash } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-white border-t border-slate-200 mt-20 pt-16 z-40 transition-all font-sans relative">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 text-slate-800 mb-16">
        
        {/* Diagnostic Modalities Column */}
        <div>
          <h3 className="font-bold text-xl mb-6 text-slate-900 tracking-tight">Diagnostic Modalities</h3>
          <div className="grid grid-cols-1 gap-y-4 text-emerald-700 font-medium text-sm">
            <a href="#" className="hover:text-emerald-500 transition-colors">OculoScan (Retinal Analysis)</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">AuraBreath (Pulmonary Acoustic Analysis)</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">NeuroTrace (Kinematic Tremor Analysis)</a>
          </div>
        </div>

        {/* System Architecture Column */}
        <div className="md:border-l border-slate-200 md:pl-12">
           <h3 className="font-bold text-xl mb-6 text-slate-900 tracking-tight">System Architecture</h3>
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-emerald-700 font-medium text-sm">
            <a href="#" className="hover:text-emerald-500 transition-colors">Edge-Compute Node Infrastructure</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">End-to-End Encryption Pipeline</a>
            <a href="#" className="hover:text-emerald-500 transition-colors">Anonymized Epidemiological Sync</a>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-[#eef3f5] w-full py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
             <Mail className="w-5 h-5 text-emerald-700" />
             <span className="text-emerald-700 font-bold border-b border-emerald-700 pb-0.5 text-sm">
               BioSync Enterprise V1.2. Strictly for authorized clinical personnel.
             </span>
          </div>
          <div className="flex items-center gap-4 text-emerald-700">
            <a href="#" className="hover:text-emerald-500 transition-colors"><Facebook className="w-5 h-5" /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Instagram className="w-5 h-5" /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Linkedin className="w-5 h-5" /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Twitter className="w-5 h-5" /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Youtube className="w-5 h-5" /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Hash className="w-5 h-5" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
