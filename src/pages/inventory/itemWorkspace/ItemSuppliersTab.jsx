import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Save } from 'lucide-react';
import API from '../../../lib/axios';
import { useNavigation } from '../../../hooks/useNavigation';

export default function ItemSuppliersTab({ itemsId }) {
  const { hasEditAccess, hasAccess } = useNavigation();
  const canEdit = hasEditAccess('SUPPLIERS');
  const canViewSuppliers = hasAccess('SUPPLIERS');

  const [allSuppliers, setAllSuppliers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [allRes, mappedRes] = await Promise.all([
        API.get('/suppliers'),
        API.get(`/suppliers/by-item/${encodeURIComponent(itemsId)}`),
      ]);
      setAllSuppliers(Array.isArray(allRes.data?.data) ? allRes.data.data : []);
      const mapped = Array.isArray(mappedRes.data?.data) ? mappedRes.data.data : [];
      setSelectedIds(mapped.map((s) => s.supplier_id).filter(Boolean));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load suppliers');
      setAllSuppliers([]);
      setSelectedIds([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!itemsId) return;
    load();
  }, [itemsId]);

  const toggle = (id) => {
    if (!canEdit) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      await API.put(`/suppliers/by-item/${encodeURIComponent(itemsId)}`, {
        supplier_ids: selectedIds,
      });
      toast.success('Suppliers updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-gray-500">Loading suppliers…</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          Select suppliers that provide this item.
          {canViewSuppliers ? (
            <>
              {' '}
              <Link
                to="/inventory/suppliers"
                className="font-medium text-[#0E2F4B] underline-offset-2 hover:underline"
              >
                Open Suppliers hub
              </Link>
            </>
          ) : null}
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0E2F4B] px-3 py-2 text-sm font-medium text-white hover:bg-[#143d65] disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save suppliers'}
          </button>
        )}
      </div>

      {!allSuppliers.length ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-gray-500">
          No suppliers found.
          {canEdit ? (
            <>
              {' '}
              <Link to="/inventory/suppliers" className="font-medium text-[#0E2F4B] hover:underline">
                Create a supplier
              </Link>{' '}
              first.
            </>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200/90 shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-slate-50/95 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 backdrop-blur">
              <tr>
                {canEdit && <th className="px-4 py-2.5 font-medium w-12" />}
                <th className="px-4 py-2.5 font-medium">Supplier</th>
                <th className="px-4 py-2.5 font-medium">Company</th>
                <th className="px-4 py-2.5 font-medium">City</th>
                <th className="px-4 py-2.5 font-medium">Phone</th>
              </tr>
            </thead>
            <tbody>
              {allSuppliers.map((s) => {
                const checked = selectedIds.includes(s.supplier_id);
                return (
                  <tr
                    key={s.supplier_id}
                    className={`border-t border-slate-100 ${checked ? 'bg-amber-50/40' : 'hover:bg-slate-50/80'}`}
                  >
                    {canEdit && (
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          className="accent-[#0E2F4B]"
                          checked={checked}
                          onChange={() => toggle(s.supplier_id)}
                        />
                      </td>
                    )}
                    <td className="px-4 py-2.5 font-medium text-[#0E2F4B]">
                      {canViewSuppliers ? (
                        <Link
                          to="/inventory/suppliers"
                          className="hover:underline"
                          title="Open suppliers list"
                        >
                          {s.supplier_name}
                        </Link>
                      ) : (
                        s.supplier_name
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600">{s.company_name || '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600">{s.city || '—'}</td>
                    <td className="px-4 py-2.5 text-gray-600">
                      {s.company_phone || s.contact_person_number || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
