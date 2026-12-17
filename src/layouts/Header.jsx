import { useAuthStore } from "../store/useAuthStore";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useAuditLog } from "../hooks/useAuditLog";
import { AUTH_APP_IDS } from "../constants/authAuditEvents";
import { useLanguage } from "../contexts/LanguageContext";
import RouteDataLoading from "../components/loading/RouteDataLoading";
import AcmContextSelector from "../components/AcmContextSelector";
import { useAcmContextStore } from "../store/useAcmContextStore";
import { isRealEstateOrgId } from "../utils/realEstateOrg";
import {
  getAdminSettingsBreadcrumbLabel,
  shouldShowAdminSettingsBreadcrumb,
} from "../utils/adminSettingsBreadcrumb";

export default function Header() {
  const { user, logout, roles } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef(null);
  const { t } = useLanguage();
  
  // Audit logging for logout
  const { recordActionByNameWithFetch } = useAuditLog(AUTH_APP_IDS.LOGOUT);

  // Map paths to page titles and subtitles using translations
  const pathTitleMap = {
    "/maintenance-list": { title: t('maintenance.maintenanceList'), subtitle: "" },
    "/maintenance-list/create": { title: t('maintenanceSupervisor.createManualMaintenance'), subtitle: "" },
    "/spare-part-management": { title: t('navigation.sparePartConsumptionReport'), subtitle: "" },
    "/spare-part-list": { title: t('sparePartList.title'), subtitle: "" },
    "/spare-part-issue": { title: t('sparePartIssue.title'), subtitle: "" },
    "/spare-part-approval": { title: t('sparePartApproval.title'), subtitle: "" },
    "/inspection-view": { title: t('inspectionView.title'), subtitle: "" },
    "/inspection-view/create": { title: t('inspectionView.createManualInspection'), subtitle: "" },
    "/assets": { title: t('navigation.assets'), subtitle: "" },
    "/assign-department-assets": {
      title: t('departments.assignment'),
      subtitle: "",
    },
    "/assign-employee-assets": { title: t('navigation.employeeAssignment'), subtitle: "" },
    "/workorder-management": { title: t('maintenance.workOrder') + " Management", subtitle: "" },
    "/maintenance-approval": { title: t('maintenance.approval'), subtitle: "" },
    "/report-breakdown": { title: t('navigation.reportBreakdown'), subtitle: "" },
    "/employee-report-breakdown": { title: t('navigation.employeeReportBreakdown'), subtitle: "" },
    "/dashboard": { title: t('navigation.dashboard'), subtitle: "" },
    "/notifications": { title: t('allNotifications.title'), subtitle: "" },
    "/technician-certificates": { title: t('technicianCertificates.title'), subtitle: "" },
    "/tech-cert-approvals": { title: t('technicianCertificates.approvalsTitle'), subtitle: "" },
    "/assets/add": { title: t('assets.addAsset'), subtitle: "" },
    "/master-data/asset-types/add": { title: t('assetTypes.addAssetType'), subtitle: "" },
    "/master-data/branches/add": { title: t('branches.addBranch'), subtitle: "" },
    "/master-data/branch-dept-mapping": {
      title: t('branchDeptMapping.title', { defaultValue: 'Branch – Department Mapping' }),
      subtitle: "",
    },
    "/master-data/audit-type-mapping": {
      title: "Audit Type – Asset Type Mapping",
      subtitle: "",
    },
    "/utilities/master": {
      title: "Utility Master",
      subtitle: "",
    },
    "/utilities/asset-type-mapping": {
      title: "Utility – Asset Type Mapping",
      subtitle: "",
    },
    "/utilities/consumption": {
      title: "Record Utility Consumption",
      subtitle: "",
    },
    "/reports/utility-consumption": {
      title: "Utility Consumption Report",
      subtitle: "",
    },
    "/inventory/category": {
      title: "Category",
      subtitle: "Inventory",
    },
    "/inventory/sub-category": {
      title: "Sub Category",
      subtitle: "Inventory",
    },
    "/inventory/category/add": {
      title: "Add Category",
      subtitle: "Inventory",
    },
    "/inventory/category/edit": {
      title: "Edit Category",
      subtitle: "Inventory",
    },
    "/inventory/item-brand": {
      title: "Item Brand",
      subtitle: "Inventory",
    },
    "/inventory/items-master": {
      title: "Items Master",
      subtitle: "Inventory",
    },
    "/inventory/items-master/add": {
      title: "Add Item",
      subtitle: "Inventory",
    },
    "/inventory/items-master/edit": {
      title: "Edit Item",
      subtitle: "Inventory",
    },
    "/inventory/attributes": {
      title: "Attributes",
      subtitle: "Inventory",
    },
    "/inventory/item-attributes": {
      title: "Item Attributes",
      subtitle: "Inventory",
    },
    "/inventory/item-cat-map": {
      title: "Item Category Map",
      subtitle: "Inventory",
    },
    "/inventory/manufacturers": {
      title: "Manufacturers",
      subtitle: "Inventory",
    },
    "/inventory/item-models": {
      title: "Item Models",
      subtitle: "Inventory",
    },
    "/inventory/suppliers": {
      title: "Suppliers",
      subtitle: "Inventory",
    },
    "/master-data/vendors/add": { title: t('vendors.addVendor'), subtitle: "" },
    "/master-data/prod-serv": { title: t('masterDataTitles.prodServ'), subtitle: "" },
    "/master-data/spare-parts": { title: t('navigation.sparePartLot'), subtitle: "" },
    "/master-data/spare-parts/add": { title: t('navigation.sparePartLot'), subtitle: "" },
    "/master-data/spare-parts/edit": { title: t('navigation.sparePartLot'), subtitle: "" },
    "/master-data/spare-parts-configuration": { title: t('navigation.sparePartsConfiguration'), subtitle: "" },
    "/master-data/spare-parts-configuration/categories/add": { title: "Add Spare Part Category", subtitle: "" },
    "/master-data/spare-parts-configuration/categories/edit": { title: "Edit Spare Part Category", subtitle: "" },
    "/master-data/spare-parts-configuration/mappings/add": { title: "Asset Type Mapping", subtitle: "Map categories to an asset type" },
    "/master-data/spare-parts-configuration/mappings/edit": { title: "Edit Asset Type Mapping", subtitle: "Update categories for an asset type" },
    "/master-data/spare-part": { title: t('navigation.sparePartMaster'), subtitle: "" },
    "/master-data/spare-part/add": { title: t('navigation.sparePartMaster'), subtitle: "" },
    "/master-data/spare-part/edit": { title: t('navigation.sparePartMaster'), subtitle: "" },
    "/master-data/inspection-checklists": { title: t('masterDataTitles.inspectionChecklists'), subtitle: "" },
    "/master-data/inspection-frequency": { title: t('masterDataTitles.inspectionFrequency'), subtitle: "" },
    "/master-data/departments-asset": { title: t('departments.departmentAssetMappings'), subtitle: "" },
    "/master-data/uploads": { title: t('bulkUpload.title'), subtitle: "" },
    "/master-data/asset-type-checklist-mapping/create": { title: "", subtitle: "" },
    "/master-data/asset-type-checklist-mapping": { title: t('navigation.assetTypeChecklistMapping'), subtitle: "" },
    "/group-asset": { title: t('navigation.groupAsset'), subtitle: "" },
    "/group-asset/create": {
      title: t('navigation.groupAsset'),
      subtitle: t('groupAsset.create'),
    },
    "/group-asset/edit": {
      title: t('navigation.groupAsset'),
      subtitle: t('groupAsset.edit'),
    },
    "/group-asset/view": {
      title: t('navigation.groupAsset'),
      subtitle: t('groupAsset.view'),
    },
    "/scrap-sales": {
      title: t('scrapSales.title'),
      subtitle: t('scrapSales.subtitle'),
    },
    "/scrap-sales/create": {
      title: t('scrapSales.createScrapSale'),
      subtitle: "",
    },
    "/scrap-assets": {
      title: t('scrapAssets.title'),
      subtitle: "",
    },

    "/scrap-assets/nearing-expiry": {
      title: t('scrapAssets.nearingExpiry'),
      subtitle: t('scrapAssets.nearingExpirySubtitle'),
    },
    "/scrap-assets/expired": {
      title: t('scrapAssets.expired'),
      subtitle: t('scrapAssets.expiredSubtitle'),
    },
    "/scrap-assets/categories": {
      title: t('scrapAssets.categories'),
      subtitle: t('scrapAssets.categoriesSubtitle'),
    },
    "/scrap-assets/by-category": {
      title: t('scrapAssets.byCategory'),
      subtitle: t('scrapAssets.byCategorySubtitle'),
    },
    "/scrap-assets/by-category/:category": {
      title: t('scrapAssets.categoryAssets'),
      subtitle: t('scrapAssets.categoryAssetsSubtitle'),
    },
    "/scrap-assets/create": {
      title: t('scrapAssets.create'),
      subtitle: t('scrapAssets.createSubtitle'),
    },
    "/audit-logs-view": {
      title: t('auditLogs.title'),
      subtitle: t('auditLogs.subtitle'),
    },
    "/audit-logs-view/config": {
      title: t('auditLogs.config'),
      subtitle: t('auditLogs.configSubtitle'),
    },
    "/certifications": { title: t('navigation.certifications'), subtitle: "" },
    "/adminsettings/configuration/certifications": {
      title: t('navigation.certifications'),
      subtitle: "",
    },
    "/adminsettings/configuration/inspection-frequency": {
      title: t('masterDataTitles.inspectionFrequency'),
      subtitle: "",
    },
    "/adminsettings/configuration/inspection-checklists": {
      title: t('masterDataTitles.inspectionChecklists'),
      subtitle: "",
    },
    "/adminsettings/configuration/asset-type-checklist-mapping": {
      title: t('navigation.assetTypeChecklistMapping'),
      subtitle: "",
    },
    "/vendor-renewal-approval": { title: t('vendorRenewalApproval.title'), subtitle: "" },
    "/master-data/roles": {
      title: t('masterDataTitles.roleManagement'),
    },
    "/adminsettings/configuration": {
      title: t("columnAccessConfig.breadcrumbConfigurationHub"),
      subtitle: "",
    },
    "/adminsettings/configuration/properties": {
      title: t('masterDataTitles.properties'),
    },
    "/adminsettings/configuration/breakdown-reason-codes": {
      title: t('masterDataTitles.breakdownReasonCodes'),
    },
    "/reports/asset-lifecycle-report": {
      title: t('navigation.assetLifecycleReport'),
      subtitle: "",
    },
    "/reports/asset-report": {
      title: "Asset Register",
      subtitle: "",
    },
    "/reports/maintenance-history": {
      title: t('navigation.maintenanceHistory'),
      subtitle: "",
    },
    "/reports/asset-valuation": {
      title: t('navigation.assetValuation'),
      subtitle: "",
    },
    "/reports/asset-workflow-history": {
      title: t('navigation.assetWorkflowHistory'),
      subtitle: "",
    },
    "/reports/breakdown-history": {
      title: t('navigation.breakdownHistory'),
      subtitle: "",
    },
    "/reports/breakdown-reopen-details": {
      title: t('reports.breakdownReopenDetails.title'),
      subtitle: "",
    },
    "/reports/purchase-requirement": {
      title: "Stock & Purchase",
      subtitle: "",
    },
    "/reports/usage-based-asset": {
      title: t('navigation.usageBasedAssetReport'),
      subtitle: "",
    },
    "/reports/sla-report": {
      title: t('navigation.slaReport'),
      subtitle: "",
    },
    "/reports/qa-audit-report": {
      title: t('navigation.qaAuditReport'),
      subtitle: "",
    },
    "/reports/audit-reports": {
      title: "Audit Reports",
      subtitle: "",
    },
    "/reports/consolidated-asset-register": {
      title: "Asset Register",
      subtitle: "",
    },
    "/reports/sla-vendor-performance": {
      title: "SLA & Vendor Performance",
      subtitle: "",
    },
    "/reports/consumables": {
      title: "Consumables Report",
      subtitle: "",
    },
    "/reports/spare-parts-report": {
      title: t("navigation.sparePartsReport") || "Spare Parts Report",
      subtitle: "",
    },
    "/reports/maintenance-status": {
      title: t("navigation.maintenanceStatusReport"),
      subtitle: "",
    },
    "/reports/upcoming-maintenance-schedule": {
      title: t("navigation.upcomingMaintenanceScheduleReport"),
      subtitle: "",
    },
    "/reports/workforce": {
      title: "Engineering Team Productivity Report",
      subtitle: "",
    },
    "/reports/reopened-breakdowns": {
      title: t("reports.reopenedBreakdowns.title"),
      subtitle: "",
    },
    "/adminsettings/configuration/data-config": {
      title: t("columnAccessConfig.pageTitle"),
      subtitle: "",
    },
    "/adminsettings/configuration/maintenance-config": {
      title: t("columnAccessConfig.breadcrumbMaintenanceConfig"),
      subtitle: "",
    },
    "/adminsettings/configuration/inspection-workflow": {
      title: t("columnAccessConfig.breadcrumbInspectionWorkflow"),
      subtitle: "",
    },
    "/adminsettings/configuration/bulk-serial-number-print": {
      title: t("columnAccessConfig.breadcrumbBulkSerialPrint"),
      subtitle: "",
    },
    "/adminsettings/configuration/one-time-cron": {
      title: t("oneTimeCron.pageTitle"),
      subtitle: "",
    },
    "/adminsettings/configuration/job-roles": {
      title: t("columnAccessConfig.breadcrumbJobRoles"),
      subtitle: "",
    },

    // Add more routes as needed
  };

  const adminFrom = location.state?.adminFrom;
  const showAdminBreadcrumb = shouldShowAdminSettingsBreadcrumb(location, adminFrom);

  const reopenedHistoryMatch = location.pathname.match(
    /^\/reports\/reopened-breakdowns\/([^/]+)\/history$/,
  );
  const breakdownDetailMatch = location.pathname.match(
    /^\/reports\/breakdown-history\/([^/]+)$/,
  );

  const isLandAvailabilityReport =
    location.pathname.startsWith("/reports/consolidated-asset-register") &&
    isRealEstateOrgId(user, useAuthStore.getState().token, useAcmContextStore.getState().appliedOrgId);

  const pageInfo =
    isLandAvailabilityReport
      ? { title: "Land Availability Report", subtitle: "" }
      : showAdminBreadcrumb || reopenedHistoryMatch
      ? { title: "", subtitle: "" }
      : breakdownDetailMatch
        ? { title: t("reports.breakdownDetail.title"), subtitle: "" }
        : Object.entries(pathTitleMap)
          .sort((a, b) => b[0].length - a[0].length)
          .find(([path]) => location.pathname.startsWith(path))?.[1] || {
            title: "",
            subtitle: "",
          };

  const adminFromLabel = showAdminBreadcrumb
    ? getAdminSettingsBreadcrumbLabel(adminFrom.pathname, t) ||
      adminFrom.pathname.split("/").filter(Boolean).pop() ||
      t("columnAccessConfig.breadcrumbPreviousPage")
    : "";
  const adminFromTo = showAdminBreadcrumb
    ? `${adminFrom.pathname}${adminFrom.search || ""}`
    : "";
  const adminCurrentLabel = showAdminBreadcrumb
    ? getAdminSettingsBreadcrumbLabel(location.pathname, t) ||
      location.pathname.split("/").filter(Boolean).pop() ||
      t("columnAccessConfig.breadcrumbPreviousPage")
    : "";

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setOpen(false);
      // Log audit event for logout
      const audit = recordActionByNameWithFetch("Logging Out", {
        action: "User Logged Out Successfully",
        userId: user?.user_id,
        userEmail: user?.email,
        org_id: user?.org_id,
      }).catch(() => {});

      // Don't block logout UX on audit logging.
      await Promise.race([audit, new Promise((r) => setTimeout(r, 300))]);
    } finally {
      try {
        useAcmContextStore.getState().reset();
      } catch (_) {
        /* ignore */
      }
      logout();
      navigate("/");
      setLoggingOut(false);
    }
  };

  const fullName = user?.full_name || "User Name";
  const email = user?.email || "user@example.com";
  
  // Get role information from tblUserJobRoles
  const userRoles = roles || [];
  const roleNames = userRoles.map(role => role.job_role_name).join(", ");
  const jobRole = roleNames || user?.job_role_id || "Role";
  
  const profileImage = user?.profile_img;
  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  // Close dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      {loggingOut && (
        <RouteDataLoading
          variant="fullscreen"
          message={t("auth.loggingOut") || "Logging out…"}
        />
      )}
      <header className="flex items-center justify-between gap-4 bg-white px-6 py-3 shadow-sm relative">
      {/* Breadcrumb or page title (left) — profile menu stays on the right */}
      {showAdminBreadcrumb ? (
        <nav
          className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-[#0E2F4B] sm:text-sm"
          aria-label="Breadcrumb"
        >
          <Link
            to={adminFromTo}
            {...(location.state?.parentAdminFrom
              ? {
                  state: {
                    adminFrom: location.state.parentAdminFrom,
                    parentAdminFrom: location.state.grandparentAdminFrom,
                  },
                }
              : {})}
            className="shrink-0 text-[#0E2F4B]/80 hover:text-[#0E2F4B] hover:underline"
          >
            {adminFromLabel}
          </Link>
          <span className="font-normal text-[#0E2F4B]/40" aria-hidden>
            /
          </span>
          <span className="min-w-0 truncate text-[#0E2F4B]">
            {adminCurrentLabel}
          </span>
        </nav>
      ) : reopenedHistoryMatch ? (
        <nav
          className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs sm:text-sm font-semibold text-[#0E2F4B] min-w-0"
          aria-label="Breadcrumb"
        >
          <Link
            to="/reports/reopened-breakdowns"
            className="hover:underline text-[#0E2F4B]/80 hover:text-[#0E2F4B] shrink-0"
          >
            {t("reports.reopenedBreakdowns.title")}
          </Link>
          <span className="text-[#0E2F4B]/40 font-normal" aria-hidden>
            /
          </span>
          <span className="truncate min-w-0">
            {t("reports.reopenedBreakdownsHistory.title")}
          </span>
        </nav>
      ) : (
        <div className="flex flex-col min-w-0 flex-1">
          {pageInfo.title && (
            <div className="text-base sm:text-lg font-bold text-[#0E2F4B] truncate">
              {pageInfo.title}
            </div>
          )}
          {pageInfo.subtitle && (
            <div className="text-xs text-gray-600">{pageInfo.subtitle}</div>
          )}
        </div>
      )}
      
      <div className="flex items-center shrink-0 ml-auto">
        <AcmContextSelector />

        {/* User Menu */}
        <div className="relative shrink-0" ref={dropdownRef}>
        {/* Avatar Button */}
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold bg-cyan-600 hover:ring-2 hover:ring-gray-400 transition"
        >
          {profileImage ? (
            <img
              src={profileImage}
              alt="Profile"
              className="h-8 w-8 rounded-full object-cover border border-gray-300"
            />
          ) : (
            initials
          )}
        </button>

        {/* Dropdown */}
        {open && (
          <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white rounded shadow-lg z-50 text-sm border border-gray-100">
            <div className="flex items-start gap-3 p-4 border-b">
              <div className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-white font-semibold bg-cyan-600">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#0E2F4B] break-words leading-snug">
                  {fullName}
                </p>
                <p className="text-xs text-gray-500 capitalize break-words mt-0.5 leading-snug">
                  {jobRole.replace(/_/g, " ")}
                </p>
                <p className="text-xs text-gray-400 break-all mt-0.5 leading-snug">
                  {email}
                </p>
                {userRoles.length > 1 && (
                  <p className="text-xs text-blue-600 mt-1">
                    {userRoles.length} roles assigned
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-100 text-gray-700"
            >
              <LogOut size={16} /> {t('auth.logout')}
            </button>
          </div>
        )}
        </div>
      </div>
      </header>
    </>
  );
}
