import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Save, Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import InventoryPage, {
  InventoryPanel,
  StatusPill,
} from '../../components/inventory/InventoryPage';
import InventoryTabs from '../../components/inventory/InventoryTabs';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const emptyForm = {
  supplier_name: '',
  company_name: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  pincode: '',
  company_email: '',
  company_phone: '',
  contact_person_name: '',
  contact_person_email: '',
  contact_person_number: '',
  gst_number: '',
  cin_number: '',
  active: true,
  item_ids: [],
};

const fieldClass =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]';

export default function Suppliers() {
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('SUPPLIERS');

  const [rows, setRows] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState('details');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const columns = [
    { label: 'Supplier ID', name: 'supplier_id', visible: true },
    { label: 'Supplier Name', name: 'supplier_name', visible: true },
    { label: 'Company', name: 'company_name', visible: true },
    { label: 'Phone', name: 'company_phone', visible: true },
    { label: 'Contact', name: 'contact_person_name', visible: true },
    { label: 'Contact Phone', name: 'contact_person_number', visible: true },
    { label: 'City', name: 'city', visible: true },
    { label: 'GST', name: 'gst_number', visible: false },
    { label: 'Items', name: 'items_count', visible: true },
    { label: 'Active', name: 'active', visible: true },
  ];

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/suppliers');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load suppliers');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchItems = async () => {
    try {
      const res = await API.get('/items-master');
      setItems(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (_) {
      /* ignore */
    }
  };

  useEffect(() => {
    fetchRows();
    fetchItems();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setTab('details');
    setModalOpen(true);
  };

  const openEdit = async (row) => {
    setEditingId(row.supplier_id);
    setTab('details');
    setForm({
      ...emptyForm,
      ...row,
      active: row.active !== false,
      item_ids: [],
    });
    setModalOpen(true);
    try {
      const res = await API.get(`/suppliers/${encodeURIComponent(row.supplier_id)}`);
      const detail = res.data?.data || {};
      const mapped = Array.isArray(detail.items)
        ? detail.items.map((i) => i.items_id).filter(Boolean)
        : [];
      setForm((p) => ({
        ...p,
        ...detail,
        active: detail.active !== false,
        item_ids: mapped,
      }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load supplier detail');
    }
  };

  const setField = (name, value) => setForm((p) => ({ ...p, [name]: value }));

  const toggleItem = (itemsId) => {
    setForm((p) => {
      const set = new Set(p.item_ids || []);
      if (set.has(itemsId)) set.delete(itemsId);
      else set.add(itemsId);
      return { ...p, item_ids: [...set] };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.supplier_name.trim()) {
      toast.error('Supplier name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, item_ids: form.item_ids || [] };
      if (editingId) {
        await API.put(`/suppliers/${encodeURIComponent(editingId)}`, payload);
        toast.success('Supplier updated');
      } else {
        await API.post('/suppliers', payload);
        toast.success('Supplier created');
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
    if (!window.confirm('Delete this supplier?')) return;
    try {
      await API.delete(`/suppliers/${encodeURIComponent(id)}`);
      toast.success('Supplier deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.supplier_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'Suppliers');
  };

  const filters = columns.map((col) => ({
    ...col,
    value: filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options: [],
    onChange: (value) =>
      setFilterValues((prev) => applyListFilterChange(prev, col.name, value)),
  }));

  return (
    <InventoryPage
      title="Suppliers"
      subtitle="Maintain supplier profiles and the items they supply."
      breadcrumbs={[{ label: 'Suppliers' }]}
    >
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E2F4B]/40 backdrop-blur-[2px]">
          <div className="mx-4 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
                Supplier record
              </p>
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit Supplier' : 'Create Supplier'}
              </h2>
            </div>
            <div className="border-b border-slate-100 bg-slate-50/80 px-6 pt-3">
              <InventoryTabs
                variant="secondary"
                activeId={tab}
                onChange={setTab}
                tabs={[
                  { id: 'details', label: 'Details' },
                  { id: 'items', label: `Items (${(form.item_ids || []).length})` },
                ]}
              />
            </div>
            <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6">
                {tab === 'details' ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Supplier Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        className={fieldClass}
                        value={form.supplier_name}
                        onChange={(e) => setField('supplier_name', e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Company</label>
                      <input
                        className={fieldClass}
                        value={form.company_name}
                        onChange={(e) => setField('company_name', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Company Phone</label>
                      <input
                        className={fieldClass}
                        value={form.company_phone}
                        onChange={(e) => setField('company_phone', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Company Email</label>
                      <input
                        type="email"
                        className={fieldClass}
                        value={form.company_email}
                        onChange={(e) => setField('company_email', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">GST Number</label>
                      <input
                        className={fieldClass}
                        value={form.gst_number}
                        onChange={(e) => setField('gst_number', e.target.value)}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-gray-700">Address Line 1</label>
                      <input
                        className={fieldClass}
                        value={form.address_line1}
                        onChange={(e) => setField('address_line1', e.target.value)}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-gray-700">Address Line 2</label>
                      <input
                        className={fieldClass}
                        value={form.address_line2}
                        onChange={(e) => setField('address_line2', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">City</label>
                      <input
                        className={fieldClass}
                        value={form.city}
                        onChange={(e) => setField('city', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">State</label>
                      <input
                        className={fieldClass}
                        value={form.state}
                        onChange={(e) => setField('state', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Pincode</label>
                      <input
                        className={fieldClass}
                        value={form.pincode}
                        onChange={(e) => setField('pincode', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">CIN Number</label>
                      <input
                        className={fieldClass}
                        value={form.cin_number}
                        onChange={(e) => setField('cin_number', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Contact Person</label>
                      <input
                        className={fieldClass}
                        value={form.contact_person_name}
                        onChange={(e) => setField('contact_person_name', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Contact Phone</label>
                      <input
                        className={fieldClass}
                        value={form.contact_person_number}
                        onChange={(e) => setField('contact_person_number', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">Contact Email</label>
                      <input
                        type="email"
                        className={fieldClass}
                        value={form.contact_person_email}
                        onChange={(e) => setField('contact_person_email', e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-6">
                      <input
                        id="supplier-active"
                        type="checkbox"
                        checked={form.active !== false}
                        onChange={(e) => setField('active', e.target.checked)}
                      />
                      <label htmlFor="supplier-active" className="text-sm text-gray-700">
                        Active
                      </label>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="mb-3 text-sm text-gray-600">
                      Select items supplied by this supplier.{' '}
                      <Link
                        to="/inventory/items"
                        className="font-medium text-[#0E2F4B] hover:underline"
                      >
                        Open Items hub
                      </Link>
                    </p>
                    <div className="max-h-80 space-y-2 overflow-y-auto rounded-md border border-gray-200 p-3">
                      {!items.length ? (
                        <p className="text-sm text-gray-500">No items yet. Create items first.</p>
                      ) : (
                        items.map((it) => (
                          <div
                            key={it.items_id}
                            className="flex items-center justify-between gap-3 rounded px-2 py-1.5 hover:bg-slate-50"
                          >
                            <label className="flex cursor-pointer items-center gap-3">
                              <input
                                type="checkbox"
                                checked={(form.item_ids || []).includes(it.items_id)}
                                onChange={() => toggleItem(it.items_id)}
                              />
                              <span className="text-sm text-gray-800">{it.item_name}</span>
                            </label>
                            <Link
                              to={`/inventory/items/${encodeURIComponent(it.items_id)}?tab=suppliers`}
                              className="text-xs font-medium text-[#0E2F4B] hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              Open
                            </Link>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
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

      <InventoryPanel flush>
      <div className="p-3 md:p-4">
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
        rowKey="supplier_id"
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
                  No suppliers found. Click Add to create one.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.supplier_id} className="border-t hover:bg-gray-50">
              {cols.map((col) => (
                <td key={col.name} className="border px-4 py-2 text-sm">
                  {col.name === 'active' ? (
                    <StatusPill active={row.active !== false} />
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
                      onClick={() => handleDelete(row.supplier_id)}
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
      </InventoryPanel>
    </InventoryPage>
  );
}
