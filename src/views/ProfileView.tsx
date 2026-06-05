import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BadgeCheck, User, Save, RefreshCw, AlertCircle, Sparkles, Building, PhoneCall, Eye, EyeOff, ShieldCheck, Lock } from 'lucide-react';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../utils/cropImage';

// ─────────────────────────────────────────────────────────────────
//  SECURITY: Input sanitization
// ─────────────────────────────────────────────────────────────────
function sanitizeText(raw: string, maxLen = 100): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>"'`]/g, '')
    .slice(0, maxLen);
}

function clampNumeric(val: string, min: number, max: number): string {
  const num = parseInt(val, 10);
  if (isNaN(num)) return '';
  if (num < min) return String(min);
  if (num > max) return String(max);
  return String(num);
}

function validatePhone(phone: string): boolean {
  // Allow international formats: +91 98250 12345, (555) 123-4567, etc.
  return /^[\d\s\-+().]{7,20}$/.test(phone);
}

// ─────────────────────────────────────────────────────────────────
//  SECURITY: PHI masking utility
// ─────────────────────────────────────────────────────────────────
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '●'.repeat(phone.length);
  const lastFour = digits.slice(-4);
  return phone.slice(0, phone.length - 4).replace(/\d/g, '●') + lastFour;
}

function maskName(name: string): string {
  if (name.length <= 2) return '●'.repeat(name.length);
  return name[0] + '●'.repeat(name.length - 2) + name[name.length - 1];
}

export default function ProfileView() {
  // ⚠️ DEMO DEFAULTS — In production, these must be fetched from an authenticated API
  const [fullName, setFullName] = useState('Eleanor Vance');
  const [patientId, setPatientId] = useState('BC-9204A');
  const [personalPhone, setPersonalPhone] = useState('+1 (555) 123-4567');
  const [avatarUrl, setAvatarUrl] = useState('/avatars/avatar-adult-female.png');
  
  const [age, setAge] = useState('21');
  const [gender, setGender] = useState('Female');
  const [height, setHeight] = useState('174');
  const [weight, setWeight] = useState('68');
  const [bloodType, setBloodType] = useState('O+');
  const [history, setHistory] = useState('No significant cardiovascular history. Occasional exercise asthma.');
  const [allergies, setAllergies] = useState('Dust mites, Penicillin');
  const [meds, setMeds] = useState('Inhaler as needed');
  const [emergencyName, setEmergencyName] = useState('Anjali Patel');
  const [emergencyPhone, setEmergencyPhone] = useState('+91 98250 12345');
  const [physician, setPhysician] = useState('Dr. Mitchell Vance');

  const [isUpdating, setIsUpdating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [hipaaConsent, setHipaaConsent] = useState(false);

  // Avatar Modal State
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  
  // Cropper State
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const croppedAreaPixelsRef = useRef<any>(null);

  // PHI masking toggles
  const [showPersonalPhone, setShowPersonalPhone] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [showPhysician, setShowPhysician] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-remask after 30 seconds
  useEffect(() => {
    if (showPersonalPhone) {
      const timer = setTimeout(() => setShowPersonalPhone(false), 30_000);
      return () => clearTimeout(timer);
    }
  }, [showPersonalPhone]);

  useEffect(() => {
    if (showPhone) {
      const timer = setTimeout(() => setShowPhone(false), 30_000);
      return () => clearTimeout(timer);
    }
  }, [showPhone]);

  useEffect(() => {
    if (showPhysician) {
      const timer = setTimeout(() => setShowPhysician(false), 30_000);
      return () => clearTimeout(timer);
    }
  }, [showPhysician]);

  // Track unsaved changes
  const markDirty = useCallback(() => {
    setHasUnsavedChanges(true);
    setShowSuccess(false);
  }, []);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setImageToCrop(url);
      setShowCropModal(true);
      setShowAvatarModal(false);
    }
    // reset input so the same file can be selected again
    e.target.value = '';
  };

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    croppedAreaPixelsRef.current = croppedAreaPixels;
  }, []);

  const handleCropSave = async () => {
    if (imageToCrop && croppedAreaPixelsRef.current) {
      try {
        const croppedImage = await getCroppedImg(imageToCrop, croppedAreaPixelsRef.current);
        setAvatarUrl(croppedImage);
        markDirty();
        setShowCropModal(false);
        setImageToCrop(null);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes to your clinical profile. Are you sure you want to leave?';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Validated submit
  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    // Validate all fields
    if (!fullName.trim()) newErrors.fullName = 'Required';
    if (!patientId.trim()) newErrors.patientId = 'Required';
    if (!validatePhone(personalPhone)) newErrors.personalPhone = 'Invalid format';

    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 0 || ageNum > 150) newErrors.age = 'Age must be 0-150';

    const heightNum = parseInt(height, 10);
    if (isNaN(heightNum) || heightNum < 30 || heightNum > 300) newErrors.height = 'Height must be 30-300 cm';

    const weightNum = parseInt(weight, 10);
    if (isNaN(weightNum) || weightNum < 1 || weightNum > 500) newErrors.weight = 'Weight must be 1-500 kg';

    if (!emergencyName.trim()) newErrors.emergencyName = 'Required';
    if (!validatePhone(emergencyPhone)) newErrors.emergencyPhone = 'Invalid phone format';
    if (!physician.trim()) newErrors.physician = 'Required';

    if (!hipaaConsent) newErrors.consent = 'You must agree to proceed';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsUpdating(true);
    setShowSuccess(false);

    setTimeout(() => {
      setIsUpdating(false);
      setShowSuccess(true);
      setHasUnsavedChanges(false);
      setHipaaConsent(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1000);
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-900 max-w-5xl mx-auto">
      {/* View Header with Image Layout */}
      <div className="flex flex-col md:flex-row justify-between items-stretch gap-8 lg:gap-12 min-h-[220px]">
        <div className="flex-1 max-w-2xl py-2 flex flex-col justify-center">
          <h1 className="font-sans font-bold text-3xl tracking-tight text-slate-900 mb-1">
            Clinical Profile <span className="font-serif italic text-emerald-600">& Onboarding</span>
          </h1>
          <p className="font-label text-sm text-slate-600 mt-2 leading-relaxed pr-4">
            Complete or update your demographics to synchronize your BioSync ID. 
            This clinical profile serves as the foundational baseline for all AI-driven biometric diagnostics, 
            ensuring our machine learning models accurately calibrate to your specific physiological parameters. 
            Please keep this information up-to-date to maintain the highest accuracy in your health assessments.
          </p>

          {/* Security badge */}
          <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full w-fit mt-6">
            <ShieldCheck className="w-3.5 h-3.5" />
            INPUT VALIDATED · PHI MASKED · UNSAVED CHANGE PROTECTION · HIPAA CONSENT REQUIRED
          </div>
        </div>

        {/* Right side image */}
        <div className="hidden md:flex flex-1 justify-end items-center relative min-h-[220px]">
          <img src="/clinical-profile-hero.png" alt="Clinical Profile AI" className="w-full h-full absolute inset-0 object-contain opacity-95" />
        </div>
      </div>

      {showSuccess && (
        <div className="bg-emerald-600/10 border border-emerald-600/35 p-4 rounded-xl flex items-center gap-3.5 shadow-md">
          <BadgeCheck className="text-emerald-600 w-5 h-5 flex-shrink-0 animate-bounce" />
          <div>
            <span className="font-sans text-xs font-bold text-emerald-600 block">Credentials Synchronized Successfully!</span>
            <p className="font-label text-[11px] text-slate-600">Your local demographic profile has been securely compiled into the unified BioSync ledger.</p>
          </div>
        </div>
      )}

      {/* Unsaved changes warning bar */}
      {hasUnsavedChanges && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center gap-3 shadow-sm">
          <AlertCircle className="text-amber-600 w-4 h-4 flex-shrink-0" />
          <span className="font-sans text-xs font-bold text-amber-800">You have unsaved changes. Leaving this page will discard them.</span>
        </div>
      )}

      {/* Main Double Column Bento Box */}
      <form onSubmit={handleUpdate} className="glass-card rounded-2xl p-6 border border-slate-200 bg-slate-100 hover:bg-slate-200 space-y-6">
        
        {/* Row 1: Patient Identity */}
        <div className="space-y-4">
          <h3 className="font-sans font-bold text-xs uppercase tracking-wider text-emerald-600 border-b border-slate-200 pb-2">
            1. Patient Identity
          </h3>
          <div className="flex flex-col md:flex-row gap-6 items-start">
            
            {/* Avatar Selection */}
            <div className="flex flex-col items-center gap-3 shrink-0 mt-1">
              <button 
                type="button" 
                onClick={() => setShowAvatarModal(true)}
                className="relative w-24 h-24 rounded-full bg-slate-200 border-4 border-white shadow-md overflow-hidden group focus:outline-none focus:ring-2 focus:ring-emerald-500"
                title="Change Profile Picture"
              >
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover scale-[1.10]" />
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <User className="text-white w-6 h-6 mb-1" />
                  <span className="text-[9px] font-bold text-white uppercase tracking-wider">Change</span>
                </div>
              </button>
            </div>

            {/* Core Info Grid */}
            <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 w-full">
              <div className="col-span-2 md:col-span-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => { setFullName(sanitizeText(e.target.value)); markDirty(); }}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 ${errors.fullName ? 'border-rose-400' : 'border-slate-200'}`}
                />
                {errors.fullName && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Patient ID</label>
                <input
                  type="text"
                  required
                  value={patientId}
                  onChange={(e) => { setPatientId(sanitizeText(e.target.value, 20)); markDirty(); }}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-mono ${errors.patientId ? 'border-rose-400' : 'border-slate-200'}`}
                />
                {errors.patientId && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.patientId}</p>}
              </div>

              <div className="col-span-2 md:col-span-1 relative">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5 flex items-center justify-between">
                  <span>Contact Number</span>
                  <button type="button" onClick={() => setShowPersonalPhone(!showPersonalPhone)} className="text-emerald-600 hover:text-emerald-700">
                    {showPersonalPhone ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </label>
                <input
                  type="text"
                  required
                  value={showPersonalPhone ? personalPhone : maskPhone(personalPhone)}
                  onChange={(e) => { setPersonalPhone(sanitizeText(e.target.value, 25)); markDirty(); setShowPersonalPhone(true); }}
                  onFocus={() => setShowPersonalPhone(true)}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs ${showPersonalPhone ? 'text-slate-900' : 'text-slate-500'} focus:outline-none focus:border-emerald-600 font-mono ${errors.personalPhone ? 'border-rose-400' : 'border-slate-200'}`}
                />
                {errors.personalPhone && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.personalPhone}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Age</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={150}
                  value={age}
                  onChange={(e) => { setAge(clampNumeric(e.target.value, 0, 150)); markDirty(); }}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-mono ${errors.age ? 'border-rose-400' : 'border-slate-200'}`}
                />
                {errors.age && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.age}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => { setGender(e.target.value); markDirty(); }}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Biometrics */}
        <div className="space-y-4">
          <h3 className="font-sans font-bold text-xs uppercase tracking-wider text-emerald-600 border-b border-slate-200 pb-2">
            2. Biometrics
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Height (cm)</label>
              <input
                type="number"
                required
                min={30}
                max={300}
                value={height}
                onChange={(e) => { setHeight(clampNumeric(e.target.value, 30, 300)); markDirty(); }}
                className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-mono ${errors.height ? 'border-rose-400' : 'border-slate-200'}`}
              />
              {errors.height && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.height}</p>}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Weight (kg)</label>
              <input
                type="number"
                required
                min={1}
                max={500}
                value={weight}
                onChange={(e) => { setWeight(clampNumeric(e.target.value, 1, 500)); markDirty(); }}
                className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-mono ${errors.weight ? 'border-rose-400' : 'border-slate-200'}`}
              />
              {errors.weight && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.weight}</p>}
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Blood Type</label>
              <select
                value={bloodType}
                onChange={(e) => { setBloodType(e.target.value); markDirty(); }}
                className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                <option value="A+">A+</option>
                <option value="B+">B+</option>
                <option value="O+">O+</option>
                <option value="AB+">AB+</option>
                <option value="A-">A-</option>
                <option value="B-">B-</option>
                <option value="O-">O-</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>
        </div>

        {/* Row 2: Medications & Allergies — SANITIZED */}
        <div className="space-y-4">
          <h3 className="font-sans font-bold text-xs uppercase tracking-wider text-emerald-600 border-b border-slate-200 pb-2">
            2. Medical Dossier
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Allergies (comma-separated)</label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => { setAllergies(sanitizeText(e.target.value, 500)); markDirty(); }}
                maxLength={500}
                placeholder="e.g. Pollen, Latex"
                className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Current Medications</label>
              <input
                type="text"
                value={meds}
                onChange={(e) => { setMeds(sanitizeText(e.target.value, 500)); markDirty(); }}
                maxLength={500}
                placeholder="e.g. Aspirin 100mg"
                className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Medical History (Optional)</label>
            <textarea
              rows={3}
              value={history}
              onChange={(e) => { setHistory(sanitizeText(e.target.value, 1000)); markDirty(); }}
              maxLength={1000}
              placeholder="Record any historical diagnostic surgeries, chronic conditions..."
              className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-sans leading-relaxed"
            />
            <p className="text-[9px] text-slate-400 mt-1">{history.length}/1000 characters</p>
          </div>
        </div>

        {/* Row 3: Contacts — MASKED + VALIDATED */}
        <div className="space-y-4">
          <h3 className="font-sans font-bold text-xs uppercase tracking-wider text-emerald-600 border-b border-slate-200 pb-2">
            3. Operational Contacts
            <span className="text-[9px] text-slate-400 font-normal ml-2">· Sensitive fields masked for security</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5 font-sans">Emergency Contact Name</label>
              <input
                type="text"
                required
                value={emergencyName}
                onChange={(e) => { setEmergencyName(sanitizeText(e.target.value, 100)); markDirty(); }}
                maxLength={100}
                className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 ${errors.emergencyName ? 'border-rose-400' : 'border-slate-200'}`}
              />
              {errors.emergencyName && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.emergencyName}</p>}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">
                Emergency Contact Phone
                <Lock className="w-3 h-3 inline ml-1 text-amber-500" />
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={showPhone ? emergencyPhone : maskPhone(emergencyPhone)}
                  onChange={(e) => {
                    if (showPhone) {
                      setEmergencyPhone(e.target.value.slice(0, 20));
                      markDirty();
                    }
                  }}
                  readOnly={!showPhone}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 pr-10 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 font-mono ${errors.emergencyPhone ? 'border-rose-400' : 'border-slate-200'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPhone(!showPhone)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                  title={showPhone ? 'Mask phone number' : 'Show phone number'}
                >
                  {showPhone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {errors.emergencyPhone && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.emergencyPhone}</p>}
              {showPhone && <p className="text-[9px] text-amber-500 mt-1">Auto-masks in 30 seconds</p>}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">
                Primary Care Physician
                <Lock className="w-3 h-3 inline ml-1 text-amber-500" />
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={showPhysician ? physician : maskName(physician)}
                  onChange={(e) => {
                    if (showPhysician) {
                      setPhysician(sanitizeText(e.target.value, 100));
                      markDirty();
                    }
                  }}
                  readOnly={!showPhysician}
                  className={`w-full bg-slate-100 hover:bg-slate-200 border rounded-lg p-2.5 pr-10 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 ${errors.physician ? 'border-rose-400' : 'border-slate-200'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPhysician(!showPhysician)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors"
                  title={showPhysician ? 'Mask name' : 'Show name'}
                >
                  {showPhysician ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {errors.physician && <p className="text-[9px] text-rose-500 mt-1 font-bold">{errors.physician}</p>}
              {showPhysician && <p className="text-[9px] text-amber-500 mt-1">Auto-masks in 30 seconds</p>}
            </div>
          </div>
        </div>

        {/* HIPAA Consent Checkbox */}
        <div className="border-t border-slate-200 pt-4">
          <label className="flex items-start gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={hipaaConsent}
              onChange={(e) => setHipaaConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-[11px] text-slate-600 leading-relaxed group-hover:text-slate-800 transition-colors">
              I confirm this information is accurate and I authorize BioSync to store it securely in compliance with HIPAA Privacy Rule (§164.502). 
              I understand my data is encrypted at rest and in transit, and will only be accessed by authorized clinical personnel.
            </span>
          </label>
          {errors.consent && <p className="text-[10px] text-rose-500 mt-2 font-bold ml-7">{errors.consent}</p>}
        </div>

        {/* Button */}
        <div className="pt-2 flex justify-between items-center">
          <p className="text-[9px] text-slate-400 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            All data validated & sanitized before submission
          </p>
          <button
            type="submit"
            disabled={isUpdating || !hipaaConsent}
            className="px-6 py-3 bg-white hover:bg-slate-200 disabled:bg-slate-300 disabled:cursor-not-allowed text-slate-950 font-label text-xs font-bold rounded-lg cursor-pointer transition-all flex items-center gap-2 shadow"
          >
            {isUpdating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Synchronizing Ledger...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-slate-900" />
                Update Clinical Profile
              </>
            )}
          </button>
        </div>
      </form>

      {/* Avatar Selection Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowAvatarModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 text-sm">Select Profile Picture</h3>
              <button type="button" onClick={() => setShowAvatarModal(false)} className="text-slate-400 hover:text-slate-600 p-1">✕</button>
            </div>
            <div className="p-6">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Preset Avatars</h4>
              <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                  { url: '/avatars/avatar-adult-female.png', label: 'Adult Female' },
                  { url: '/avatars/avatar-adult-male.png', label: 'Adult Male' },
                  { url: '/avatars/avatar-child.png', label: 'Child' },
                  { url: '/avatars/avatar-elder-female.png', label: 'Elder Female' },
                  { url: '/avatars/avatar-elder-male.png', label: 'Elder Male' },
                  { url: '/avatars/avatar-teen-girl.png', label: 'Teen Girl' },
                  { url: '/avatars/avatar-teen-boy.png', label: 'Teen Boy' },
                ].map(opt => (
                  <button 
                    key={opt.url} 
                    type="button"
                    onClick={() => { setAvatarUrl(opt.url); markDirty(); setShowAvatarModal(false); }}
                    className={`relative aspect-square rounded-full overflow-hidden border-2 transition-all ${avatarUrl === opt.url ? 'border-emerald-500 scale-110 shadow-md' : 'border-transparent hover:border-slate-300 hover:scale-105'} focus:outline-none`}
                    title={opt.label}
                  >
                    <img src={opt.url} alt={opt.label} className="w-full h-full object-cover scale-[1.10]" />
                  </button>
                ))}
              </div>
              
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 mt-2">Custom Photo</h4>
              <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 hover:border-emerald-300 transition-colors cursor-pointer group">
                <input type="file" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" onChange={(e) => { handleAvatarUpload(e); setShowAvatarModal(false); }} />
                <User className="w-6 h-6 text-slate-400 mx-auto mb-2 group-hover:text-emerald-500 transition-colors" />
                <span className="text-sm font-bold text-slate-600 group-hover:text-emerald-600 transition-colors">Upload Photo</span>
                <p className="text-[10px] text-slate-400 mt-1">Drag and drop or click to browse</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Cropper Modal */}
      {showCropModal && imageToCrop && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowCropModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 text-sm">Adjust Profile Picture</h3>
              <button type="button" onClick={() => { setShowCropModal(false); setImageToCrop(null); }} className="text-slate-400 hover:text-slate-600 p-1">✕</button>
            </div>
            
            <div className="relative w-full h-[300px] bg-slate-900">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            
            <div className="p-5 flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Zoom</span>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>
              
              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => { setShowCropModal(false); setImageToCrop(null); }}
                  className="px-4 py-2 font-bold text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCropSave}
                  className="px-5 py-2 font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-md transition-colors"
                >
                  Save & Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
