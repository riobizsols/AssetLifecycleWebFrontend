import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Save, Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const emptyForm = { manufacturer_name: '' };

export default function ItemManufacturers({ embedded = false }) {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMMANUFACTURERS');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const columns = [
    { label: 'Manufacturer ID', name: 'item_man_id', visible: true },
    { label: 'Manufacturer', name: 'manufacturer_name', visible: true },
  ];

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-manufacturers');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load manufacturers');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.item_man_id);
    setForm({ manufacturer_name: row.manufacturer_name || '' });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.manufacturer_name.trim()) {
      toast.error('Manufacturer name is required');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await API.put(`/item-manufacturers/${encodeURIComponent(editingId)}`, form);
        toast.success('Manufacturer updated');
      } else {
        await API.post('/item-manufacturers', form);
        toast.success('Manufacturer created');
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
    if (!window.confirm('Delete this manufacturer?')) return;
    try {
      await API.delete(`/item-manufacturers/${encodeURIComponent(id)}`);
      toast.success('Manufacturer deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.item_man_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'ItemManufacturers');
  };

  const filters = columns.map((col) => ({
    ...col,
    value: filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options: [],
    onChange: (value) =>
      setFilterValues((prev) => applyListFilterChange(prev, col.name, value)),
  }));

  return (
    <div className={embedded ? '' : 'p-4'}>
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl mx-4">
            <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Manufacturer' : 'Create Manufacturer'}
              </h2>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Manufacturer <span className="text-red-500">*</span>
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  value={form.manufacturer_name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, manufacturer_name: e.target.value }))
                  }
                  placeholder="e.g. Tata Steels, Siemens"
                  required
                />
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
        rowKey="item_man_id"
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
                  No manufacturers found. Click Add to create one.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.item_man_id} className="border-t hover:bg-gray-50">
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
                      onClick={() => handleDelete(row.item_man_id)}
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
