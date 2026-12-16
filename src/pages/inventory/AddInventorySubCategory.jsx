import { showBackendTextToast } from '../../utils/errorTranslation';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { invalidateCache } from '../../utils/apiCache';
import EnhancedDropdown from '../../components/ui/EnhancedDropdown';
import { inventoryCategoryService } from '../../services/inventoryCategoryService';
import { inventorySubCategoryService } from '../../services/inventorySubCategoryService';

const CREATE_NEW = 'CREATE_NEW';
const LIST_PATH = '/inventory/sub-category';

const emptyForm = {
  cat_id: '',
  subcat_id: '',
  active: 'Active',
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

const AddInventorySubCategory = () => {
  const navigate = useNavigate();
  const { subcatId } = useParams();
  const isEdit = Boolean(subcatId);

  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [subCategoriesLoading, setSubCategoriesLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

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
      showBackendTextToast({
        toast,
        fallbackText: error.response?.data?.error || 'Failed to fetch categories',
        type: 'error',
      });
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchSubCategories = async (catId) => {
    if (!catId) {
      setSubCategories([]);
      return;
    }
    setSubCategoriesLoading(true);
    try {
      const rows = await inventorySubCategoryService.list({
        catId,
        activeOnly: false,
      });
      setSubCategories(
        rows
          .map((row) => ({
            subcat_id: row.subcat_id,
            subcat_name: row.subcat_name,
            cat_id: row.cat_id,
          }))
          .filter((row) => row.subcat_id && row.subcat_name),
      );
    } catch (error) {
      console.error('Error fetching sub categories:', error);
      showBackendTextToast({
        toast,
        fallbackText: error.response?.data?.error || 'Failed to fetch sub categories',
        type: 'error',
      });
      setSubCategories([]);
    } finally {
      setSubCategoriesLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!isEdit || !subcatId) return undefined;
    let cancelled = false;
    const loadRow = async () => {
      try {
        const row = await inventorySubCategoryService.get(subcatId);
        if (cancelled) return;
        if (!row) {
          showBackendTextToast({
            toast,
            fallbackText: 'Sub category not found',
            type: 'error',
          });
          navigate(LIST_PATH);
          return;
        }
        setForm({
          cat_id: row.cat_id || '',
          subcat_id: row.subcat_id || '',
          active:
            row.int_status === 1 || row.int_status === '1' ? 'Active' : 'Inactive',
        });
        if (row.cat_id) await fetchSubCategories(row.cat_id);
      } catch (error) {
        console.error('Error loading sub category:', error);
        if (!cancelled) {
          showBackendTextToast({
            toast,
            fallbackText: error.response?.data?.error || 'Failed to load sub category',
            type: 'error',
          });
          navigate(LIST_PATH);
        }
      }
    };
    loadRow();
    return () => {
      cancelled = true;
    };
  }, [isEdit, subcatId, navigate]);

  const handleCategoryChange = (value) => {
    if (value === CREATE_NEW) {
      setShowCategoryModal(true);
      return;
    }
    setForm((prev) => ({ ...prev, cat_id: value, subcat_id: '' }));
    fetchSubCategories(value);
  };

  const handleSubCategoryChange = (value) => {
    if (value === CREATE_NEW) {
      if (!form.cat_id) {
        showBackendTextToast({
          toast,
          fallbackText: 'Select a category first',
          type: 'error',
        });
        return;
      }
      setShowSubCategoryModal(true);
      return;
    }
    setForm((prev) => ({ ...prev, subcat_id: value }));
  };

  const handleCreateCategory = async () => {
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
        setForm((prev) => ({ ...prev, cat_id: created.cat_id, subcat_id: '' }));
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

  const handleCreateSubCategory = async () => {
    const name = newSubCategoryName.trim();
    if (!name) {
      showBackendTextToast({
        toast,
        fallbackText: 'Please enter a sub category name',
        type: 'error',
      });
      return;
    }
    if (!form.cat_id) {
      showBackendTextToast({
        toast,
        fallbackText: 'Select a category first',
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
        fallbackText: 'A sub category with this name already exists for the selected category',
        type: 'error',
      });
      return;
    }

    setSavingSubCategory(true);
    try {
      const res = await inventorySubCategoryService.create({
        cat_id: form.cat_id,
        subcat_name: name,
        active: form.active === 'Active',
      });
      const created = res?.data;
      showBackendTextToast({
        toast,
        fallbackText: 'Sub category created successfully',
        type: 'success',
      });
      setNewSubCategoryName('');
      setShowSubCategoryModal(false);
      await fetchSubCategories(form.cat_id);
      if (created?.subcat_id) {
        setForm((prev) => ({ ...prev, subcat_id: created.subcat_id }));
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

  const validate = () => {
    if (!form.cat_id) {
      showBackendTextToast({
        toast,
        fallbackText: 'Category is required',
        type: 'error',
      });
      return false;
    }
    if (!form.subcat_id) {
      showBackendTextToast({
        toast,
        fallbackText: 'Sub category is required',
        type: 'error',
      });
      return false;
    }
    if (form.active !== 'Active' && form.active !== 'Inactive') {
      showBackendTextToast({
        toast,
        fallbackText: 'Select Active or Inactive',
        type: 'error',
      });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!validate()) return;

    try {
      setLoading(true);
      const payload = {
        cat_id: form.cat_id,
        active: form.active === 'Active',
      };

      // Keep selected sub category name when updating (required by API)
      const selected = subCategories.find((s) => s.subcat_id === form.subcat_id);
      if (selected?.subcat_name) {
        payload.subcat_name = selected.subcat_name;
      }

      if (isEdit) {
        await inventorySubCategoryService.update(subcatId, payload);
      } else if (form.subcat_id) {
        // Sub category already created via Create New — update active/category link
        await inventorySubCategoryService.update(form.subcat_id, payload);
      } else {
        showBackendTextToast({
          toast,
          fallbackText: 'Select or create a sub category',
          type: 'error',
        });
        return;
      }

      invalidateCache('inventory:');
      showBackendTextToast({
        toast,
        fallbackText: isEdit
          ? 'Sub category updated successfully'
          : 'Sub category saved successfully',
        type: 'success',
      });
      navigate(LIST_PATH);
    } catch (error) {
      console.error('Error saving sub category:', error);
      showBackendTextToast({
        toast,
        fallbackText:
          error.response?.data?.error ||
          error.response?.data?.message ||
          'Failed to save sub category',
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

  return (
    <div className="mx-auto mt-8 max-w-[1000px] rounded bg-white shadow">
      {showCategoryModal && (
        <CreateNameModal
          title="Create New Category"
          label="Category"
          placeholder="Enter category name"
          value={newCategoryName}
          onChange={setNewCategoryName}
          onCancel={() => {
            setShowCategoryModal(false);
            setNewCategoryName('');
          }}
          onCreate={handleCreateCategory}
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
          onCreate={handleCreateSubCategory}
          saving={savingSubCategory}
        />
      )}

      <div className="rounded-t border-b-4 border-[#FFC107] bg-[#0E2F4B] py-3 text-center text-lg font-semibold text-white">
        {isEdit ? 'Edit Sub Category' : 'Add Sub Category'}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-6" autoComplete="off">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Category <span className="text-red-500">*</span>
            </label>
            <div
              className={
                submitAttempted && !form.cat_id ? 'rounded-lg ring-1 ring-red-500' : ''
              }
            >
              <EnhancedDropdown
                options={categoryOptions}
                value={form.cat_id}
                onChange={handleCategoryChange}
                placeholder={
                  categoriesLoading ? 'Loading categories...' : 'Select category'
                }
                disabled={categoriesLoading}
                required
                compact
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Sub Category <span className="text-red-500">*</span>
            </label>
            <div
              className={
                submitAttempted && !form.subcat_id ? 'rounded-lg ring-1 ring-red-500' : ''
              }
            >
              <EnhancedDropdown
                options={subCategoryOptions}
                value={form.subcat_id}
                onChange={handleSubCategoryChange}
                placeholder={
                  !form.cat_id
                    ? 'Select category first'
                    : subCategoriesLoading
                      ? 'Loading sub categories...'
                      : 'Select sub category'
                }
                disabled={!form.cat_id || subCategoriesLoading}
                required
                compact
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="inv_sub_active">
              Active Status <span className="text-red-500">*</span>
            </label>
            <select
              id="inv_sub_active"
              value={form.active}
              onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.value }))}
              className="w-full border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(LIST_PATH)}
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

export default AddInventorySubCategory;
