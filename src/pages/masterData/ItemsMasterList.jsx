import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import InventoryPage, {
  InventoryPanel,
  InventoryPrimaryButton,
  StatusPill,
} from '../../components/inventory/InventoryPage';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

const LIST_PATH = '/inventory/items';

export default function ItemsMasterList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMSMASTER');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });

  const modelFilter = searchParams.get('model') || '';

  const columns = [
    { label: 'Item Name', name: 'item_name', visible: true },
    { label: 'Type', name: 'item_type_name', visible: true },
    { label: 'Brand', name: 'brand_name', visible: true },
    { label: 'Manufacturer', name: 'manufacturer_name', visible: true },
    { label: 'Model', name: 'model_name', visible: true },
    { label: 'Status', name: 'item_status', visible: true },
    { label: 'Categories', name: 'category_summary', visible: true },
    { label: 'Attrs', name: 'attribute_count', visible: true },
    { label: 'Suppliers', name: 'supplier_count', visible: true },
    { label: 'Item ID', name: 'items_id', visible: false },
  ];

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/items-master');
      let data = Array.isArray(res.data?.data) ? res.data.data : [];
      if (modelFilter) {
        data = data.filter((r) => String(r.item_model_id) === String(modelFilter));
      }
      setRows(data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load items');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, [modelFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await API.delete(`/items-master/${encodeURIComponent(id)}`);
      toast.success('Item deleted');
      fetchRows();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleDownload = () => {
    const selected = rows.filter((r) => selectedRows.includes(r.items_id));
    if (!selected.length) {
      toast.error('Select rows to download');
      return;
    }
    exportToExcel(selected, columns, 'ItemsMaster');
  };

  const filters = columns.map((col) => ({
    ...col,
    value: filterValues.columnFilters?.find((f) => f.name === col.name)?.value || '',
    options:
      col.name === 'item_status'
        ? [
            { label: 'Active', value: 'Active' },
            { label: 'Inactive', value: 'Inactive' },
          ]
        : [],
    onChange: (value) =>
      setFilterValues((prev) => applyListFilterChange(prev, col.name, value)),
  }));

  return (
    <InventoryPage
      title=""
      actions={
        canEdit ? (
          <InventoryPrimaryButton onClick={() => navigate(`${LIST_PATH}/add`)}>
            <Plus size={16} />
            Add item
          </InventoryPrimaryButton>
        ) : null
      }
    >
      {modelFilter ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
          <span>Showing items for the selected model.</span>
          <button
            type="button"
            className="font-semibold text-[#0E2F4B] hover:underline"
            onClick={() => navigate(LIST_PATH)}
          >
            Clear filter
          </button>
        </div>
      ) : null}
      <InventoryPanel flush>
      <div className="p-3 md:p-4">
      <ContentBox
        filters={filters}
        onFilterChange={(name, value) =>
          setFilterValues((prev) => applyListFilterChange(prev, name, value))
        }
        onAdd={canEdit ? () => navigate(`${LIST_PATH}/add`) : undefined}
        onDownload={handleDownload}
        data={rows}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showAddButton={canEdit}
        showDeleteButton={false}
        showActions
        rowKey="items_id"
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
                  No items found.
                  {canEdit ? ' Click Add item to create one.' : ''}
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr
              key={row.items_id}
              className="border-t hover:bg-gray-50 cursor-pointer"
              onDoubleClick={() =>
                navigate(`${LIST_PATH}/${encodeURIComponent(row.items_id)}`)
              }
            >
              {cols.map((col) => (
                <td key={col.name} className="border px-4 py-2 text-sm">
                  {col.name === 'item_status' ? (
                    <StatusPill
                      active={String(row.item_status || '').toLowerCase() === 'active'}
                      label={row.item_status || '—'}
                    />
                  ) : col.name === 'item_name' ? (
                    <button
                      type="button"
                      className="font-medium text-[#0E2F4B] hover:underline text-left"
                      onClick={() =>
                        navigate(`${LIST_PATH}/${encodeURIComponent(row.items_id)}`)
                      }
                    >
                      {row.item_name}
                    </button>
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
                      title="Open"
                      onClick={() =>
                        navigate(`${LIST_PATH}/${encodeURIComponent(row.items_id)}`)
                      }
                    >
                      <Pencil size={16} />
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        title="Delete"
                        onClick={() => handleDelete(row.items_id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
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
