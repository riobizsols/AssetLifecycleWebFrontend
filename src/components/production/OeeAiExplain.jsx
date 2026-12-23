import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import { productionService } from '../../services/productionService';

const EXPLAIN_UI_TTL_MS = 3 * 60 * 1000;
const EXPLAIN_UI_CACHE_VERSION = 2;
const explainUiCache = new Map();

function explainCacheKey(request) {
  try {
    return JSON.stringify({ v: EXPLAIN_UI_CACHE_VERSION, request: request || {} });
  } catch {
    return '';
  }
}

function readExplainCache(request) {
  const key = explainCacheKey(request);
  if (!key) return null;
  const row = explainUiCache.get(key);
  if (!row) return null;
  if (Date.now() > row.expires) {
    explainUiCache.delete(key);
    return null;
  }
  return row.payload;
}

function writeExplainCache(request, payload) {
  const key = explainCacheKey(request);
  if (!key || !payload) return;
  explainUiCache.set(key, { payload, expires: Date.now() + EXPLAIN_UI_TTL_MS });
}

function formatWhen(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

export function OeeAiButton({ onClick, title = 'Explain this metric', className = '' }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick?.();
      }}
      title={title}
      aria-label={title}
      className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[#0E2F4B] ring-1 ring-[#0E2F4B]/15 transition hover:bg-[#0E2F4B] hover:text-white ${className}`}
    >
      <Sparkles className="h-3.5 w-3.5" />
    </button>
  );
}

export default function OeeAiExplainPanel({ open, request, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [retry, setRetry] = useState(0);
  const skipCacheRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !request) return undefined;
    const skipCache = skipCacheRef.current;
    skipCacheRef.current = false;
    const cached = skipCache ? null : readExplainCache(request);
    if (cached) {
      setData({ ...cached, cached: true });
      setError('');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setData(null);
    productionService
      .explainOee(request)
      .then((payload) => {
        if (!cancelled) {
          writeExplainCache(request, payload);
          setData(payload);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Could not explain this metric');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, request, retry]);

  const refreshExplain = () => {
    skipCacheRef.current = true;
    const key = explainCacheKey(request);
    if (key) explainUiCache.delete(key);
    setRetry((n) => n + 1);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-[#0E2F4B]/35 backdrop-blur-[1px]">
      <button type="button" className="h-full flex-1 cursor-default" aria-label="Close explanation" onClick={onClose} />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="border-b-4 border-[#FFC107] bg-[#0E2F4B] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                Production insight
              </p>
              <h2 className="mt-0.5 text-lg font-semibold">{data?.title || 'Explaining metric'}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-white/80 hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin" />
              <p className="text-sm">Reading live figures for this metric…</p>
            </div>
          ) : error ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
              <button
                type="button"
                onClick={() => setRetry((n) => n + 1)}
                className="rounded-lg bg-[#0E2F4B] px-3 py-1.5 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : data ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    data.source === 'llm'
                      ? 'bg-violet-50 text-violet-700 ring-1 ring-violet-200'
                      : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                  }`}
                >
                  {data.source === 'llm' ? `AI · ${data.model || 'LLM'}` : 'Grounded rules'}
                </span>
                <button
                  type="button"
                  onClick={refreshExplain}
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">{data.plain_summary}</p>

              {data.why?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Why it looks like this</h3>
                  <ul className="space-y-2">
                    {data.why.map((item, idx) => (
                      <li key={`${idx}-${item}`} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.evidence?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Figures used</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {data.evidence.map((row) => (
                      <div key={row.label} className="rounded-lg border border-slate-200 px-2.5 py-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{row.label}</div>
                        <div className="text-sm font-semibold tabular-nums text-slate-900">{row.value}</div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.history?.downtime?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Downtime in window</h3>
                  <ul className="space-y-2">
                    {data.history.downtime.map((row) => (
                      <li key={row.machaval_id} className="rounded-lg border border-slate-100 px-3 py-2 text-sm">
                        <div className="font-medium text-slate-800">{row.asset_name || row.asset_id}</div>
                        <div className="text-xs text-slate-500">
                          {row.reason || 'Unspecified'} · {row.minutes} min
                          {row.open ? ' · still open' : ''}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.history?.breakdowns?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Breakdown history</h3>
                  <ul className="space-y-2">
                    {data.history.breakdowns.map((row) => (
                      <li key={row.abr_id} className="rounded-lg border border-slate-100 px-3 py-2 text-sm">
                        <div className="font-medium text-slate-800">{row.asset_name || row.asset_id}</div>
                        <div className="text-xs text-slate-500">
                          {row.reason || row.description || 'No reason recorded'} · {formatWhen(row.created_on)}
                          {row.status ? ` · ${row.status}` : ''}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.history?.alerts?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Live CBM alerts</h3>
                  <ul className="space-y-2">
                    {data.history.alerts.map((row) => (
                      <li key={row.cbm_id} className="rounded-lg border border-rose-100 bg-rose-50/50 px-3 py-2 text-sm">
                        <div className="font-medium text-slate-800">{row.asset_name || row.asset_id}</div>
                        <div className="truncate text-xs text-slate-500">
                          {row.tag_full_path || row.condition} · value {row.value ?? '—'}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {data.suggested_checks?.length ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested checks</h3>
                  <ol className="list-decimal space-y-1.5 pl-4 text-sm text-slate-700">
                    {data.suggested_checks.map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {data.formula ? (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">How it is calculated</h3>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {Object.entries(data.formula).map(([key, value]) => (
                      <li key={key}>
                        <span className="font-semibold capitalize text-slate-700">{key.replace(/_/g, ' ')}:</span> {value}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <p className="text-[11px] leading-relaxed text-slate-400">{data.disclaimer}</p>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
