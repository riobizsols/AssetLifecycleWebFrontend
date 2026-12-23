import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Save, Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const emptyForm = {
  model_name: '',
  ibrand_id: '',
  item_man_id: '',
  description: '',
  active: true,
};

const fieldClass =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]';

export default function ItemModels({ embedded = false }) {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMMODELS');

  const [rows, setRows] = useState([]);
  const [brands, setBrands] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState('details');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const columns = [
    { label: 'Model Name', name: 'model_name', visible: true },
    { label: 'Brand', name: 'brand_name', visible: true },
    { label: 'Manufacturer', name: 'manufacturer_name', visible: true },
    { label: 'Used by items', name: 'items_used_count', visible: true },
    { label: 'Description', name: 'description', visible: true },
    { label: 'Active', name: 'active', visible: true },
    { label: 'Model ID', name: 'item_model_id', visible: false },
  ];

  const fetchMeta = async () => {
    try {
      const [b, m] = await Promise.all([
        API.get('/item-brands'),
        API.get('/item-manufacturers'),
      ]);
      setBrands(Array.isArray(b.data?.data) ? b.data.data : []);
      setManufacturers(Array.isArray(m.data?.data) ? m.data.data : []);
    } catch (_) {
      /* ignore */
    }
  };

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-models');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load models');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
    fetchMeta();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setTab('details');
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.item_model_id);
    setForm({
      model_name: row.model_name || '',
      ibrand_id: row.ibrand_id || '',
      item_man_id: row.item_man_id || '',
      description: row.description || '',
      active: row.active !== false,
    });
    setTab('details');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.model_name.trim()) {
      toast.error('Model name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        ibrand_id: form.ibrand_id || null,
        item_man_id: form.item_man_id || null,
      };
      if (editingId) {
        await API.put(`/item-models/${encodeURIComponent(editingId)}`, payload);
        toast.success('Model updated');
      } else {
        await API.post('/item-models', payload);
        toast.success('Model created');
      }
      setModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this model?')) return;
    try {
      await API.delete(`/item-models/${encodeURIComponent(id)}`);
      toast.success('Model deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.item_model_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'ItemModels');
  };

  const filters = columns.map((col) => ({
    ...col,
    value: filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options: [],
    onChange: (value) =>
      setFilterValues((prev) => applyListFilterChange(prev, col.name, value)),
  }));

  const brandLabel =
    brands.find((b) => b.ibrand_id === form.ibrand_id)?.brand_name || '—';
  const manLabel =
    manufacturers.find((m) => m.item_man_id === form.item_man_id)?.manufacturer_name ||
    '—';

  return (
    <div className={embedded ? '' : 'p-4'}>
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-xl overflow-hidden rounded-lg bg-white shadow-xl">
            <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Item Model' : 'Create Item Model'}
              </h2>
            </div>
            <div className="flex gap-2 border-b border-gray-200 px-6 pt-3">
              {[
                { id: 'details', label: 'Details' },
                { id: 'links', label: 'Brand & Manufacturer' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-t-md px-4 py-2 text-sm font-medium ${
                    tab === t.id
                      ? 'bg-white text-[#0E2F4B] border border-b-0 border-gray-200'
                      : 'text-gray-600 hover:text-[#0E2F4B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              {tab === 'details' ? (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Model Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      className={fieldClass}
                      value={form.model_name}
                      onChange={(e) => setForm((p) => ({ ...p, model_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
                    <textarea
                      className={fieldClass}
                      rows={3}
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="model-active"
                      type="checkbox"
                      checked={form.active !== false}
                      onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                    />
                    <label htmlFor="model-active" className="text-sm text-gray-700">
                      Active
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">
                    Linked brand: {brandLabel} · Manufacturer: {manLabel}
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">Brand</label>
                    <select
                      className={fieldClass}
                      value={form.ibrand_id}
                      onChange={(e) => setForm((p) => ({ ...p, ibrand_id: e.target.value }))}
                    >
                      <option value="">No brand</option>
                      {brands.map((b) => (
                        <option key={b.ibrand_id} value={b.ibrand_id}>
                          {b.brand_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Manufacturer
                    </label>
                    <select
                      className={fieldClass}
                      value={form.item_man_id}
                      onChange={(e) => setForm((p) => ({ ...p, item_man_id: e.target.value }))}
                    >
                      <option value="">No manufacturer</option>
                      {manufacturers.map((m) => (
                        <option key={m.item_man_id} value={m.item_man_id}>
                          {m.manufacturer_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !canEdit}
                  className="inline-flex items-center gap-2 rounded-md bg-[#0E2F4B] px-4 py-2 text-sm font-medium text-white hover:bg-[#143d65] disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ContentBox
        filters={filters}
        onFilterChange={(name, value) =>
          setFilterValues((prev) => applyListFilterChange(prev, name, value))
        }
        onAdd={canEdit ? openCreate : undefined}
        onDownload={handleDownload}
        data={rows}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showAddButton={canEdit}
        showDeleteButton={false}
        showActions={canEdit}
        rowKey="item_model_id"
      >
        {({ visibleColumns, showActions }) => {
          const filtered = filterData(rows, filterValues, visibleColumns);
          const cols = visibleColumns.filter((c) => c.visible);
          if (loading && !rows.length) {
            return (
              <tr>
                <td colSpan={cols.length + (showActions ? 1 : 0)} className="py-16 text-center text-gray-500">
                  Loading…
                </td>
              </tr>
            );
          }
          if (!filtered.length) {
            return (
              <tr>
                <td colSpan={cols.length + (showActions ? 1 : 0)} className="py-16 text-center text-gray-500">
                  No models found. Click Add to create one.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.item_model_id} className="border-t hover:bg-gray-50">
              {cols.map((col) => (
                <td key={col.name} className="border px-4 py-2 text-sm">
                  {col.name === 'active' ? (
                    row.active === false ? 'No' : 'Yes'
                  ) : col.name === 'items_used_count' ? (
                    <Link
                      to={`/inventory/items?model=${encodeURIComponent(row.item_model_id)}`}
                      className="font-medium text-[#0E2F4B] hover:underline"
                      title="View items using this model"
                    >
                      {row.items_used_count ?? 0}
                    </Link>
                  ) : (
                    row[col.name] ?? ''
                  )}
                </td>
              ))}
              {showActions && (
                <td className="border px-4 py-2 text-sm">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded p-1 text-[#0E2F4B] hover:bg-slate-100"
                      title="Edit"
                      onClick={() => openEdit(row)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                      title="Delete"
                      onClick={() => handleDelete(row.item_model_id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ));
        }}
      </ContentBox>
    </div>
  );
}
