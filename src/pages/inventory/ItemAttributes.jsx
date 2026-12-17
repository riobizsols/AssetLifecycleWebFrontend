import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Save, Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const emptyForm = {
  items_id: '',
  attribute_id: '',
  attribute_value: '',
  uom_id: '',
};

export default function ItemAttributes() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMATTRIBUTES');

  const [rows, setRows] = useState([]);
  const [items, setItems] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const columns = [
    { label: 'ID', name: 'item_att_id', visible: true },
    { label: 'Item', name: 'item_name', visible: true },
    { label: 'Attribute', name: 'attribute_name', visible: true },
    { label: 'Value', name: 'attribute_value', visible: true },
    { label: 'UOM', name: 'uom_name', visible: true },
    { label: 'Datatype', name: 'datatype', visible: false },
  ];

  const fetchMeta = async () => {
    try {
      const [itemsRes, attrsRes, uomRes] = await Promise.all([
        API.get('/items-master'),
        API.get('/attributes'),
        API.get('/items-master/meta/uoms'),
      ]);
      setItems(Array.isArray(itemsRes.data?.data) ? itemsRes.data.data : []);
      setAttributes(Array.isArray(attrsRes.data?.data) ? attrsRes.data.data : []);
      setUoms(Array.isArray(uomRes.data?.data) ? uomRes.data.data : []);
    } catch (err) {
      console.warn('item-attributes meta load failed', err);
    }
  };

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-attributes');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load item attributes');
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
    setEditingId(row.item_att_id);
    setForm({
      items_id: row.items_id || '',
      attribute_id: row.attribute_id || '',
      attribute_value: row.attribute_value ?? '',
      uom_id: row.uom_id || '',
    });
    setModalOpen(true);
  };

  const selectedAttribute = attributes.find((a) => a.attribute_id === form.attribute_id);

  const validateValue = () => {
    const raw = String(form.attribute_value ?? '').trim();
    if (!raw) return true;
    const dt = String(selectedAttribute?.datatype || '').toLowerCase();
    if (dt === 'int') {
      if (!/^-?\d+$/.test(raw)) {
        toast.error('Value must be an integer for this attribute');
        return false;
      }
    }
    if (dt === 'decimal') {
      if (!/^-?\d+(\.\d+)?$/.test(raw)) {
        toast.error('Value must be a decimal for this attribute');
        return false;
      }
    }
    return true;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.items_id) {
      toast.error('Item is required');
      return;
    }
    if (!form.attribute_id) {
      toast.error('Attribute is required');
      return;
    }
    if (!validateValue()) return;

    setSaving(true);
    try {
      const payload = {
        items_id: form.items_id,
        attribute_id: form.attribute_id,
        attribute_value: form.attribute_value,
        uom_id: form.uom_id || null,
      };
      if (editingId) {
        await API.put(`/item-attributes/${encodeURIComponent(editingId)}`, payload);
        toast.success('Item attribute updated');
      } else {
        await API.post('/item-attributes', payload);
        toast.success('Item attribute created');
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
    if (!window.confirm('Delete this item attribute?')) return;
    try {
      await API.delete(`/item-attributes/${encodeURIComponent(id)}`);
      toast.success('Item attribute deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.item_att_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'ItemAttributes');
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
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Item Attribute' : 'Assign Attribute to Item'}
              </h2>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Item <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.items_id}
                  onChange={(e) => setForm((p) => ({ ...p, items_id: e.target.value }))}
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
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Attribute <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.attribute_id}
                  onChange={(e) => setForm((p) => ({ ...p, attribute_id: e.target.value }))}
                  required
                >
                  <option value="">Select attribute</option>
                  {attributes.map((a) => (
                    <option key={a.attribute_id} value={a.attribute_id}>
                      {a.attribute_name}
                      {a.datatype ? ` (${a.datatype})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Attribute Value
                  {selectedAttribute?.datatype ? (
                    <span className="ml-1 text-xs font-normal text-gray-500">
                      ({selectedAttribute.datatype})
                    </span>
                  ) : null}
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.attribute_value}
                  onChange={(e) => setForm((p) => ({ ...p, attribute_value: e.target.value }))}
                  placeholder="e.g. 100, 4.5, SS304"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">UOM</label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.uom_id}
                  onChange={(e) => setForm((p) => ({ ...p, uom_id: e.target.value }))}
                >
                  <option value="">No UOM</option>
                  {uoms.map((u) => (
                    <option key={u.uom_id} value={u.uom_id}>
                      {u.uom_name}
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
        rowKey="item_att_id"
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
                  No item attributes found. Click Add to assign an attribute to an item.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.item_att_id} className="border-t hover:bg-gray-50">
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
                      onClick={() => handleDelete(row.item_att_id)}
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
