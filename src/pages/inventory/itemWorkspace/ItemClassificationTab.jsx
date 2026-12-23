import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import API from '../../../lib/axios';
import { useNavigation } from '../../../hooks/useNavigation';

export default function ItemClassificationTab({ itemsId }) {
  const { hasEditAccess, hasAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMCATMAP');
  const canViewCatalog = hasAccess('INVENTORYCATEGORY');

  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ cat_id: '', subcat_id: '' });

  const filteredSubCats = useMemo(
    () =>
      subCategories.filter(
        (s) => !form.cat_id || String(s.cat_id) === String(form.cat_id),
      ),
    [subCategories, form.cat_id],
  );

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/item-cat-map', { params: { items_id: itemsId } });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load classification');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeta = async () => {
    try {
      const [catRes, subRes] = await Promise.all([
        API.get('/inventory/categories'),
        API.get('/inventory/sub-categories'),
      ]);
      setCategories(Array.isArray(catRes.data?.data) ? catRes.data.data : []);
      setSubCategories(Array.isArray(subRes.data?.data) ? subRes.data.data : []);
    } catch (err) {
      console.warn('classification meta load failed', err);
    }
  };

  useEffect(() => {
    if (!itemsId) return;
    fetchRows();
    fetchMeta();
  }, [itemsId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!form.cat_id) {
      toast.error('Category is required');
      return;
    }
    setSaving(true);
    try {
      await API.post('/item-cat-map', {
        cat_id: form.cat_id,
        subcat_id: form.subcat_id || null,
        item_id: itemsId,
      });
      toast.success('Classification added');
      setForm({ cat_id: '', subcat_id: '' });
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!canEdit || !window.confirm('Remove this classification?')) return;
    try {
      await API.delete(`/item-cat-map/${encodeURIComponent(id)}`);
      toast.success('Removed');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-gray-500">Loading classification…</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          Map this item to one or more categories.
          {canViewCatalog ? (
            <>
              {' '}
              <Link
                to="/inventory/catalog?tab=categories"
                className="font-medium text-[#0E2F4B] underline-offset-2 hover:underline"
              >
                Manage categories in Catalog
              </Link>
            </>
          ) : null}
        </p>
      </div>

      {canEdit && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_1fr_auto]"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
              value={form.cat_id}
              onChange={(e) => setForm({ cat_id: e.target.value, subcat_id: '' })}
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.cat_id} value={c.cat_id}>
                  {c.cat_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Sub Category</label>
            <select
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
              value={form.subcat_id}
              onChange={(e) => setForm((p) => ({ ...p, subcat_id: e.target.value }))}
              disabled={!form.cat_id}
            >
              <option value="">Optional</option>
              {filteredSubCats.map((s) => (
                <option key={s.subcat_id} value={s.subcat_id}>
                  {s.subcat_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0E2F4B] px-3 py-2 text-sm font-medium text-white hover:bg-[#143d65] disabled:opacity-50 md:w-auto"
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
              <th className="px-4 py-2.5 font-medium">Category</th>
              <th className="px-4 py-2.5 font-medium">Sub Category</th>
              {canEdit && <th className="px-4 py-2.5 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {!rows.length ? (
              <tr>
                <td
                  colSpan={canEdit ? 3 : 2}
                  className="px-4 py-12 text-center text-gray-500"
                >
                  No categories mapped yet.
                  {canEdit ? ' Use Add above to classify this item.' : ''}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.icm_id} className="border-t border-slate-100 hover:bg-slate-50/80">
                  <td className="px-4 py-2.5">{row.cat_name || row.cat_id}</td>
                  <td className="px-4 py-2.5 text-gray-600">{row.subcat_name || '—'}</td>
                  {canEdit && (
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        title="Remove"
                        onClick={() => handleDelete(row.icm_id)}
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
