import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Loader2,
  BarChart3,
  CalendarDays,
  Clock,
  Factory,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  Timer,
  AlertTriangle,
} from 'lucide-react';
import { productionService } from '../../services/productionService';
import OeeAiExplainPanel, { OeeAiButton } from '../../components/production/OeeAiExplain';

const TABS = [
  {
    id: 'day-wise',
    label: 'Day-wise',
    hint: 'Availability averaged across the full day (all shifts combined)',
  },
  {
    id: 'shift-wise',
    label: 'Shift-wise',
    hint: 'Downtime allocated into each shift window for one date',
  },
];

function availTone(pct) {
  const n = Number(pct);
  if (!Number.isFinite(n)) return 'bg-slate-100 text-slate-700';
  if (n >= 90) return 'bg-emerald-100 text-emerald-800';
  if (n >= 75) return 'bg-amber-100 text-amber-800';
  return 'bg-rose-100 text-rose-800';
}

function availBarColor(pct) {
  const n = Number(pct);
  if (!Number.isFinite(n)) return 'bg-slate-300';
  if (n >= 90) return 'bg-emerald-500';
  if (n >= 75) return 'bg-amber-500';
  return 'bg-rose-500';
}

function fmtMin(n) {
  const v = Number(n) || 0;
  if (v < 60) return `${Math.round(v)} min`;
  const h = Math.floor(v / 60);
  const m = Math.round(v % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

function fmtMtbf(mins) {
  if (mins == null || Number.isNaN(Number(mins))) return '—';
  return fmtMin(Math.round(Number(mins)));
}

function formatDateLabel(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function AvailBadge({ value }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${availTone(value)}`}>
      {Number(value).toFixed(1)}%
    </span>
  );
}

function AvailBar({ value }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${availBarColor(pct)}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-12 text-right text-xs font-semibold tabular-nums text-slate-700">{pct.toFixed(0)}%</span>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint, tone = 'slate', compact = false, onExplain }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    sky: 'bg-sky-50 text-sky-700',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`shrink-0 rounded-xl p-2.5 ${tones[tone] || tones.slate}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            {onExplain ? <OeeAiButton onClick={onExplain} title={`Explain ${label}`} /> : null}
          </div>
          <p
            className={
              compact
                ? 'text-sm font-semibold tabular-nums leading-snug text-slate-900 break-words'
                : 'truncate text-2xl font-semibold tabular-nums text-slate-900'
            }
            title={typeof value === 'string' || typeof value === 'number' ? String(value) : undefined}
          >
            {value}
          </p>
          {hint ? (
            <p
              className={
                compact
                  ? 'mt-0.5 text-xs text-slate-500 break-words'
                  : 'truncate text-xs text-slate-500'
              }
            >
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function ProductionAvailabilityReport() {
  const [tab, setTab] = useState('day-wise');
  const [lines, setLines] = useState([]);
  const [lineId, setLineId] = useState('');
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [dayData, setDayData] = useState(null);
  const [shiftData, setShiftData] = useState(null);
  const [linesLoaded, setLinesLoaded] = useState(false);
  const [expandedDays, setExpandedDays] = useState({});
  const [expandedShifts, setExpandedShifts] = useState({});
  const [hasRun, setHasRun] = useState(false);
  const [explainReq, setExplainReq] = useState(null);

  const ensureLines = useCallback(async () => {
    if (linesLoaded) return;
    try {
      const rows = await productionService.listLines();
      setLines(Array.isArray(rows) ? rows : []);
    } catch {
      setLines([]);
    } finally {
      setLinesLoaded(true);
    }
  }, [linesLoaded]);

  useEffect(() => {
    ensureLines();
  }, [ensureLines]);

  const apply = async () => {
    setLoading(true);
    try {
      if (tab === 'day-wise') {
        const data = await productionService.dayWiseReport({
          from,
          to,
          line_id: lineId || undefined,
        });
        setDayData(data);
        const rows = data?.rows || [];
        // Expand the day with most downtime (falls back to lowest availability, then first day)
        let focus = rows[0];
        for (const r of rows) {
          const down = Number(r.downtime_minutes);
          const focusDown = Number(focus?.downtime_minutes);
          if (Number.isFinite(down) && (!Number.isFinite(focusDown) || down > focusDown)) {
            focus = r;
            continue;
          }
          if (
            (!Number.isFinite(down) || down === 0) &&
            (!Number.isFinite(focusDown) || focusDown === 0) &&
            Number(r.daywise_availability) < Number(focus?.daywise_availability)
          ) {
            focus = r;
          }
        }
        const open = {};
        if (focus?.date) open[focus.date] = true;
        // Also open any other day that has downtime so it is not hidden
        rows.forEach((r) => {
          if (Number(r.downtime_minutes) > 0) open[r.date] = true;
        });
        setExpandedDays(open);
      } else {
        const data = await productionService.shiftWiseReport({
          date,
          line_id: lineId || undefined,
        });
        setShiftData(data);
        const open = {};
        (data?.rows || []).forEach((r, i) => {
          if (i === 0) open[r.shift_id] = true;
        });
        setExpandedShifts(open);
      }
      setHasRun(true);
    } catch (e) {
      toast.error(e.response?.data?.error || e.message || 'Report failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apply();
    // Refresh when tab or filters change so downtime matches the selected line/range
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, lineId, from, to, date]);

  const dayKpis = useMemo(() => {
    const rows = dayData?.rows || [];
    if (!rows.length) return null;
    const avg =
      rows.reduce((s, r) => s + (Number(r.daywise_availability) || 0), 0) / rows.length;
    let totalDown = 0;
    let assetDays = 0;
    rows.forEach((r) => {
      (r.assets || []).forEach((a) => {
        totalDown += Number(a.downtime_minutes) || 0;
        assetDays += 1;
      });
    });
    const worst = [...rows].sort(
      (a, b) => (Number(a.daywise_availability) || 0) - (Number(b.daywise_availability) || 0),
    )[0];
    return {
      days: rows.length,
      avg: Math.round(avg * 10) / 10,
      totalDown,
      assetDays,
      worstDate: worst?.date || '—',
      worstPct: worst ? `${Number(worst.daywise_availability).toFixed(1)}% avail` : undefined,
      planned: rows[0]?.planned_minutes,
    };
  }, [dayData]);

  const shiftKpis = useMemo(() => {
    const rows = shiftData?.rows || [];
    if (!rows.length) return null;
    const avg =
      rows.reduce((s, r) => s + (Number(r.shiftwise_availability) || 0), 0) / rows.length;
    let totalDown = 0;
    rows.forEach((r) => {
      (r.assets || []).forEach((a) => {
        totalDown += Number(a.downtime_minutes) || 0;
      });
    });
    const worst = [...rows].sort(
      (a, b) =>
        (Number(a.shiftwise_availability) || 0) - (Number(b.shiftwise_availability) || 0),
    )[0];
    return {
      shifts: rows.length,
      avg: Math.round(avg * 10) / 10,
      totalDown,
      worstLabel: worst
        ? `${worst.shift_name} · ${Number(worst.shiftwise_availability).toFixed(1)}%`
        : '—',
    };
  }, [shiftData]);

  const activeTab = TABS.find((t) => t.id === tab);

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-slate-100/80">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#0E2F4B] p-3 text-white shadow-sm">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Production Availability
              </h1>
              <p className="text-sm text-slate-500">
                Availability from machine downtime intervals and shift plans — day and shift views.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <div className="flex flex-col gap-1 sm:flex-row">
            {TABS.map((t) => {
              const active = tab === t.id;
              const Icon = t.id === 'day-wise' ? CalendarDays : Clock;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex flex-1 items-start gap-3 rounded-xl px-4 py-3 text-left transition ${
                    active
                      ? 'bg-[#0E2F4B] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className={`mt-0.5 block text-xs ${active ? 'text-white/75' : 'text-slate-500'}`}>
                      {t.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Factory className="h-4 w-4 text-slate-500" />
            Report filters
            <span className="ml-auto text-xs font-normal text-slate-500">{activeTab?.label}</span>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Production line
              </label>
              <select
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                value={lineId}
                onChange={(e) => setLineId(e.target.value)}
              >
                <option value="">All lines / machines</option>
                {lines.map((l) => (
                  <option key={l.line_id} value={l.line_id}>
                    {l.line_name}
                  </option>
                ))}
              </select>
            </div>
            {tab === 'day-wise' ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                    From
                  </label>
                  <input
                    type="date"
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                    To
                  </label>
                  <input
                    type="date"
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                  Date
                </label>
                <input
                  type="date"
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            )}
            <button
              type="button"
              data-testid="report-apply-filters"
              onClick={apply}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E2F4B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14395c] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
              Run report
            </button>
          </div>
        </div>

        {/* Day-wise KPIs + results */}
        {tab === 'day-wise' && (
          <>
            {dayKpis && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi icon={CalendarDays} label="Days" value={dayKpis.days} hint={`${from} → ${to}`} tone="sky" />
                <Kpi
                  icon={TrendingUp}
                  label="Avg availability"
                  value={`${dayKpis.avg}%`}
                  hint={`Planned ${fmtMin(dayKpis.planned)} / day`}
                  tone="emerald"
                  onExplain={() =>
                    setExplainReq({
                      scope: 'report',
                      metric: 'machine_availability',
                      report_view: 'day-wise',
                      date: to,
                      from: `${from} 00:00:00`,
                      to: `${to} 23:59:59`,
                      filter_line_id: lineId || undefined,
                    })
                  }
                />
                <Kpi
                  icon={Timer}
                  label="Total downtime"
                  value={fmtMin(dayKpis.totalDown)}
                  hint={`${dayKpis.assetDays} machine-days`}
                  tone="amber"
                  onExplain={() =>
                    setExplainReq({
                      scope: 'report',
                      metric: 'downtime',
                      report_view: 'day-wise',
                      date: to,
                      from: `${from} 00:00:00`,
                      to: `${to} 23:59:59`,
                      filter_line_id: lineId || undefined,
                    })
                  }
                />
                <Kpi
                  icon={AlertTriangle}
                  label="Lowest day"
                  value={dayKpis.worstDate}
                  hint={dayKpis.worstPct}
                  tone="rose"
                  compact
                />
              </div>
            )}

            {loading && !dayData ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : !hasRun && !dayData ? null : !(dayData?.rows || []).length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
                <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 font-medium text-slate-700">No day-wise data</p>
                <p className="mt-1 text-sm text-slate-500">
                  Add production lines / downtime, then run the report for this range.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {(dayData.rows || []).map((r) => {
                  const open = !!expandedDays[r.date];
                  const assets = r.assets || [];
                  return (
                    <div
                      key={r.date}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDays((prev) => ({ ...prev, [r.date]: !prev[r.date] }))
                        }
                        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-50/80"
                      >
                        {open ? (
                          <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">{formatDateLabel(r.date)}</span>
                            <span className="text-xs text-slate-400">{r.date}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Planned {fmtMin(r.planned_minutes)} · {assets.length} machine
                            {assets.length === 1 ? '' : 's'}
                            {' · '}
                            <span
                              className={
                                Number(r.downtime_minutes) > 0
                                  ? 'font-medium text-rose-600'
                                  : undefined
                              }
                            >
                              Downtime {fmtMin(
                                r.downtime_minutes ??
                                  assets.reduce((s, a) => s + (Number(a.downtime_minutes) || 0), 0),
                              )}
                            </span>
                          </p>
                        </div>
                        <div className="hidden w-40 sm:block">
                          <AvailBar value={r.daywise_availability} />
                        </div>
                        <AvailBadge value={r.daywise_availability} />
                      </button>

                      {open && (
                        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                          {assets.length === 0 ? (
                            <p className="text-sm text-slate-500">No machines in scope for this day.</p>
                          ) : (
                            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                              <table className="w-full min-w-[640px] text-sm">
                                <thead>
                                  <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <th className="px-4 py-2.5">Machine</th>
                                    <th className="px-4 py-2.5 text-right">Planned</th>
                                    <th className="px-4 py-2.5 text-right">Downtime</th>
                                    <th className="px-4 py-2.5 text-right">Available</th>
                                    <th className="px-4 py-2.5 text-right">Availability</th>
                                    <th
                                      className="px-4 py-2.5 text-right"
                                      title="MTBF = operating time ÷ failures. Past days full; today only up to now."
                                    >
                                      MTBF
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {assets.map((a) => (
                                    <tr key={a.asset_id} className="hover:bg-slate-50/80">
                                      <td className="px-4 py-2.5">
                                        <div className="font-medium text-slate-900">{a.asset_name}</div>
                                        <div className="text-xs text-slate-500">{a.asset_id}</div>
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                                        {fmtMin(a.planned_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-rose-700">
                                        {fmtMin(a.downtime_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                                        {fmtMin(a.available_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right">
                                        <AvailBadge value={a.availability} />
                                      </td>
                                      <td className="px-4 py-2.5 text-right">
                                        <span
                                          className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-800"
                                          title={
                                            a.mtbf_failures > 0
                                              ? `Operating ${fmtMin(a.mtbf_operating_minutes)} ÷ ${a.mtbf_failures} failure${a.mtbf_failures === 1 ? '' : 's'}`
                                              : 'No failures this day'
                                          }
                                        >
                                          {fmtMtbf(a.mtbf_minutes)}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Shift-wise */}
        {tab === 'shift-wise' && (
          <>
            {shiftKpis && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi
                  icon={CalendarDays}
                  label="Report date"
                  value={formatDateLabel(shiftData?.date)}
                  hint={shiftData?.date}
                  tone="sky"
                />
                <Kpi
                  icon={Clock}
                  label="Shifts"
                  value={shiftKpis.shifts}
                  hint="Configured shift windows"
                  tone="slate"
                />
                <Kpi
                  icon={TrendingUp}
                  label="Avg availability"
                  value={`${shiftKpis.avg}%`}
                  tone="emerald"
                  onExplain={() =>
                    setExplainReq({
                      scope: 'report',
                      metric: 'machine_availability',
                      report_view: 'shift-wise',
                      date,
                      from: `${date} 00:00:00`,
                      to: `${date} 23:59:59`,
                      filter_line_id: lineId || undefined,
                    })
                  }
                />
                <Kpi
                  icon={Timer}
                  label="Total downtime"
                  value={fmtMin(shiftKpis.totalDown)}
                  hint={shiftKpis.worstLabel !== '—' ? `Lowest: ${shiftKpis.worstLabel}` : undefined}
                  tone="amber"
                  onExplain={() =>
                    setExplainReq({
                      scope: 'report',
                      metric: 'downtime',
                      report_view: 'shift-wise',
                      date,
                      from: `${date} 00:00:00`,
                      to: `${date} 23:59:59`,
                      filter_line_id: lineId || undefined,
                    })
                  }
                />
              </div>
            )}

            {loading && !shiftData ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : !(shiftData?.rows || []).length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
                <Clock className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 font-medium text-slate-700">No shift-wise data</p>
                <p className="mt-1 text-sm text-slate-500">
                  Ensure shifts are configured and downtime exists for this date.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {(shiftData.rows || []).map((r) => {
                  const open = !!expandedShifts[r.shift_id];
                  const assets = r.assets || [];
                  const windowLabel = `${String(r.shift_start_time).slice(0, 5)} – ${String(r.shift_end_time).slice(0, 5)}`;
                  return (
                    <div
                      key={r.shift_id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedShifts((prev) => ({
                            ...prev,
                            [r.shift_id]: !prev[r.shift_id],
                          }))
                        }
                        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-50/80"
                      >
                        {open ? (
                          <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                        )}
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E2F4B]/10 text-[#0E2F4B]">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900">{r.shift_name}</div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {windowLabel} · Planned {fmtMin(r.planned_minutes)} · {assets.length}{' '}
                            machine{assets.length === 1 ? '' : 's'}
                            {' · '}
                            <span
                              className={
                                Number(r.downtime_minutes) > 0 ||
                                assets.some((a) => Number(a.downtime_minutes) > 0)
                                  ? 'font-medium text-rose-600'
                                  : undefined
                              }
                            >
                              Downtime{' '}
                              {fmtMin(
                                r.downtime_minutes ??
                                  assets.reduce((s, a) => s + (Number(a.downtime_minutes) || 0), 0),
                              )}
                            </span>
                          </p>
                        </div>
                        <div className="hidden w-40 sm:block">
                          <AvailBar value={r.shiftwise_availability} />
                        </div>
                        <AvailBadge value={r.shiftwise_availability} />
                      </button>

                      {open && (
                        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                          {assets.length === 0 ? (
                            <p className="text-sm text-slate-500">No machines in scope for this shift.</p>
                          ) : (
                            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                              <table className="w-full min-w-[640px] text-sm">
                                <thead>
                                  <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <th className="px-4 py-2.5">Machine</th>
                                    <th className="px-4 py-2.5 text-right">Planned</th>
                                    <th className="px-4 py-2.5 text-right">Downtime</th>
                                    <th className="px-4 py-2.5 text-right">Available</th>
                                    <th className="px-4 py-2.5 text-right">Availability</th>
                                    <th
                                      className="px-4 py-2.5 text-right"
                                      title="MTBF = operating time ÷ failures within this shift. In-progress shifts only up to now."
                                    >
                                      MTBF
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {assets.map((a) => (
                                    <tr key={a.asset_id} className="hover:bg-slate-50/80">
                                      <td className="px-4 py-2.5">
                                        <div className="font-medium text-slate-900">{a.asset_name}</div>
                                        <div className="text-xs text-slate-500">{a.asset_id}</div>
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                                        {fmtMin(a.planned_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-rose-700">
                                        {fmtMin(a.downtime_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                                        {fmtMin(a.available_minutes)}
                                      </td>
                                      <td className="px-4 py-2.5 text-right">
                                        <AvailBadge value={a.availability} />
                                      </td>
                                      <td className="px-4 py-2.5 text-right">
                                        <span
                                          className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-800"
                                          title={
                                            a.mtbf_failures > 0
                                              ? `Operating ${fmtMin(a.mtbf_operating_minutes)} ÷ ${a.mtbf_failures} failure${a.mtbf_failures === 1 ? '' : 's'}`
                                              : 'No failures this shift'
                                          }
                                        >
                                          {fmtMtbf(a.mtbf_minutes)}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      <OeeAiExplainPanel
        open={!!explainReq}
        request={explainReq}
        onClose={() => setExplainReq(null)}
      />
    </div>
  );
}
