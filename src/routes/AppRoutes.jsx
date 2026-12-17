import { BrowserRouter, Routes, Route, Outlet, Navigate } from "react-router-dom";
import Login from "../pages/auth/Login";
import SsoComplete from "../pages/auth/SsoComplete";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../layouts/MainLayout";
import ForgotPassword from "../pages/auth/ForgetPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import DeleteAccount from "../pages/auth/DeleteAccount";
import ChangePassword from "../pages/auth/ChangePassword";
import RequestPasswordChange from "../pages/auth/RequestPasswordChange";
import SetupWizard from "../pages/setup/SetupWizard";
import TenantSetup from "../pages/tenant/TenantSetup";
import RequestAccess from "../pages/auth/RequestAccess";
import OpsAccessRequests from "../pages/ops/OpsAccessRequests";
import Assets from "../pages/Assets";
import PropertyShareView from "../pages/PropertyShareView";
import UserRoles from "../pages/masterData/UserRoles";
import JobRoles from "../pages/masterData/JobRoles";
import CreateJobRoleNavigation from "../components/jobRoles/CreateJobRoleNavigation";
import AssignRoles from "../components/AssignRoles";
import CreateUser from "../pages/masterData/CreateUser";
import Departments from "../pages/masterData/Departments";
import Branches from "../pages/masterData/Branches";
import BranchDeptMapping from "../pages/masterData/BranchDeptMapping";
import AuditTypeAssetTypeMapping from "../pages/masterData/AuditTypeAssetTypeMapping";
import UtilityMaster from "../pages/utility/UtilityMaster";
import UtilityAssetTypeMapping from "../pages/utility/UtilityAssetTypeMapping";
import UtilityConsumption from "../pages/utility/UtilityConsumption";
import UtilityConsumptionReport from "../pages/utility/UtilityConsumptionReport";
import ConsumablesMaster from "../pages/consumables/ConsumablesMaster";
import ConsumablesInventory from "../pages/consumables/ConsumablesInventory";
import ConsumablesUsage from "../pages/consumables/ConsumablesUsage";
import InventoryCategory from "../pages/inventory/InventoryCategory";
import InventorySubCategory from "../pages/inventory/InventorySubCategory";
import AddInventoryCategory from "../pages/inventory/AddInventoryCategory";
import AddBranch from "../components/AddBranch";
import DepartmentsAdmin from "../pages/masterData/DepartmentsAdmin";
import DepartmentsAsset from "../pages/masterData/DepartmentsAsset";
import Organization from "../pages/masterData/Organization";
import Vendors from "../pages/masterData/Vendors";
import AddEntityForm from "../components/AddEntityForm";
import ProdServ from "../pages/masterData/ProdServ";
import SpareParts from "../pages/masterData/SpareParts";
import SparePartMaster from "../pages/masterData/SparePartMaster";
import SparePartMasterList from "../pages/masterData/SparePartMasterList";
import SparePartLotList from "../pages/masterData/SparePartLotList";
import SparePartsConfiguration from "../pages/masterData/SparePartsConfiguration";
import AddSparePartCategory from "../components/spareParts/AddSparePartCategory";
import AddSparePartAssetTypeMapping from "../components/spareParts/AddSparePartAssetTypeMapping";
import Properties from "../pages/masterData/Properties";
import BreakdownReasonCodes from "../pages/masterData/BreakdownReasonCodes";
import ItemBrand from "../pages/masterData/ItemBrand";
import ItemsMasterList from "../pages/masterData/ItemsMasterList";
import ItemsMasterForm from "../pages/masterData/ItemsMasterForm";
import Attributes from "../pages/inventory/Attributes";
import ItemAttributes from "../pages/inventory/ItemAttributes";
import ItemCatMap from "../pages/inventory/ItemCatMap";
import ItemManufacturers from "../pages/inventory/ItemManufacturers";
import ItemModels from "../pages/inventory/ItemModels";
import Suppliers from "../pages/inventory/Suppliers";
import AddAssetForm from "../components/assets/AddAssetForm";
import AddAssetType from "../components/AddAssetType";
import AssetType from "../pages/AssetType";
import DepartmentWiseAssetAssignment from "../pages/DepartmentWiseAssetAssignment";
import EmployeeWiseAssetAssignment from "../pages/EmployeeWiseAssetAssignment";
import AssetSelection from "../components/assetAssignment/AssetSelection";
import AssetsDetail from "../components/assetAssignment/AssetsDetail";
import MaintenanceApproval from "../pages/MaintenanceApproval";
import VendorRenewalApproval from "../pages/VendorRenewalApproval";
import NotificationsPanel from "../components/dashboardModules/NotificationsPanel";
import AllNotifications from "../components/AllNotifications";
import MaintenanceApprovalDetail from "../components/MaintenanceApprovalDetail";
import InspectionApproval from "../pages/InspectionApproval";
import InspectionApprovalDetail from "../components/InspectionApprovalDetail";
import ScrapMaintenanceApproval from "../pages/ScrapMaintenanceApproval";
import ScrapMaintenanceApprovalDetail from "../components/ScrapMaintenanceApprovalDetail";
import MaintenanceSupervisor from "../pages/MaintenanceSupervisor";
import SparePartList from "../pages/SparePartList";
import SparePartManagement from "../pages/SparePartManagement";
import SparePartIssue from "../pages/SparePartIssue";
import SparePartApproval from "../pages/SparePartApproval";
import SparePartListDetail from "../components/SparePartListDetail";
import SparePartApprovalDetail from "../components/SparePartApprovalDetail";
import CreateManualMaintenance from "../pages/CreateManualMaintenance";
import CronJobManagement from "../pages/CronJobManagement";
import MaintSupervisorApproval from "../components/MaintSupervisorApproval";
import ReportsBreakdown from "../pages/ReportsBreakdown";
import ReportsBreakdown2 from "../pages/ReportsBreakdown2";
import BreakdownSelection from "../components/reportbreakdown/BreakdownSelection";
import BreakdownSelection2 from "../components/reportbreakdown/BreakdownSelection2";
import BreakdownDetails from "../components/reportbreakdown/BreakdownDetails";
import BreakdownDetails2 from "../components/reportbreakdown/BreakdownDetails2";
import EditBreakdownReport from "../components/reportbreakdown/EditBreakdownReport";
import AdminSettingsView from "../pages/AdminSettingsView";
import CreateMaintenanceFrequency from "../components/CreateMaintenanceFrequency";
import MaintenanceScheduleView from "../pages/MaintenanceScheduleView";
import AuditLogsView from "../pages/AuditLogsView";
import AuditLogConfig from "../components/AuditLogConfig";
import AuditLogConfigPage from "../pages/AuditLogConfigPage";
import InspectionView from "../pages/InspectionView";
import CreateManualInspection from "../pages/CreateManualInspection";
import InspectionExecutionDetail from "../pages/InspectionExecutionDetail";
import GroupAsset from "../pages/GroupAsset";
import CreateGroupAsset from "../components/groupAsset/CreateGroupAsset";
import EditGroupAsset from "../components/groupAsset/EditGroupAsset";
import ViewGroupAsset from "../components/groupAsset/ViewGroupAsset";
import ScrapSales from "../pages/ScrapSales";
import CreateScrapSales from "../components/scrapSales/CreateScrapSales";
import EditScrapSales from "../components/scrapSales/EditScrapSales";
import ViewScrapSales from "../components/scrapSales/ViewScrapSales";
import ScrapAssets from "../pages/ScrapAssets";

import NearingExpiry from "../components/scrapAssets/NearingExpiry";
import ExpiredAssets from "../components/scrapAssets/ExpiredAssets";
import ExpiringByCategory from "../components/scrapAssets/ExpiringByCategory";
import CategoryAssets from "../components/scrapAssets/CategoryAssets";
import CategoriesOverview from "../components/scrapAssets/CategoriesOverview";
import CreateScrapAsset from "../components/scrapAssets/CreateScrapAsset";
import ScrapGroupedAssets from "../pages/ScrapGroupedAssets";
import WorkorderManagement from "../pages/WorkorderManagement";
import WorkOrderDetail from "../pages/WorkOrderDetail";
import AssetReport from "../pages/reports/AssetReport";
import AssetLifecycleReport from "../pages/reports/AssetLifecycleReport";
import SparePartsReport from "../pages/reports/SparePartsReport";
import MaintenanceHistory from "../pages/reports/MaintenanceHistory";
import AssetValuation from "../pages/reports/AssetValuation";
import AssetWorkflowHistory from "../pages/reports/AssetWorkflowHistory";
import BreakdownHistory from "../pages/reports/BreakdownHistory";
import BreakdownDetail from "../pages/reports/BreakdownDetail";
import BreakdownReopenDetails from "../pages/reports/BreakdownReopenDetails";
import ReopenedBreakdowns from "../pages/reports/ReopenedBreakdowns";
import ReopenedBreakdownsHistory from "../pages/reports/ReopenedBreakdownsHistory";
import UsageBasedAssetReport from "../pages/reports/UsageBasedAssetReport";
import ReportBuilder from "../components/reportModels/ReportBuilder";
import SerialNumberPrint from "../pages/reports/SerialNumberPrint";
import BulkSerialNumberPrint from "../pages/reports/BulkSerialNumberPrint";
import BulkUpload from "../pages/masterData/BulkUpload";
import SLAReport from "../pages/reports/SLAReport";
import QAAuditReport from "../pages/reports/QAAuditReport";
import AuditReports from "../pages/reports/AuditReports";
import ConsolidatedAssetRegister from "../pages/reports/ConsolidatedAssetRegister";
import SlaVendorPerformance from "../pages/reports/SlaVendorPerformance";
import ConsumablesReport from "../pages/reports/ConsumablesReport";
import MaintenanceStatusReport from "../pages/reports/MaintenanceStatusReport";
import UpcomingMaintenanceScheduleReport from "../pages/reports/UpcomingMaintenanceScheduleReport";
import OutOfStockReport from "../pages/reports/OutOfStockReport";
import PurchaseRequirementReport from "../pages/reports/PurchaseRequirementReport";
import WorkforceReport from "../pages/reports/WorkforceReport";
import ProductionAvailabilityReport from "../pages/reports/ProductionAvailabilityReport";
import ProductionDashboardGate from "../pages/production/ProductionDashboardGate";
import ProductionLines from "../pages/production/ProductionLines";
import MachineAvailability from "../pages/production/MachineAvailability";
import ProductionDataEntry from "../pages/production/ProductionDataEntry";
import AdminSettingsRedirect from "./AdminSettingsRedirect";
import AdminSettingsLayout from "../layouts/AdminSettingsLayout";
import ColumnAccessConfig from "../pages/adminSettings/ColumnAccessConfig";
import OneTimeCron from "../pages/adminSettings/OneTimeCron";
import MaintenanceConfiguration from "../pages/adminSettings/MaintenanceConfiguration";
import InspectionWorkflow from "../pages/adminSettings/InspectionWorkflow";
import Certifications from "../pages/adminSettings/Certifications";
import InspectionChecklists from "../pages/adminSettings/InspectionChecklists";
import JobMonitor from "../pages/adminSettings/JobMonitor";
import OpcConfiguration from "../pages/adminSettings/OpcConfiguration";
import TextMessages from "../pages/adminSettings/TextMessages";
import AssetTypeChecklistMapping from "../pages/masterData/AssetTypeChecklistMapping";
import CreateAssetTypeChecklistMapping from "../pages/masterData/CreateAssetTypeChecklistMapping";
import InspectionFrequency from "../pages/masterData/InspectionFrequency";
import CreateInspectionFrequency from "../components/CreateInspectionFrequency";
import TechnicianCertificates from "../pages/TechnicianCertificates";
import TechCertApprovals from "../pages/TechCertApprovals";
import CostCenterTransfer from "../pages/CostCenterTransfer";
import DatabaseConnectionSwitcher from "../pages/internal/DatabaseConnectionSwitcher";
import NotAuthorized from "../pages/NotAuthorized";

// import MaintenanceApprovalDetail from "../pages/MaintenanceApproval";

export default function AppRoutes() {
  return (
    // Disable startTransition on navigations so the visible screen tracks the URL
    // immediately (report mounts are heavy; deferred commits looked like "URL changed, UI stuck").
    <BrowserRouter unstable_useTransitions={false}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/share/:token" element={<PropertyShareView />} />
        <Route path="/auth/sso/complete" element={<SsoComplete />} />
        <Route path="/setup" element={<SetupWizard />} />
        <Route path="/tenant-setup" element={<TenantSetup />} />
        <Route path="/request-access" element={<RequestAccess />} />
        <Route path="/ops/access-requests" element={<OpsAccessRequests />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/delete-account" element={<DeleteAccount />} />
        <Route path="/internal/db-switcher" element={<DatabaseConnectionSwitcher />} />
        <Route
          path="/request-password-change"
          element={<RequestPasswordChange />}
        />
        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          }
        />
        <Route
          path="/not-authorized"
          element={
            <ProtectedRoute>
              <NotAuthorized />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/technician-certificates"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "TECHCERTUPLOAD",
                "TECHNICIANCERTIFICATES",
                "EMPLOYEE TECH CERTIFICATION",
                "CERTIFICATIONS",
              ]}
            >
              <MainLayout>
                <TechnicianCertificates />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tech-cert-approvals"
          element={
            <ProtectedRoute requiredAppId="HR/MANAGERAPPROVAL">
              <MainLayout>
                <TechCertApprovals />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <MainLayout>
                <AllNotifications />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/assign-department-assets"
          element={
            <ProtectedRoute requiredAppId="DEPTASSIGNMENT">
              <MainLayout>
                <DepartmentWiseAssetAssignment />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/assign-employee-assets"
          element={
            <ProtectedRoute requiredAppId="EMPASSIGNMENT">
              <MainLayout>
                <EmployeeWiseAssetAssignment />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/asset-selection"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["DEPTASSIGNMENT", "EMPASSIGNMENT"]}
            >
              <MainLayout>
                <AssetSelection />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/asset-detail/:asset_id"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["ASSETS", "DEPTASSIGNMENT", "EMPASSIGNMENT"]}
            >
              <MainLayout>
                <AssetsDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance-approval"
          element={
            <ProtectedRoute requiredAppId="MAINTENANCEAPPROVAL">
              <MainLayout>
                <MaintenanceApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inspection-approval"
          element={
            <ProtectedRoute requiredAppId="INSPECTIONAPPROVAL">
              <MainLayout>
                <InspectionApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inspection-approval-detail/:id"
          element={
            <ProtectedRoute requiredAppId="INSPECTIONAPPROVAL">
              <MainLayout>
                <InspectionApprovalDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-approval"
          element={
            <ProtectedRoute requiredAppId="SCRAPMAINTENANCEAPPROVAL">
              <MainLayout>
                <ScrapMaintenanceApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/vendor-renewal-approval"
          element={
            <ProtectedRoute requiredAppId="VENDORRENEWALAPPROVAL">
              <MainLayout>
                <VendorRenewalApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/approval-detail/:id"
          element={
            <ProtectedRoute requiredAppId="MAINTENANCEAPPROVAL">
              <MainLayout>
                <MaintenanceApprovalDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-approval-detail/:id"
          element={
            <ProtectedRoute requiredAppId="SCRAPMAINTENANCEAPPROVAL">
              <MainLayout>
                <ScrapMaintenanceApprovalDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/maintenance-list"
          element={
            <ProtectedRoute requiredAppId="SUPERVISORAPPROVAL">
              <MainLayout>
                <MaintenanceSupervisor />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/maintenance-list/create"
          element={
            <ProtectedRoute requiredAppId="SUPERVISORAPPROVAL">
              <MainLayout>
                <CreateManualMaintenance />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance-list-detail/:id"
          element={
            <ProtectedRoute requiredAppId="SUPERVISORAPPROVAL">
              <MainLayout>
                <MaintSupervisorApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/spare-part-management"
          element={
            <ProtectedRoute requiredAnyOfAppIds={["SPAREPARTMGMT", "SPAREPARTLIST", "SPAREPARTISSUE"]}>
              <MainLayout>
                <SparePartManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/spare-part-list"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTLIST">
              <MainLayout>
                <SparePartList />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/spare-part-list-detail/:id"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTLIST">
              <MainLayout>
                <SparePartListDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/spare-part-issue"
          element={
            <ProtectedRoute requiredAnyOfAppIds={["SPAREPARTISSUE", "SPAREPARTLIST"]}>
              <MainLayout>
                <SparePartIssue />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/spare-part-approval"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTAPPROVAL">
              <MainLayout>
                <SparePartApproval />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/spare-part-approval-detail/:id"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTAPPROVAL">
              <MainLayout>
                <SparePartApprovalDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cron-management"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                'CRONMANAGEMENT',
                'JOBMONITOR',
                'ONETIMECRON',
                'ADMINSETTINGS',
              ]}
            >
              <MainLayout>
                <CronJobManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/report-breakdown"
          element={
            <ProtectedRoute requiredAppId="REPORTBREAKDOWN">
              <MainLayout>
                <ReportsBreakdown />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee-report-breakdown"
          element={
            <ProtectedRoute requiredAppId="EMPLOYEE REPORT BREAKDOWN">
              <MainLayout>
                <ReportsBreakdown2 />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/asset-report"
          element={
            <ProtectedRoute requiredAppId="ASSETREPORT">
              <MainLayout>
                <AssetReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/asset-lifecycle-report"
          element={
            <ProtectedRoute requiredAppId="ASSETLIFECYCLEREPORT">
              <MainLayout>
                <AssetLifecycleReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/spare-parts-report"
          element={
            <ProtectedRoute requiredAnyOfAppIds={["SPAREPARTSREPORT", "SPAREPARTMGMT", "SPAREPARTLIST", "SPAREPARTISSUE"]}>
              <MainLayout>
                <SparePartsReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/maintenance-history"
          element={
            <ProtectedRoute requiredAppId="MAINTENANCEHISTORY">
              <MainLayout>
                <MaintenanceHistory />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/asset-valuation"
          element={
            <ProtectedRoute requiredAppId="ASSETVALUATION">
              <MainLayout>
                <AssetValuation />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/asset-workflow-history"
          element={
            <ProtectedRoute requiredAppId="ASSETWORKFLOWHISTORY">
              <MainLayout>
                <AssetWorkflowHistory />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/serial-number-print"
          element={
            <ProtectedRoute requiredAppId="SERIALNUMBERPRINT">
              <MainLayout>
                <SerialNumberPrint />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/serial-number-print/:assetId"
          element={
            <ProtectedRoute requiredAppId="SERIALNUMBERPRINT">
              <MainLayout>
                <SerialNumberPrint />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/bulk-serial-number-print"
          element={
            <ProtectedRoute requiredAppId="SERIALNUMBERPRINT">
              <MainLayout>
                <BulkSerialNumberPrint />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        {/* Bulk Serial Number Print route under admin settings */}
        <Route
          path="/adminsettings/configuration/bulk-serial-number-print"
          element={
            <ProtectedRoute requiredAppId="BULKSERIALNUMBERPRINT">
              <AdminSettingsLayout>
                <BulkSerialNumberPrint />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/breakdown-history"
          element={
            <ProtectedRoute requiredAppId="BREAKDOWNHISTORY">
              <MainLayout>
                <BreakdownHistory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/breakdown-history/:breakdownId"
          element={
            <ProtectedRoute requiredAppId="BREAKDOWNHISTORY">
              <MainLayout>
                <BreakdownDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/breakdown-reopen-details"
          element={
            <ProtectedRoute requiredAppId="BREAKDOWNHISTORY">
              <MainLayout>
                <BreakdownReopenDetails />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/reopened-breakdowns/:amsId/history"
          element={
            <ProtectedRoute requiredAppId="REOPENEDBREAKDOWNS">
              <MainLayout>
                <ReopenedBreakdownsHistory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/reopened-breakdowns"
          element={
            <ProtectedRoute requiredAppId="REOPENEDBREAKDOWNS">
              <MainLayout>
                <ReopenedBreakdowns />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/usage-based-asset"
          element={
            <ProtectedRoute requiredAppId="USAGEBASEDASSETREPORT">
              <MainLayout>
                <UsageBasedAssetReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/sla-report"
          element={
            <ProtectedRoute requiredAppId="SLAREPORT">
              <MainLayout>
                <SLAReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/qa-audit-report"
          element={
            <ProtectedRoute requiredAppId="QAAUDITREPORT">
              <MainLayout>
                <QAAuditReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/audit-reports"
          element={
            <ProtectedRoute requiredAppId="AUDITREPORT">
              <MainLayout>
                <AuditReports />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/consolidated-asset-register"
          element={
            <ProtectedRoute requiredAppId="CONSOLIDATEDASSETREPORT">
              <MainLayout>
                <ConsolidatedAssetRegister />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/sla-vendor-performance"
          element={
            <ProtectedRoute requiredAppId="SLAVENDORPERFORMANCE">
              <MainLayout>
                <SlaVendorPerformance />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/consumables"
          element={
            <ProtectedRoute requiredAppId="CONSUMABLESREPORT">
              <MainLayout>
                <ConsumablesReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/maintenance-status"
          element={
            <ProtectedRoute requiredAppId="MAINTENANCESTATUSREPORT">
              <MainLayout>
                <MaintenanceStatusReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/upcoming-maintenance-schedule"
          element={
            <ProtectedRoute requiredAppId="UPCOMINGMAINTENANCESCHEDULE">
              <MainLayout>
                <UpcomingMaintenanceScheduleReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/out-of-stock"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={['OUTOFSTOCKREPORT', 'PURCHASEREQUIREMENTREPORT']}
            >
              <MainLayout>
                <OutOfStockReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/purchase-requirement"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={['PURCHASEREQUIREMENTREPORT', 'OUTOFSTOCKREPORT']}
            >
              <MainLayout>
                <PurchaseRequirementReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/workforce"
          element={
            <ProtectedRoute requiredAppId="WORKFORCEREPORT">
              <MainLayout>
                <WorkforceReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports/production-availability"
          element={
            <ProtectedRoute requiredAppId="PRODUCTIONAVAILREPORT">
              <MainLayout>
                <ProductionAvailabilityReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/production/dashboard"
          element={
            <ProtectedRoute requiredAppId="PRODUCTIONDASHBOARD">
              <ProductionDashboardGate />
            </ProtectedRoute>
          }
        />
        <Route
          path="/production/lines"
          element={
            <ProtectedRoute requiredAppId="PRODUCTIONLINES">
              <MainLayout>
                <ProductionLines />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/production/machine-availability"
          element={
            <ProtectedRoute requiredAppId="MACHAVAIL">
              <MainLayout>
                <MachineAvailability />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/production/data-entry"
          element={
            <ProtectedRoute requiredAppId="PRODUCTIONDATA">
              <MainLayout>
                <ProductionDataEntry />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/breakdown-selection"
          element={
            <ProtectedRoute requiredAppId="REPORTBREAKDOWN">
              <MainLayout>
                <BreakdownSelection />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/breakdown-selection2"
          element={
            <ProtectedRoute requiredAppId="EMPLOYEE REPORT BREAKDOWN">
              <MainLayout>
                <BreakdownSelection2 />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/edit-breakdown"
          element={
            <ProtectedRoute requiredAppId="REPORTBREAKDOWN">
              <MainLayout>
                <EditBreakdownReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/breakdown-details"
          element={
            <ProtectedRoute requiredAppId="REPORTBREAKDOWN">
              <MainLayout>
                <BreakdownDetails />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/breakdown-details2"
          element={
            <ProtectedRoute requiredAppId="EMPLOYEE REPORT BREAKDOWN">
              <MainLayout>
                <BreakdownDetails2 />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-settings-view"
          element={
            <ProtectedRoute requiredAppId="ADMINSETTINGS">
              <MainLayout>
                <AdminSettingsView />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-settings/maintenance-frequency/add"
          element={
            <ProtectedRoute requiredAppId="ADMINSETTINGS">
              <MainLayout>
                <CreateMaintenanceFrequency />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance-schedule-view"
          element={
            <ProtectedRoute requiredAppId="MAINTENANCESCHEDULE">
              <MainLayout>
                <MaintenanceScheduleView />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/uploads"
          element={
            <ProtectedRoute requiredAppId="ROLES">
              <MainLayout>
                <BulkUpload />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="report-modal"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ReportBuilder />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/audit-logs-view"
          element={
            <ProtectedRoute requiredAppId="AUDITLOGS">
              <MainLayout>
                <AuditLogsView />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/audit-logs-view/config"
          element={
            <ProtectedRoute requiredAppId="AUDITLOGCONFIG">
              <MainLayout>
                <AuditLogConfig />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/audit-log-config"
          element={
            <ProtectedRoute requiredAppId="AUDITLOGCONFIG">
              <MainLayout>
                <AuditLogConfigPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/workorder-management"
          element={
            <ProtectedRoute requiredAppId="WORKORDERMANAGEMENT">
              <MainLayout>
                <WorkorderManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/workorder-management/workorder-detail/:id"
          element={
            <ProtectedRoute requiredAppId="WORKORDERMANAGEMENT">
              <MainLayout>
                <WorkOrderDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/inspection-view"
          element={
            <ProtectedRoute requiredAppId="INSPECTIONVIEW">
              <MainLayout>
                <InspectionView />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/inspection-view/create"
          element={
            <ProtectedRoute requiredAppId="INSPECTIONVIEW">
              <MainLayout>
                <CreateManualInspection />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/inspection-view/:id"
          element={
            <ProtectedRoute requiredAppId="INSPECTIONVIEW">
              <MainLayout>
                <InspectionExecutionDetail />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/group-asset"
          element={
            <ProtectedRoute requiredAppId="GROUPASSET">
              <MainLayout>
                <GroupAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/group-asset/create"
          element={
            <ProtectedRoute requiredAppId="GROUPASSET">
              <MainLayout>
                <CreateGroupAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/group-asset/edit/:groupId"
          element={
            <ProtectedRoute requiredAppId="GROUPASSET">
              <MainLayout>
                <EditGroupAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/group-asset/view/:groupId"
          element={
            <ProtectedRoute requiredAppId="GROUPASSET">
              <MainLayout>
                <ViewGroupAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/assets"
          element={
            <ProtectedRoute requiredAppId="ASSETS">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<Assets />} />
          <Route path="add" element={<AddAssetForm />} />
        </Route>

        <Route
          path="/cost-center-transfer"
          element={
            <ProtectedRoute requiredAppId="COSTCENTERTRANSFER">
              <MainLayout>
                <CostCenterTransfer />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/asset-types"
          element={
            <ProtectedRoute requiredAppId="ASSETTYPES">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<AssetType />} />

          <Route path="add" element={<AddAssetType />} />
        </Route>

        <Route
          path="/master-data/prod-serv"
          element={
            <ProtectedRoute requiredAppId="PRODSERV">
              <MainLayout>
                <ProdServ />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/job-roles"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <MainLayout>
                <JobRoles />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/job-roles/create-navigation"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <MainLayout>
                <CreateJobRoleNavigation />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/job-roles/update-navigation/:navId"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <MainLayout>
                <CreateJobRoleNavigation />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/user-roles"
          element={
            <ProtectedRoute requiredAppId="USERS">
              <MainLayout>
                <UserRoles />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/assign-roles"
          element={
            <ProtectedRoute requiredAppId="USERS">
              <MainLayout>
                <AssignRoles />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/create-user"
          element={
            <ProtectedRoute requiredAppId="USERS">
              <MainLayout>
                <CreateUser />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/departments"
          element={
            <ProtectedRoute requiredAppId="DEPARTMENTS">
              <MainLayout>
                <Departments />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/departments-admin"
          element={
            <ProtectedRoute requiredAppId="DEPARTMENTSADMIN">
              <MainLayout>
                <DepartmentsAdmin />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/departments-asset"
          element={
            <ProtectedRoute requiredAppId="DEPARTMENTSASSET">
              <MainLayout>
                <DepartmentsAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/organizations"
          element={
            <ProtectedRoute requiredAppId="ORGANIZATIONS">
              <MainLayout>
                <Organization />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/vendors"
          element={
            <ProtectedRoute requiredAppId="VENDORS">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<Vendors />} />

          <Route path="add" element={<AddEntityForm />} />
        </Route>

        <Route
          path="/master-data/add-vendor"
          element={
            <ProtectedRoute requiredAppId="VENDORS">
              <MainLayout>
                <AddEntityForm />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* nesting routing  branches and add department  */}

        <Route
          path="/master-data/branches"
          element={
            <ProtectedRoute requiredAppId="BRANCHES">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<Branches />} />

          <Route path="add" element={<AddBranch />} />
        </Route>

        <Route
          path="/master-data/branch-dept-mapping"
          element={
            <ProtectedRoute requiredAppId="BRANCHDEPTMAPPING">
              <MainLayout>
                <BranchDeptMapping />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/audit-type-mapping"
          element={
            <ProtectedRoute requiredAppId="AUDITATMAPPING">
              <MainLayout>
                <AuditTypeAssetTypeMapping />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/components"
          element={<Navigate to="/adminsettings/configuration/opc-configuration?tab=components" replace />}
        />

        <Route
          path="/utilities/master"
          element={
            <ProtectedRoute requiredAppId="UTILITYMASTER">
              <MainLayout>
                <UtilityMaster />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/utilities/asset-type-mapping"
          element={
            <ProtectedRoute requiredAppId="UTILITYATMAPPING">
              <MainLayout>
                <UtilityAssetTypeMapping />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/utilities/consumption"
          element={
            <ProtectedRoute requiredAppId="UTILITYCONSUMPTION">
              <MainLayout>
                <UtilityConsumption />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/utilities/report"
          element={<Navigate to="/reports/utility-consumption" replace />}
        />

        <Route
          path="/consumables/master"
          element={
            <ProtectedRoute requiredAppId="CONSUMABLESMASTER">
              <MainLayout>
                <ConsumablesMaster />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/category"
          element={
            <ProtectedRoute requiredAppId="INVENTORYCATEGORY">
              <MainLayout>
                <InventoryCategory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/category/add"
          element={
            <ProtectedRoute requiredAppId="INVENTORYCATEGORY">
              <MainLayout>
                <AddInventoryCategory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/category/edit/:catId"
          element={
            <ProtectedRoute requiredAppId="INVENTORYCATEGORY">
              <MainLayout>
                <AddInventoryCategory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/sub-category"
          element={
            <ProtectedRoute requiredAppId="INVENTORYCATEGORY">
              <MainLayout>
                <InventorySubCategory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/item-brand"
          element={
            <ProtectedRoute requiredAppId="ITEMBRAND">
              <MainLayout>
                <ItemBrand />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/items-master"
          element={
            <ProtectedRoute requiredAppId="ITEMSMASTER">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<ItemsMasterList />} />
          <Route path="add" element={<ItemsMasterForm />} />
          <Route path="edit/:itemId" element={<ItemsMasterForm />} />
        </Route>
        <Route
          path="/inventory/attributes"
          element={
            <ProtectedRoute requiredAppId="ATTRIBUTES">
              <MainLayout>
                <Attributes />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/item-attributes"
          element={
            <ProtectedRoute requiredAppId="ITEMATTRIBUTES">
              <MainLayout>
                <ItemAttributes />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/item-cat-map"
          element={
            <ProtectedRoute requiredAppId="ITEMCATMAP">
              <MainLayout>
                <ItemCatMap />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/manufacturers"
          element={
            <ProtectedRoute requiredAppId="ITEMMANUFACTURERS">
              <MainLayout>
                <ItemManufacturers />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/item-models"
          element={
            <ProtectedRoute requiredAppId="ITEMMODELS">
              <MainLayout>
                <ItemModels />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory/suppliers"
          element={
            <ProtectedRoute requiredAppId="SUPPLIERS">
              <MainLayout>
                <Suppliers />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        {/* Legacy master-data paths → Inventory */}
        <Route
          path="/master-data/item-brand"
          element={<Navigate to="/inventory/item-brand" replace />}
        />
        <Route
          path="/master-data/items-master"
          element={<Navigate to="/inventory/items-master" replace />}
        />
        <Route
          path="/master-data/items-master/add"
          element={<Navigate to="/inventory/items-master/add" replace />}
        />
        <Route
          path="/master-data/items-master/edit/:itemId"
          element={<Navigate to="/inventory/items-master" replace />}
        />
        <Route
          path="/consumables/inventory"
          element={
            <ProtectedRoute requiredAppId="CONSUMABLESINVENTORY">
              <MainLayout>
                <ConsumablesInventory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/consumables/usage"
          element={
            <ProtectedRoute requiredAppId="CONSUMABLESUSAGE">
              <MainLayout>
                <ConsumablesUsage />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/utility-consumption"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "UTILITYREPORT",
                "UTILITYCONSUMPTION",
                "UTILITYMASTER",
              ]}
            >
              <MainLayout>
                <UtilityConsumptionReport />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/spare-parts"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTS">
              <MainLayout>
                <SparePartLotList />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/spare-parts/add"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTS">
              <MainLayout>
                <SpareParts />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/spare-parts/edit/:spld_id"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTS">
              <MainLayout>
                <SpareParts />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/master-data/spare-part"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTMASTER">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<SparePartMasterList />} />
          <Route path="add" element={<SparePartMaster />} />
          <Route path="edit/:partNumber" element={<SparePartMaster />} />
        </Route>

        <Route
          path="/master-data/spare-parts-configuration"
          element={
            <ProtectedRoute requiredAppId="SPAREPARTSCONFIG">
              <MainLayout>
                <Outlet />
              </MainLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<SparePartsConfiguration />} />
          <Route path="categories/add" element={<AddSparePartCategory />} />
          <Route path="categories/edit/:spcId" element={<AddSparePartCategory />} />
          <Route path="mappings/add" element={<AddSparePartAssetTypeMapping />} />
          <Route path="mappings/edit/:assetTypeId" element={<AddSparePartAssetTypeMapping />} />
        </Route>


        <Route
          path="/scrap-sales"
          element={
            <ProtectedRoute requiredAppId="SCRAPSALES">
              <MainLayout>
                <ScrapSales />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-sales/create"
          element={
            <ProtectedRoute requiredAppId="SCRAPSALES">
              <MainLayout>
                <CreateScrapSales />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-sales/edit/:scrapId"
          element={
            <ProtectedRoute requiredAppId="SCRAPSALES">
              <MainLayout>
                <EditScrapSales />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-sales/view/:scrapId"
          element={
            <ProtectedRoute requiredAppId="SCRAPSALES">
              <MainLayout>
                <ViewScrapSales />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Scrap Assets Routes */}
        <Route
          path="/scrap-assets"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <ScrapAssets />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/scrap-assets/nearing-expiry"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <NearingExpiry />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/expired"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <ExpiredAssets />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/categories"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <CategoriesOverview />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/by-category"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <ExpiringByCategory />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/by-category/:category"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <CategoryAssets />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/create"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <CreateScrapAsset />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/scrap-assets/group-scrap/:groupId"
          element={
            <ProtectedRoute requiredAppId="SCRAPASSETS">
              <MainLayout>
                <ScrapGroupedAssets />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Settings Routes */}
        <Route path="/adminsettings" element={<AdminSettingsRedirect />} />
        <Route
          path="/adminsettings/configuration"
          element={
            <ProtectedRoute requiredAppId="ADMINSETTINGS">
              <AdminSettingsLayout>
                <AdminSettingsView />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/data-config"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["COLUMNACCESSCONFIG", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <ColumnAccessConfig />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/maintenance-config"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["MAINTENANCECONFIG", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <MaintenanceConfiguration />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/inspection-workflow"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONWORKFLOW", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <InspectionWorkflow />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/one-time-cron"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["ONETIMECRON", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <OneTimeCron />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/opc-configuration"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["OPCCONFIG", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <OpcConfiguration />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/job-monitor"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["JOBMONITOR", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <JobMonitor />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/text-messages"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["TEXTMESSAGES", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <TextMessages />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/inspection-checklists"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONCHECKLISTS", "ADMINSETTINGS"]}
            >
              <MainLayout>
                <InspectionChecklists />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/asset-type-checklist-mapping"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "ASSETTYPECHECKLISTMAPPING",
                "ADMINSETTINGS",
              ]}
            >
              <MainLayout>
                <AssetTypeChecklistMapping />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/asset-type-checklist-mapping/create"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "ASSETTYPECHECKLISTMAPPING",
                "ADMINSETTINGS",
              ]}
            >
              <MainLayout>
                <CreateAssetTypeChecklistMapping />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/inspection-frequency"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONFREQUENCY", "ADMINSETTINGS"]}
            >
              <MainLayout>
                <InspectionFrequency />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/inspection-frequency/create"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONFREQUENCY", "ADMINSETTINGS"]}
            >
              <MainLayout>
                <CreateInspectionFrequency />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/inspection-checklists"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONCHECKLISTS", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <InspectionChecklists />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/asset-type-checklist-mapping"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "ASSETTYPECHECKLISTMAPPING",
                "ADMINSETTINGS",
              ]}
            >
              <AdminSettingsLayout>
                <AssetTypeChecklistMapping />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/asset-type-checklist-mapping/create"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={[
                "ASSETTYPECHECKLISTMAPPING",
                "ADMINSETTINGS",
              ]}
            >
              <AdminSettingsLayout>
                <CreateAssetTypeChecklistMapping />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/inspection-frequency"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONFREQUENCY", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <InspectionFrequency />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/inspection-frequency/create"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["INSPECTIONFREQUENCY", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <CreateInspectionFrequency />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/certifications"
          element={
            <ProtectedRoute requiredAppId="CERTIFICATIONS">
              <MainLayout>
                <Certifications />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/certifications"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["CERTIFICATIONS", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <Certifications />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/properties"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["PROPERTIES", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <Properties />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/breakdown-reason-codes"
          element={
            <ProtectedRoute
              requiredAnyOfAppIds={["BREAKDOWNREASONCODES", "ADMINSETTINGS"]}
            >
              <AdminSettingsLayout>
                <BreakdownReasonCodes />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        {/* Job Roles routes under admin settings - simplified paths */}
        <Route
          path="/adminsettings/configuration/job-roles"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <AdminSettingsLayout>
                <JobRoles />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/job-roles/create-navigation"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <AdminSettingsLayout>
                <CreateJobRoleNavigation />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/adminsettings/configuration/job-roles/update-navigation/:navId"
          element={
            <ProtectedRoute requiredAppId="USERROLES">
              <AdminSettingsLayout>
                <CreateJobRoleNavigation />
              </AdminSettingsLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
