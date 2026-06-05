import React, { useState, useEffect } from 'react';
import { generateBioSyncPDF, getScanParameters } from '../utils/generateBioSyncPDF';
import { Users, CheckCircle2, AlertCircle, Calendar, Sparkles, TrendingUp, ChevronRight, Activity, Eye, Mic, Heart, Lock, Info, PenTool } from 'lucide-react';

interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  gender?: 'male' | 'female';
  age?: number;
  status: 'Optimal' | 'All Clear' | 'Pending Checking';
  statusLabel: string;
  avatar: string;        // initials fallback
  avatarImage?: string;  // photo avatar path
  lastActive: string;
  scans: {
    eye?: { score: number; date: string };
    audio?: { score: number; date: string };
    kinematic?: { score: number; date: string };
  };
  trend: number[];
}

/** Auto-assign a photo avatar based on gender, age and relation */
function getAutoAvatar(relation: string, gender?: 'male' | 'female', age?: number): string {
  const rel = relation.toLowerCase();
  // Elder relations
  if (rel.includes('elder') || rel.includes('grandparent') || (age !== undefined && age >= 55)) {
    return gender === 'female' ? '/avatars/avatar-elder-female.png' : '/avatars/avatar-elder-male.png';
  }
  // Child
  if (rel === 'child' || (age !== undefined && age <= 11)) {
    return '/avatars/avatar-child.png';
  }
  // Teenage
  if (age !== undefined && age >= 12 && age <= 18) {
    return gender === 'female' ? '/avatars/avatar-teen-girl.png' : '/avatars/avatar-teen-boy.png';
  }
  // Parent (likely older adult)
  if (rel === 'parent') {
    return gender === 'female' ? '/avatars/avatar-elder-female.png' : '/avatars/avatar-elder-male.png';
  }
  // Default adult
  return gender === 'female' ? '/avatars/avatar-adult-female.png' : '/avatars/avatar-adult-male.png';
}

const DEFAULT_MEMBERS: FamilyMember[] = [
  {
    id: 'admin-pa',
    name: 'Primary Admin (PA)',
    relation: 'Self',
    gender: 'male',
    age: 35,
    status: 'Optimal',
    statusLabel: 'Optimal',
    avatar: 'PA',
    avatarImage: '/avatars/avatar-adult-male.png',
    lastActive: '2 hours ago',
    scans: {
      eye: { score: 98.24, date: 'Apr 8' },
      audio: { score: 96.12, date: 'Apr 6' },
      kinematic: { score: 94.87, date: 'Apr 5' }
    },
    trend: [92, 94, 93, 95, 96, 98]
  },
  {
    id: 'family-nt',
    name: 'Nitya',
    relation: 'Family Member',
    gender: 'female',
    age: 28,
    status: 'All Clear',
    statusLabel: 'All Clear',
    avatar: 'NT',
    avatarImage: '/avatars/avatar-adult-female.png',
    lastActive: '1 day ago',
    scans: {
      eye: { score: 97.56, date: 'Apr 7' },
      audio: { score: 95.34, date: 'Apr 5' }
    },
    trend: [94, 95, 94, 96, 95, 97]
  },
  {
    id: 'elder-kb',
    name: 'Kantibhai',
    relation: 'Elder Care',
    gender: 'male',
    age: 68,
    status: 'Pending Checking',
    statusLabel: 'NeuroTrace Scan Pending',
    avatar: 'KB',
    avatarImage: '/avatars/avatar-elder-male.png',
    lastActive: '3 hours ago',
    scans: {
      eye: { score: 89.45, date: 'Apr 5' },
      audio: { score: 91.23, date: 'Apr 4' }
    },
    trend: [87, 88, 86, 89, 90, 89]
  }
];

export default function FamilyLedgerView() {
  const [members, setMembers] = useState<FamilyMember[]>(() => {
    try {
      const saved = localStorage.getItem('biosync_family_members');
      if (saved) {
        const parsed: FamilyMember[] = JSON.parse(saved);
        // Merge: always use fresh DEFAULT_MEMBERS (with updated avatarImages), then append user-added extras
        const defaultIds = new Set(DEFAULT_MEMBERS.map(m => m.id));
        const extras = parsed
          .filter(m => !defaultIds.has(m.id))
          .map(m => ({
            ...m,
            // Backfill avatarImage for old stored members that were saved without one
            avatarImage: m.avatarImage ?? getAutoAvatar(m.relation, m.gender, m.age),
          }));
        return [...DEFAULT_MEMBERS, ...extras];
      }
    } catch {
      // ignore parse errors
    }
    return DEFAULT_MEMBERS;
  });

  // Persist members to localStorage whenever the list changes
  useEffect(() => {
    try {
      localStorage.setItem('biosync_family_members', JSON.stringify(members));
    } catch {
      // ignore storage errors (e.g. private browsing quota)
    }
  }, [members]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('Spouse');
  const [newMemberGender, setNewMemberGender] = useState<'male' | 'female'>('male');
  const [newMemberAge, setNewMemberAge] = useState<string>('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [inviteSent, setInviteSent] = useState(false);
  const [inviteToast, setInviteToast] = useState<{ name: string; email: string } | null>(null);
  const [selectedHistoryMember, setSelectedHistoryMember] = useState<FamilyMember | null>(null);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;

    const parsedAge = newMemberAge ? parseInt(newMemberAge, 10) : undefined;
    const autoAvatar = getAutoAvatar(newMemberRelation, newMemberGender, parsedAge);

    const newMember: FamilyMember = {
      id: `m-${Date.now()}`,
      name: newMemberName,
      relation: newMemberRelation,
      gender: newMemberGender,
      age: parsedAge,
      status: 'Pending Checking',
      statusLabel: 'Invitation Sent — Awaiting Onboarding',
      avatar: newMemberName.slice(0, 2).toUpperCase(),
      avatarImage: autoAvatar,
      lastActive: 'Invited just now',
      scans: {},
      trend: [0, 0, 0, 0, 0, 0]
    };

    setMembers(prev => [...prev, newMember]);
    setInviteToast({ name: newMemberName, email: newMemberEmail });
    setInviteSent(true);

    // Reset and close modal after short delay
    setTimeout(() => {
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberRelation('Spouse');
      setNewMemberGender('male');
      setNewMemberAge('');
      setInviteSent(false);
      setShowAddModal(false);
    }, 2200);

    // Auto-dismiss toast after 5 seconds
    setTimeout(() => setInviteToast(null), 5000);
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-900">
      {/* View Header — Hero Banner */}
      <div className="relative flex flex-col md:flex-row rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white" style={{ height: '370px' }}>
        
        {/* Left: Title + Description */}
        <div className="flex-1 p-8 flex flex-col justify-center z-10">
          <h1 className="font-sans font-bold text-3xl tracking-tight text-slate-900 mb-1">
            Family <span className="font-serif italic text-emerald-600">Ledger</span>
          </h1>
          <p className="font-label text-sm text-slate-600 font-semibold mb-4">
            Centralized health monitoring for your connected care network
          </p>
          <div className="text-[11.5px] text-slate-600 leading-relaxed bg-emerald-600/5 border border-emerald-600/15 rounded-xl p-3.5 shadow-sm font-medium">
            <span className="font-bold text-slate-800 block mb-1">Ledger Objective & Telemetry Baseline Goals:</span>
            BioSync aggregates weekly baseline health metrics across linked profiles using built-in sensor telemetry to compile a unified 6-Month Health Index. This index integrates OculoScan camera tracking for cognitive focus and AuraBreath voice acoustics for cardiorespiratory stability. Finally, NeuroTrace kinematic mapping tracks tremors and coordination latencies to evaluate cognitive motor control.
          </div>
        </div>

        {/* Right: Family Hero Image — 58% width to match target ratio */}
        <div className="relative flex-shrink-0" style={{ width: '62%' }}>
          <img
            src="/family-ledger-hero.jpg"
            alt="Family using BioSync together"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: 'left center' }}
          />
          {/* Soft left-side gradient fade to blend with white card */}
          <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent pointer-events-none" />

          {/* Add Member button — bottom-right of image */}
          <div className="absolute bottom-5 right-5">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-label text-xs font-bold cursor-pointer transition-all shadow-lg"
            >
              <Users className="w-4 h-4" />
              Add Member
            </button>
          </div>
        </div>

      </div>

      {/* Aggregate Family Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 backdrop-blur-md">
        <div className="space-y-1">
          <span className="font-label text-xs text-slate-600 uppercase tracking-wider block">Connected Care</span>
          <div className="font-mono text-2xl font-bold flex items-baseline gap-1.5 text-slate-900">
            {members.length} <span className="text-xs font-sans text-slate-600 font-normal">Members</span>
          </div>
        </div>
        <div className="space-y-1 border-l border-slate-200 pl-4 md:pl-5">
          <span className="font-label text-xs text-slate-600 uppercase tracking-wider block">Optimal Health</span>
          <div className="font-mono text-2xl font-bold flex items-baseline gap-1.5 text-emerald-600">
            {members.filter(m => m.status !== 'Pending Checking').length} <span className="text-xs font-sans text-slate-600 font-normal">Active</span>
          </div>
        </div>
        <div className="space-y-1 border-l border-slate-200 pl-4 md:pl-5">
          <span className="font-label text-xs text-slate-600 uppercase tracking-wider block">Pending Actions</span>
          <div className="font-mono text-2xl font-bold flex items-baseline gap-1.5 text-amber-600">
            {members.filter(m => m.status === 'Pending Checking').length} <span className="text-xs font-sans text-slate-600 font-normal">Required</span>
          </div>
        </div>
        <div className="space-y-1 border-l border-slate-200 pl-4 md:pl-5">
          <span className="font-label text-xs text-slate-600 uppercase tracking-wider block">Total Scans Ledger</span>
          <div className="font-mono text-2xl font-bold flex items-baseline gap-1.5 text-emerald-600">
            9 <span className="text-xs font-sans text-slate-600 font-normal">completed</span>
          </div>
        </div>
      </div>

      {/* Split Multi-Column Grid showing Member Cards & Information Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
        
        {/* Left Column: Family Member Cards */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Heart className="w-5 h-5 text-emerald-600 animate-pulse" />
            <h2 className="font-sans font-bold text-lg text-slate-900">Active Care Circles</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {members.map((member) => (
              <div key={member.id} className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 flex flex-col justify-between hover:border-emerald-600/30 hover:shadow-lg hover:shadow-emerald-600/5 transition-all duration-300">
                
                {/* Header part */}
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      {/* Photo Avatar — circular, fills full circle */}
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-emerald-600/30 flex-shrink-0 bg-emerald-600/10 flex items-center justify-center">
                        {member.avatarImage ? (
                          <img
                            src={member.avatarImage}
                            alt={member.name}
                            className="w-full h-full object-cover scale-[1.10]"
                          />
                        ) : (
                          <span className="text-emerald-600 font-mono font-bold text-sm">{member.avatar}</span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-sans font-bold text-base text-slate-900">{member.name}</h3>
                        <span className="font-label text-xs text-slate-600">{member.relation}</span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-label uppercase tracking-wide border ${
                      member.status === 'Optimal'
                        ? 'bg-emerald-600/10 text-emerald-600 border-emerald-600/25'
                        : member.status === 'All Clear'
                        ? 'bg-emerald-600/10 text-emerald-500 border-emerald-600/25'
                        : 'bg-amber-600/10 text-amber-600 border-amber-600/25 animate-pulse'
                    }`}>
                      {member.statusLabel}
                    </span>
                  </div>

                  {/* Sparkline trend representation if they have trend */}
                  {member.trend && (
                    <div className="mb-6 pt-2">
                      <div className="flex justify-between items-center text-[10.5px] font-label text-slate-600 mb-1">
                        <span>6-Month Health Index</span>
                        <span className="font-bold font-mono text-slate-800">
                          Peak: {Math.max(...member.trend)}%
                        </span>
                      </div>
                      {(() => {
                        const W = 280, H = 44;
                        const min = Math.min(...member.trend);
                        const max = Math.max(...member.trend);
                        const range = max - min || 1;
                        const pts = member.trend.map((v, i) => ({
                          x: (i / (member.trend.length - 1)) * W,
                          y: H - ((v - min) / range) * (H - 8) - 4
                        }));
                        const polyline = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                        const area = `M${pts[0].x.toFixed(1)},${H} ` + pts.map(p => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + ` L${pts[pts.length-1].x.toFixed(1)},${H} Z`;
                        const isAmber = member.status === 'Pending Checking';
                        const strokeColor = isAmber ? '#D97706' : '#059669';
                        const fillId = `grad-${member.id}`;
                        return (
                          <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-slate-100 border border-slate-200" style={{ height: '44px' }} preserveAspectRatio="none">
                            <defs>
                              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
                                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                              </linearGradient>
                            </defs>
                            {/* Area fill */}
                            <path d={area} fill={`url(#${fillId})`} />
                            {/* Line */}
                            <polyline points={polyline} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            {/* Dots */}
                            {pts.map((p, i) => (
                              <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="white" stroke={strokeColor} strokeWidth="1.8">
                                <title>Month {i + 1}: {member.trend[i]}%</title>
                              </circle>
                            ))}
                          </svg>
                        );
                      })()}
                    </div>
                  )}

                  {/* Recent Scan checklist */}
                  <div className="space-y-3.5 border-t border-slate-200 pt-4">
                    <span className="font-label text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                      Recent Scanning Records
                    </span>

                    {/* Eye Scan */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Eye className="w-3.5 h-3.5 text-slate-600" />
                        <span>OculoScan Tracker</span>
                      </div>
                      {member.scans.eye ? (
                        <div className="font-mono text-slate-900 flex items-center gap-1.5 font-semibold">
                          <span>{member.scans.eye.score}%</span>
                          <span className="text-[10px] text-slate-600 font-label">({member.scans.eye.date})</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic font-mono">- No Scan -</span>
                      )}
                    </div>

                    {/* Audio Scan */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Mic className="w-3.5 h-3.5 text-slate-600" />
                        <span>AuraBreath Acoustics</span>
                      </div>
                      {member.scans.audio ? (
                        <div className="font-mono text-slate-900 flex items-center gap-1.5 font-semibold">
                          <span>{member.scans.audio.score}%</span>
                          <span className="text-[10px] text-slate-600 font-label">({member.scans.audio.date})</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic font-mono">- No Scan -</span>
                      )}
                    </div>

                    {/* Kinematic Scan */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Activity className="w-3.5 h-3.5 text-slate-600" />
                        <span>NeuroTrace Kinematic</span>
                      </div>
                      {member.scans.kinematic ? (
                        <div className="font-mono text-slate-900 flex items-center gap-1.5 font-semibold">
                          <span>{member.scans.kinematic.score}%</span>
                          <span className="text-[10px] text-slate-600 font-label">({member.scans.kinematic.date})</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic font-mono">- No Scan -</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer timestamp */}
                <div className="border-t border-slate-200 pt-3.5 mt-5 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Updated {member.lastActive}
                  </span>
                  <button
                    onClick={() => setSelectedHistoryMember(member)}
                    className="flex items-center gap-0.5 text-emerald-600 hover:text-emerald-500 transition cursor-pointer font-semibold font-label"
                  >
                    View History
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Goal & Information Context Panel */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Card 1: Active Ledger Goals */}
          <div className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 hover:border-emerald-600/30 transition-all shadow-sm">
            <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-emerald-600" />
              Active Ledger Goals
            </h3>
            <p className="font-label text-[11px] text-slate-600 leading-relaxed mb-5">
              Your family care group tracks real-time biometric baselines to ensure clinical health alignment, prevent chronic micro-anomalies, and secure records.
            </p>
            
            <div className="space-y-4">
              {/* Goal Item 1 */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-700 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Weekly Baseline Checks
                  </span>
                  <span className="font-mono text-emerald-600 font-bold">2 / 3 Complete</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full w-[66%]" />
                </div>
              </div>

              {/* Goal Item 2 */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-700 font-medium flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    Avg Health Index Target
                  </span>
                  <span className="font-mono text-emerald-600 font-bold">94.8% / 95%</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full w-[94%]" />
                </div>
              </div>

              {/* Goal Item 3 */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-700 font-medium flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    HIPAA Record Integrity
                  </span>
                  <span className="font-mono text-emerald-600 font-bold">100% Encrypted</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full w-full animate-pulse" />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Biometric Index Guide */}
          <div className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 hover:border-emerald-600/30 transition-all shadow-sm">
            <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-emerald-600" />
              Biometric Index Guide
            </h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/10 border border-emerald-600/20 flex items-center justify-center flex-shrink-0">
                  <Eye className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">OculoScan Tracker</h4>
                  <p className="text-[11px] text-slate-650 mt-1 leading-relaxed">
                    Measures microscopic ocular saccades and dynamic pupil light reflexes to evaluate focus indices and screen for neuro-fatigue.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/10 border border-emerald-600/20 flex items-center justify-center flex-shrink-0">
                  <Mic className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">AuraBreath Acoustic</h4>
                  <p className="text-[11px] text-slate-650 mt-1 leading-relaxed">
                    Tracks respiratory airflow patterns and voice stress profiles to check cardiorespiratory baseline consistency.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/10 border border-emerald-600/20 flex items-center justify-center flex-shrink-0">
                  <PenTool className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">NeuroTrace Kinematic</h4>
                  <p className="text-[11px] text-slate-650 mt-1 leading-relaxed">
                    Evaluates hand tremor stability, kinetic tracking accuracy, and subconscious motor reflex latencies.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Required Care & Action items */}
          <div className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 hover:border-emerald-600/30 transition-all shadow-sm">
            <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2 mb-4">
              <AlertCircle className="w-4 h-4 text-amber-600 animate-pulse" />
              Alerts & Required Care
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0 animate-bounce" />
                <div>
                  <h4 className="text-xs font-bold text-amber-700">Kantibhai: NeuroTrace Scan</h4>
                  <p className="text-[10px] text-amber-600 mt-0.5 leading-relaxed">
                    Elder care schedule requires kinematic tremor telemetry check-in to compile the weekly health baseline.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-emerald-600/5 border border-emerald-650/10 rounded-xl flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Nitya: Next Check-in</h4>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-relaxed">
                    Upcoming weekly OculoScan baseline check-in scheduled automatically for Apr 14 (3 days).
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Customer Testimonials Section */}
      <div className="mt-12 bg-[#06333c] rounded-[2rem] p-10 md:p-16 text-center shadow-xl">
        <h2 className="text-3xl font-sans font-bold text-white mb-16">
          Hear what our members are saying.
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 relative text-left">
          
          {/* Testimonial 1 */}
          <div className="bg-[#eef3f5] rounded-xl p-8 relative pt-12 shadow-sm">
            <div className="absolute -top-10 left-8 text-emerald-500">
              <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 45V20H25V10H5V45H15ZM45 45V20H55V10H35V45H45Z" fill="none" stroke="currentColor" strokeWidth="3"/>
              </svg>
            </div>
            <p className="text-lg font-serif italic text-slate-700 leading-relaxed mb-6">
              "The OculoScan and AuraBreath features genuinely surprised me. Within minutes of my first scan I had a full biometric snapshot — no clinic visit, no waiting room. Knowing I can monitor my parents' health from the Family Ledger gives me peace of mind I never had before."
            </p>
            <div>
              <p className="font-bold text-slate-900 font-sans">Arjun Mehta</p>
              <p className="text-sm text-slate-600 font-label">Software Engineer & BioSync Family Head</p>
            </div>
          </div>

          {/* Testimonial 2 */}
          <div className="bg-[#eef3f5] rounded-xl p-8 relative pt-12 shadow-sm">
            <div className="absolute -top-10 left-8 text-emerald-500">
              <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 45V20H25V10H5V45H15ZM45 45V20H55V10H35V45H45Z" fill="none" stroke="currentColor" strokeWidth="3"/>
              </svg>
            </div>
            <p className="text-lg font-serif italic text-slate-700 leading-relaxed mb-6">
              "As a caregiver for my elderly mother, BioSync's NeuroTrace Kinematic scan caught early irregularities in her movement patterns that we would have missed for months. The Family Ledger keeps every reading in one place — I just check my phone. This is what preventive healthcare should look like."
            </p>
            <div>
              <p className="font-bold text-slate-900 font-sans">Priya Nair</p>
              <p className="text-sm text-slate-600 font-label">Caregiver & Elder Care Ledger Member</p>
            </div>
          </div>

        </div>
      </div>

      {/* ── View History Modal ──────────────────────────────────── */}
      {selectedHistoryMember && (() => {
        const m = selectedHistoryMember;
        const patientId = `BSP-${m.id.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${m.avatar}`;

        type ScanRecord = { date: string; model: string; score: number; icon: string };
        const rawScans: ScanRecord[] = [
          m.scans.eye       ? { date: m.scans.eye.date,       model: 'OculoScan Tracker',    score: m.scans.eye.score,       icon: '👁' } : null,
          m.scans.audio     ? { date: m.scans.audio.date,     model: 'AuraBreath Acoustics', score: m.scans.audio.score,     icon: '🎙' } : null,
          m.scans.kinematic ? { date: m.scans.kinematic.date, model: 'NeuroTrace Kinematic', score: m.scans.kinematic.score, icon: '〰' } : null,
          m.trend[4] > 0    ? { date: `Mar ${new Date().getFullYear()}`, model: 'OculoScan Tracker',    score: m.trend[4], icon: '👁' } : null,
          m.trend[3] > 0    ? { date: `Feb ${new Date().getFullYear()}`, model: 'AuraBreath Acoustics', score: m.trend[3], icon: '🎙' } : null,
        ].filter(Boolean) as ScanRecord[];
        const last5 = rawScans.slice(0, 5);

        const handleDownloadScanPDF = (scan: ScanRecord) => {
          const { parameters, conclusion, scanModuleFull } = getScanParameters(scan.model, scan.score);
          const risk = scan.score >= 95 ? 'Low Risk' : scan.score >= 88 ? 'Moderate Risk' : 'High Risk';
          generateBioSyncPDF({
            patientId,
            patientName: m.name,
            relation: m.relation,
            age: 'N/A',
            gender: 'N/A',
            bloodType: 'N/A',
            heightCm: 'N/A',
            weightKg: 'N/A',
            emergencyContact: 'N/A',
            primaryPhysician: 'BioSync Primary Care',
            medicalHistory: 'No known chronic conditions',
            allergies: 'None on record',
            medications: 'None',
            scanDate: `${scan.date} ${new Date().getFullYear()}`,
            scanModule: scan.model,
            scanModuleFull,
            score: scan.score,
            clinicalStatus: risk,
            conclusion,
            parameters,
          });
        };

        return (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">

              {/* Modal Header */}
              <div className="bg-gradient-to-r from-[#0f0f2e] to-[#0d3b2e] px-6 py-5 flex items-start justify-between flex-shrink-0">
                <div>
                  <p className="text-emerald-300 text-[10px] font-label uppercase tracking-widest mb-0.5">BioSync Clinical Intelligence</p>
                  <h3 className="font-sans font-bold text-xl text-white leading-tight">{m.name}</h3>
                  <p className="text-slate-300 text-xs mt-1 font-label">{m.relation} · {m.statusLabel}</p>
                </div>
                <button
                  onClick={() => setSelectedHistoryMember(null)}
                  className="text-white/60 hover:text-white cursor-pointer text-2xl leading-none mt-1"
                >×</button>
              </div>

              {/* Patient ID Banner */}
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-100 border border-emerald-200 rounded-lg px-3 py-1.5 flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
                    </svg>
                    <span className="font-mono font-bold text-emerald-700 text-sm tracking-wider">{patientId}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-label">Auto-matched · Records DB</span>
                </div>
                <span className="text-[10px] text-emerald-600 font-mono font-bold">HIPAA ✓ Encrypted</span>
              </div>

              {/* Scan Records — scrollable */}
              <div className="px-6 py-5 overflow-y-auto flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
                  Last {last5.length} Scan Records — Click ⬇ to Download Individual PDF Report
                </p>

                {last5.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm font-label italic">
                    No scan records found for this member yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {last5.map((scan, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group">
                        {/* Left: icon + info */}
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{scan.icon}</span>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">{scan.model}</p>
                            <p className="text-[10px] text-slate-500 font-label mt-0.5 flex items-center gap-1">
                              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              {scan.date}
                            </p>
                          </div>
                        </div>

                        {/* Right: score + download */}
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className={`font-mono font-bold text-sm ${scan.score >= 95 ? 'text-emerald-600' : scan.score >= 88 ? 'text-amber-600' : 'text-rose-600'}`}>
                              {scan.score}%
                            </p>
                            <p className="text-[9px] text-slate-400 font-label">
                              {scan.score >= 95 ? 'Low Risk' : scan.score >= 88 ? 'Moderate' : 'High Risk'}
                            </p>
                          </div>
                          <button
                            onClick={() => handleDownloadScanPDF(scan)}
                            title={`Download PDF report for ${scan.model} on ${scan.date}`}
                            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-3 py-2 rounded-lg shadow-sm transition-all cursor-pointer opacity-80 group-hover:opacity-100"
                          >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            PDF
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <p className="text-[9px] text-slate-400 font-label leading-relaxed text-center">
                  Reports are auto-generated by BioSync AI · Preliminary screening only · Not a medical diagnosis<br/>
                  Each PDF is cryptographically sealed with SHA-256 for HIPAA audit compliance.
                </p>
              </div>

            </div>
          </div>
        );
      })()}




      {/* Invitation Sent Toast Notification */}
      {inviteToast && (
        <div className="fixed top-5 right-5 z-[9999] animate-fade-in">
          <div className="bg-emerald-700 text-white rounded-2xl shadow-2xl px-5 py-4 flex items-start gap-3 max-w-sm border border-emerald-500">
            <div className="mt-0.5 flex-shrink-0 bg-white/20 rounded-full p-1.5">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-sans font-bold text-sm leading-tight">Invitation Sent!</p>
              <p className="font-label text-xs text-emerald-100 mt-0.5 leading-snug">
                A secure onboarding link has been dispatched to <span className="font-bold text-white">{inviteToast.email}</span>.
              </p>
              <p className="font-label text-xs text-emerald-200 mt-1">
                {inviteToast.name} will appear in your ledger once they accept.
              </p>
            </div>
            <button onClick={() => setInviteToast(null)} className="text-emerald-200 hover:text-white mt-0.5 cursor-pointer text-lg leading-none">&times;</button>
          </div>
        </div>
      )}

      {/* Add Member Interactive Trigger Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            {/* Header */}
            <div className="flex items-start gap-3 mb-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex-shrink-0">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <div>
                <h3 className="font-sans font-bold text-lg text-slate-900 leading-tight">Invite a Family Member</h3>
                <p className="font-label text-xs text-slate-500 mt-0.5">They will receive a secure link to join your BioSync care ledger.</p>
              </div>
            </div>

            {inviteSent ? (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <div className="bg-emerald-100 rounded-full p-4">
                  <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="font-sans font-bold text-slate-800 text-base">Invitation Dispatched!</p>
                <p className="font-label text-xs text-slate-500 text-center">Closing in a moment…</p>
              </div>
            ) : (
              <form onSubmit={handleAddMember} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Ramesh Patel"
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm text-slate-900 transition-all"
                  />
                </div>

                {/* Relation */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Your Relation to This Person</label>
                  <select
                    required
                    value={newMemberRelation}
                    onChange={(e) => setNewMemberRelation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm text-slate-900 transition-all"
                  >
                    <option value="Spouse">Spouse</option>
                    <option value="Parent">Parent</option>
                    <option value="Child">Child</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Grandparent">Grandparent</option>
                    <option value="Guardian">Guardian / Caretaker</option>
                    <option value="Elder Care">Elder Care</option>
                    <option value="Patient">Patient</option>
                    <option value="Other">Other Family Member</option>
                  </select>
                </div>

                {/* Gender + Age — side by side */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Gender</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setNewMemberGender('male')}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          newMemberGender === 'male'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >♂ Male</button>
                      <button
                        type="button"
                        onClick={() => setNewMemberGender('female')}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          newMemberGender === 'female'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >♀ Female</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Age <span className="text-slate-400 normal-case font-normal">(optional)</span></label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={newMemberAge}
                      onChange={(e) => setNewMemberAge(e.target.value)}
                      placeholder="e.g. 45"
                      className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm text-slate-900 transition-all"
                    />
                  </div>
                </div>
                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="e.g. ramesh@example.com"
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm text-slate-900 transition-all"
                  />
                  <p className="text-xs text-slate-400 mt-1.5">📧 A personalised onboarding invitation will be sent to this address.</p>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start gap-2">
                  <svg className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
                  </svg>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    By tapping the link in their email, this person will be able to create their own BioSync account and join your family care ledger automatically.
                  </p>
                </div>

                <div className="flex gap-2 justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => { setShowAddModal(false); setNewMemberName(''); setNewMemberEmail(''); }}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600 text-xs font-semibold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white text-xs font-bold cursor-pointer shadow-sm transition-all flex items-center gap-2"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Send Invitation
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
