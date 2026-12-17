import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import ContentBox from '../../components/ContentBox';
import CustomTable from '../../components/CustomTable';
import InventoryCategoryTabs from '../../components/inventory/InventoryCategoryTabs';
import { useNavigation } from '../../hooks/useNavigation';
import { inventoryCategoryService } from '../../services/inventoryCategoryService';
import { exportToExcel } from '../../utils/exportToExcel';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { showBackendTextToast } from '../../utils/errorTranslation';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString();
};

export default function InventoryCategory({ embedded = false, hideTabs = false }) {
  const navigate = useNavigate();
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('INVENTORYCATEGORY');

  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({
    columnFilters: [],
    fromDate: '',
    toDate: '',
  });
  const [sortConfig, setSortConfig] = useState({ sorts: [] });

  const columns = [
    { label: 'Category Name', name: 'cat_name', visible: true },
    { label: 'Expiry Date', name: 'expiry_display', visible: true },
    { label: 'Active Status', name: 'active_status', visible: true },
    { label: 'Created On', name: 'created_on', visible: true },
  ];

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const rows = await inventoryCategoryService.list({ activeOnly: false });
      setData(
        rows.map((row) => ({
          ...row,
          expiry_display:
            row.expiry && row.expiry !== '0' ? formatDate(row.expiry) : '',
          active_status:
            row.int_status === 1 || row.int_status === '1' ? 'Active' : 'Inactive',
          created_on: formatDate(row.created_on),
        })),
      );
    } catch (error) {
      console.error('Error fetching inventory categories:', error);
      showBackendTextToast({
        toast,
        fallbackText: error.response?.data?.error || 'Failed to fetch categories',
        type: 'error',
      });
      setData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleFilterChange = (name, value) => {
    setFilterValues((prev) => applyListFilterChange(prev, name, value));
  };

  const handleSort = (column) => {
    setSortConfig((prevConfig) => {
      const { sorts } = prevConfig;
      const existingSort = sorts.find((s) => s.column === column);

      if (!existingSort) {
        return {
          sorts: [...sorts, { column, direction: 'asc', order: sorts.length + 1 }],
        };
      }
      if (existingSort.direction === 'asc') {
        return {
          sorts: sorts.map((s) =>
            s.column === column ? { ...s, direction: 'desc' } : s,
          ),
        };
      }
      return {
        sorts: sorts
          .filter((s) => s.column !== column)
          .map((s, idx) => ({ ...s, order: idx + 1 })),
      };
    });
  };

  const sortData = (rows) => {
    const { sorts } = sortConfig;
    if (!sorts.length) return rows;
    return [...rows].sort((a, b) => {
      for (const sort of [...sorts].sort((x, y) => x.order - y.order)) {
        const aVal = a[sort.column] ?? '';
        const bVal = b[sort.column] ?? '';
        if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  };

  const handleDownload = () => {
    if (!selectedRows.length) {
      showBackendTextToast({
        toast,
        tmdId: 'TMD_PLEASE_SELECT_ROWS_TO_DOWNLOAD',
        fallbackText: 'Please select rows to download',
        type: 'error',
      });
      return;
    }
    const visibleCols = columns.filter((c) => c.visible);
    const selectedSet = new Set(selectedRows);
    const selectedData = sortData(
      filterData(data, filterValues, visibleCols).filter((row) =>
        selectedSet.has(row.cat_id),
      ),
    );
    if (!selectedData.length) {
      showBackendTextToast({
        toast,
        fallbackText: 'No selected categories to download',
        type: 'error',
      });
      return;
    }
    const success = exportToExcel(
      selectedData,
      visibleCols,
      'Inventory_Categories',
    );
    if (success) {
      showBackendTextToast({
        toast,
        tmdId: 'TMD_EXPORT_SUCCESS',
        fallbackText: 'Download completed',
        type: 'success',
      });
    }
  };

  const handleEdit = (row) => {
    if (!row?.cat_id) return;
    navigate(`/inventory/category/edit/${encodeURIComponent(row.cat_id)}`);
  };

  const handleDeleteSelected = async () => {
    if (!canEdit) return false;
    if (!selectedRows.length) {
      showBackendTextToast({
        toast,
        fallbackText: 'Please select categories to delete',
        type: 'error',
      });
      return false;
    }

    try {
      const results = await Promise.allSettled(
        selectedRows.map((catId) => inventoryCategoryService.remove(catId)),
      );
      const failed = results.filter((r) => r.status === 'rejected');
      const succeeded = results.length - failed.length;

      if (succeeded > 0) {
        showBackendTextToast({
          toast,
          fallbackText:
            succeeded === 1
              ? 'Category deleted successfully'
              : `${succeeded} categories deleted successfully`,
          type: 'success',
        });
      }
      if (failed.length > 0) {
        const firstError =
          failed[0].reason?.response?.data?.error ||
          failed[0].reason?.message ||
          'Failed to delete some categories';
        showBackendTextToast({
          toast,
          fallbackText: firstError,
          type: 'error',
        });
      }

      setSelectedRows([]);
      await fetchCategories();
      return failed.length === 0;
    } catch (error) {
      console.error('Error deleting inventory categories:', error);
      showBackendTextToast({
        toast,
        fallbackText:
          error.response?.data?.error ||
          error.response?.data?.message ||
          'Failed to delete categories',
        type: 'error',
      });
      return false;
    }
  };

  const filters = columns.map((col) => ({
    ...col,
    value:
      filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options:
      col.name === 'active_status'
        ? [
            { label: 'Active', value: 'Active' },
            { label: 'Inactive', value: 'Inactive' },
          ]
        : [],
    onChange: (value) => handleFilterChange(col.name, value),
  }));

  return (
    <div className={embedded ? '' : 'p-4'}>
      {!hideTabs ? <InventoryCategoryTabs /> : null}
      <ContentBox
        filters={filters}
        onFilterChange={handleFilterChange}
        onSort={handleSort}
        sortConfig={sortConfig}
        rowKey="cat_id"
        onAdd={canEdit ? () => navigate('/inventory/category/add') : undefined}
        onDownload={handleDownload}
        onDeleteSelected={canEdit ? handleDeleteSelected : undefined}
        data={data}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showAddButton={canEdit}
        showDeleteButton={canEdit}
        showActions={canEdit}
        showHeaderCheckbox
      >
        {({ visibleColumns, showActions }) => {
          const filtered = filterData(data, filterValues, visibleColumns);
          const sorted = sortData(filtered);
          const visibleCols = visibleColumns.filter((col) => col.visible);
          const colSpan = visibleCols.length + 1 + (showActions ? 1 : 0);

          if (isLoading) {
            return (
              <tr>
                <td colSpan={colSpan} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
                    <p className="text-gray-600">Loading...</p>
                  </div>
                </td>
              </tr>
            );
          }

          if (!sorted.length) {
            return (
              <tr>
                <td colSpan={colSpan} className="py-16 text-center text-gray-500">
                  No categories found. Click + to create one.
                </td>
              </tr>
            );
          }

          return (
            <CustomTable
              columns={visibleColumns}
              visibleColumns={visibleColumns}
              data={sorted}
              rowKey="cat_id"
              selectedRows={selectedRows}
              setSelectedRows={setSelectedRows}
              onEdit={canEdit ? handleEdit : undefined}
              showActions={Boolean(showActions)}
              showCheckbox
            />
          );
        }}
      </ContentBox>
    </div>
  );
}
