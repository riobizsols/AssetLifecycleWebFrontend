import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Save, Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const emptyForm = { cat_id: '', subcat_id: '', item_id: '' };

export default function ItemCatMap() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMCATMAP');

  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const columns = [
    { label: 'Map ID', name: 'icm_id', visible: true },
    { label: 'Category', name: 'cat_name', visible: true },
    { label: 'Sub Category', name: 'subcat_name', visible: true },
    { label: 'Item', name: 'item_name', visible: true },
    { label: 'Item ID', name: 'item_id', visible: false },
  ];

  const filteredSubCats = useMemo(
    () =>
      subCategories.filter(
        (s) => !form.cat_id || String(s.cat_id) === String(form.cat_id),
      ),
    [subCategories, form.cat_id],
  );

  const fetchMeta = async () => {
    try {
      const [catRes, subRes, itemRes] = await Promise.all([
        API.get('/inventory/categories'),
        API.get('/inventory/sub-categories'),
        API.get('/items-master'),
      ]);
      setCategories(Array.isArray(catRes.data?.data) ? catRes.data.data : []);
      setSubCategories(Array.isArray(subRes.data?.data) ? subRes.data.data : []);
      setItems(Array.isArray(itemRes.data?.data) ? itemRes.data.data : []);
    } catch (err) {
      console.warn('item-cat-map meta load failed', err);
    }
  };

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-cat-map');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load mappings');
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
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.icm_id);
    setForm({
      cat_id: row.cat_id || '',
      subcat_id: row.subcat_id || '',
      item_id: row.item_id || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.cat_id) {
      toast.error('Category is required');
      return;
    }
    if (!form.item_id) {
      toast.error('Item is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        cat_id: form.cat_id,
        subcat_id: form.subcat_id || null,
        item_id: form.item_id,
      };
      if (editingId) {
        await API.put(`/item-cat-map/${encodeURIComponent(editingId)}`, payload);
        toast.success('Mapping updated');
      } else {
        await API.post('/item-cat-map', payload);
        toast.success('Mapping created');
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
    if (!window.confirm('Delete this mapping?')) return;
    try {
      await API.delete(`/item-cat-map/${encodeURIComponent(id)}`);
      toast.success('Mapping deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.icm_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'ItemCategoryMap');
  };

  const filters = columns.map((col) => ({
    ...col,
    value: filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options: [],
    onChange: (value) =>
      setFilterValues((prev) => applyListFilterChange(prev, col.name, value)),
  }));

  return (
    <div className="p-4">
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl mx-4">
            <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Item Category Map' : 'Map Item to Category'}
              </h2>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.cat_id}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      cat_id: e.target.value,
                      subcat_id: '',
                    }))
                  }
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.cat_id} value={c.cat_id}>
                      {c.cat_name || c.cat_code || c.cat_id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Sub Category</label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.subcat_id}
                  onChange={(e) => setForm((p) => ({ ...p, subcat_id: e.target.value }))}
                  disabled={!form.cat_id}
                >
                  <option value="">No sub category</option>
                  {filteredSubCats.map((s) => (
                    <option key={s.subcat_id} value={s.subcat_id}>
                      {s.subcat_name || s.subcat_id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Item <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.item_id}
                  onChange={(e) => setForm((p) => ({ ...p, item_id: e.target.value }))}
                  required
                >
                  <option value="">Select item</option>
                  {items.map((it) => (
                    <option key={it.items_id} value={it.items_id}>
                      {it.item_name} ({it.items_id})
                    </option>
                  ))}
                </select>
              </div>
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
                  disabled={saving}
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
        rowKey="icm_id"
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
                  No mappings found. Click Add to map an item to a category.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.icm_id} className="border-t hover:bg-gray-50">
              {cols.map((col) => (
                <td key={col.name} className="border px-4 py-2 text-sm">
                  {row[col.name] ?? ''}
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
                      onClick={() => handleDelete(row.icm_id)}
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
