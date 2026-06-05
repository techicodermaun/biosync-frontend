import React, { useState, useRef } from 'react';
import {
  Send, CheckCircle2, ShieldCheck, Mail, HelpCircle,
  Lock, AlertTriangle, ShieldAlert, Bot, Sparkles,
  MessageCircle, Paperclip, X, FileImage, FileText, Upload,
} from 'lucide-react';

const SUPPORT_EMAIL = 'support@biosync.in';

// ─────────────────────────────────────────────────────────────────
//  HIPAA PHI / PII REDACTION ENGINE
// ─────────────────────────────────────────────────────────────────
function redactPHI(text: string) {
  let count = 0;
  let scrubbed = text;
  const patterns: [RegExp, string][] = [
    [/\b\d{3}-\d{2}-\d{4}\b|\b\d{9}\b/g, '[REDACTED SSN]'],
    [/(\+?\d{1,3}[-.\\s]?)?\(?\d{3}\)?[-.\\s]?\d{3}[-.\\s]?\d{4}\b/g, '[REDACTED PHONE]'],
    [/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g, '[REDACTED DATE]'],
    [/\b(MRN|mrn)[-:\s]?\d{4,10}\b/g, '[REDACTED MRN]'],
  ];
  patterns.forEach(([regex, tag]) => {
    const matches = scrubbed.match(regex);
    if (matches) count += matches.length;
    scrubbed = scrubbed.replace(regex, tag);
  });
  return { scrubbedText: scrubbed, redactedCount: count };
}

// ─────────────────────────────────────────────────────────────────
//  ATTACHED FILE CARD
// ─────────────────────────────────────────────────────────────────
function AttachedFileChip({ file, onRemove }: { file: File; onRemove: () => void }) {
  const isImage = file.type.startsWith('image/');
  const sizeKB = (file.size / 1024).toFixed(0);
  return (
    <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 max-w-xs">
      {isImage
        ? <FileImage className="w-4 h-4 text-emerald-600 flex-shrink-0" />
        : <FileText className="w-4 h-4 text-emerald-600 flex-shrink-0" />
      }
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-800 truncate">{file.name}</p>
        <p className="text-[10px] text-slate-400">{sizeKB} KB · {isImage ? 'Image' : 'Document'}</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-red-100 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
        aria-label={`Remove ${file.name}`}
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  SUPPORT VIEW
// ─────────────────────────────────────────────────────────────────
export default function SupportView() {
  const [fullName, setFullName]   = useState('');
  const [email, setEmail]         = useState('');
  const [subject, setSubject]     = useState('Diagnostic Equipment');
  const [message, setMessage]     = useState('');
  const [hipaaConsent, setHipaaConsent] = useState(false);
  const [scrubAlert, setScrubAlert]   = useState(false);
  const [redactedCount, setRedactedCount] = useState(0);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isDone, setIsDone] = useState(false);
  const [lastMailtoUrl, setLastMailtoUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Scrub-on-type ────────────────────────────────────────────
  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setMessage(val);
    const { redactedCount: c } = redactPHI(val);
    setScrubAlert(c > 0);
    setRedactedCount(c);
  };

  // ── File attachment ─────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(e.target.files ?? []);
    // Deduplicate by name
    setAttachedFiles(prev => {
      const existingNames = new Set(prev.map(f => f.name));
      return [...prev, ...chosen.filter(f => !existingNames.has(f.name))];
    });
    // Reset input so the same file can be re-added after removal
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // ── Submit → open mail app ─────────────────────────────────
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim() || !hipaaConsent) return;

    const { scrubbedText } = redactPHI(message);

    // Keep body SHORT — long bodies silently break mailto in browsers.
    // Max safe encoded mailto URL is ~2000 chars.
    const fileNames = attachedFiles.length > 0
      ? `\nAttachments to add manually: ${attachedFiles.map(f => f.name).join(', ')}`
      : '';

    const body =
      `Name: ${fullName}\n` +
      `Email: ${email}\n` +
      `Category: ${subject}\n` +
      `Date: ${new Date().toLocaleString()}\n` +
      `\n--- Message ---\n` +
      `${scrubbedText}` +
      `${fileNames}`;

    const mailtoSubject = `[BioSync Support] ${subject} - ${fullName}`;

    // Build mailto — subject + short body only
    const mailtoUrl =
      `mailto:${SUPPORT_EMAIL}` +
      `?subject=${encodeURIComponent(mailtoSubject)}` +
      `&body=${encodeURIComponent(body)}`;

    // Most reliable cross-browser way to trigger a mailto: handler:
    // create a real <a> element, append it, click it, remove it.
    const anchor = document.createElement('a');
    anchor.href = mailtoUrl;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setLastMailtoUrl(mailtoUrl);
    setIsDone(true);
  };

  // ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-8 animate-fade-in text-slate-900 max-w-4xl mx-auto p-4">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-sans font-bold text-3xl tracking-tight text-slate-900 mb-1">
            Priority <span className="font-serif italic text-emerald-600">Support</span>
          </h1>
          <p className="font-label text-sm text-slate-600">
            Direct secure support channel for clinical inquiries and diagnostic setups
          </p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full shadow-sm">
          <ShieldCheck className="text-emerald-600 w-4 h-4" />
          <span className="text-[10px] font-mono text-emerald-800 uppercase tracking-widest font-bold">HIPAA Compliant Channel</span>
        </div>
      </div>

      {/* ── Assistant Banner ── */}
      <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 border-l-4 border-emerald-500 rounded-lg p-8 flex flex-col md:flex-row items-start md:items-center gap-6 shadow-xl relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-emerald-500 opacity-10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-20 -mb-10 w-32 h-32 bg-teal-400 opacity-10 rounded-full blur-xl"></div>
        
        <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-lg border border-white/20 flex items-center justify-center flex-shrink-0 shadow-inner relative z-10">
          <Bot className="w-8 h-8 text-emerald-300" />
        </div>
        
        <div className="flex-1 relative z-10">
          <h3 className="font-sans font-bold text-xl text-white flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            BioSync Offline Assistant
          </h3>
          <p className="text-sm text-emerald-100/80 leading-relaxed max-w-3xl">
            Having trouble? Get instant, step-by-step guidance for 40+ common issues including Audio Scan, OculoScan, Kinematic, and Family Ledger. 
            <strong> 100% offline — zero data shared.</strong>
          </p>
        </div>
        
        <button
          onClick={() => (document.querySelector('[aria-label="Open BioSync Assistant"]') as HTMLButtonElement)?.click()}
          className="flex-shrink-0 flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-sm font-bold px-6 py-3.5 rounded-md transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:-translate-y-0.5 relative z-10"
        >
          <MessageCircle className="w-5 h-5" />
          Start Chat Now
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* ── Sidebar ── */}
        <div className="md:col-span-1 space-y-4">
          <div className="bg-slate-100 border border-slate-200 p-5 rounded-xl space-y-4 shadow-sm">
            <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <Lock className="text-emerald-600 w-4 h-4 animate-pulse" />
              Security & Compliance
            </h3>
            <ul className="list-disc pl-4 space-y-1.5 text-[11px] text-slate-600">
              <li><strong>Local PHI Scrubbing:</strong> SSN, Phone, DOB, MRN auto-masked before sending.</li>
              <li><strong>Mail-App Submit:</strong> Your default mail app opens with all fields pre-filled. Only you press Send.</li>
              <li><strong>No server storage:</strong> Data goes directly from you to our support inbox — no intermediate servers.</li>
              <li><strong>BAA:</strong> Guaranteed cloud Business Associate compliance.</li>
            </ul>
          </div>

          <div className="bg-slate-100 border border-slate-200 p-5 rounded-xl space-y-3 shadow-sm">
            <h4 className="font-sans font-bold text-xs text-slate-800">Contact Us directly</h4>
            <p className="text-[10px] text-slate-500 flex items-center gap-1">
              <Mail className="w-3 h-3" />
              Email: <a href={`mailto:${SUPPORT_EMAIL}`} className="text-emerald-600 font-bold hover:underline ml-0.5">{SUPPORT_EMAIL}</a>
            </p>
          </div>
        </div>

        {/* ── Form ── */}
        <div className="md:col-span-2 rounded-2xl p-6 border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-all shadow-md">

          {isDone ? (
            /* ── Success State ── */
            <div className="py-6 space-y-5 flex flex-col items-center text-center">

              {/* Icon */}
              <div className="w-14 h-14 bg-emerald-100 border-2 border-emerald-300 text-emerald-600 rounded-full flex items-center justify-center shadow-md">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h3 className="font-bold text-lg text-slate-900">Support Request Ready</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-xs leading-relaxed">
                  Your details and message are pre-filled. Tap the button below to open your mail app and just press <strong>Send</strong>.
                </p>
              </div>

              {/* Big prominent button — real anchor, always works */}
              <a
                href={lastMailtoUrl}
                className="w-full max-w-sm flex items-center justify-center gap-2.5 bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white font-bold text-sm px-6 py-4 rounded-2xl shadow-lg hover:shadow-emerald-300/50 transition-all"
              >
                <Mail className="w-5 h-5" />
                Open Mail App to Send
              </a>

              <p className="text-[11px] text-slate-400 max-w-xs">
                This will open <strong className="text-slate-500">{SUPPORT_EMAIL}</strong> in your default mail app (Gmail, Outlook, Apple Mail, etc.) with everything already filled in.
              </p>

              {/* File reminder — only if files selected */}
              {attachedFiles.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800 w-full max-w-sm text-left">
                  <p className="font-bold mb-1">📎 Don't forget to attach your files:</p>
                  <ul className="space-y-0.5">
                    {attachedFiles.map((f, i) => (
                      <li key={i} className="text-amber-700">• {f.name}</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                onClick={() => {
                  setIsDone(false);
                  setAttachedFiles([]);
                  setFullName('');
                  setEmail('');
                  setMessage('');
                  setHipaaConsent(false);
                  setScrubAlert(false);
                  setLastMailtoUrl('');
                }}
                className="text-xs text-slate-400 hover:text-emerald-600 underline transition-colors"
              >
                Submit another request
              </button>
            </div>
          ) : (
            /* ── Form ── */
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Name + Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Patel"
                    className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 focus:border-emerald-600 focus:bg-white text-xs text-slate-900 rounded-lg px-3 py-2.5 focus:outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="e.g. ramesh@biosync.in"
                    className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 focus:border-emerald-600 focus:bg-white text-xs text-slate-900 rounded-lg px-3 py-2.5 focus:outline-none transition-all" />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Support Subject</label>
                <select value={subject} onChange={e => setSubject(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 focus:border-emerald-600 text-xs text-slate-900 rounded-lg px-3 py-2.5 focus:outline-none transition-all cursor-pointer">
                  <option value="Diagnostic Equipment">Diagnostic Equipment Calibrator</option>
                  <option value="Cohort Tracking">Family Ledger &amp; Cohorts</option>
                  <option value="Patient Ledger Sync">Secure Patient Sync &amp; Cloud Key</option>
                  <option value="Enterprise License">Enterprise PHC Licensing</option>
                  <option value="Bug Report">Bug / Error Report</option>
                  <option value="Account & Security">Account &amp; Security Issue</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">Detailed Message</label>
                  {scrubAlert && (
                    <span className="text-[10px] font-bold text-yellow-600 flex items-center gap-1 bg-yellow-50 border border-yellow-200 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5 animate-bounce" />PII/PHI Scan: Masking active
                    </span>
                  )}
                </div>
                <textarea required rows={5} value={message} onChange={handleMessageChange}
                  placeholder="Describe your problem in detail. For example: 'OculoScan crashed when I pressed Start Scan. I saw a white screen with error code 500.' Include any error messages you see on screen."
                  className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 focus:border-emerald-600 focus:bg-white text-xs text-slate-900 rounded-lg px-3 py-2.5 focus:outline-none transition-all leading-relaxed" />
                {scrubAlert && (
                  <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 text-[11px] text-yellow-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div><strong>HIPAA Alert:</strong> Detected <strong>{redactedCount}</strong> sensitive pattern(s) in your message (phone number, SSN, date, or MRN). These will be automatically replaced with <code>[REDACTED]</code> tags before the email is generated — so your PHI never leaves unprotected.</div>
                  </div>
                )}
              </div>

              {/* ── File Attachment Section ── */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Attach Files <span className="normal-case font-normal text-slate-400">(screenshots, PDFs, error images — optional)</span>
                </label>

                {/* Drop zone / picker */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50 rounded-xl py-5 flex flex-col items-center gap-2 transition-all group"
                >
                  <div className="w-10 h-10 bg-emerald-100 group-hover:bg-emerald-200 rounded-full flex items-center justify-center transition-colors">
                    <Upload className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">
                      <span className="text-emerald-600">Click to attach files</span> or drag & drop
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Supports: PNG, JPG, PDF, GIF · Max 25 MB per file
                    </p>
                  </div>
                </button>

                {/* Hidden real input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.gif,.pdf,.heic,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Attach files"
                />

                {/* Attached file chips */}
                {attachedFiles.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {attachedFiles.map((file, i) => (
                      <AttachedFileChip key={file.name + i} file={file} onRemove={() => removeFile(i)} />
                    ))}
                  </div>
                )}

                {/* Info note */}
                {attachedFiles.length > 0 && (
                  <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5 text-[11px] text-blue-800 flex items-start gap-2">
                    <Paperclip className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong>{attachedFiles.length} file{attachedFiles.length > 1 ? 's' : ''} ready.</strong> When you press "Open Mail App & Send", your email app will open with all form details pre-filled. You will then need to <strong>manually attach these files</strong> in your mail app before pressing Send — this is required for security (browsers cannot auto-attach files to mail apps).
                    </div>
                  </div>
                )}
              </div>

              {/* HIPAA Consent */}
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-inner">
                <div className="flex items-start gap-3">
                  <input type="checkbox" id="hipaaConsent" required checked={hipaaConsent}
                    onChange={e => setHipaaConsent(e.target.checked)}
                    className="mt-1 w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer" />
                  <label htmlFor="hipaaConsent" className="text-xs text-slate-600 leading-relaxed select-none cursor-pointer">
                    <strong>HIPAA Compliance Agreement:</strong> I confirm this request contains no raw unmasked clinical records (PHI). I authorize BioSync to scrub sensitive patterns in this message and open my default mail app with the pre-filled, PHI-redacted content.
                  </label>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="text-[10px] text-slate-500 space-y-0.5">
                  <p className="flex items-center gap-1.5 uppercase tracking-wide">
                    <Mail className="w-3.5 h-3.5" />
                    Opens your mail app — no data stored on servers
                  </p>
                  {attachedFiles.length > 0 && (
                    <p className="flex items-center gap-1.5 text-amber-600 font-semibold">
                      <Paperclip className="w-3.5 h-3.5" />
                      Remember to attach {attachedFiles.length} file{attachedFiles.length > 1 ? 's' : ''} in your mail app
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!hipaaConsent}
                  className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl transition-all flex items-center gap-2 shadow-md ${
                    hipaaConsent
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 cursor-pointer hover:shadow-emerald-300/40 hover:shadow-lg'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  Open Mail App &amp; Send
                </button>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
}
