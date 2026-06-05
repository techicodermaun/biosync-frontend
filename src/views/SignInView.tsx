import { SignIn } from '@clerk/clerk-react';
import { ShieldCheck, Activity } from 'lucide-react';

export default function SignInView() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-white">
      {/* Mesh background */}
      <div className="mesh-bg animate-pulse duration-[8s] z-0" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:32px_32px]" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-8 w-full max-w-sm px-4">
        {/* Brand */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/10 border border-emerald-600/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="font-black text-[28px] tracking-wide text-emerald-600 uppercase">
              BIOSYNC.
            </span>
          </div>
          <p className="text-sm text-slate-500 font-label">
            Clinical-grade AI diagnostics platform
          </p>
        </div>

        {/* Clerk SignIn component — inherits Clerk's hosted UI */}
        <SignIn
          appearance={{
            elements: {
              card: 'shadow-xl border border-slate-200 bg-white/90 backdrop-blur rounded-2xl',
              headerTitle: 'text-slate-900 font-display font-bold',
              headerSubtitle: 'text-slate-500 font-label text-sm',
              formButtonPrimary:
                'bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-all',
              formFieldInput:
                'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20 rounded-lg text-slate-900',
              footerActionLink: 'text-emerald-600 hover:text-emerald-700 font-semibold',
              socialButtonsBlockButton:
                'border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg',
            },
          }}
          routing="hash"
        />

        {/* Trust badge */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-label">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          End-to-end encrypted · HIPAA-aware architecture
        </div>
      </div>
    </div>
  );
}
