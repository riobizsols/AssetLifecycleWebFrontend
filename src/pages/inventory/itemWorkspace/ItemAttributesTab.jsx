import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import API from '../../../lib/axios';
import { useNavigation } from '../../../hooks/useNavigation';

const emptyForm = { attribute_id: '', attribute_value: '', uom_id: '' };

export default function ItemAttributesTab({ itemsId }) {
  const { hasEditAccess, hasAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMATTRIBUTES');
  const canViewDefs = hasAccess('ATTRIBUTES');

  const [rows, setRows] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const selectedAttribute = useMemo(
    () => attributes.find((a) => a.attribute_id === form.attribute_id),
    [attributes, form.attribute_id],
  );

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-attributes', { params: { items_id: itemsId } });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load attributes');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeta = async () => {
    try {
      const [attrsRes, uomRes] = await Promise.all([
        API.get('/attributes'),
        API.get('/items-master/meta/uoms'),
      ]);
      setAttributes(Array.isArray(attrsRes.data?.data) ? attrsRes.data.data : []);
      setUoms(Array.isArray(uomRes.data?.data) ? uomRes.data.data : []);
    } catch (err) {
      console.warn('item attributes meta load failed', err);
    }
  };

  useEffect(() => {
    if (!itemsId) return;
    fetchRows();
    fetchMeta();
  }, [itemsId]);

  const validateValue = () => {
    const raw = String(form.attribute_value ?? '').trim();
    if (!raw) return true;
    const dt = String(selectedAttribute?.datatype || '').toLowerCase();
    if (dt === 'int' && !/^-?\d+$/.test(raw)) {
      toast.error('Value must be an integer for this attribute');
      return false;
    }
    if (dt === 'decimal' && !/^-?\d+(\.\d+)?$/.test(raw)) {
      toast.error('Value must be a decimal for this attribute');
      return false;
    }
    return true;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!form.attribute_id) {
      toast.error('Attribute is required');
      return;
    }
    if (!validateValue()) return;
    setSaving(true);
    try {
      await API.post('/item-attributes', {
        items_id: itemsId,
        attribute_id: form.attribute_id,
        attribute_value: form.attribute_value,
        uom_id: form.uom_id || null,
      });
      toast.success('Attribute added');
      setForm(emptyForm);
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!canEdit || !window.confirm('Remove this attribute?')) return;
    try {
      await API.delete(`/item-attributes/${encodeURIComponent(id)}`);
      toast.success('Removed');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-gray-500">Loading attributes…</div>;
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600">
        Assign attribute values for this item.
        {canViewDefs ? (
          <>
            {' '}
            <Link
              to="/inventory/catalog?tab=attributes"
              className="font-medium text-[#0E2F4B] underline-offset-2 hover:underline"
            >
              Manage attribute definitions in Catalog
            </Link>
          </>
        ) : null}
      </p>

      {canEdit && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-4"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Attribute <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
              value={form.attribute_id}
              onChange={(e) => setForm((p) => ({ ...p, attribute_id: e.target.value }))}
              required
            >
              <option value="">Select</option>
              {attributes.map((a) => (
                <option key={a.attribute_id} value={a.attribute_id}>
                  {a.attribute_name}
                  {a.datatype ? ` (${a.datatype})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Value</label>
            <input
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
              value={form.attribute_value}
              onChange={(e) => setForm((p) => ({ ...p, attribute_value: e.target.value }))}
              placeholder={selectedAttribute?.datatype || 'Value'}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">UOM</label>
            <select
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
              value={form.uom_id}
              onChange={(e) => setForm((p) => ({ ...p, uom_id: e.target.value }))}
            >
              <option value="">Optional</option>
              {uoms.map((u) => (
                <option key={u.uom_id} value={u.uom_id}>
                  {u.uom_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0E2F4B] px-3 py-2 text-sm font-medium text-white hover:bg-[#143d65] disabled:opacity-50"
            >
              <Plus size={16} />
              {saving ? 'Adding…' : 'Add'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200/90 shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 bg-slate-50/95 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 backdrop-blur">
            <tr>
              <th className="px-4 py-2.5 font-medium">Attribute</th>
              <th className="px-4 py-2.5 font-medium">Value</th>
              <th className="px-4 py-2.5 font-medium">UOM</th>
              <th className="px-4 py-2.5 font-medium">Type</th>
              {canEdit && <th className="px-4 py-2.5 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {!rows.length ? (
              <tr>
                <td
                  colSpan={canEdit ? 5 : 4}
                  className="px-4 py-12 text-center text-gray-500"
                >
                  No attributes assigned yet.
                  {canEdit ? ' Add an attribute value above.' : ''}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.item_att_id} className="border-t border-slate-100 hover:bg-slate-50/80">
                  <td className="px-4 py-2.5">{row.attribute_name || row.attribute_id}</td>
                  <td className="px-4 py-2.5">{row.attribute_value ?? ''}</td>
                  <td className="px-4 py-2.5 text-gray-600">{row.uom_name || '—'}</td>
                  <td className="px-4 py-2.5 text-gray-600">{row.datatype || '—'}</td>
                  {canEdit && (
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        title="Remove"
                        onClick={() => handleDelete(row.item_att_id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
