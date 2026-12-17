import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Save, ArrowLeft, Plus } from 'lucide-react';
import API from '../../lib/axios';
import { useNavigation } from '../../hooks/useNavigation';

const emptyItem = {
  item_name: '',
  item_tp_id: '',
  uom_id: '',
  ibrand_id: '',
  item_status: 'Active',
  item_man_id: '',
  item_model_id: '',
  base_uom_id: '',
  purchase_uom_id: '',
  stock_uom_id: '',
  description: '',
  lot_control: false,
  serial_control: false,
  expiry_control: false,
  traceability: false,
};

function CreateMiniModal({ title, open, onClose, onSave, children, saving }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50">
      <div className="mx-4 w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-5 py-3 text-white">
          <h3 className="font-semibold">{title}</h3>
        </div>
        <form
          className="space-y-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          {children}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded border px-3 py-1.5 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-[#0E2F4B] px-3 py-1.5 text-sm text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SelectWithCreate({
  label,
  required,
  value,
  onChange,
  options,
  valueKey,
  labelFn,
  onCreateNew,
  disabled,
  placeholder = '-- Select --',
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">
        {label} {required ? <span className="text-red-500">*</span> : null}
      </label>
      <div className="flex gap-2">
        <select
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt[valueKey]} value={opt[valueKey]}>
              {labelFn(opt)}
            </option>
          ))}
        </select>
        {onCreateNew ? (
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#0E2F4B] px-2.5 py-2 text-xs font-semibold text-[#0E2F4B] hover:bg-[#0E2F4B]/5"
            title={`Create new ${label}`}
          >
            <Plus size={14} />
            New
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function ItemsMasterForm({
  embedded = false,
  listPath = '/inventory/items',
  onCreated = null,
}) {
  const { itemId } = useParams();
  const isEdit = Boolean(itemId);
  const navigate = useNavigate();
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMSMASTER');

  const [form, setForm] = useState(emptyItem);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [types, setTypes] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [brands, setBrands] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [models, setModels] = useState([]);

  const [mini, setMini] = useState({ kind: null });
  const [miniForm, setMiniForm] = useState({});
  const [miniSaving, setMiniSaving] = useState(false);

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const loadMeta = useCallback(async () => {
    try {
      const [t, u, b, m] = await Promise.all([
        API.get('/items-master/meta/types'),
        API.get('/items-master/meta/uoms'),
        API.get('/item-brands'),
        API.get('/items-master/meta/manufacturers'),
      ]);
      setTypes(Array.isArray(t.data?.data) ? t.data.data : []);
      setUoms(Array.isArray(u.data?.data) ? u.data.data : []);
      setBrands(Array.isArray(b.data?.data) ? b.data.data : []);
      setManufacturers(Array.isArray(m.data?.data) ? m.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load dropdowns');
    }
  }, []);

  const loadModels = useCallback(async (ibrand_id, item_man_id) => {
    try {
      const res = await API.get('/items-master/meta/models', {
        params: {
          ibrand_id: ibrand_id || undefined,
          item_man_id: item_man_id || undefined,
        },
      });
      setModels(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      setModels([]);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadModels(form.ibrand_id, form.item_man_id);
  }, [form.ibrand_id, form.item_man_id, loadModels]);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      setLoading(true);
      try {
        const res = await API.get(`/items-master/${encodeURIComponent(itemId)}`);
        const row = res.data?.data;
        if (!row) throw new Error('Item not found');
        setForm({
          ...emptyItem,
          ...row,
          lot_control: !!row.lot_control,
          serial_control: !!row.serial_control,
          expiry_control: !!row.expiry_control,
          traceability: !!row.traceability,
        });
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to load item');
        navigate(listPath);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, itemId, navigate, listPath]);

  const openMini = (kind) => {
    setMiniForm({});
    setMini({ kind });
  };

  const saveMini = async () => {
    setMiniSaving(true);
    try {
      if (mini.kind === 'brand') {
        const name = String(miniForm.brand_name || '').trim();
        if (!name) throw new Error('Brand name is required');
        const res = await API.post('/item-brands', {
          brand_name: name,
          item_manufactured: miniForm.item_manufactured || '',
        });
        const created = res.data?.data;
        await loadMeta();
        if (created?.ibrand_id) setField('ibrand_id', created.ibrand_id);
        toast.success('Brand created');
      } else if (mini.kind === 'type') {
        const code = String(miniForm.item_code || '').trim();
        if (!code) throw new Error('Type code is required');
        const res = await API.post('/items-master/meta/types', {
          item_code: code,
          description: miniForm.description || code,
        });
        const created = res.data?.data;
        await loadMeta();
        if (created?.item_tp_id) setField('item_tp_id', created.item_tp_id);
        toast.success('Item type created');
      } else if (mini.kind === 'uom') {
        const name = String(miniForm.uom_name || '').trim();
        if (!name) throw new Error('UOM name is required');
        const res = await API.post('/items-master/meta/uoms', { uom_name: name });
        const created = res.data?.data;
        await loadMeta();
        if (created?.uom_id) {
          setField('uom_id', created.uom_id);
          if (!form.base_uom_id) setField('base_uom_id', created.uom_id);
        }
        toast.success('UOM created');
      } else if (mini.kind === 'manufacturer') {
        const name = String(miniForm.manufacturer_name || '').trim();
        if (!name) throw new Error('Manufacturer name is required');
        const res = await API.post('/items-master/meta/manufacturers', {
          manufacturer_name: name,
        });
        const created = res.data?.data;
        await loadMeta();
        if (created?.item_man_id) setField('item_man_id', created.item_man_id);
        toast.success('Manufacturer created');
      } else if (mini.kind === 'model') {
        const res = await API.post('/items-master/meta/models', {
          model_name: miniForm.model_name,
          ibrand_id: form.ibrand_id || null,
          item_man_id: form.item_man_id || null,
          description: miniForm.description || '',
        });
        const created = res.data?.data;
        await loadModels(form.ibrand_id, form.item_man_id);
        if (created?.item_model_id) setField('item_model_id', created.item_model_id);
        toast.success('Model created');
      }
      setMini({ kind: null });
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Create failed');
    } finally {
      setMiniSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!form.item_name.trim()) {
      toast.error('Item name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        item_name: form.item_name.trim(),
        item_tp_id: form.item_tp_id || null,
        uom_id: form.uom_id || null,
        ibrand_id: form.ibrand_id || null,
        item_man_id: form.item_man_id || null,
        item_model_id: form.item_model_id || null,
        base_uom_id: form.base_uom_id || null,
        purchase_uom_id: form.purchase_uom_id || null,
        stock_uom_id: form.stock_uom_id || null,
      };
      if (isEdit) {
        await API.put(`/items-master/${encodeURIComponent(itemId)}`, payload);
        toast.success('Item updated');
        if (!embedded) navigate(listPath);
      } else {
        const res = await API.post('/items-master', payload);
        toast.success('Item created');
        const createdId = res.data?.data?.items_id;
        if (createdId && typeof onCreated === 'function') {
          onCreated(createdId);
        } else if (createdId) {
          navigate(`${listPath}/${encodeURIComponent(createdId)}?tab=basics`, { replace: true });
        } else {
          navigate(listPath);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const uomOptions = useMemo(() => uoms, [uoms]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-gray-500">Loading…</div>
    );
  }

  const miniModals = (
    <>
      <CreateMiniModal
        title="Create Brand"
        open={mini.kind === 'brand'}
        onClose={() => setMini({ kind: null })}
        onSave={saveMini}
        saving={miniSaving}
      >
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Brand name *"
          value={miniForm.brand_name || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, brand_name: e.target.value }))}
          required
        />
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Manufactured / notes"
          value={miniForm.item_manufactured || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, item_manufactured: e.target.value }))}
        />
      </CreateMiniModal>

      <CreateMiniModal
        title="Create Item Type"
        open={mini.kind === 'type'}
        onClose={() => setMini({ kind: null })}
        onSave={saveMini}
        saving={miniSaving}
      >
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Code (e.g. RM) *"
          value={miniForm.item_code || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, item_code: e.target.value }))}
          required
        />
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Description"
          value={miniForm.description || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, description: e.target.value }))}
        />
      </CreateMiniModal>

      <CreateMiniModal
        title="Create UOM"
        open={mini.kind === 'uom'}
        onClose={() => setMini({ kind: null })}
        onSave={saveMini}
        saving={miniSaving}
      >
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="UOM name (e.g. Kg) *"
          value={miniForm.uom_name || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, uom_name: e.target.value }))}
          required
        />
      </CreateMiniModal>

      <CreateMiniModal
        title="Create Manufacturer"
        open={mini.kind === 'manufacturer'}
        onClose={() => setMini({ kind: null })}
        onSave={saveMini}
        saving={miniSaving}
      >
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Manufacturer name *"
          value={miniForm.manufacturer_name || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, manufacturer_name: e.target.value }))}
          required
        />
      </CreateMiniModal>

      <CreateMiniModal
        title="Create Model"
        open={mini.kind === 'model'}
        onClose={() => setMini({ kind: null })}
        onSave={saveMini}
        saving={miniSaving}
      >
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Model name"
          value={miniForm.model_name || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, model_name: e.target.value }))}
        />
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Description"
          value={miniForm.description || ''}
          onChange={(e) => setMiniForm((p) => ({ ...p, description: e.target.value }))}
        />
        <p className="text-xs text-gray-500">
          Uses currently selected Brand / Manufacturer when available.
        </p>
      </CreateMiniModal>
    </>
  );

  const formFields = (
    <form onSubmit={handleSubmit} className={embedded ? 'space-y-6' : 'space-y-6 p-5 md:p-6'}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Item Name <span className="text-red-500">*</span>
          </label>
          <input
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
            value={form.item_name}
            onChange={(e) => setField('item_name', e.target.value)}
            required
            disabled={!canEdit}
          />
        </div>

        <SelectWithCreate
          label="Item Type"
          value={form.item_tp_id}
          onChange={(v) => setField('item_tp_id', v)}
          options={types}
          valueKey="item_tp_id"
          labelFn={(o) => `${o.item_code}${o.description ? ` — ${o.description}` : ''}`}
          onCreateNew={canEdit ? () => openMini('type') : null}
          disabled={!canEdit}
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
          <select
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
            value={form.item_status || 'Active'}
            onChange={(e) => setField('item_status', e.target.value)}
            disabled={!canEdit}
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <SelectWithCreate
          label="Brand"
          value={form.ibrand_id}
          onChange={(v) => {
            setField('ibrand_id', v);
            setField('item_model_id', '');
          }}
          options={brands}
          valueKey="ibrand_id"
          labelFn={(o) => o.brand_name}
          onCreateNew={canEdit ? () => openMini('brand') : null}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="Manufacturer"
          value={form.item_man_id}
          onChange={(v) => {
            setField('item_man_id', v);
            setField('item_model_id', '');
          }}
          options={manufacturers}
          valueKey="item_man_id"
          labelFn={(o) => o.manufacturer_name}
          onCreateNew={canEdit ? () => openMini('manufacturer') : null}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="Model"
          value={form.item_model_id}
          onChange={(v) => setField('item_model_id', v)}
          options={models}
          valueKey="item_model_id"
          labelFn={(o) => o.model_name || o.item_model_id}
          onCreateNew={canEdit ? () => openMini('model') : null}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="UOM"
          value={form.uom_id}
          onChange={(v) => setField('uom_id', v)}
          options={uomOptions}
          valueKey="uom_id"
          labelFn={(o) => o.uom_name}
          onCreateNew={canEdit ? () => openMini('uom') : null}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="Base UOM"
          value={form.base_uom_id}
          onChange={(v) => setField('base_uom_id', v)}
          options={uomOptions}
          valueKey="uom_id"
          labelFn={(o) => o.uom_name}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="Purchase UOM"
          value={form.purchase_uom_id}
          onChange={(v) => setField('purchase_uom_id', v)}
          options={uomOptions}
          valueKey="uom_id"
          labelFn={(o) => o.uom_name}
          disabled={!canEdit}
        />

        <SelectWithCreate
          label="Stock UOM"
          value={form.stock_uom_id}
          onChange={(v) => setField('stock_uom_id', v)}
          options={uomOptions}
          valueKey="uom_id"
          labelFn={(o) => o.uom_name}
          disabled={!canEdit}
        />

        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
          <textarea
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
            rows={3}
            value={form.description || ''}
            onChange={(e) => setField('description', e.target.value)}
            disabled={!canEdit}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['lot_control', 'Lot control'],
          ['serial_control', 'Serial control'],
          ['expiry_control', 'Expiry control'],
          ['traceability', 'Traceability'],
        ].map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="accent-[#0E2F4B]"
              checked={!!form[key]}
              onChange={(e) => setField(key, e.target.checked)}
              disabled={!canEdit}
            />
            {label}
          </label>
        ))}
      </div>

      {canEdit && (
        <div className="flex justify-end gap-3 border-t pt-4">
          {!embedded && (
            <button
              type="button"
              onClick={() => navigate(listPath)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#0E2F4B] px-4 py-2 text-sm font-medium text-white hover:bg-[#143d65] disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save Item'}
          </button>
        </div>
      )}
    </form>
  );

  if (embedded) {
    return (
      <>
        {formFields}
        {miniModals}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b-4 border-[#FFC107] bg-[#0E2F4B] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(listPath)}
              className="rounded p-1 hover:bg-white/10"
              title="Back"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-lg font-semibold">
              {isEdit ? 'Edit Item' : 'Create Item Master'}
            </h1>
          </div>
        </div>
        {formFields}
      </div>
      {miniModals}
    </div>
  );
}
