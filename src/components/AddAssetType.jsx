import { showBackendTextToast } from '../utils/errorTranslation';
import React, { useState, useEffect } from "react";
import API from "../lib/axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useAuthStore } from "../store/useAuthStore";
import { useAcmContextStore } from "../store/useAcmContextStore";
import { isRealEstateOrgId } from "../utils/realEstateOrg";
import SearchableDropdown from './ui/SearchableDropdown';
import { generateUUID } from '../utils/uuid';
import useAuditLog from "../hooks/useAuditLog";
import { ASSET_TYPES_APP_ID } from "../constants/assetTypesAuditEvents";
import { useLanguage } from "../contexts/LanguageContext";
import { refreshAssetTypeCaches } from "../utils/refreshAssetTypeCaches";
import { isRealEstateOrg007Ui } from "../utils/tenantOrgFlags";

const AddAssetType = () => {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const authToken = useAuthStore((s) => s.token);
  const appliedOrgId = useAcmContextStore((s) => s.appliedOrgId);
  const hideRealEstateAssetTypeFields = isRealEstateOrgId(authUser, authToken, appliedOrgId);
  const [assetType, setAssetType] = useState("");
  const hideOrg007AssetTypeExtras = hideRealEstateAssetTypeFields || isRealEstateOrg007Ui();

  // Initialize audit logging
  const { recordActionByNameWithFetch } = useAuditLog(ASSET_TYPES_APP_ID);
  
  // Language context
  const { t } = useLanguage();
  const [assignmentType, setAssignmentType] = useState("user"); // "user" or "department"
  const [groupRequired, setGroupRequired] = useState(false);
  const [requireInspection, setRequireInspection] = useState(false);
  const [requireMaintenance, setRequireMaintenance] = useState(false);
  const [requireSpareParts, setRequireSpareParts] = useState(false);
  const [checklistFiles, setChecklistFiles] = useState([]); // files to upload when maintenance required
  const [checklistUploads, setChecklistUploads] = useState([]); // {id, type, docTypeName, file, previewUrl}
  const [isActive, setIsActive] = useState(true);
  const [parentChild, setParentChild] = useState("parent"); // Default to parent
  const [parentAssetTypes, setParentAssetTypes] = useState([]);
  const [selectedParentType, setSelectedParentType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  
  // New state variables for maintenance fields
  const [maintenanceTypes, setMaintenanceTypes] = useState([]);
  const [selectedMaintenanceType, setSelectedMaintenanceType] = useState("");
  const [maintenanceLeadType, setMaintenanceLeadType] = useState("");
  
  // New state variable for depreciation type
  const [depreciationType, setDepreciationType] = useState("ND");
  
  // Properties state variables
  const [properties, setProperties] = useState([]);
  const [selectedProperties, setSelectedProperties] = useState([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  
  // Document types from API
  const [documentTypes, setDocumentTypes] = useState([]);

  useEffect(() => {
    // Reset parent selection when parentChild changes
    setSelectedParentType("");
    
    // Fetch parent asset types if "child" is selected
    if (parentChild === "child") {
      fetchParentAssetTypes();
    }
  }, [parentChild]);

  // Fetch maintenance types when component mounts
  useEffect(() => {
    fetchMaintenanceTypes();
    fetchDocumentTypes();
    fetchProperties();
  }, []);

  const fetchParentAssetTypes = async () => {
    try {
      const res = await API.get('/asset-types/parents');
      setParentAssetTypes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching parent asset types:', err);
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETTYPES_FAILEDTOFETCHPARENTASSETTYPES_54ADC7EC', fallbackText: t('assetTypes.failedToFetchParentAssetTypes'), type: 'error' });
      setParentAssetTypes([]);
    }
  };

  const fetchMaintenanceTypes = async () => {
    try {
      const res = await API.get('/maint-types');
      setMaintenanceTypes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching maintenance types:', err);
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETTYPES_FAILEDTOFETCHMAINTENANCETYPES_70273AA1', fallbackText: t('assetTypes.failedToFetchMaintenanceTypes'), type: 'error' });
      setMaintenanceTypes([]);
    }
  };

  const fetchDocumentTypes = async () => {
    try {
      console.log('Fetching document types for asset types...');
      const res = await API.get('/doc-type-objects/object-type/asset type');
      console.log('Document types response:', res.data);

      if (res.data && res.data.success && Array.isArray(res.data.data)) {
        // Transform API data to dropdown format
        const docTypes = res.data.data.map(docType => ({
          id: docType.dto_id,  // Use dto_id instead of doc_type
          text: docType.doc_type_text,
          doc_type: docType.doc_type  // Keep doc_type for reference
        }));
        setDocumentTypes(docTypes);
        console.log('Document types loaded:', docTypes);
      } else {
        console.log('No document types found, using fallback');
        setDocumentTypes([]);
      }
    } catch (err) {
      console.error('Error fetching document types:', err);
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETTYPES_FAILEDTOLOADDOCUMENTTYPES_16E96DB7', fallbackText: t('assetTypes.failedToLoadDocumentTypes'), type: 'error' });
      setDocumentTypes([]);
    }
  };

  const fetchProperties = async () => {
    setIsLoadingProperties(true);
    try {
      console.log('Fetching properties from tblProps...');
      const res = await API.get('/properties');
      console.log('Properties response:', res.data);

      if (res.data && res.data.success && Array.isArray(res.data.data)) { 
        // Transform API data to dropdown format (dedupe duplicate labels)
        const seen = new Set();
        const props = [];
        for (const prop of res.data.data) {
          const text = String(prop.property || '').trim();
          const key = text.toLowerCase();
          if (!key || seen.has(key)) continue;
          if (hideRealEstateAssetTypeFields && key === 'total land area') continue;
          seen.add(key);
          props.push({
            id: prop.prop_id,
            text,
            value: prop.prop_id
          });
        }
        setProperties(props);
        console.log('Properties loaded:', props);
      } else {
        console.log('No properties found');
        setProperties([]);
      }
    } catch (err) {
      console.error('Error fetching properties:', err);
      showBackendTextToast({ toast, tmdId: 'TMD_I18N_ASSETTYPES_FAILEDTOLOADPROPERTIES_068941C6', fallbackText: t('assetTypes.failedToLoadProperties'), type: 'error' });
      setProperties([]);
    } finally {
      setIsLoadingProperties(false);
    }
  };

    // Helper functions for checklist uploads
  const addChecklistUpload = () => {
    setChecklistUploads(prev => ([...prev, { 
      id: generateUUID(), 
      type: '', 
      docTypeName: '', 
      file: null, 
      previewUrl: '' 
    }]));
  };

  const updateChecklistUpload = (id, patch) => {
    setChecklistUploads(prev => prev.map(u => u.id === id ? { ...u, ...patch } : u));
  };

  const removeChecklistUpload = (id) => {
    setChecklistUploads(prev => prev.filter(u => u.id !== id));
  };

  const onSelectChecklistFile = (id, file) => {
    const previewUrl = file ? URL.createObjectURL(file) : '';
    updateChecklistUpload(id, { file, previewUrl });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    
    // Validate form
    if (!assetType.trim()) {
      showBackendTextToast({
        toast,
        tmdId: 'TMD_ASSET_TYPE_NAME_REQUIRED_D9DE7807',
        fallbackText: t('assetTypes.assetTypeNameRequired'),
        type: 'error',
      });
      return;
    }

    // Validate parent selection for child asset types
    if (parentChild === "child" && !selectedParentType) {
      showBackendTextToast({
        toast,
        tmdId: 'TMD_PLEASE_SELECT_PARENT_ASSET_TYPE_8B4E9A91',
        fallbackText: t('assetTypes.pleaseSelectParentAssetType'),
        type: 'error',
      });
      return;
    }

    // Validate document uploads
    if (checklistUploads.length > 0) {
      for (const upload of checklistUploads) {
        if (!upload.type || !upload.file) {
          showBackendTextToast({
            toast,
            tmdId: 'TMD_PLEASE_SELECT_DOCUMENT_TYPE_9F0D10E7',
            fallbackText: t('assetTypes.pleaseSelectDocumentType'),
            type: 'error',
          });
          return;
        }
        
        // Check if the selected document type requires a custom name
        const selectedDocType = documentTypes.find(dt => dt.id === upload.type);
        if (selectedDocType && (selectedDocType.text.toLowerCase().includes('other') || selectedDocType.doc_type === 'OT') && !upload.docTypeName?.trim()) {
          showBackendTextToast({
            toast,
            tmdId: 'TMD_PLEASE_ENTER_CUSTOM_DOCUMENT_NAME_7667B432',
            fallbackText: t('assetTypes.pleaseEnterCustomName', { type: selectedDocType.text }),
            type: 'error',
          });
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {
      const formData = {
        text: assetType.trim(),
        assignment_type: assignmentType,
        int_status: isActive ? 1 : 0,
        group_required: groupRequired,
        inspection_required: hideOrg007AssetTypeExtras ? false : requireInspection,
        require_maintenance: hideOrg007AssetTypeExtras ? false : requireMaintenance,
        require_spare_parts: hideOrg007AssetTypeExtras
          ? false
          : (requireMaintenance ? requireSpareParts : false),
        is_child: hideOrg007AssetTypeExtras ? false : parentChild === "child",
        parent_asset_type_id: hideOrg007AssetTypeExtras
          ? null
          : (parentChild === "child" ? selectedParentType : null),
        maint_lead_type: maintenanceLeadType || null,
        depreciation_type: hideOrg007AssetTypeExtras ? 'ND' : depreciationType,
        properties: selectedProperties
      };

      console.log('🔍 Frontend sending form data:', formData);
      console.log('🔍 Selected properties:', selectedProperties);
      console.log('🔍 Properties type:', typeof selectedProperties);
      console.log('🔍 Properties length:', selectedProperties?.length);

      // Make API call
      const response = await API.post('/asset-types', formData);

      const createdName = assetType.trim();
      // Toast before audit so a slow audit write never blocks user feedback / navigation.
      showBackendTextToast({
        toast,
        tmdId: 'TMD_ASSET_TYPE_CREATED_SUCCESSFULLY_FD64A758',
        fallbackText: t('assetTypes.assetTypeCreatedSuccessfully', { name: createdName }),
        values: { name: createdName },
        type: 'success',
      });

      // Log create action after successful creation (non-blocking for UX)
      try {
        await recordActionByNameWithFetch('Create', {
          assetTypeId: response.data?.asset_type?.asset_type_id,
          assetTypeName: assetType.trim(),
          assignmentType: assignmentType,
          maintenanceSchedule: requireMaintenance,
          requireSpareParts: requireMaintenance ? requireSpareParts : false,
          inspectionRequired: requireInspection,
          groupRequired: groupRequired,
          status: isActive ? 'Active' : 'Inactive',
          parentAssetType: parentChild === "child" ? selectedParentType : null,
          action: 'Asset Type Created'
        });
      } catch (auditErr) {
        console.error('Asset type create audit log failed', auditErr);
      }

      // Upload checklist files if any are provided
      const newId = response.data?.asset_type?.asset_type_id;
      console.log('Asset type creation response:', response.data);
      console.log('Extracted asset type ID:', newId);
      console.log('Checklist uploads:', checklistUploads);
      
      if (newId && checklistUploads.length > 0) {
        for (const upload of checklistUploads) {
          if (upload.file) {
            const fd = new FormData();
            fd.append('file', upload.file);
            fd.append('asset_type_id', newId);
            fd.append('dto_id', upload.type);  // Send dto_id instead of doc_type
            if (upload.type && upload.docTypeName?.trim()) {
              fd.append('doc_type_name', upload.docTypeName);
            }
            try {
              console.log(`Uploading file: ${upload.file.name} for asset type: ${newId}`);
              const uploadResponse = await API.post('/asset-type-docs/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
              console.log('Upload successful:', uploadResponse.data);
            } catch (upErr) {
              console.error('Checklist upload failed', upErr);
              console.error('Upload error details:', upErr.response?.data);
                showBackendTextToast({
                  toast,
                  tmdId: 'TMD_FAILED_TO_UPLOAD_FILE_FOR_ASSET_TYPE_AFC322A8',
                  fallbackText: `${t('assetTypes.failedToUploadFile', { fileName: upload.file.name })}: ${upErr.response?.data?.message || upErr.message}`,
                  type: 'error',
                });
            }
          }
        }
      }
      await refreshAssetTypeCaches();
      navigate('/master-data/asset-types');
    } catch (error) {
      const responseData = error.response?.data;
      const errorMessage =
        responseData?.message ||
        responseData?.error ||
        t('assetTypes.failedToCreateAssetType');
      const errorDetails = responseData?.details || "";
      const errorHint = responseData?.hint || "";

      let fullError = errorMessage;
      if (errorDetails) fullError += `\n${errorDetails}`;
      if (errorHint) fullError += `\n\nHint: ${errorHint}`;

      showBackendTextToast({
        toast,
        tmdId: 'TMD_FAILED_TO_CREATE_ASSET_TYPE_477F730A',
        fallbackText: fullError,
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/master-data/asset-types');
  };

  // Helper for invalid field
  const isFieldInvalid = (val) => submitAttempted && !val.trim();

  return (
    <div className="max-w-6xl mx-auto bg-white rounded-xl shadow overflow-hidden flex flex-col h-[calc(100vh-140px)] min-h-[560px]">
      <div className="bg-[#0E2F4B] text-white py-4 px-6 rounded-t-xl border-b-4 border-[#FFC107] text-center">
        {/* <h1 className="text-2xl font-semibold">Add Asset Type</h1> */}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto p-6">
        {/* First Row: Asset Type, Assignment Type, Status, Depreciation Method */}
        <div className={`grid ${hideOrg007AssetTypeExtras ? 'grid-cols-3' : 'grid-cols-4'} gap-6 mb-6`}>
          {/* Asset Type Input */}
          <div>
            <label className="block text-sm font-medium mb-1">
              {t('assets.assetType')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={assetType}
              onChange={(e) => setAssetType(e.target.value)}
              className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${isFieldInvalid(assetType) ? 'border-red-500' : 'border-gray-300'}`}
              placeholder={t('assetTypes.enterAssetTypeName')}
            />
          </div>

          {/* Assignment Type Radio Buttons */}
          <div>
            <label className="block text-sm font-medium mb-1">{t('assetTypes.assignmentType')}</label>
            <div className="space-y-2 mt-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="user"
                  checked={assignmentType === "user"}
                  onChange={(e) => setAssignmentType(e.target.value)}
                  className="form-radio text-blue-500"
                />
                <span className="ml-2">{t('assetTypes.userWise')}</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="department"
                  checked={assignmentType === "department"}
                  onChange={(e) => setAssignmentType(e.target.value)}
                  className="form-radio text-blue-500"
                />
                <span className="ml-2">{t('assetTypes.departmentWise')}</span>
              </label>
            </div>
          </div>

          {/* Status Toggle */}
          <div>
            <label className="block text-sm font-medium mb-1">{t('assetTypes.status')}</label>
            <div className="flex items-center space-x-2 mt-2">
              <span className={`text-sm ${!isActive ? 'text-gray-900' : 'text-gray-500'}`}>{t('assetTypes.inactive')}</span>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isActive ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className={`text-sm ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>{t('assetTypes.active')}</span>
            </div>
          </div>

          {/* Depreciation Method Dropdown — hidden for Real Estate ORG007 */}
          {!hideOrg007AssetTypeExtras ? (
          <div>
            <label className="block text-sm font-medium mb-1">{t('common.depreciationMethod')}</label>
            <select
              value={depreciationType}
              onChange={(e) => setDepreciationType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ND">{t('assetTypes.noDepreciation')}</option>
              <option value="SL">{t('assetTypes.straightLine')}</option>
              <option value="RB">{t('assetTypes.reducingBalance')}</option>
              <option value="DD">{t('assetTypes.doubleDecline')}</option>
            </select>
          </div>
          ) : null}
        </div>

        {/* Properties Selection - Enhanced UI */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-3">{t('assetTypes.properties')}</label>
          {isLoadingProperties ? (
            <div className="text-sm text-gray-500">{t('assetTypes.loadingProperties')}</div>
          ) : properties.length === 0 ? (
            <div className="text-sm text-gray-500">
              {t('assetTypes.noPropertiesConfigured', {
                defaultValue: 'No properties configured yet. Add them under Settings → Configuration → Properties, then refresh this page.'
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selected Properties - Shown at top */}
              {selectedProperties.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-700">
                    {t('assetTypes.selectedProperties')} ({selectedProperties.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedProperties.map((propId) => {
                      const prop = properties.find(p => p.id === propId);
                      return (
                        <div
                          key={propId}
                          className="flex items-center gap-2 px-3 py-2 bg-blue-100 text-blue-800 rounded-lg border border-blue-200 cursor-pointer hover:bg-blue-200 transition-colors"
                          onClick={() => {
                            setSelectedProperties(prev => prev.filter(id => id !== propId));
                          }}
                        >
                          <span className="text-sm font-medium">{prop?.text}</span>
                          <button
                            type="button"
                            className="text-blue-600 hover:text-blue-800 ml-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProperties(prev => prev.filter(id => id !== propId));
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Available Properties */}
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-700">
                  {t('assetTypes.availableProperties')} ({properties.filter(prop => !selectedProperties.includes(prop.id)).length})
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                  {properties
                    .filter(prop => !selectedProperties.includes(prop.id))
                    .map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-md cursor-pointer hover:bg-blue-50 hover:border-blue-300 transition-colors"
                        onClick={() => {
                          setSelectedProperties(prev => [...prev, prop.id]);
                        }}
                      >
                        <span className="text-sm text-gray-700">{prop.text}</span>
                        <div className="w-5 h-5 border border-gray-300 rounded flex items-center justify-center">
                          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {!hideRealEstateAssetTypeFields && (
        <>
        {/* Second Row: Checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={groupRequired}
              onChange={(e) => setGroupRequired(e.target.checked)}
              className="form-checkbox text-blue-500 rounded"
            />
            <span>{t('assetTypes.groupRequired')}</span>
          </label>

          {!hideOrg007AssetTypeExtras ? (
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={requireMaintenance}
              onChange={(e) => {
                const checked = e.target.checked;
                setRequireMaintenance(checked);
                if (!checked) setRequireSpareParts(false);
              }}
              className="form-checkbox text-blue-500 rounded"
            />
            <span>{t('assetTypes.requireMaintenance')}</span>
          </label>
          ) : null}

          {!hideOrg007AssetTypeExtras ? (
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={requireInspection}
              onChange={(e) => setRequireInspection(e.target.checked)}
              className="form-checkbox text-blue-500 rounded"
            />
            <span>{t('assetTypes.requireInspection')}</span>
          </label>
          ) : null}

          {!hideOrg007AssetTypeExtras && requireMaintenance ? (
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={requireSpareParts}
                onChange={(e) => setRequireSpareParts(e.target.checked)}
                className="form-checkbox text-blue-500 rounded"
              />
              <span>{t('assetTypes.requireSpareParts')}</span>
            </label>
          ) : null}
        </div>
        {/* Parent/Child Selection — hidden for Real Estate ORG007 */}
        {!hideOrg007AssetTypeExtras ? (
        <div className="mt-6">
          <div className="flex gap-6">
            <div className="max-w-xs">
              <label className="block text-sm font-medium mb-1">{t('assetTypes.parentChild')}</label>
              <select
                value={parentChild}
                onChange={(e) => setParentChild(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="parent">{t('assetTypes.parent')}</option>
                <option value="child">{t('assetTypes.child')}</option>
              </select>
            </div>

            {/* Parent Asset Type Dropdown (shown only when Child is selected) */}
            {parentChild === "child" && (
              <div className="max-w-xs w-full">
                <label className="block text-sm font-medium mb-1">
                  {t('assetTypes.parentAssetType')} <span className="text-red-500">*</span>
                </label>
                <SearchableDropdown
                  options={parentAssetTypes.map(type => ({
                    id: type.asset_type_id,
                    text: type.text
                  }))}
                  value={selectedParentType}
                  onChange={setSelectedParentType}
                  placeholder={t('assetTypes.selectParentAssetType')}
                  searchPlaceholder={t('assetTypes.searchParentTypes')}
                  className={isFieldInvalid(selectedParentType) ? 'border-red-500' : ''}
                  displayKey="text"
                  valueKey="id"
                />
              </div>
            )}
          </div>
        </div>
        ) : null}
        </>
        )}

        </div>
        {/* Action Buttons */}
        <div className="shrink-0 border-t border-gray-200 bg-white">
        <div className="px-4 py-3 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-[#0E2F4B] text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={isSubmitting}
          >
            {isSubmitting ? t('assetTypes.saving') : t('common.save')}
          </button>
        </div>
        </div>
      </form>
    </div>
  );
};

export default AddAssetType;
