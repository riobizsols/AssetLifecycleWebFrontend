import { showBackendTextToast } from '../utils/errorTranslation';
import { useEffect, useState, useCallback, useMemo } from "react";
import ContentBox from "../components/ContentBox";
import CustomTable from "../components/CustomTable";
import ChildItemsDropdown from "../components/ChildItemsDropdown";
import { filterData } from "../utils/filterData";
import { exportToExcel } from "../utils/exportToExcel";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import API from "../lib/axios";
import { toast } from "react-hot-toast";
import UpdateAssetModal from "../components/assets/UpdateAssetModal";
import AssetGlanceModal from "../components/assets/AssetGlanceModal";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import useAuditLog from "../hooks/useAuditLog";
import { ASSETS_APP_ID } from "../constants/assetsAuditEvents";
import { useLanguage } from "../contexts/LanguageContext";
import { translateErrorMessage } from "../utils/errorTranslation";
import { useNavigation } from "../hooks/useNavigation";
import useColumnAccess from "../hooks/useColumnAccess";
import { useAssetsStore } from "../store/useAssetsStore";
import { useRevalidateOnFocus } from "../hooks/useRevalidateOnFocus";
import { useCacheInvalidation } from "../hooks/useCacheInvalidation";
import { applyListFilterChange, hasActiveListFilters } from "../utils/listFilterState";
import { buildAssetsListFilters } from "../utils/assetsListFilters";
import { prefetchAddAssetFormData } from "../services/addAssetFormData";
import { useAuthStore } from "../store/useAuthStore";
import { useAcmContextStore } from "../store/useAcmContextStore";
import { isRealEstateOrgId } from "../utils/realEstateOrg";
import { isRealEstateTenant } from "../utils/tenantOrgFlags";
import { downloadPropertiesExcel, downloadPropertiesPdf } from "../utils/exportPropertyPack";

const Assets = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useLanguage();
  const authUser = useAuthStore((s) => s.user);
  const authToken = useAuthStore((s) => s.token);
  const appliedOrgId = useAcmContextStore((s) => s.appliedOrgId);
  const isRealEstateOrg =
    isRealEstateOrgId(authUser, authToken, appliedOrgId) || isRealEstateTenant();
  
  // Get navigation permissions
  const { canEdit, canCreate, canDelete, getAccessLevel } = useNavigation();
  
  // Get column access for tblAssets
  const { isVisible: isColumnVisible, loading: columnAccessLoading, columnAccess } = useColumnAccess('tblAssets');
  
  // Check access levels for ASSETS app_id
  const hasEditAccess = canEdit('ASSETS');
  const hasCreateAccess = canCreate('ASSETS');
  const hasDeleteAccess = canDelete('ASSETS');
  const accessLevel = getAccessLevel('ASSETS');
  const PAGE_SIZE = 50;

  const currentPage = useAssetsStore((s) => s.currentPage);
  const filterValues = useAssetsStore((s) => s.filterValues);
  const setCurrentPage = useAssetsStore((s) => s.setCurrentPage);
  const setFilterValues = useAssetsStore((s) => s.setFilterValues);
  const fetchAssetsList = useAssetsStore((s) => s.fetchAssetsList);
  const fetchAssetTypes = useAssetsStore((s) => s.fetchAssetTypes);
  const getCachedAssetsList = useAssetsStore((s) => s.getCachedAssetsList);
  const getCachedAssetTypes = useAssetsStore((s) => s.getCachedAssetTypes);
  const invalidateAssetsCache = useAssetsStore((s) => s.invalidateAssetsCache);

  const [assetTypes, setAssetTypes] = useState(() => getCachedAssetTypes() || []);

  const { serverParams, clientFilters } = useMemo(
    () => buildAssetsListFilters(filterValues, assetTypes),
    [filterValues, assetTypes],
  );

  const clientFilterValues = useMemo(
    () => ({ ...filterValues, columnFilters: clientFilters }),
    [filterValues, clientFilters],
  );

  const hasClientOnlyFilters = useMemo(
    () => hasActiveListFilters(clientFilterValues)
      || Boolean(filterValues.fromDate || filterValues.toDate),
    [clientFilterValues, filterValues.fromDate, filterValues.toDate],
  );

  const loadAll = hasClientOnlyFilters;
  const cachedList = getCachedAssetsList(currentPage, PAGE_SIZE, loadAll, serverParams);

  const [data, setData] = useState(() => cachedList?.rows || []);
  const [isLoading, setIsLoading] = useState(!cachedList);
  const [totalPages, setTotalPages] = useState(() => cachedList?.pagination?.total_pages || 1);
  const [totalCount, setTotalCount] = useState(() => {
    if (cachedList?.pagination) return cachedList.pagination.total_count;
    return cachedList?.rows?.length || 0;
  });
  const [isFullListMode, setIsFullListMode] = useState(loadAll);
  // Delete modal state removed - delete happens immediately

  const [selectedRows, setSelectedRows] = useState([]);
  const [sortConfig, setSortConfig] = useState({
    sorts: []
  });
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [glanceAssetId, setGlanceAssetId] = useState(null);
  const [downloadingProperties, setDownloadingProperties] = useState(false);
  const { recordActionByNameWithFetch } = useAuditLog(ASSETS_APP_ID);

  // Create columns with translations and apply column access
  const allColumns = [
    { label: t('assets.assetId'), name: "asset_id", visible: true },
    { label: t('assets.assetTypeId'), name: "asset_type_id", visible: true },
    { label: t('assets.assetType'), name: "text", visible: true },
    { label: t('assets.serialNumber'), name: "serial_number", visible: true },
    { label: t('assets.assetName'), name: "description", visible: true },
    { label: t('assets.currentStatus'), name: "current_status", visible: true },
    { label: "Health", name: "health_score", visible: true },
    { label: t('assets.purchaseCost'), name: "purchased_cost", visible: true },
    { label: t('assets.purchaseDate'), name: "purchased_on", visible: true },
    { label: t('assets.purchaseBy'), name: "purchased_by", visible: true },
    { label: t('assets.expiryDate'), name: "expiry_date", visible: true },
    { label: t('assets.warrantyPeriod'), name: "warranty_period", visible: true },
    { label: t('assets.branchId'), name: "branch_id", visible: true },
    { label: t('assets.parentId'), name: "parent_asset_id", visible: true },
    { label: t('assets.groupId'), name: "group_id", visible: true },
    { label: t('assets.groupName'), name: "group_name", visible: true },
    { label: t('assets.maintenanceScheduleId'), name: "maintsch_id", visible: false },
    { label: t('assets.productServiceId'), name: "prod_serv_id", visible: false },
    { label: t('assets.extId'), name: "ext_id", visible: false },
  ];

  // Apply column access - filter out columns with NONE access
  // Wait for column access to load before showing columns to prevent flash
  const realEstateHiddenColumns = new Set([
    "purchased_by",
    "purchased_cost",
    "purchased_on",
    "expiry_date",
    "warranty_period",
    "group_name",
    "group_id",
  ]);
  const columns = allColumns.map(col => {
    // While loading, don't show any columns (set all to invisible)
    // After loading, apply access control
    const hiddenForRealEstate = isRealEstateOrg && realEstateHiddenColumns.has(col.name);
    const shouldBeVisible = columnAccessLoading 
      ? false // Hide all columns while loading to prevent flash
      : !hiddenForRealEstate && isColumnVisible(col.name);
    
    // Only log if column should be hidden to reduce console noise
    if (!shouldBeVisible && !columnAccessLoading) {
      console.log(`[Assets] Column ${col.name}: HIDDEN - accessLevel=${columnAccess.get(col.name) || 'AUTH'}`);
    }
    
    return {
      ...col,
      visible: col.visible && shouldBeVisible,
      // NONE access must lock — ContentBox treats visible:false as "hidden by default" (toggleable)
      locked: !columnAccessLoading && !shouldBeVisible,
    };
  }); // Keep all columns; locked hides NONE-access ones from the Columns menu

  const applyListResult = useCallback((result, fullList) => {
    setData(result.rows || []);
    if (result.pagination) {
      setIsFullListMode(false);
      setTotalPages(result.pagination.total_pages);
      setTotalCount(result.pagination.total_count);
    } else {
      setIsFullListMode(Boolean(fullList));
      setTotalPages(1);
      setTotalCount(result.rows?.length || 0);
    }
  }, []);

  const loadAssets = useCallback(async (page, fullList, apiFilters, { force = false, revalidate = !force } = {}) => {
    const cached = !force ? getCachedAssetsList(page, PAGE_SIZE, fullList, apiFilters) : null;

    if (cached && revalidate && !force) {
      applyListResult(cached, fullList);
      setIsLoading(false);
      try {
        await fetchAssetsList({
          page,
          limit: PAGE_SIZE,
          loadAll: fullList,
          serverFilters: apiFilters,
          revalidate: true,
          onFresh: (result) => {
            if (result?._superseded) return;
            applyListResult(result, fullList);
          },
        });
      } catch (err) {
        console.error('Background asset refresh failed', err);
      }
      return;
    }

    if (cached && !force) {
      applyListResult(cached, fullList);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const result = await fetchAssetsList({
        page,
        limit: PAGE_SIZE,
        loadAll: fullList,
        serverFilters: apiFilters,
        force,
      });
      if (result?._superseded) return;
      applyListResult(result, fullList);
    } catch (err) {
      console.error('Failed to fetch assets', err);
      showBackendTextToast({
        toast,
        tmdId: 'TMD_I18N_ASSETS_FAILEDTOFETCHASSETS_59117016',
        fallbackText: t('assets.failedToFetchAssets'),
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [PAGE_SIZE, applyListResult, fetchAssetsList, getCachedAssetsList, t]);

  const removeAssetsFromList = useCallback((assetIds) => {
    const idSet = new Set((assetIds || []).filter(Boolean));
    if (!idSet.size) return;
    setData((prev) => prev.filter((row) => !idSet.has(row.asset_id)));
    setSelectedRows((prev) => prev.filter((id) => !idSet.has(id)));
    setTotalCount((prev) => Math.max(0, (prev || 0) - idSet.size));
  }, []);

  const refreshAssets = useCallback(() => {
    // Silent: avoid useCacheInvalidation re-entrancy when this refresh is the subscriber.
    invalidateAssetsCache({ silent: true });
    return loadAssets(currentPage, loadAll, serverParams, { force: true });
  }, [currentPage, invalidateAssetsCache, loadAll, loadAssets, serverParams]);

  useEffect(() => {
    if (loadAll && currentPage !== 1) {
      setCurrentPage(1);
      return;
    }
    loadAssets(currentPage, loadAll, serverParams);
  }, [currentPage, filterValues, loadAll, loadAssets, serverParams, setCurrentPage]);

  useEffect(() => {
    fetchAssetTypes({
      revalidate: true,
      onFresh: setAssetTypes,
    }).then(setAssetTypes).catch(() => setAssetTypes([]));
  }, [fetchAssetTypes]);

  useEffect(() => {
    prefetchAddAssetFormData();
  }, []);

  useRevalidateOnFocus(() => {
    loadAssets(currentPage, loadAll, serverParams, { revalidate: true });
    fetchAssetTypes({ revalidate: true, onFresh: setAssetTypes }).catch(() => {});
  });

  useCacheInvalidation(['assets:', 'dashboard:'], () => refreshAssets());

  useEffect(() => {
    const glanceId = searchParams.get("glanceAssetId");
    if (glanceId) {
      setGlanceAssetId(glanceId);
      return;
    }
    setGlanceAssetId(null);
  }, [searchParams]);

  useEffect(() => {
    const editAssetId = searchParams.get("editAssetId");
    const notifyId = searchParams.get("notifyId");
    const warrantyAction = searchParams.get("warrantyAction");
    if (!editAssetId || updateModalOpen) return;

    const matched = data.find((row) => row.asset_id === editAssetId);
    setSelectedAsset({
      ...(matched || { asset_id: editAssetId }),
      warranty_notify_id: notifyId || null,
      warranty_action: warrantyAction || null,
    });
    setUpdateModalOpen(true);
  }, [searchParams, data, updateModalOpen]);

  const clearGlanceParam = useCallback(() => {
    setGlanceAssetId(null);
    if (!searchParams.get("glanceAssetId")) return;
    const next = new URLSearchParams(searchParams);
    next.delete("glanceAssetId");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Prevent access to /assets/add for read-only users
  useEffect(() => {
    if (location.pathname === '/assets/add' && !hasCreateAccess) {
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETS_NOPERMISSIONTOADDASSETS_254881D6', fallbackText: t('assets.noPermissionToAddAssets'), type: 'error' });
      navigate('/assets');
    }
  }, [location.pathname, hasCreateAccess, navigate, t]);

  const handleFilterChange = async (columnName, value) => {
    const nextFilters = applyListFilterChange(filterValues, columnName, value);
    setFilterValues(nextFilters);
    setCurrentPage(1);
  };

  const handleSort = async (column) => {
    setSortConfig((prev) => {
      const sorts = [...prev.sorts];
      const existingSort = sorts.find((s) => s.column === column);

      if (existingSort) {
        if (existingSort.direction === "asc") {
          existingSort.direction = "desc";
        } else {
          sorts.splice(sorts.indexOf(existingSort), 1);
        }
      } else {
        sorts.push({ column, direction: "asc" });
      }

      return { sorts };
    });

  };

  const handleDeleteSelected = async () => {
    if (selectedRows.length === 0) {
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETS_PLEASESELECTASSETS_59BE7698', fallbackText: t('assets.pleaseSelectAssets'), type: 'error' });
      return false;
    }

    const deletedIds = [...selectedRows];
    try {
      await API.post("/assets/delete", { asset_ids: deletedIds });
      removeAssetsFromList(deletedIds);
      showBackendTextToast({
        toast,
        tmdId: 'TMD_I18N_ASSETS_ASSETSDELETEDSUCCESSFULLY_1180A8F2',
        fallbackText: t('assets.assetsDeletedSuccessfully', { count: deletedIds.length }),
        type: 'success',
        values: { count: deletedIds.length },
      });
      
      // Log bulk delete action
      await recordActionByNameWithFetch('Delete', { 
        count: deletedIds.length,
        assetIds: deletedIds 
      });
      
      setSelectedRows([]);
      refreshAssets();
      return true;
    } catch (err) {
      console.error("Failed to delete assets", err);
      if (err.response?.data?.code === '23503') {
        const assetId = err.response.data.assetId;
        showBackendTextToast({
          toast,
          tmdId: 'TMD_ASSET_CANNOT_BE_DELETED_1752ED0D',
          fallbackText: err.response.data.message || t('assets.assetCannotBeDeleted', { assetId }),
          type: 'error',
        });
      } else {
        const errorMessage = err.response?.data?.message || t('assets.failedToDeleteAssets');
        showBackendTextToast({
          toast,
          tmdId: 'TMD_FAILED_TO_DELETE_ASSETS_846A8366',
          fallbackText: translateErrorMessage(errorMessage),
          type: 'error',
        });
      }
      return false;
    }
  };

  // Unused confirmBulkDelete function removed

  const handleDownloadProperties = async (format) => {
    const assetIds = selectedRows
      .map((row) => (typeof row === "string" ? row : row?.asset_id))
      .filter(Boolean);
    if (!assetIds.length) {
      toast.error("Select the properties you want to download");
      return;
    }
    setDownloadingProperties(true);
    try {
      const response = await API.post("/property-shares/export", { asset_ids: assetIds });
      const properties = Array.isArray(response.data?.properties) ? response.data.properties : [];
      if (!properties.length) throw new Error("No properties");
      if (format === "pdf") downloadPropertiesPdf(properties);
      else downloadPropertiesExcel(properties);
      toast.success(format === "pdf" ? "PDF downloaded" : "Excel sheet downloaded");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to download the properties");
    } finally {
      setDownloadingProperties(false);
    }
  };

  const handleDelete = async (row) => {
    try {
      await API.delete(`/assets/${row.asset_id}`);
      removeAssetsFromList([row.asset_id]);
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETS_ASSETDELETEDSUCCESSFULLY_473B7DFF', fallbackText: t('assets.assetDeletedSuccessfully'), type: 'success' });
      
      // Log delete action
      await recordActionByNameWithFetch('Delete', { assetId: row.asset_id });
      
      refreshAssets();
    } catch (err) {
      console.error("Failed to delete asset", err);
      if (err.response?.data?.code === '23503') {
        showBackendTextToast({
          toast,
          tmdId: 'TMD_ASSET_CANNOT_BE_DELETED_1752ED0D',
          fallbackText: err.response.data.message || t('assets.assetCannotBeDeleted', { assetId: row.asset_id }),
          type: 'error',
        });
      } else {
        const errorMessage = err.response?.data?.message || t('assets.failedToDeleteAsset');
        showBackendTextToast({
          toast,
          tmdId: 'TMD_FAILED_TO_DELETE_ASSET_295BFB6A',
          fallbackText: translateErrorMessage(errorMessage),
          type: 'error',
        });
      }
    }
  };

  const confirmDelete = async () => {
    if (selectedAsset) {
      // Single asset delete
      try {
        await API.delete(`/assets/${selectedAsset.asset_id}`);
        removeAssetsFromList([selectedAsset.asset_id]);
        showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETS_ASSETDELETEDSUCCESSFULLY_473B7DFF', fallbackText: t('assets.assetDeletedSuccessfully'), type: 'success' });
        
        // Log delete action only when confirmed
        await recordActionByNameWithFetch('Delete', { assetId: selectedAsset.asset_id });
        
        setShowDeleteModal(false);
        setSelectedAsset(null);
        refreshAssets();
      } catch (err) {
        console.error("Failed to delete asset", err);
        if (err.response?.data?.code === '23503') {
          showBackendTextToast({
            toast,
            tmdId: 'TMD_ASSET_CANNOT_BE_DELETED_1752ED0D',
            fallbackText: err.response.data.message || t('assets.assetCannotBeDeleted', { assetId: selectedAsset.asset_id }),
            type: 'error',
          });
        } else {
          const errorMessage = err.response?.data?.message || t('assets.failedToDeleteAsset');
          showBackendTextToast({
            toast,
            tmdId: 'TMD_FAILED_TO_DELETE_ASSET_295BFB6A',
            fallbackText: translateErrorMessage(errorMessage),
            type: 'error',
          });
        }
      }
    } else if (selectedRows.length > 0) {
      // Bulk delete
      await confirmBulkDelete();
    }
  };

  const handleEdit = async (row) => {
    console.log("Edit asset:", row);
    setSelectedAsset(row);
    setUpdateModalOpen(true);
    
    // Note: Edit action logging removed - will log when actual update is saved
  };

  const handleUpdateModalClose = (wasUpdated) => {
    setUpdateModalOpen(false);
    setSelectedAsset(null);
    if (searchParams.get("editAssetId")) {
      const next = new URLSearchParams(searchParams);
      next.delete("editAssetId");
      next.delete("warrantyAction");
      next.delete("notifyId");
      setSearchParams(next, { replace: true });
    }
    if (wasUpdated) {
      refreshAssets();
    }
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || isFullListMode) return;
    setCurrentPage(nextPage);
  };

  const handleDownload = async () => {
    try {
      if (selectedRows.length === 0) {
        showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETS_PLEASESELECTASSETSTODOWNLOAD_612784DB', fallbackText: t('assets.pleaseSelectAssetsToDownload'), type: 'error' });
        return;
      }

      const selectedSet = new Set(selectedRows);
      const selectedData = data.filter((row) => selectedSet.has(row.asset_id));
      const dataToExport = sortData(selectedData);

      // Export to Excel
      const success = exportToExcel(
        dataToExport,
        columns,
        'Assets_List'
      );

      if (success) {
        // Log export action
        await recordActionByNameWithFetch('Download', { count: dataToExport.length, assetIds: selectedRows });
        
        showBackendTextToast({
          toast,
          tmdId: 'TMD_ASSETS_EXPORTED_SUCCESSFULLY_4259789A',
          fallbackText: t('assets.assetsExportedSuccessfully'),
          type: 'success',
        });
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      showBackendTextToast({
        toast,
        tmdId: 'TMD_FAILED_TO_EXPORT_ASSETS_BFEA8085',
        fallbackText: t('assets.failedToExportAssets'),
        type: 'error',
      });
    }
  };

  const sortData = (data) => {
    if (!sortConfig.sorts.length) return data;

    return [...data].sort((a, b) => {
      for (const sort of sortConfig.sorts) {
        const aValue = a[sort.column];
        const bValue = b[sort.column];

        if (aValue < bValue) return sort.direction === "asc" ? -1 : 1;
        if (aValue > bValue) return sort.direction === "asc" ? 1 : -1;
      }
      return 0;
    });
  };

  const assetTypeNameOptions = useMemo(
    () => (assetTypes || [])
      .map((at) => at.text)
      .filter(Boolean)
      .sort((a, b) => String(a).localeCompare(String(b))),
    [assetTypes],
  );

  const assetTypeIdOptions = useMemo(
    () => (assetTypes || [])
      .map((at) => at.asset_type_id)
      .filter(Boolean)
      .sort((a, b) => String(a).localeCompare(String(b))),
    [assetTypes],
  );

  const filters = columns.map((col) => ({
    label: col.label,
    name: col.name,
    visible: col.visible,
    options: col.name === 'current_status'
      ? [
          { label: t('assets.active'), value: "Active" },
          { label: t('assets.inactive'), value: "Inactive" },
          { label: t('assets.disposed'), value: "Disposed" },
        ]
      : col.name === 'text'
        ? assetTypeNameOptions
        : col.name === 'asset_type_id'
          ? assetTypeIdOptions
          : [],
    onChange: (value) => handleFilterChange(col.name, value),
  }));

  return (
    <div className="p-4">
      {columnAccessLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading column access...</p>
          </div>
        </div>
      ) : (
      <>
      {isRealEstateOrg && hasEditAccess && (
        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            disabled={downloadingProperties}
            onClick={() => handleDownloadProperties("pdf")}
            className="h-9 px-4 rounded text-sm font-medium bg-[#002F5F] text-white hover:bg-[#0E2F4B] disabled:opacity-60"
          >
            Download PDF
          </button>
          <button
            type="button"
            disabled={downloadingProperties}
            onClick={() => handleDownloadProperties("xlsx")}
            className="h-9 px-4 rounded text-sm font-medium border border-[#002F5F] text-[#002F5F] bg-white hover:bg-slate-50 disabled:opacity-60"
          >
            Download Excel
          </button>
        </div>
      )}
      <ContentBox
        filters={filters}
        dateFilterField="expiry_date"
        onFilterChange={handleFilterChange}
        onSort={handleSort}
        sortConfig={sortConfig}
        rowKey="asset_id"
        onHeaderClick={(filter) => {
          if (filter.name === 'group_name') {
            navigate('/group-asset');
          }
        }}
        onAdd={hasCreateAccess ? () => {
          navigate('/assets/add');
          recordActionByNameWithFetch('Create', {
            action: t('assets.addAssetFormOpened'),
          });
        } : undefined}
        onDeleteSelected={hasDeleteAccess ? handleDeleteSelected : undefined}
        onDownload={isRealEstateOrg ? undefined : handleDownload}
        data={data}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showAddButton={hasCreateAccess}
        showDeleteButton={hasDeleteAccess}
        isReadOnly={accessLevel === "D"}
      >
        {({ visibleColumns, showActions }) => {
          const filteredData = filterData(data, clientFilterValues, visibleColumns);
          const sortedData = sortData(filteredData);

          if (isLoading) {
            const visibleCols = visibleColumns.filter((col) => col.visible);
            const colSpan = visibleCols.length + (showActions ? 1 : 0);
            return (
              <>
                <tr>
                  <td colSpan={colSpan} className="text-center py-16">
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">{t('common.loading')}</p>
                    </div>
                  </td>
                </tr>
                {updateModalOpen && (
                  <UpdateAssetModal
                    isOpen={updateModalOpen}
                    onClose={handleUpdateModalClose}
                    assetData={selectedAsset}
                  />
                )}
              </>
            );
          }

          if (sortedData.length === 0) {
            const visibleCols = visibleColumns.filter((col) => col.visible);
            const colSpan = visibleCols.length + (showActions ? 1 : 0);
            return (
              <>
                <tr>
                  <td colSpan={colSpan} className="text-center py-16">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-xl font-semibold text-gray-800">
                        {t('common.noDataFound')}
                      </p>
                    </div>
                  </td>
                </tr>
                {updateModalOpen && (
                  <UpdateAssetModal
                    isOpen={updateModalOpen}
                    onClose={handleUpdateModalClose}
                    assetData={selectedAsset}
                  />
                )}
              </>
            );
          }

          const renderAssetCell = (col, row) => {
            if (col.name === "health_score") {
              const score = row.health_score;
              const band = String(row.health_band || '').toLowerCase();
              if (score == null || Number.isNaN(Number(score))) return '—';
              const tone =
                band === 'good'
                  ? 'bg-emerald-100 text-emerald-800'
                  : band === 'fair'
                    ? 'bg-amber-100 text-amber-900'
                    : band === 'poor'
                      ? 'bg-orange-100 text-orange-900'
                      : band === 'critical'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700';
              return (
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${tone}`}
                  title={`Health ${Number(score).toFixed(1)} (${band || 'n/a'})`}
                >
                  {Number(score).toFixed(0)}
                </span>
              );
            }
            if (col.name === "description") {
              const childAssets = data.filter((d) => d.parent_asset_id === row.asset_id);
              const nameDisplay = row.description || row.text || "";

              if (childAssets.length > 0) {
                return (
                  <ChildItemsDropdown
                    childItems={childAssets}
                    renderChildItem={(item) => item.description || item.text || item.asset_id}
                    getChildKey={(item) => item.asset_id}
                  >
                    {nameDisplay}
                  </ChildItemsDropdown>
                );
              }
            }
            // Handle group_name link
            if (col.name === "group_name" && row.group_name && row.group_id) {
              return (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/group-asset/edit/${row.group_id}`);
                  }}
                  className="text-blue-600 hover:text-blue-800 underline cursor-pointer font-semibold"
                >
                  {row.group_name}
                </a>
              );
            }
            return row[col.name];
          };

          return (
            <>
              <CustomTable
                columns={visibleColumns}
                visibleColumns={visibleColumns}
                data={sortedData}
                selectedRows={selectedRows}
                setSelectedRows={setSelectedRows}
                onEdit={hasEditAccess ? handleEdit : undefined}
                onDelete={hasDeleteAccess ? handleDelete : undefined}
                rowKey="asset_id"
                showCheckbox={hasEditAccess || hasDeleteAccess}
                showActions={true}
                isReadOnly={accessLevel === "D"}
                renderCell={renderAssetCell}
              />
              {updateModalOpen && (
                <UpdateAssetModal
                  isOpen={updateModalOpen}
                  onClose={handleUpdateModalClose}
                  assetData={selectedAsset}
                />
              )}
              
              {/* Delete confirmation modal removed - delete happens immediately */}
            </>
          );
        }}
      </ContentBox>
      {!isFullListMode && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
          <p className="text-sm text-gray-600">
            {t('common.showing')} {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, totalCount)} {t('common.of')} {totalCount}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1 || isLoading}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded disabled:opacity-50"
            >
              {t('common.previous')}
            </button>
            <span className="text-sm text-gray-700">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages || isLoading}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded disabled:opacity-50"
            >
              {t('common.next')}
            </button>
          </div>
        </div>
      )}
      </>
      )}

      <AssetGlanceModal
        isOpen={Boolean(glanceAssetId)}
        assetId={glanceAssetId}
        onClose={clearGlanceParam}
        onOpenFull={() => {
          const id = glanceAssetId;
          clearGlanceParam();
          if (!id) return;
          const matched = data.find((row) => row.asset_id === id);
          setSelectedAsset(matched || { asset_id: id });
          setUpdateModalOpen(true);
        }}
      />
    </div>
  );
};

export default Assets;
