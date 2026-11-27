import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Factory,
  Loader2,
  Plus,
  Trash2,
  Pencil,
  X,
  Search,
  Cog,
  Save,
} from 'lucide-react';
import { productionService } from '../../services/productionService';
import { useNavigation } from '../../hooks/useNavigation';

const emptyForm = { line_name: '', description: '', asset_ids: [] };

export default function ProductionLines() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('PRODUCTIONLINES');
  const [lines, setLines] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [openingEdit, setOpeningEdit] = useState(false);
  const [assetQuery, setAssetQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [expandedAssets, setExpandedAssets] = useState({});
  const [loadingExpand, setLoadingExpand] = useState(null);
  const formPanelRef = useRef(null);
  const nameInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const [lineRows, assetRows] = await Promise.all([
        productionService.listLines(),
        productionService.listAssets().catch(() => []),
      ]);
      setLines(Array.isArray(lineRows) ? lineRows : []);
      setAssets(Array.isArray(assetRows) ? assetRows : []);
    } catch (e) {
      toast.error(e.response?.data?.error || e.message || 'Failed to load lines');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const scrollFormIntoView = () => {
    requestAnimationFrame(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => nameInputRef.current?.focus(), 280);
    });
  };

  const assetOptions = useMemo(
    () =>
      assets.map((a) => ({
        id: a.asset_id,
        label: `${a.text || a.asset_name || a.asset_id}${a.serial_number ? ` (${a.serial_number})` : ''}`,
        type: a.asset_type_name || '',
      })),
    [assets],
  );

  const filteredAssets = useMemo(() => {
    const q = assetQuery.trim().toLowerCase();
    if (!q) return assetOptions;
    return assetOptions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.type.toLowerCase().includes(q),
    );
  }, [assetOptions, assetQuery]);

  const selectedAssets = useMemo(
    () => assetOptions.filter((a) => form.asset_ids.includes(a.id)),
    [assetOptions, form.asset_ids],
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setAssetQuery('');
    setPanelOpen(true);
    scrollFormIntoView();
  };

  const openEdit = async (line) => {
    setOpeningEdit(line.line_id);
    try {
      const full = await productionService.getLine(line.line_id);
      setEditingId(line.line_id);
      setForm({
        line_name: full.line_name || '',
        description: full.description || '',
        asset_ids: (full.assets || []).map((a) => a.asset_id),
      });
      setAssetQuery('');
      setPanelOpen(true);
      setExpandedAssets((prev) => ({ ...prev, [line.line_id]: full.assets || [] }));
      scrollFormIntoView();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to open line');
    } finally {
      setOpeningEdit(null);
    }
  };

  const closePanel = () => {
    if (saving) return;
    setPanelOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setAssetQuery('');
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.line_name.trim()) {
      toast.error('Line name is required');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await productionService.updateLine(editingId, form);
        toast.success('Line updated');
      } else {
        await productionService.createLine(form);
        toast.success('Line created');
      }
      closePanel();
      setExpandedAssets({});
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (line) => {
    if (!window.confirm(`Delete line "${line.line_name}"?`)) return;
    try {
      await productionService.deleteLine(line.line_id);
      toast.success('Line deleted');
      if (editingId === line.line_id) closePanel();
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const toggleAsset = (id) => {
    setForm((prev) => ({
      ...prev,
      asset_ids: prev.asset_ids.includes(id)
        ? prev.asset_ids.filter((x) => x !== id)
        : [...prev.asset_ids, id],
    }));
  };

  const toggleExpand = async (line) => {
    if (expandedId === line.line_id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(line.line_id);
    if (expandedAssets[line.line_id]) return;
    setLoadingExpand(line.line_id);
    try {
      const full = await productionService.getLine(line.line_id);
      setExpandedAssets((prev) => ({ ...prev, [line.line_id]: full.assets || [] }));
    } catch {
      toast.error('Could not load machines');
    } finally {
      setLoadingExpand(null);
    }
  };

  const isEdit = Boolean(editingId);

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-slate-100/80">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#0E2F4B] p-3 text-white shadow-sm">
              <Factory className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Production Lines</h1>
              <p className="text-sm text-slate-500">
                Group machines into lines for OEE, availability, and the live dashboard.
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
              Add production line
            </button>
          )}
        </div>

        {/* Inline create / edit panel at top — no popup */}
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
                  {isEdit ? 'Editing production line' : 'Creating production line'}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold">
                  {isEdit ? form.line_name || editingId : 'New production line'}
                </h2>
                {isEdit && <p className="mt-1 text-xs text-white/80">ID: {editingId} — scroll here to update details & machines</p>}
                {!isEdit && (
                  <p className="mt-1 text-xs text-white/80">Fill in the details below, then create the line</p>
                )}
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Line name</label>
                  <input
                    ref={nameInputRef}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                    value={form.line_name}
                    onChange={(e) => setForm((f) => ({ ...f, line_name: e.target.value }))}
                    placeholder="e.g. Processing Line – CNC & Furnace"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
                  <textarea
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/30 focus:ring-2"
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Optional notes about this line"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-sm font-medium text-slate-700">Machines on this line</label>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {form.asset_ids.length} selected
                  </span>
                </div>

                {selectedAssets.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {selectedAssets.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAsset(a.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0E2F4B] px-2.5 py-1 text-xs font-medium text-white"
                        title="Remove"
                      >
                        {a.label.length > 36 ? `${a.label.slice(0, 36)}…` : a.label}
                        <X className="h-3 w-3 opacity-80" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="relative border-b border-slate-200 bg-slate-50">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none"
                      placeholder="Search assets by name, ID, or type…"
                      value={assetQuery}
                      onChange={(e) => setAssetQuery(e.target.value)}
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {filteredAssets.length === 0 ? (
                      <div className="px-3 py-6 text-center text-sm text-slate-500">No assets match</div>
                    ) : (
                      filteredAssets.map((a) => {
                        const checked = form.asset_ids.includes(a.id);
                        return (
                          <label
                            key={a.id}
                            className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm transition hover:bg-slate-50 ${
                              checked ? 'bg-[#0E2F4B]/5' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={checked}
                              onChange={() => toggleAsset(a.id)}
                            />
                            <span className="min-w-0">
                              <span className="block font-medium text-slate-800">{a.label}</span>
                              {a.type && <span className="text-xs text-slate-500">{a.type}</span>}
                            </span>
                          </label>
                        );
                      })
                    )}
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
                  {isEdit ? 'Save changes' : 'Create line'}
                </button>
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        ) : lines.length === 0 && !panelOpen ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
            <Factory className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-semibold text-slate-800">No production lines yet</h2>
            <p className="mt-1 text-sm text-slate-500">Create a line, then assign CNC, furnace, press, and other machines.</p>
            {canEdit && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0E2F4B] px-4 py-2 text-sm font-medium text-white"
              >
                <Plus className="h-4 w-4" />
                Add first line
              </button>
            )}
          </div>
        ) : lines.length === 0 && panelOpen ? null : (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Your lines ({lines.length})
              </h3>
              {canEdit && panelOpen && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="text-sm font-medium text-[#0E2F4B] hover:underline"
                >
                  + New line instead
                </button>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {lines.map((line) => {
                const open = expandedId === line.line_id;
                const machines = expandedAssets[line.line_id] || [];
                const isBeingEdited = panelOpen && editingId === line.line_id;
                return (
                  <article
                    key={line.line_id}
                    className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
                      isBeingEdited
                        ? 'border-amber-400 ring-2 ring-amber-300/60'
                        : 'border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="border-b border-slate-100 bg-[linear-gradient(135deg,#0E2F4B_0%,#1a4a6e_55%,#2563a8_100%)] px-5 py-4 text-white">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="truncate text-lg font-semibold">{line.line_name}</h2>
                          <p className="mt-0.5 text-xs text-white/70">{line.line_id}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {isBeingEdited && (
                            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-950">
                              Editing above ↑
                            </span>
                          )}
                          <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium backdrop-blur">
                            {line.asset_count || 0} machines
                          </span>
                        </div>
                      </div>
                      {line.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-white/85">{line.description}</p>
                      )}
                    </div>

                    <div className="space-y-3 p-4">
                      <button
                        type="button"
                        onClick={() => toggleExpand(line)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                      >
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Cog className="h-4 w-4 text-slate-500" />
                          {open ? 'Hide machines' : 'Show machines'}
                        </span>
                        <span className="text-xs text-slate-400">{open ? '▲' : '▼'}</span>
                      </button>

                      {open && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                          {loadingExpand === line.line_id ? (
                            <div className="flex justify-center py-4">
                              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                            </div>
                          ) : machines.length === 0 ? (
                            <p className="py-2 text-center text-sm text-slate-500">No machines assigned</p>
                          ) : (
                            <ul className="space-y-1.5">
                              {machines.map((m, idx) => (
                                <li
                                  key={m.asset_id}
                                  className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-sm"
                                >
                                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0E2F4B]/10 text-xs font-semibold text-[#0E2F4B]">
                                    {idx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="truncate font-medium text-slate-800">
                                      {m.asset_name || m.asset_id}
                                    </div>
                                    <div className="truncate text-xs text-slate-500">
                                      {m.asset_id}
                                      {m.asset_type_name ? ` · ${m.asset_type_name}` : ''}
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {canEdit && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openEdit(line)}
                            disabled={openingEdit === line.line_id}
                            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                              isBeingEdited
                                ? 'border-amber-400 bg-amber-50 text-amber-800'
                                : 'border-[#0E2F4B]/20 bg-[#0E2F4B]/5 text-[#0E2F4B] hover:bg-[#0E2F4B]/10'
                            }`}
                          >
                            {openingEdit === line.line_id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Pencil className="h-4 w-4" />
                            )}
                            {isBeingEdited ? 'Editing above ↑' : 'Edit line'}
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(line)}
                            className="inline-flex items-center justify-center rounded-xl border border-rose-200 px-3 py-2.5 text-rose-600 transition hover:bg-rose-50"
                            title="Delete line"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
