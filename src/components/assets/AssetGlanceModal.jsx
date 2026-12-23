import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import API from '../../lib/axios';

/**
 * Lightweight read-only asset glance (opened from RIO AI deep links).
 */
export default function AssetGlanceModal({ isOpen, assetId, onClose, onOpenFull }) {
  const [loading, setLoading] = useState(false);
  const [asset, setAsset] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !assetId) {
      setAsset(null);
      setError('');
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await API.get(`/assets/${assetId}`);
        const row = res.data?.data || res.data?.asset || res.data;
        if (!cancelled) setAsset(row || { asset_id: assetId });
      } catch (err) {
        if (!cancelled) {
          setAsset({ asset_id: assetId });
          setError(err?.response?.data?.error || err?.message || 'Could not load asset details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, assetId]);

  if (!isOpen) return null;

  const name = asset?.text || asset?.asset_name || asset?.description || assetId;
  const fields = [
    { label: 'Asset ID', value: asset?.asset_id || assetId },
    { label: 'Serial #', value: asset?.serial_number },
    { label: 'Status', value: asset?.current_status },
    { label: 'Type', value: asset?.asset_type_name || asset?.asset_type_id },
    { label: 'Location', value: asset?.location },
    { label: 'Branch', value: asset?.branch_name || asset?.branch_id },
    { label: 'Health', value: asset?.health_score != null ? `${asset.health_score}` : null },
  ].filter((f) => f.value != null && String(f.value).trim() !== '');

  const node = (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Close glance"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <header className="flex items-start justify-between gap-3 bg-[#0E2F4B] px-4 py-3 text-white">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-white/70">Asset glance</p>
            <h2 className="text-base font-semibold truncate">{name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="p-4">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-slate-500 py-8 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : (
            <>
              {error ? (
                <p className="mb-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                  {error}
                </p>
              ) : null}
              <dl className="grid grid-cols-1 gap-3">
                {fields.map((f) => (
                  <div key={f.label} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                    <dt className="text-[10px] uppercase tracking-wide text-slate-500">{f.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900 break-words">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {onOpenFull ? (
            <button
              type="button"
              onClick={onOpenFull}
              className="rounded-lg bg-[#0E2F4B] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#14395c]"
            >
              Open full asset
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );

  return createPortal(node, document.body);
}
