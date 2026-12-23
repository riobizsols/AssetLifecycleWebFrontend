import React, { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import API from '../../lib/axios';

export default function StickerScanAssist({ onApply, title = 'Scan sticker' }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLoading(true);
    setError('');
    setDraft(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await API.post('/ai/ocr/sticker', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDraft(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not read the sticker');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0E2F4B]">{title}</p>
          <p className="text-xs text-slate-500">
            OCR reads the nameplate on this server. Check every field before saving.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0E2F4B] px-3 py-2 text-sm font-semibold text-white">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          {loading ? 'Reading…' : 'Choose photo'}
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={loading} />
        </label>
      </div>

      {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}

      {draft ? (
        <div className="mt-3 space-y-3">
          {draft.filled?.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {draft.filled.map((row) => (
                <div key={row.key} className="rounded-md border border-slate-200 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {row.key.replace(/_/g, ' ')}
                  </div>
                  <div className="text-sm font-medium text-slate-800">{row.value}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">No labelled fields were found. You can still copy text from the raw read.</p>
          )}
          {draft.raw_text ? (
            <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded-md bg-slate-50 p-2 text-xs text-slate-600">
              {draft.raw_text}
            </pre>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onApply?.(draft.fields || {}, draft)}
              className="rounded-lg bg-[#0E2F4B] px-3 py-1.5 text-sm font-semibold text-white"
            >
              Apply to form
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
