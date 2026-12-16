import { showBackendTextToast } from '../../utils/errorTranslation';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import API from '../../lib/axios';
import { invalidateCache } from '../../utils/apiCache';
import EnhancedDropdown from '../../components/ui/EnhancedDropdown';
import { inventoryCategoryService } from '../../services/inventoryCategoryService';
import { inventorySubCategoryService } from '../../services/inventorySubCategoryService';

const LIST_PATH = '/inventory/category';
const CREATE_NEW = 'CREATE_NEW';

const emptyForm = {
  text: '',
  active: 'Active',
  expiry: '',
  sub_parent_cat_id: '',
  subcat_id: '',
  subcat_name: '',
  sub_active: 'Active',
};

const toDateInputValue = (value) => {
  if (!value || value === '0') return '';
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const CreateNameModal = ({
  title,
  label,
  placeholder,
  value,
  onChange,
  onCancel,
  onCreate,
  saving,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div className="mx-4 w-full max-w-md rounded-lg bg-white shadow-xl">
      <div className="rounded-t-lg border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <div className="p-6">
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {label} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-md border border-gray-300 px-4 py-2.5 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onCreate();
              }
            }}
          />
        </div>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-gray-300 px-6 py-2.5 text-gray-700 hover:bg-gray-50"
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onCreate}
            disabled={saving || !value.trim()}
            className="rounded-md bg-[#0E2F4B] px-6 py-2.5 text-white hover:bg-[#143d65] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  </div>
);

const TABS = ['Category', 'Sub Category'];

const AddInventoryCategory = () => {
  const navigate = useNavigate();
  const { catId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(catId);
  const initialTab =
    searchParams.get('tab') === 'Sub Category' ? 'Sub Category' : 'Category';
  const querySubcatId = searchParams.get('subcat') || '';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [subCategories, setSubCategories] = useState([]);
  const [subCategoriesLoading, setSubCategoriesLoading] = useState(false);

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubCategoryName, setNewSubCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingSubCategory, setSavingSubCategory] = useState(false);

  const fetchCategories = async () => {
    setCategoriesLoading(true);
    try {
      const rows = await inventoryCategoryService.list({ activeOnly: false });
      setCategories(
        rows
          .map((row) => ({
            cat_id: row.cat_id,
            cat_name: row.cat_name,
          }))
          .filter((row) => row.cat_id && row.cat_name),
      );
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchSubCategories = async (parentCatId) => {
    if (!parentCatId) {
      setSubCategories([]);
      return;
    }
    setSubCategoriesLoading(true);
    try {
      const rows = await inventorySubCategoryService.list({
        catId: parentCatId,
        activeOnly: false,
      });
      setSubCategories(
        rows
          .map((row) => ({
            subcat_id: row.subcat_id,
            subcat_name: row.subcat_name,
          }))
          .filter((row) => row.subcat_id && row.subcat_name),
      );
    } catch (error) {
      console.error('Error fetching sub categories:', error);
      setSubCategories([]);
    } finally {
      setSubCategoriesLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!isEdit || !catId) return undefined;
    let cancelled = false;
    const loadCategory = async () => {
      try {
        const res = await API.get(`/inventory/categories/${encodeURIComponent(catId)}`);
        const row = res.data?.data;
        if (cancelled) return;
        if (!row) {
          showBackendTextToast({
            toast,
            fallbackText: 'Inventory category not found',
            type: 'error',
          });
          navigate(LIST_PATH);
          return;
        }
        const parentId = row.cat_id || catId;
        let nextSub = {
          subcat_id: '',
          subcat_name: '',
          sub_active: 'Active',
        };
        if (querySubcatId) {
          try {
            const subRows = await inventorySubCategoryService.list({
              catId: parentId,
              activeOnly: false,
            });
            const match = subRows.find((s) => s.subcat_id === querySubcatId);
            if (match) {
              nextSub = {
                subcat_id: match.subcat_id,
                subcat_name: match.subcat_name || '',
                sub_active:
                  match.int_status === 1 || match.int_status === '1'
                    ? 'Active'
                    : 'Inactive',
              };
            }
          } catch (subErr) {
            console.error('Error loading sub category for edit:', subErr);
          }
        }
        setForm({
          text: row.cat_name || row.text || '',
          active:
            row.int_status === 1 || row.int_status === '1' || row.active === true
              ? 'Active'
              : 'Inactive',
          expiry: toDateInputValue(row.expiry),
          sub_parent_cat_id: parentId,
          ...nextSub,
        });
        if (querySubcatId || initialTab === 'Sub Category') {
          setActiveTab('Sub Category');
        }
        await fetchSubCategories(parentId);
      } catch (error) {
        console.error('Error loading inventory category:', error);
        if (!cancelled) {
          showBackendTextToast({
            toast,
            fallbackText: error.response?.data?.error || 'Failed to load inventory category',
            type: 'error',
          });
          navigate(LIST_PATH);
        }
      }
    };
    loadCategory();
    return () => {
      cancelled = true;
    };
  }, [isEdit, catId, navigate, querySubcatId, initialTab]);

  // Only treat as a sub-category save when the user actually chose/entered one.
  // Parent category alone (pre-filled on edit) must not force sub validation.
  const wantsSub =
    Boolean(form.subcat_id) || Boolean(String(form.subcat_name || '').trim());

  const isInvalid = (val) => submitAttempted && (!val || !String(val).trim());

  const validate = () => {
    if (!form.text.trim()) {
      setActiveTab('Category');
      showBackendTextToast({
        toast,
        fallbackText: 'Category is required',
        type: 'error',
      });
      return false;
    }
    if (form.active !== 'Active' && form.active !== 'Inactive') {
      setActiveTab('Category');
      showBackendTextToast({
        toast,
        fallbackText: 'Select Active or Inactive',
        type: 'error',
      });
      return false;
    }

    if (wantsSub) {
      if (!form.sub_parent_cat_id) {
        setActiveTab('Sub Category');
        showBackendTextToast({
          toast,
          fallbackText: 'Select a category name for the sub category',
          type: 'error',
        });
        return false;
      }
      if (!form.subcat_id && !String(form.subcat_name || '').trim()) {
        setActiveTab('Sub Category');
        showBackendTextToast({
          toast,
          fallbackText: 'Enter or select a sub category',
          type: 'error',
        });
        return false;
      }
    }

    return true;
  };

  const handleParentCategoryChange = (value) => {
    if (value === CREATE_NEW) {
      setShowCategoryModal(true);
      return;
    }
    setForm((prev) => ({
      ...prev,
      sub_parent_cat_id: value,
      subcat_id: '',
      subcat_name: '',
    }));
    fetchSubCategories(value);
  };

  const handleSubCategoryChange = (value) => {
    if (value === CREATE_NEW) {
      if (!form.sub_parent_cat_id) {
        showBackendTextToast({
          toast,
          fallbackText: 'Select a category name first',
          type: 'error',
        });
        return;
      }
      setShowSubCategoryModal(true);
      return;
    }
    const selected = subCategories.find((s) => s.subcat_id === value);
    setForm((prev) => ({
      ...prev,
      subcat_id: value,
      subcat_name: selected?.subcat_name || '',
    }));
  };

  const handleCreateCategoryInModal = async () => {
    const name = newCategoryName.trim();
    if (!name) {
      showBackendTextToast({
        toast,
        fallbackText: 'Please enter a category name',
        type: 'error',
      });
      return;
    }
    const exists = categories.some(
      (c) => String(c.cat_name || '').trim().toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      showBackendTextToast({
        toast,
        fallbackText: 'A category with this name already exists',
        type: 'error',
      });
      return;
    }

    setSavingCategory(true);
    try {
      const res = await inventoryCategoryService.create({
        cat_name: name,
        active: true,
      });
      const created = res?.data;
      showBackendTextToast({
        toast,
        fallbackText: 'Category created successfully',
        type: 'success',
      });
      setNewCategoryName('');
      setShowCategoryModal(false);
      await fetchCategories();
      if (created?.cat_id) {
        setForm((prev) => ({
          ...prev,
          sub_parent_cat_id: created.cat_id,
          subcat_id: '',
          subcat_name: '',
        }));
        fetchSubCategories(created.cat_id);
      }
      invalidateCache('inventory:');
    } catch (error) {
      console.error('Error creating category:', error);
      showBackendTextToast({
        toast,
        fallbackText: error.response?.data?.error || 'Failed to create category',
        type: 'error',
      });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleCreateSubCategoryInModal = async () => {
    const name = newSubCategoryName.trim();
    if (!name) {
      showBackendTextToast({
        toast,
        fallbackText: 'Please enter a sub category name',
        type: 'error',
      });
      return;
    }
    if (!form.sub_parent_cat_id) {
      showBackendTextToast({
        toast,
        fallbackText: 'Select a category name first',
        type: 'error',
      });
      return;
    }
    const exists = subCategories.some(
      (s) => String(s.subcat_name || '').trim().toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      showBackendTextToast({
        toast,
        fallbackText: 'A sub category with this name already exists for this category',
        type: 'error',
      });
      return;
    }

    setSavingSubCategory(true);
    try {
      const res = await inventorySubCategoryService.create({
        cat_id: form.sub_parent_cat_id,
        subcat_name: name,
        active: form.sub_active === 'Active',
      });
      const created = res?.data;
      showBackendTextToast({
        toast,
        fallbackText: 'Sub category created successfully',
        type: 'success',
      });
      setNewSubCategoryName('');
      setShowSubCategoryModal(false);
      await fetchSubCategories(form.sub_parent_cat_id);
      if (created?.subcat_id) {
        setForm((prev) => ({
          ...prev,
          subcat_id: created.subcat_id,
          subcat_name: created.subcat_name || name,
        }));
      }
      invalidateCache('inventory:');
    } catch (error) {
      console.error('Error creating sub category:', error);
      showBackendTextToast({
        toast,
        fallbackText: error.response?.data?.error || 'Failed to create sub category',
        type: 'error',
      });
    } finally {
      setSavingSubCategory(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!validate()) return;

    try {
      setLoading(true);

      const payload = {
        cat_name: form.text.trim(),
        active: form.active === 'Active',
        expiry: form.expiry || null,
      };
      let savedCatId = catId;
      if (isEdit) {
        await API.put(`/inventory/categories/${encodeURIComponent(catId)}`, payload);
      } else {
        const created = await API.post('/inventory/categories', payload);
        savedCatId = created.data?.data?.cat_id || catId;
      }

      // Sub Category section: link under selected existing Category Name
      const parentForSub = form.sub_parent_cat_id || savedCatId;
      if (parentForSub && (form.subcat_id || String(form.subcat_name || '').trim())) {
        if (form.subcat_id) {
          const selected = subCategories.find((s) => s.subcat_id === form.subcat_id);
          await inventorySubCategoryService.update(form.subcat_id, {
            cat_id: parentForSub,
            subcat_name: selected?.subcat_name || form.subcat_name,
            active: form.sub_active === 'Active',
          });
        } else if (String(form.subcat_name || '').trim()) {
          await inventorySubCategoryService.create({
            cat_id: parentForSub,
            subcat_name: String(form.subcat_name).trim(),
            active: form.sub_active === 'Active',
          });
        }
      }

      invalidateCache('inventory:');
      showBackendTextToast({
        toast,
        fallbackText: isEdit
          ? 'Inventory category updated successfully'
          : 'Inventory category created successfully',
        type: 'success',
      });
      navigate(
        initialTab === 'Sub Category' || querySubcatId
          ? '/inventory/sub-category'
          : LIST_PATH,
      );
    } catch (error) {
      console.error('Error saving inventory category:', error);
      showBackendTextToast({
        toast,
        fallbackText:
          error.response?.data?.error ||
          error.response?.data?.message ||
          'Failed to save inventory category',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const categoryOptions = useMemo(
    () => [
      ...categories.map((c) => ({
        value: c.cat_id,
        label: c.cat_name,
      })),
      {
        value: CREATE_NEW,
        label: '+ Create New',
        description: 'Create a new category',
        isCreateNew: true,
      },
    ],
    [categories],
  );

  const subCategoryOptions = useMemo(
    () => [
      ...subCategories.map((s) => ({
        value: s.subcat_id,
        label: s.subcat_name,
      })),
      {
        value: CREATE_NEW,
        label: '+ Create New',
        description: 'Create a new sub category',
        isCreateNew: true,
      },
    ],
    [subCategories],
  );

  const selectedParentName =
    categories.find((c) => c.cat_id === form.sub_parent_cat_id)?.cat_name || '';

  return (
    <div className="mx-auto mt-8 max-w-[1000px] rounded bg-white shadow">
      {showCategoryModal && (
        <CreateNameModal
          title="Create New Category"
          label="Category Name"
          placeholder="Enter category name"
          value={newCategoryName}
          onChange={setNewCategoryName}
          onCancel={() => {
            setShowCategoryModal(false);
            setNewCategoryName('');
          }}
          onCreate={handleCreateCategoryInModal}
          saving={savingCategory}
        />
      )}
      {showSubCategoryModal && (
        <CreateNameModal
          title="Create New Sub Category"
          label="Sub Category"
          placeholder="Enter sub category name"
          value={newSubCategoryName}
          onChange={setNewSubCategoryName}
          onCancel={() => {
            setShowSubCategoryModal(false);
            setNewSubCategoryName('');
          }}
          onCreate={handleCreateSubCategoryInModal}
          saving={savingSubCategory}
        />
      )}

      <div className="rounded-t border-b-4 border-[#FFC107] bg-[#0E2F4B] py-3 text-center text-lg font-semibold text-white">
        {isEdit ? 'Edit Category' : 'Add Category'}
      </div>

      <div className="px-6 pt-4">
        <div className="mb-6 flex gap-6 border-b border-gray-200">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`-mb-px border-b-2 px-4 py-2 text-base font-semibold ${
                activeTab === tab
                  ? 'border-[#0E2F4B] text-[#0E2F4B]'
                  : 'border-transparent text-gray-500'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 px-6 pb-6" autoComplete="off">
        {activeTab === 'Category' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="inv_category_name">
                Category <span className="text-red-500">*</span>
              </label>
              <input
                id="inv_category_name"
                name="inv_category_name"
                type="text"
                value={form.text}
                onChange={(e) => setForm((prev) => ({ ...prev, text: e.target.value }))}
                autoComplete="off"
                className={`w-full border bg-white px-3 py-2 text-sm ${
                  isInvalid(form.text) ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter category name"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="inv_active_status">
                Active Status <span className="text-red-500">*</span>
              </label>
              <select
                id="inv_active_status"
                name="active"
                value={form.active}
                onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.value }))}
                className="w-full border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="inv_expiry_date">
                Expiry Date
              </label>
              <input
                id="inv_expiry_date"
                name="expiry"
                type="date"
                value={form.expiry}
                onChange={(e) => setForm((prev) => ({ ...prev, expiry: e.target.value }))}
                className="w-full border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === 'Sub Category' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Category Name <span className="text-red-500">*</span>
              </label>
              <div
                className={
                  submitAttempted &&
                  (form.subcat_name || form.subcat_id) &&
                  !form.sub_parent_cat_id
                    ? 'rounded-lg ring-1 ring-red-500'
                    : ''
                }
              >
                <EnhancedDropdown
                  options={categoryOptions}
                  value={form.sub_parent_cat_id}
                  onChange={handleParentCategoryChange}
                  placeholder={
                    categoriesLoading ? 'Loading categories...' : 'Select category name'
                  }
                  disabled={categoriesLoading}
                  compact
                />
              </div>
              {selectedParentName ? (
                <p className="mt-1 text-xs text-gray-500">
                  Sub category will be linked to:{' '}
                  <span className="font-medium text-slate-700">{selectedParentName}</span>
                </p>
              ) : (
                <p className="mt-1 text-xs text-gray-500">
                  Select the parent category for this sub category.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Sub Category</label>
              {form.sub_parent_cat_id ? (
                <EnhancedDropdown
                  options={subCategoryOptions}
                  value={form.subcat_id}
                  onChange={handleSubCategoryChange}
                  placeholder={
                    subCategoriesLoading
                      ? 'Loading sub categories...'
                      : 'Select or create sub category'
                  }
                  disabled={subCategoriesLoading}
                  compact
                />
              ) : (
                <input
                  type="text"
                  value={form.subcat_name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subcat_name: e.target.value,
                      subcat_id: '',
                    }))
                  }
                  disabled
                  className="w-full border border-gray-300 bg-gray-50 px-3 py-2 text-sm"
                  placeholder="Select category name first"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="inv_sub_active">
                Active Status
              </label>
              <select
                id="inv_sub_active"
                value={form.sub_active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sub_active: e.target.value }))
                }
                className="w-full border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(
                initialTab === 'Sub Category' || querySubcatId
                  ? '/inventory/sub-category'
                  : LIST_PATH,
              )
            }
            className="rounded bg-gray-300 px-4 py-2 text-sm"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded bg-[#002F5F] px-4 py-2 text-sm text-white"
            disabled={loading}
          >
            {loading ? 'Saving...' : isEdit ? 'Update' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddInventoryCategory;
