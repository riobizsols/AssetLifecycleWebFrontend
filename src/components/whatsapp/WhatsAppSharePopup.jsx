import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, FileText, Loader2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigation } from '../../hooks/useNavigation';
import { shareDocumentViaWhatsApp } from '../../services/whatsappShareService';
import {
  WHATSAPP_SHAREABLE_REPORTS,
  fileTypeLabel,
} from './whatsappShareReports';

const PHONE_HINT = 'Include country code, e.g. 919876543210';

function normalizePhoneInput(value) {
  return String(value || '').replace(/[^\d+]/g, '');
}

function isLikelyValidPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export default function WhatsAppSharePopup({ open, onClose }) {
  const navigate = useNavigate();
  const { hasAccess, navReady } = useNavigation();
  const fileInputRef = useRef(null);

  const [phone, setPhone] = useState('');
  const [reportKey, setReportKey] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);

  const availableReports = useMemo(() => {
    if (!navReady) return WHATSAPP_SHAREABLE_REPORTS.filter((r) => !r.appId);
    return WHATSAPP_SHAREABLE_REPORTS.filter(
      (report) => !report.appId || hasAccess(report.appId),
    );
  }, [hasAccess, navReady]);

  const selectedReport = useMemo(
    () => availableReports.find((r) => r.key === reportKey) || null,
    [availableReports, reportKey],
  );

  useEffect(() => {
    if (!open) return;
    setPhone('');
    setReportKey('');
    setSelectedFile(null);
    setGenerating(false);
    setSending(false);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape' && !sending && !generating) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, sending, generating]);

  if (!open) return null;

  const busy = generating || sending;

  const handleFilePick = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    const ok =
      name.endsWith('.pdf') ||
      name.endsWith('.xlsx') ||
      name.endsWith('.xls') ||
      file.type === 'application/pdf';
    if (!ok) {
      toast.error('Only PDF and Excel (.xlsx / .xls) files are allowed.');
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      toast.error('File must be 16 MB or smaller.');
      return;
    }
    setSelectedFile(file);
  };

  const handleGenerate = async () => {
    if (!selectedReport?.generate) {
      toast.error('This report must be exported from its page, then uploaded here.');
      return;
    }
    setGenerating(true);
    try {
      const format = selectedReport.formats?.[0] || 'pdf';
      const file = await selectedReport.generate(format);
      setSelectedFile(file);
      toast.success(`${selectedReport.label} ready to share.`);
    } catch (error) {
      console.error('[WhatsAppShare] generate:', error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to generate report. Try exporting from the report page and uploading the file.';
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = async () => {
    if (busy) return;
    if (!isLikelyValidPhone(phone)) {
      toast.error(PHONE_HINT);
      return;
    }
    if (!selectedFile) {
      toast.error('Generate or upload a PDF/Excel document first.');
      return;
    }

    setSending(true);
    try {
      const reportName = selectedReport?.label || selectedFile.name;
      await shareDocumentViaWhatsApp({
        file: selectedFile,
        phone: normalizePhoneInput(phone),
        reportName,
        reportKey: selectedReport?.key || 'custom-upload',
        caption: `RIO Asset Lifecycle — ${reportName}`,
      });
      toast.success('Document shared via WhatsApp successfully.');
      onClose?.();
    } catch (error) {
      console.error('[WhatsAppShare] send:', error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to share document via WhatsApp.';
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-end p-3 sm:items-center sm:justify-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/35"
        aria-label="Close WhatsApp share"
        onClick={() => !busy && onClose?.()}
        disabled={busy}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-share-title"
        className="relative z-[71] flex max-h-[min(92vh,640px)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-[#0E2F4B] px-5 py-4 text-white">
          <div>
            <h2 id="wa-share-title" className="text-base font-semibold tracking-tight">
              Share via WhatsApp
            </h2>
            <p className="mt-0.5 text-xs text-slate-200">
              Send PDF or Excel reports to a WhatsApp number
            </p>
          </div>
          <button
            type="button"
            onClick={() => !busy && onClose?.()}
            disabled={busy}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">
              WhatsApp mobile number
            </span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="919876543210"
              value={phone}
              disabled={busy}
              onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-[#0E2F4B]/30 focus:border-[#0E2F4B] focus:ring-2 disabled:bg-slate-50"
            />
            <span className="text-xs text-slate-500">{PHONE_HINT}</span>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">
              Report / document
            </span>
            <select
              value={reportKey}
              disabled={busy}
              onChange={(e) => {
                setReportKey(e.target.value);
                setSelectedFile(null);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0E2F4B] focus:ring-2 focus:ring-[#0E2F4B]/30 disabled:bg-slate-50"
            >
              <option value="">Select a report…</option>
              {availableReports.map((report) => (
                <option key={report.key} value={report.key}>
                  {report.label}
                </option>
              ))}
            </select>
            {selectedReport?.description ? (
              <span className="text-xs text-slate-500">{selectedReport.description}</span>
            ) : null}
          </label>

          {selectedReport ? (
            <div className="flex flex-wrap gap-2">
              {typeof selectedReport.generate === 'function' ? (
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  {generating ? 'Generating…' : 'Generate report'}
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                Upload file
              </button>

              {selectedReport.route ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onClose?.();
                    navigate(selectedReport.route);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-sm font-medium text-[#0E2F4B] hover:bg-slate-100 disabled:opacity-60"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open report page
                </button>
              ) : null}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.xlsx,.xls,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                className="hidden"
                onChange={handleFilePick}
              />
            </div>
          ) : null}

          {selectedFile ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-slate-800">
              <div className="font-medium text-slate-900">{selectedFile.name}</div>
              <div className="mt-1 text-xs text-slate-600">
                Type: {fileTypeLabel(selectedFile)}
                {selectedReport?.formats?.length
                  ? ` · Allowed: ${selectedReport.formats.map((f) => f.toUpperCase()).join(', ')}`
                  : ''}
                {` · ${(selectedFile.size / 1024).toFixed(1)} KB`}
              </div>
            </div>
          ) : selectedReport ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500">
              No document selected yet. Generate from the platform or upload an exported file.
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => !busy && onClose?.()}
            disabled={busy}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy || !selectedFile || !phone}
            className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1ebe57] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {sending ? 'Sending…' : 'Share via WhatsApp'}
          </button>
        </div>
      </div>
    </div>
  );
}
