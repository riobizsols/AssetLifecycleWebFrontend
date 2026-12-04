import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  ClipboardList,
  Loader2,
  Plus,
  Trash2,
  Pencil,
  X,
  Save,
  Search,
  Target,
  Package,
  Percent,
  CalendarRange,
  Gauge,
} from 'lucide-react';
import { productionService } from '../../services/productionService';
import { useNavigation } from '../../hooks/useNavigation';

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

const emptyForm = () => ({
  asset_id: '',
  prod_date: todayISO(),
  shift_id: '',
  ideal_cycle_time: '',
  target_prod: '',
  actual_prod: '',
  defective_prod: '0',
});

function num(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function qualityPct(actual, defective) {
  const a = Number(actual);
  const d = Number(defective) || 0;
  if (!a || a <= 0) return null;
  return round2(((a - d) / a) * 100);
}

function achievementPct(actual, target) {
  const a = Number(actual);
  const t = Number(target);
  if (!t || t <= 0 || a == null) return null;
  return round2((a / t) * 100);
}

function fmt(n) {
  if (n == null || n === '') return '—';
  const v = Number(n);
  if (!Number.isFinite(v)) return '—';
  return Number.isInteger(v) ? String(v) : String(round2(v));
}

export default function ProductionDataEntry() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('PRODUCTIONDATA');
  const [rows, setRows] = useState([]);
  const [assets, setAssets] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [assetSearch, setAssetSearch] = useState('');
  const [assetFilter, setAssetFilter] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [fromDate, setFromDate] = useState(daysAgoISO(14));
  const [toDate, setToDate] = useState(todayISO());
  const formPanelRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      if (assetFilter) params.asset_id = assetFilter;
      if (shiftFilter) params.shift_id = shiftFilter;
      const [list, assetRows, shiftRows] = await Promise.all([
        productionService.listProductionData(params),
        productionService.listLineMachines().catch(() => []),
        productionService.listShifts().catch(() => []),
      ]);
      setRows(Array.isArray(list) ? list : []);
      setAssets(Array.isArray(assetRows) ? assetRows : []);
      setShifts(Array.isArray(shiftRows) ? shiftRows : []);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to load production data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [fromDate, toDate, assetFilter, shiftFilter]);

  const scrollFormIntoView = () => {
    requestAnimationFrame(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setAssetSearch('');
    setPanelOpen(true);
    scrollFormIntoView();
  };

  const openEdit = (row) => {
    setEditingId(row.pd_id);
    setForm({
      asset_id: row.asset_id || '',
      prod_date: String(row.prod_date).slice(0, 10),
      shift_id: row.shift_id || '',
      ideal_cycle_time: row.ideal_cycle_time != null ? String(row.ideal_cycle_time) : '',
      target_prod: row.target_prod != null ? String(row.target_prod) : '',
      actual_prod: row.actual_prod != null ? String(row.actual_prod) : '',
      defective_prod: row.defective_prod != null ? String(row.defective_prod) : '0',
    });
    setAssetSearch('');
    setPanelOpen(true);
    scrollFormIntoView();
  };

  const closePanel = () => {
    if (saving) return;
    setPanelOpen(false);
    setEditingId(null);
    setForm(emptyForm());
    setAssetSearch('');
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.asset_id || !form.prod_date) {
      toast.error('Asset and date are required');
      return;
    }
    const actual = num(form.actual_prod);
    const defective = num(form.defective_prod) ?? 0;
    if (actual != null && defective > actual) {
      toast.error('Defective cannot exceed actual production');
      return;
    }
    setSaving(true);
    try {
      await productionService.upsertProductionData({
        asset_id: form.asset_id,
        prod_date: form.prod_date,
        shift_id: form.shift_id || null,
        ideal_cycle_time: num(form.ideal_cycle_time),
        target_prod: num(form.target_prod),
        actual_prod: actual,
        defective_prod: defective,
      });
      toast.success(editingId ? 'Production data updated' : 'Production data saved');
      closePanel();
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete production data for "${row.asset_name || row.asset_id}"?`)) return;
    try {
      await productionService.deleteProductionData(row.pd_id);
      toast.success('Deleted');
      if (editingId === row.pd_id) closePanel();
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
    let actual = 0;
    let target = 0;
    let defective = 0;
    rows.forEach((r) => {
      actual += Number(r.actual_prod) || 0;
      target += Number(r.target_prod) || 0;
      defective += Number(r.defective_prod) || 0;
    });
    return {
      entries: rows.length,
      actual,
      achievement: achievementPct(actual, target),
      quality: qualityPct(actual, defective),
    };
  }, [rows]);

  const preview = useMemo(() => {
    const actual = num(form.actual_prod);
    const target = num(form.target_prod);
    const defective = num(form.defective_prod) ?? 0;
    const ideal = num(form.ideal_cycle_time);
    return {
      achievement: achievementPct(actual, target),
      quality: qualityPct(actual, defective),
      goodUnits: actual != null ? Math.max(0, actual - defective) : null,
      // rough performance hint assuming 480 available min (display only)
      performanceHint:
        ideal != null && actual != null && ideal > 0
          ? round2(((ideal * actual) / 480) * 100)
          : null,
    };
  }, [form]);

  const isEdit = Boolean(editingId);

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-slate-100/80">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#0E2F4B] p-3 text-white shadow-sm">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Production Data Entry</h1>
              <p className="text-sm text-slate-500">
                Capture ideal cycle, target, actual & scrap per asset / date / shift for Performance & Quality.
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
              Enter production data
            </button>
          )}
        </div>

        {/* KPIs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Entries</p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">{stats.entries}</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total actual</p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">{fmt(stats.actual)}</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Achievement</p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">
                  {stats.achievement != null ? `${stats.achievement}%` : '—'}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <Percent className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Quality</p>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">
                  {stats.quality != null ? `${stats.quality}%` : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Inline form */}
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
                  {isEdit ? 'Editing production entry' : 'New production entry'}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold">
                  {isEdit ? editingId : 'Asset · Date · Shift'}
                </h2>
                <p className="mt-1 text-xs text-white/80">
                  One row per asset + date + shift. Saving again with the same keys updates the existing row.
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

            <form onSubmit={save} className="space-y-5 p-5">
              <div className="grid gap-5 lg:grid-cols-2">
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
                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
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
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Production date</label>
                      <input
                        type="date"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.prod_date}
                        onChange={(e) => setForm((f) => ({ ...f, prod_date: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Shift</label>
                      <select
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.shift_id}
                        onChange={(e) => setForm((f) => ({ ...f, shift_id: e.target.value }))}
                      >
                        <option value="">Any / all</option>
                        {shifts.map((s) => (
                          <option key={s.shift_id} value={s.shift_id}>
                            {s.shift_name}
                            {s.shift_start_time && s.shift_end_time
                              ? ` (${String(s.shift_start_time).slice(0, 5)}–${String(s.shift_end_time).slice(0, 5)})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Ideal cycle time (min)</label>
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.ideal_cycle_time}
                        onChange={(e) => setForm((f) => ({ ...f, ideal_cycle_time: e.target.value }))}
                        placeholder="e.g. 0.7"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Target production</label>
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.target_prod}
                        onChange={(e) => setForm((f) => ({ ...f, target_prod: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Actual production</label>
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.actual_prod}
                        onChange={(e) => setForm((f) => ({ ...f, actual_prod: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Defective / scrap</label>
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                        value={form.defective_prod}
                        onChange={(e) => setForm((f) => ({ ...f, defective_prod: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Live metrics preview */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800/80">Achievement</p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-emerald-950">
                    {preview.achievement != null ? `${preview.achievement}%` : '—'}
                  </p>
                  <p className="text-xs text-emerald-800/70">actual ÷ target</p>
                </div>
                <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-violet-800/80">Quality</p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-violet-950">
                    {preview.quality != null ? `${preview.quality}%` : '—'}
                  </p>
                  <p className="text-xs text-violet-800/70">
                    {preview.goodUnits != null ? `${fmt(preview.goodUnits)} good units` : '(actual − scrap) ÷ actual'}
                  </p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-800/80">
                    <Gauge className="h-3.5 w-3.5" />
                    Perf. hint
                  </div>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums text-sky-950">
                    {preview.performanceHint != null ? `${preview.performanceHint}%` : '—'}
                  </p>
                  <p className="text-xs text-sky-800/70">ideal × actual ÷ 480 min (approx.)</p>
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
                  {isEdit ? 'Save changes' : 'Save entry'}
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Shift</label>
              <select
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
              >
                <option value="">All shifts</option>
                {shifts.map((s) => (
                  <option key={s.shift_id} value={s.shift_id}>
                    {s.shift_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
            <h3 className="text-sm font-semibold text-slate-700">Production log</h3>
            <span className="text-xs text-slate-500">
              {rows.length} entr{rows.length === 1 ? 'y' : 'ies'}
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
            </div>
          ) : rows.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-medium text-slate-700">No production data in this range</p>
              <p className="mt-1 text-sm text-slate-500">Adjust filters or enter a new asset / date / shift row.</p>
              {canEdit && !panelOpen && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0E2F4B] px-4 py-2 text-sm font-medium text-white"
                >
                  <Plus className="h-4 w-4" />
                  Enter production data
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#0E2F4B] text-left text-xs font-semibold uppercase tracking-wide text-white/90">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Machine</th>
                    <th className="px-4 py-3">Shift</th>
                    <th className="px-4 py-3 text-right">Ideal CT</th>
                    <th className="px-4 py-3 text-right">Target</th>
                    <th className="px-4 py-3 text-right">Actual</th>
                    <th className="px-4 py-3 text-right">Scrap</th>
                    <th className="px-4 py-3 text-right">Ach.%</th>
                    <th className="px-4 py-3 text-right">Qual.%</th>
                    {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const ach = achievementPct(row.actual_prod, row.target_prod);
                    const qual = qualityPct(row.actual_prod, row.defective_prod);
                    const editing = panelOpen && editingId === row.pd_id;
                    return (
                      <tr
                        key={row.pd_id}
                        className={`transition ${editing ? 'bg-amber-50' : 'hover:bg-slate-50/80'}`}
                      >
                        <td className="px-4 py-3 tabular-nums text-slate-700">
                          {String(row.prod_date).slice(0, 10)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{row.asset_name || row.asset_id}</div>
                          <div className="text-xs text-slate-500">
                            {row.asset_id}
                            {editing && (
                              <span className="ml-2 font-semibold text-amber-700">· Editing above ↑</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{row.shift_name || row.shift_id || '—'}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{fmt(row.ideal_cycle_time)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{fmt(row.target_prod)}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-900">
                          {fmt(row.actual_prod)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-700">
                          {fmt(row.defective_prod)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {ach == null ? (
                            '—'
                          ) : (
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                ach >= 95
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ach >= 80
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {ach}%
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {qual == null ? (
                            '—'
                          ) : (
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                qual >= 98
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : qual >= 90
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {qual}%
                            </span>
                          )}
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
    </div>
  );
}
