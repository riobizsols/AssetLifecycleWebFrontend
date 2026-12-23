import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Activity,
  Loader2,
  RefreshCw,
  Factory,
  Cog,
  Radio,
  Gauge,
  CheckCircle2,
  Zap,
  Award,
  AlertTriangle,
  Package,
  Timer,
  Percent,
  TrendingUp,
  Wifi,
  WifiOff,
  BarChart3,
  LineChart,
  Maximize2,
  ExternalLink,
} from 'lucide-react';
import { productionService } from '../../services/productionService';
import OeeAiExplainPanel, { OeeAiButton } from '../../components/production/OeeAiExplain';

const FULLSCREEN_PATH = '/production/dashboard?fullscreen=1';

function openFullscreenTab() {
  window.open(FULLSCREEN_PATH, '_blank', 'noopener,noreferrer');
}

function SectionHeader({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <div className="flex items-start gap-3 min-w-0">
        <div className="mt-0.5 rounded-xl bg-[#0E2F4B]/10 p-2 text-[#0E2F4B]">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, suffix = '', tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    navy: 'bg-[#0E2F4B]/10 text-[#0E2F4B]',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    violet: 'bg-violet-50 text-violet-700',
    rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className={`shrink-0 rounded-xl p-2.5 ${tones[tone] || tones.slate}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            {onExplain ? <OeeAiButton onClick={onExplain} title={`Explain ${label}`} /> : null}
          </div>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums leading-tight text-slate-900">
            {value == null || value === '' ? '—' : `${value}${suffix}`}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status, alert }) {
  if (alert || status === 'Alert') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">
        <AlertTriangle className="h-3 w-3" />
        Alert
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
      <CheckCircle2 className="h-3 w-3" />
      Running
    </span>
  );
}

function MachineCard({ m, onExplain }) {
  const alert = m.status === 'Alert';
  return (
    <div
      className={`rounded-xl border px-3.5 py-3 transition ${
        alert
          ? 'border-rose-200 bg-gradient-to-br from-rose-50 to-white shadow-sm shadow-rose-100'
          : 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Cog className={`h-3.5 w-3.5 shrink-0 ${alert ? 'text-rose-500' : 'text-emerald-600'}`} />
            <span className="truncate text-sm font-semibold text-slate-900">{m.asset_name}</span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">{m.asset_id}</p>
        </div>
        <div className="flex items-center gap-1.5">
          {onExplain ? <OeeAiButton onClick={onExplain} title={`Explain ${m.asset_name} OEE`} /> : null}
          <StatusPill status={m.status} alert={alert} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {[
          { k: 'OEE', v: m.has_production_data === false ? null : m.oee },
          { k: 'A', v: m.availability },
          { k: 'P', v: m.has_production_data === false ? null : m.performance },
          { k: 'Q', v: m.has_production_data === false ? null : m.quality },
        ].map((x) => (
          <div key={x.k} className="rounded-lg bg-white/80 px-1.5 py-1 text-center ring-1 ring-slate-100">
            <div className="text-[9px] font-semibold uppercase text-slate-400">{x.k}</div>
            <div className="text-xs font-bold tabular-nums text-slate-800">
              {x.v == null || x.v === '' ? '—' : `${x.v}%`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Donut({ label, oee, a, p, q, onExplain }) {
  const pct = Math.max(0, Math.min(100, Number(oee) || 0));
  const r = 32;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const stroke =
    pct >= 70 ? '#059669' : pct >= 40 ? '#d97706' : pct > 0 ? '#e11d48' : '#94a3b8';
  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="relative">
        <svg width="84" height="84" className="-rotate-90">
          <circle cx="42" cy="42" r={r} fill="none" stroke="#e2e8f0" strokeWidth="9" />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="9"
            strokeDasharray={`${dash} ${c - dash}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold tabular-nums text-slate-900">{pct}%</span>
        </div>
      </div>
      <div className="mt-2 flex max-w-full items-center justify-center gap-1.5">
        <span className="truncate text-center text-sm font-semibold text-slate-800" title={label}>
          {label}
        </span>
        {onExplain ? <OeeAiButton onClick={onExplain} title={`Explain ${label} OEE`} /> : null}
      </div>
      <div className="mt-1 flex gap-2 text-[10px] font-medium text-slate-500">
        <span>A {a}%</span>
        <span>P {p}%</span>
        <span>Q {q}%</span>
      </div>
    </div>
  );
}

function MetricRow({ icon: Icon, label, value, tone, onExplain }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className={`rounded-lg p-1.5 ${tone || 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <span className="truncate text-sm text-slate-600">{label}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="text-sm font-semibold tabular-nums text-slate-900">{value}</span>
        {onExplain ? <OeeAiButton onClick={onExplain} title={`Explain ${label}`} /> : null}
      </div>
    </div>
  );
}

function pctTone(n, good = 95, mid = 80) {
  const v = Number(n) || 0;
  if (v >= good) return 'bg-emerald-100 text-emerald-800';
  if (v >= mid) return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
}

function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function ProductionDashboard({ fullscreen = false }) {
  const [data, setData] = useState(null);
  const [lines, setLines] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [lineId, setLineId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [date, setDate] = useState(() => todayISO());
  const [loading, setLoading] = useState(true);
  const [explainReq, setExplainReq] = useState(null);

  const loadMeta = useCallback(async () => {
    try {
      const [l, s] = await Promise.all([
        productionService.listLines(),
        productionService.listShifts(),
      ]);
      setLines(Array.isArray(l) ? l : []);
      setShifts(Array.isArray(s) ? s : []);
      if (!shiftId && Array.isArray(s) && s[0]) setShiftId(s[0].shift_id);
    } catch {
      /* ignore */
    }
  }, [shiftId]);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const dash = await productionService.getDashboard({
        line_id: lineId || undefined,
        shift_id: shiftId || undefined,
        date,
      });
      setData(dash);
    } catch (e) {
      if (!silent) {
        toast.error(e.response?.data?.error || e.message || 'Dashboard failed');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [lineId, shiftId, date]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  // CBM alerts (asset turns red) land in tblCbm as soon as OPC exceeds a rule.
  // Poll silently so the dashboard flips to Alert without a manual page refresh.
  useEffect(() => {
    load();
    const POLL_MS = 10000;
    let timer = null;

    const startPolling = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        load({ silent: true });
      }, POLL_MS);
    };

    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        load({ silent: true });
        startPolling();
      }
    };

    startPolling();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      if (timer) clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [load]);

  const summary = data?.summary || {};
  const kpi = data?.production_kpi || {};
  const opcOn = !!data?.opc_connected;
  const explainBase = {
    date,
    shift_id: shiftId || undefined,
    filter_line_id: lineId || undefined,
  };
  const openExplain = (extra) => setExplainReq({ ...explainBase, ...extra });

  return (
    <div
      className={`bg-gradient-to-b from-slate-50 to-slate-100/80 ${
        fullscreen ? 'min-h-screen' : 'min-h-full'
      }`}
    >
      <div
        className={`mx-auto space-y-5 p-4 md:p-6 ${
          fullscreen ? 'max-w-none w-full px-4 md:px-8 lg:px-10' : 'max-w-7xl'
        }`}
      >
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-xl bg-[#0E2F4B] p-2.5 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">Production Dashboard</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    opcOn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {opcOn ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {opcOn ? 'OPC Connected' : 'OPC Idle'}
                </span>
                {fullscreen ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0E2F4B]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0E2F4B]">
                    <Maximize2 className="h-3 w-3" />
                    Full screen
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-sm text-slate-500">
                Live line monitoring · Matrikon / OPC · OEE &amp; KPI
                {data?.as_of ? ` · Updated ${new Date(data.as_of).toLocaleString()}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800"
              value={lineId}
              onChange={(e) => setLineId(e.target.value)}
              title="Line"
            >
              <option value="">All lines</option>
              {lines.map((l) => (
                <option key={l.line_id} value={l.line_id}>{l.line_name}</option>
              ))}
            </select>
            <select
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800"
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
              title="Shift"
            >
              <option value="">Default shift</option>
              {shifts.map((s) => (
                <option key={s.shift_id} value={s.shift_id}>{s.shift_name}</option>
              ))}
            </select>
            <input
              type="date"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              title="Date"
            />
            <button
              type="button"
              onClick={() => load()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {!fullscreen ? (
              <button
                type="button"
                onClick={openFullscreenTab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E2F4B] px-2.5 py-1.5 text-sm font-medium text-white hover:bg-[#143d65]"
                title="Open full-screen dashboard in a new tab (no menus)"
              >
                <ExternalLink className="h-4 w-4" />
                Open fullscreen
              </button>
            ) : null}
          </div>
        </div>

        {loading && !data ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-9 w-9 animate-spin text-slate-400" />
          </div>
        ) : (
          <>
            {/* KPI strip — wrap instead of forcing 7 cramped columns (was overflowing/overlapping) */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              <KpiCard icon={Factory} label="Production Lines" value={summary.production_lines} tone="navy" />
              <KpiCard icon={Cog} label="Total Machines" value={summary.total_machines} tone="slate" />
              <KpiCard icon={Radio} label="Monitored Tags" value={summary.monitored_tags} tone="sky" />
              <KpiCard
                icon={Gauge}
                label="Overall OEE"
                value={summary.overall_oee}
                suffix="%"
                tone="violet"
                onExplain={() => openExplain({ scope: 'metric', metric: 'oee' })}
              />
              <KpiCard
                icon={CheckCircle2}
                label="Availability"
                value={summary.availability}
                suffix="%"
                tone="emerald"
                onExplain={() => openExplain({ scope: 'metric', metric: 'availability' })}
              />
              <KpiCard
                icon={Zap}
                label="Performance"
                value={summary.performance}
                suffix="%"
                tone="amber"
                onExplain={() => openExplain({ scope: 'metric', metric: 'performance' })}
              />
              <KpiCard
                icon={Award}
                label="Quality"
                value={summary.quality}
                suffix="%"
                tone="emerald"
                onExplain={() => openExplain({ scope: 'metric', metric: 'quality' })}
              />
            </div>

            {/* Line cards */}
            <div className="grid gap-4 lg:grid-cols-2">
              {(data?.lines || []).map((line) => (
                <div
                  key={line.line_id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                    line.status === 'Alert' ? 'border-rose-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 bg-[linear-gradient(135deg,#0E2F4B_0%,#1a4a6e_100%)] px-4 py-2.5 text-white">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Factory className="h-3.5 w-3.5 shrink-0 text-white/80" />
                        <h2 className="truncate text-sm font-semibold">{line.line_name}</h2>
                      </div>
                      <p className="mt-0.5 truncate pl-5 text-[11px] text-white/65">
                        {line.description || `${line.machine_count} machines`} · {line.line_id}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right leading-tight">
                        <div className="text-base font-bold tabular-nums">{line.line_oee}%</div>
                        <div className="text-[9px] font-semibold uppercase tracking-wide text-white/65">OEE</div>
                      </div>
                      <OeeAiButton
                        onClick={() => openExplain({ scope: 'line', line_id: line.line_id, metric: 'oee' })}
                        title={`Explain ${line.line_name} OEE`}
                        className="bg-white/10 text-white ring-white/20 hover:bg-white hover:text-[#0E2F4B]"
                      />
                      {line.alert_count > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/90 px-2 py-0.5 text-[10px] font-bold uppercase">
                          <AlertTriangle className="h-3 w-3" />
                          {line.alert_count}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold uppercase">
                          <CheckCircle2 className="h-3 w-3" />
                          Normal
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid gap-2.5 p-4 sm:grid-cols-2">
                    {(line.machines || []).length === 0 ? (
                      <p className="col-span-2 py-6 text-center text-sm text-slate-500">No machines on this line</p>
                    ) : (
                      (line.machines || []).map((m) => (
                        <MachineCard
                          key={m.asset_id}
                          m={m}
                          onExplain={() => openExplain({ scope: 'machine', asset_id: m.asset_id, metric: 'oee' })}
                        />
                      ))
                    )}
                  </div>
                </div>
              ))}
              {(data?.lines || []).length === 0 && (
                <div className="col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
                  <Factory className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 font-medium text-slate-700">No production lines</p>
                  <p className="mt-1 text-sm text-slate-500">Create lines and assign machines to see live status here.</p>
                </div>
              )}
            </div>

            {/* Machine OEE + Production KPI */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
                <SectionHeader
                  icon={Gauge}
                  title="Machine OEE"
                  subtitle="Donut view of OEE with Availability · Performance · Quality"
                  action={
                    <OeeAiButton
                      onClick={() => openExplain({ scope: 'plant', metric: 'oee' })}
                      title="Explain plant OEE"
                    />
                  }
                />
                <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
                  {(data?.machine_oee || []).map((m) => (
                    <Donut
                      key={m.asset_id}
                      label={m.asset_name}
                      oee={m.oee}
                      a={m.availability}
                      p={m.performance}
                      q={m.quality}
                      onExplain={() => openExplain({ scope: 'machine', asset_id: m.asset_id, metric: 'oee' })}
                    />
                  ))}
                  {(data?.machine_oee || []).length === 0 && (
                    <div className="col-span-4 py-10 text-center text-sm text-slate-500">No machine OEE samples yet</div>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <SectionHeader
                  icon={BarChart3}
                  title="Production KPI"
                  subtitle="Selected date & shift"
                  action={
                    <OeeAiButton
                      onClick={() => openExplain({ scope: 'plant', metric: 'oee' })}
                      title="Explain production KPIs"
                    />
                  }
                />
                <div className="space-y-2 p-4">
                  <MetricRow
                    icon={Package}
                    label="Actual / Target"
                    value={`${kpi.actual ?? 0} / ${kpi.target ?? 0}${kpi.achievement_pct != null ? ` (${kpi.achievement_pct}%)` : ''}`}
                    tone="bg-sky-50 text-sky-700"
                    onExplain={() => openExplain({ scope: 'metric', metric: 'achievement' })}
                  />
                  <MetricRow
                    icon={Timer}
                    label="Cycle Time (Avg)"
                    value={kpi.cycle_time_avg != null ? `${kpi.cycle_time_avg} min` : '—'}
                    tone="bg-slate-100 text-slate-700"
                    onExplain={() => openExplain({ scope: 'metric', metric: 'cycle_time' })}
                  />
                  <MetricRow
                    icon={CheckCircle2}
                    label="Machine Availability"
                    value={`${kpi.machine_availability ?? 0}%`}
                    tone="bg-emerald-50 text-emerald-700"
                    onExplain={() => openExplain({ scope: 'metric', metric: 'machine_availability' })}
                  />
                  <MetricRow
                    icon={Award}
                    label="First Pass Yield"
                    value={`${kpi.first_pass_yield ?? 0}%`}
                    tone="bg-violet-50 text-violet-700"
                    onExplain={() => openExplain({ scope: 'metric', metric: 'first_pass_yield' })}
                  />
                  <MetricRow
                    icon={Percent}
                    label="Scrap Rate"
                    value={`${kpi.scrap_rate ?? 0}%`}
                    tone="bg-rose-50 text-rose-700"
                    onExplain={() => openExplain({ scope: 'metric', metric: 'scrap_rate' })}
                  />
                </div>
              </div>
            </div>

            {/* Line-wise production summary */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <SectionHeader
                icon={Factory}
                title="Line-wise Production Summary"
                subtitle={`Actual vs target, scrap and OEE by line${data?.date ? ` · ${data.date}` : ''}${data?.shift?.shift_name ? ` · ${data.shift.shift_name}` : ''}`}
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="bg-[#0E2F4B] text-left text-[11px] font-semibold uppercase tracking-wide text-white/90">
                      <th className="px-4 py-3">Line</th>
                      <th className="px-4 py-3 text-right">Machines</th>
                      <th className="px-4 py-3 text-right">Actual</th>
                      <th className="px-4 py-3 text-right">Target</th>
                      <th className="px-4 py-3 text-right">Ach.%</th>
                      <th className="px-4 py-3 text-right">Good</th>
                      <th className="px-4 py-3 text-right">Scrap</th>
                      <th className="px-4 py-3 text-right">Scrap %</th>
                      <th className="px-4 py-3 text-right">OEE</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.line_production_summary || []).length === 0 && (
                      <tr>
                        <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                          No production lines to summarize
                        </td>
                      </tr>
                    )}
                    {(data?.line_production_summary || []).map((l) => (
                      <tr key={l.line_id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-[#0E2F4B]/10 p-1.5 text-[#0E2F4B]">
                              <Factory className="h-3.5 w-3.5" />
                            </div>
                            <div>
                              <div className="font-medium text-slate-900">{l.line_name}</div>
                              <div className="text-xs text-slate-500">{l.line_id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                          {l.machine_count ?? 0}
                          {l.alert_count > 0 ? (
                            <span className="ml-1 text-xs font-semibold text-rose-600">({l.alert_count})</span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-900">{l.actual ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">{l.target ?? 0}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${pctTone(l.achievement_pct)}`}>
                            {l.achievement_pct ?? 0}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-700">{l.good ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-700">{l.defective ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">{l.scrap_rate ?? 0}%</td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#0E2F4B]">{l.line_oee ?? 0}%</td>
                        <td className="px-4 py-3">
                          <StatusPill status={l.status} alert={l.status === 'Alert'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Alerts + 12h chart */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <SectionHeader
                  icon={AlertTriangle}
                  title="Top 5 Tag Alerts"
                  subtitle="Live CBM / OPC condition status"
                />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-4 py-2.5">Asset / Tag</th>
                        <th className="px-4 py-2.5 text-right">Value</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.top_alerts || []).length === 0 && (
                        <tr>
                          <td colSpan={3} className="px-4 py-10 text-center text-slate-500">No CBM alerts</td>
                        </tr>
                      )}
                      {(data?.top_alerts || []).map((a) => (
                        <tr key={a.cbm_id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">{a.asset_name}</div>
                            <div className="truncate text-xs text-slate-500 max-w-[260px]">
                              {a.tag_full_path || a.condition}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800">
                            {a.value ?? '—'}
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={a.is_met ? 'Alert' : 'Running'} alert={a.is_met} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <SectionHeader
                  icon={LineChart}
                  title="Rolling 12h Availability"
                  subtitle="Hourly availability trend from downtime overlap (IST)"
                  action={
                    <OeeAiButton
                      onClick={() => openExplain({ scope: 'metric', metric: 'rolling_availability' })}
                      title="Explain rolling availability"
                    />
                  }
                />
                <div className="px-5 pb-5 pt-3">
                  {(data?.oee_12h || []).length === 0 ? (
                    <div className="flex h-44 items-center justify-center text-sm text-slate-500">
                      No rolling availability data yet
                    </div>
                  ) : (
                    <div className="flex h-44 items-stretch gap-1.5">
                      {(data?.oee_12h || []).map((h) => {
                        const pct = Math.max(0, Math.min(100, Number(h.oee) || 0));
                        return (
                          <div
                            key={h.label + h.hour}
                            className="group flex min-w-0 flex-1 flex-col items-center gap-1.5"
                            title={`${h.label}: ${h.oee}% avail${h.downtime_minutes != null ? ` · ${h.downtime_minutes} min down` : ''}`}
                          >
                            <div className="relative flex w-full flex-1 items-end rounded-md bg-slate-100/80 px-0.5 pt-1">
                              <div
                                className="w-full rounded-t-md bg-gradient-to-t from-[#0E2F4B] to-[#3b82c4] transition group-hover:opacity-90"
                                style={{ height: `${Math.max(4, pct)}%` }}
                              />
                              <span className="pointer-events-none absolute inset-x-0 top-0 text-center text-[8px] font-semibold tabular-nums text-slate-500 opacity-0 group-hover:opacity-100">
                                {pct}%
                              </span>
                            </div>
                            <span className="text-[9px] font-medium text-slate-500">{h.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* OEE by line comparison */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <SectionHeader
                icon={TrendingUp}
                title="OEE by Production Line"
                subtitle="Availability, Performance, Quality comparison"
                action={
                  <OeeAiButton
                    onClick={() => openExplain({ scope: 'plant', metric: 'oee' })}
                    title="Explain line OEE comparison"
                  />
                }
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-2.5">Line</th>
                      <th className="px-4 py-2.5 text-right">Availability</th>
                      <th className="px-4 py-2.5 text-right">Performance</th>
                      <th className="px-4 py-2.5 text-right">Quality</th>
                      <th className="px-4 py-2.5 text-right">OEE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.line_oee_comparison || []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-500">No line comparison data</td>
                      </tr>
                    )}
                    {(data?.line_oee_comparison || []).map((l) => (
                      <tr key={l.line_id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-medium text-slate-900">{l.line_name}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${pctTone(l.availability, 90, 75)}`}>
                            {l.availability}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">{l.performance}%</td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700">{l.quality}%</td>
                        <td className="px-4 py-3 text-right text-base font-semibold tabular-nums text-[#0E2F4B]">
                          {l.oee}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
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
