import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Clock,
  Loader2,
  Plus,
  Trash2,
  Pencil,
  X,
  Save,
  Search,
  AlertTriangle,
  Timer,
  Wrench,
  CalendarRange,
} from 'lucide-react';
import { productionService } from '../../services/productionService';
import { useNavigation } from '../../hooks/useNavigation';
import OeeAiExplainPanel, { OeeAiButton } from '../../components/production/OeeAiExplain';

const empty = { asset_id: '', break_start: '', break_end: '', reason: '' };

function toLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 16);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDisplay(value) {
  const local = toLocalInput(value);
  if (!local) return '—';
  const [date, time] = local.split('T');
  return `${date} · ${time}`;
}

function durationMinutes(start, end) {
  const a = new Date(start).getTime();
  const b = end ? new Date(end).getTime() : Date.now();
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0;
  return Math.round((b - a) / 60000);
}

function isOpenBreak(row) {
  return row && (row.break_end == null || row.break_end === '');
}

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Format MTBF minutes from API (operating time ÷ failures). */
function formatMtbf(mins) {
  if (mins == null || Number.isNaN(Number(mins))) return '—';
  const n = Math.round(Number(mins));
  return formatDuration(n);
}

function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function daysAgoISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function MachineAvailability() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('MACHAVAIL');
  const [rows, setRows] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [assetFilter, setAssetFilter] = useState('');
  const [fromDate, setFromDate] = useState(daysAgoISO(7));
  const [toDate, setToDate] = useState(todayISO());
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [assetSearch, setAssetSearch] = useState('');
  const [explainReq, setExplainReq] = useState(null);
  const formPanelRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (assetFilter) params.asset_id = assetFilter;
      if (fromDate) params.from = `${fromDate} 00:00:00`;
      if (toDate) params.to = `${toDate} 23:59:59`;
      const [list, assetRows] = await Promise.all([
        productionService.listMachAvail(params),
        productionService.listLineMachines().catch(() => []),
      ]);
      setRows(Array.isArray(list) ? list : []);
      setAssets(Array.isArray(assetRows) ? assetRows : []);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to load downtime');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [assetFilter, fromDate, toDate]);

  const scrollFormIntoView = () => {
    requestAnimationFrame(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(empty);
    setAssetSearch('');
    setPanelOpen(true);
    scrollFormIntoView();
  };

  const openEdit = (row) => {
    setEditingId(row.machaval_id);
    setForm({
      asset_id: row.asset_id || '',
      break_start: toLocalInput(row.break_start),
      break_end: toLocalInput(row.break_end),
      reason: row.reason || '',
    });
    setAssetSearch('');
    setPanelOpen(true);
    scrollFormIntoView();
  };

  const closePanel = () => {
    if (saving) return;
    setPanelOpen(false);
    setEditingId(null);
    setForm(empty);
    setAssetSearch('');
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.asset_id || !form.break_start || !form.break_end) {
      toast.error('Asset, start and end are required');
      return;
    }
    if (new Date(form.break_end) <= new Date(form.break_start)) {
      toast.error('Break end must be after start');
      return;
    }
    setSaving(true);
    const payload = {
      asset_id: form.asset_id,
      break_start: `${form.break_start.replace('T', ' ')}:00`,
      break_end: `${form.break_end.replace('T', ' ')}:00`,
      reason: form.reason || null,
    };
    try {
      if (editingId) {
        await productionService.updateMachAvail(editingId, payload);
        toast.success('Downtime updated');
      } else {
        await productionService.createMachAvail(payload);
        toast.success('Downtime recorded');
      }
      closePanel();
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete downtime for "${row.asset_name || row.asset_id}"?`)) return;
    try {
      await productionService.deleteMachAvail(row.machaval_id);
      toast.success('Deleted');
      if (editingId === row.machaval_id) closePanel();
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const filteredAssetsForForm = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    const list = assets.map((a) => ({
      id: a.asset_id,
      label: a.text || a.asset_name || a.asset_id,
      serial: a.serial_number || '',
    }));
    if (!q) return list;
    return list.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.serial.toLowerCase().includes(q),
    );
  }, [assets, assetSearch]);

  const stats = useMemo(() => {
    const totalMins = rows.reduce((s, r) => s + durationMinutes(r.break_start, r.break_end), 0);
    const machines = new Set(rows.map((r) => r.asset_id));
    return {
      intervals: rows.length,
      downtimeMins: totalMins,
      machines: machines.size,
    };
  }, [rows]);

  const isEdit = Boolean(editingId);
  const previewMins =
    form.break_start && form.break_end ? durationMinutes(form.break_start, form.break_end) : 0;

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-slate-100/80">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#0E2F4B] p-3 text-white shadow-sm">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Machine Availability</h1>
              <p className="text-sm text-slate-500">
                Record downtime windows. Day-wise and shift-wise availability & OEE use these intervals.
              </p>
            </div>
          </div>
          {canEdit && !panelOpen && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E2F4B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14395c]"
            >
              <Plus className="h-4 w-4" />
              Record downtime
            </button>
          )}
        </div>

        {/* KPI strip */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Intervals</p>
                  <OeeAiButton
                    title="Explain downtime intervals"
                    onClick={() =>
                      setExplainReq({
                        scope: 'downtime',
                        metric: 'downtime_intervals',
                        question: 'Explain the number of downtime intervals in this window.',
                        asset_id: assetFilter || undefined,
                        from: fromDate ? `${fromDate} 00:00:00` : undefined,
                        to: toDate ? `${toDate} 23:59:59` : undefined,
                        date: toDate || todayISO(),
                      })
                    }
                  />
                </div>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">{stats.intervals}</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                <Timer className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total downtime</p>
                  <OeeAiButton
                    title="Explain total downtime"
                    onClick={() =>
                      setExplainReq({
                        scope: 'downtime',
                        metric: 'downtime',
                        question: 'Explain total downtime minutes in this window.',
                        asset_id: assetFilter || undefined,
                        from: fromDate ? `${fromDate} 00:00:00` : undefined,
                        to: toDate ? `${toDate} 23:59:59` : undefined,
                        date: toDate || todayISO(),
                      })
                    }
                  />
                </div>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">
                  {formatDuration(stats.downtimeMins)}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700">
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Machines affected</p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">{stats.machines}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Inline create / edit panel */}
        {canEdit && panelOpen && (
          <section
            ref={formPanelRef}
            className={`scroll-mt-4 overflow-hidden rounded-2xl border-2 bg-white shadow-md ${
              isEdit ? 'border-amber-400' : 'border-[#0E2F4B]'
            }`}
          >
            <div
              className={`flex items-start justify-between gap-3 px-5 py-4 text-white ${
                isEdit ? 'bg-amber-600' : 'bg-[#0E2F4B]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/85">
                  {isEdit ? 'Editing downtime interval' : 'Recording new downtime'}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold">
                  {isEdit ? editingId : 'Machine break / downtime'}
                </h2>
                <p className="mt-1 text-xs text-white/80">
                  {isEdit
                    ? 'Update times or reason, then save — form is at the top of this page'
                    : 'Choose machine and window; duration updates as you set start/end'}
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/15"
                aria-label="Close form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={save} className="space-y-4 p-5">
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Machine / asset</label>
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="relative border-b border-slate-200 bg-slate-50">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none"
                        placeholder="Search assets…"
                        value={assetSearch}
                        onChange={(e) => setAssetSearch(e.target.value)}
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-100">
                      {filteredAssetsForForm.length === 0 ? (
                        <div className="px-3 py-4 text-center text-sm text-slate-500">No assets</div>
                      ) : (
                        filteredAssetsForForm.map((a) => (
                          <label
                            key={a.id}
                            className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-slate-50 ${
                              form.asset_id === a.id ? 'bg-[#0E2F4B]/5' : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name="asset_id"
                              checked={form.asset_id === a.id}
                              onChange={() => setForm((f) => ({ ...f, asset_id: a.id }))}
                            />
                            <span className="min-w-0">
                              <span className="block font-medium text-slate-800">{a.label}</span>
                              <span className="text-xs text-slate-500">
                                {a.id}
                                {a.serial ? ` · ${a.serial}` : ''}
                              </span>
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Break start</label>
                      <input
                        type="datetime-local"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.break_start}
                        onChange={(e) => setForm((f) => ({ ...f, break_start: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Break end</label>
                      <input
                        type="datetime-local"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.break_end}
                        onChange={(e) => setForm((f) => ({ ...f, break_end: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border px-4 py-3 ${
                      previewMins > 0
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Calculated duration</p>
                    <p className="mt-0.5 text-xl font-semibold tabular-nums">
                      {previewMins > 0 ? formatDuration(previewMins) : 'Set start & end'}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Reason (optional)</label>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                      value={form.reason}
                      onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                      placeholder="Maintenance, changeover, material wait…"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closePanel}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                    isEdit ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#0E2F4B] hover:bg-[#14395c]'
                  }`}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isEdit ? (
                    <Save className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {isEdit ? 'Save changes' : 'Record downtime'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <CalendarRange className="h-4 w-4 text-slate-500" />
            Filters
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">From</label>
              <input
                type="date"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">To</label>
              <input
                type="date"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Asset</label>
              <select
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                value={assetFilter}
                onChange={(e) => setAssetFilter(e.target.value)}
              >
                <option value="">All machines</option>
                {assets.map((a) => (
                  <option key={a.asset_id} value={a.asset_id}>
                    {a.text || a.asset_name || a.asset_id}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
            <h3 className="text-sm font-semibold text-slate-700">Downtime log</h3>
            <span className="text-xs text-slate-500">{rows.length} record{rows.length === 1 ? '' : 's'}</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
            </div>
          ) : rows.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Clock className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-medium text-slate-700">No downtime in this range</p>
              <p className="mt-1 text-sm text-slate-500">Adjust filters or record a new break interval.</p>
              {canEdit && !panelOpen && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0E2F4B] px-4 py-2 text-sm font-medium text-white"
                >
                  <Plus className="h-4 w-4" />
                  Record downtime
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#0E2F4B] text-left text-xs font-semibold uppercase tracking-wide text-white/90">
                    <th className="px-4 py-3">Machine</th>
                    <th className="px-4 py-3">Start</th>
                    <th className="px-4 py-3">End</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Reason</th>
                    <th
                      className="px-4 py-3"
                      title="MTBF = operating time ÷ failures. Past days count in full; today only up to the current time."
                    >
                      <span className="inline-flex items-center gap-1.5">
                        MTBF
                        <OeeAiButton
                          title="Explain MTBF"
                          className="bg-white/10 text-white ring-white/20 hover:bg-white hover:text-[#0E2F4B]"
                          onClick={() =>
                            setExplainReq({
                              scope: 'downtime',
                              metric: 'mtbf',
                              asset_id: assetFilter || undefined,
                              from: fromDate ? `${fromDate} 00:00:00` : undefined,
                              to: toDate ? `${toDate} 23:59:59` : undefined,
                              date: toDate || todayISO(),
                            })
                          }
                        />
                      </span>
                    </th>
                    {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const mins = durationMinutes(row.break_start, row.break_end);
                    const editing = panelOpen && editingId === row.machaval_id;
                    const mtbfLabel = formatMtbf(row.mtbf_minutes);
                    const mtbfTitle =
                      row.mtbf_failures > 0
                        ? `Elapsed ${formatDuration(Math.round(Number(row.mtbf_elapsed_minutes ?? row.mtbf_planned_minutes) || 0))} − downtime ${formatDuration(Math.round(Number(row.mtbf_downtime_minutes) || 0))} = operating ${formatDuration(Math.round(Number(row.mtbf_operating_minutes) || 0))} ÷ ${row.mtbf_failures} failure${row.mtbf_failures === 1 ? '' : 's'} (today capped at now)`
                        : 'No failures in range';
                    return (
                      <tr
                        key={row.machaval_id}
                        className={`transition ${
                          editing ? 'bg-amber-50' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{row.asset_name || row.asset_id}</div>
                          <div className="text-xs text-slate-500">
                            {row.asset_id}
                            {editing && (
                              <span className="ml-2 font-semibold text-amber-700">· Editing above ↑</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-700">{formatDisplay(row.break_start)}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-700">
                          {isOpenBreak(row) ? (
                            <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
                              Open
                            </span>
                          ) : (
                            formatDisplay(row.break_end)
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                              isOpenBreak(row)
                                ? 'bg-rose-100 text-rose-800'
                                : mins >= 60
                                  ? 'bg-rose-100 text-rose-800'
                                  : mins >= 30
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isOpenBreak(row) ? `${formatDuration(mins)}+` : formatDuration(mins)}
                          </span>
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3 text-slate-600">
                          {row.reason || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-800"
                            title={mtbfTitle}
                          >
                            {mtbfLabel}
                          </span>
                        </td>
                        {canEdit && (
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(row)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                  editing
                                    ? 'border-amber-400 bg-amber-100 text-amber-900'
                                    : 'border-slate-200 text-[#0E2F4B] hover:bg-[#0E2F4B]/5'
                                }`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => remove(row)}
                                className="inline-flex items-center justify-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <OeeAiExplainPanel
        open={!!explainReq}
        request={explainReq}
        onClose={() => setExplainReq(null)}
      />
    </div>
  );
}
