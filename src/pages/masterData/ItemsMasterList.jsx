import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Pencil, Trash2 } from 'lucide-react';
import ContentBox from '../../components/ContentBox';
import API from '../../lib/axios';
import { filterData } from '../../utils/filterData';
import { applyListFilterChange } from '../../utils/listFilterState';
import { useNavigation } from '../../hooks/useNavigation';
import { exportToExcel } from '../../utils/exportToExcel';

export default function ItemsMasterList() {
  const navigate = useNavigate();
  const { hasEditAccess } = useNavigation();
  const canEdit = hasEditAccess('ITEMSMASTER');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filterValues, setFilterValues] = useState({ columnFilters: [] });

  const columns = [
    { label: 'Item ID', name: 'items_id', visible: true },
    { label: 'Item Name', name: 'item_name', visible: true },
    { label: 'Type', name: 'item_type_name', visible: true },
    { label: 'Brand', name: 'brand_name', visible: true },
    { label: 'Manufacturer', name: 'manufacturer_name', visible: true },
    { label: 'Model', name: 'model_name', visible: true },
    { label: 'Status', name: 'item_status', visible: true },
  ];

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await API.get('/items-master');
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load items');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, []);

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
    <div className="p-4">
      <ContentBox
        filters={filters}
        onFilterChange={(name, value) =>
          setFilterValues((prev) => applyListFilterChange(prev, name, value))
        }
        onAdd={canEdit ? () => navigate('/master-data/items-master/add') : undefined}
        onDownload={handleDownload}
        data={rows}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showAddButton={canEdit}
        showDeleteButton={false}
        showActions={canEdit}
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
                  No items found. Click Add to create one.
                </td>
              </tr>
            );
          }
          return filtered.map((row) => (
            <tr key={row.items_id} className="border-t hover:bg-gray-50">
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
                      onClick={() =>
                        navigate(`/master-data/items-master/edit/${encodeURIComponent(row.items_id)}`)
                      }
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                      title="Delete"
                      onClick={() => handleDelete(row.items_id)}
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
