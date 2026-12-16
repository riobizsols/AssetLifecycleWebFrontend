/**
 * Catalog of shareable reports for the ORG004 WhatsApp share popup.
 * Reuses existing export APIs — does not duplicate report generation logic.
 */

function stamp(prefix, ext) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${prefix}_${y}-${m}-${day}.${ext}`;
}

function asFile(blob, filename, mimeType) {
  const type = mimeType || blob.type || 'application/octet-stream';
  return new File([blob], filename, { type });
}

async function importMaintenanceHistory() {
  const mod = await import('../../services/maintenanceHistoryService');
  return mod.default || mod.maintenanceHistoryService;
}

async function importAssetValuation() {
  const mod = await import('../../services/assetValuationService');
  return mod.default || mod.assetValuationService;
}

async function importApi() {
  const mod = await import('../../lib/axios');
  return mod.default;
}

async function importAssetWorkflowHistory() {
  const mod = await import('../../services/assetWorkflowHistoryService');
  return mod.default || mod.assetWorkflowHistoryService;
}

async function importMaintenanceStatus() {
  const mod = await import('../../services/maintenanceStatusReportService');
  return mod.default || mod.maintenanceStatusReportService;
}

async function importUpcomingMaintenance() {
  const mod = await import('../../services/upcomingMaintenanceScheduleReportService');
  return mod.default || mod.upcomingMaintenanceScheduleReportService;
}

async function importOutOfStock() {
  const mod = await import('../../services/outOfStockReportService');
  return mod.default || mod.outOfStockReportService;
}

async function importPurchaseRequirement() {
  const mod = await import('../../services/purchaseRequirementReportService');
  return mod.default || mod.purchaseRequirementReportService;
}

/** @typedef {'pdf'|'xlsx'} ShareFormat */

/**
 * @type {Array<{
 *   key: string,
 *   label: string,
 *   description: string,
 *   appId: string,
 *   formats: ShareFormat[],
 *   route: string,
 *   generate?: (format: ShareFormat) => Promise<File>,
 * }>}
 */
export const WHATSAPP_SHAREABLE_REPORTS = [
  {
    key: 'maintenance-history-pdf',
    label: 'Maintenance History',
    description: 'Maintenance history PDF report',
    appId: 'MAINTENANCEHISTORY',
    formats: ['pdf'],
    route: '/reports/maintenance-history',
    async generate(format) {
      const service = await importMaintenanceHistory();
      const blob = await service.exportMaintenanceHistory({}, format === 'xlsx' ? 'csv' : 'pdf');
      const ext = format === 'pdf' ? 'pdf' : 'csv';
      const mime = format === 'pdf' ? 'application/pdf' : 'text/csv';
      if (ext === 'csv') {
        throw new Error('Maintenance History WhatsApp share supports PDF only. Use Upload for Excel files.');
      }
      return asFile(blob, stamp('Maintenance_History', 'pdf'), mime);
    },
  },
  {
    key: 'asset-valuation-xlsx',
    label: 'Asset Valuation',
    description: 'Asset valuation Excel export',
    appId: 'ASSETVALUATION',
    formats: ['xlsx'],
    route: '/reports/asset-valuation',
    async generate() {
      const service = await importAssetValuation();
      const blob = await service.exportToExcel({});
      return asFile(
        blob,
        stamp('Asset_Valuation', 'xlsx'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    },
  },
  {
    key: 'breakdown-history-pdf',
    label: 'Breakdown History',
    description: 'Breakdown history PDF report',
    appId: 'BREAKDOWNHISTORY',
    formats: ['pdf'],
    route: '/reports/breakdown-history',
    async generate() {
      // Call export API directly (service helper also triggers a browser download)
      const API = await importApi();
      const response = await API.post('/breakdown-history/export?type=pdf', {}, {
        responseType: 'arraybuffer',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      return asFile(blob, stamp('Breakdown_History', 'pdf'), 'application/pdf');
    },
  },
  {
    key: 'asset-workflow-history',
    label: 'Asset Workflow History',
    description: 'Asset assignment / workflow history export',
    appId: 'ASSETWORKFLOWHISTORY',
    formats: ['pdf'],
    route: '/reports/asset-workflow-history',
    async generate() {
      const service = await importAssetWorkflowHistory();
      const blob = await service.exportAssetWorkflowHistory({}, 'pdf');
      return asFile(blob, stamp('Asset_Workflow_History', 'pdf'), 'application/pdf');
    },
  },
  {
    key: 'maintenance-status-xlsx',
    label: 'Maintenance Status',
    description: 'Maintenance status Excel report',
    appId: 'MAINTENANCESTATUSREPORT',
    formats: ['xlsx'],
    route: '/reports/maintenance-status',
    async generate() {
      const service = await importMaintenanceStatus();
      const blob = await service.exportReport({});
      return asFile(
        blob,
        stamp('Maintenance_Status', 'xlsx'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    },
  },
  {
    key: 'upcoming-maintenance-xlsx',
    label: 'Upcoming Maintenance Schedule',
    description: 'Upcoming maintenance schedule Excel report',
    appId: 'UPCOMINGMAINTENANCESCHEDULE',
    formats: ['xlsx'],
    route: '/reports/upcoming-maintenance-schedule',
    async generate() {
      const service = await importUpcomingMaintenance();
      const blob = await service.exportReport({});
      return asFile(
        blob,
        stamp('Upcoming_Maintenance', 'xlsx'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    },
  },
  {
    key: 'out-of-stock-xlsx',
    label: 'Out of Stock',
    description: 'Out of stock Excel report',
    appId: 'OUTOFSTOCKREPORT',
    formats: ['xlsx'],
    route: '/reports/out-of-stock',
    async generate() {
      const service = await importOutOfStock();
      const blob = await service.exportReport({});
      return asFile(
        blob,
        stamp('Out_Of_Stock', 'xlsx'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    },
  },
  {
    key: 'purchase-requirement-xlsx',
    label: 'Purchase Requirement',
    description: 'Purchase requirement Excel report',
    appId: 'PURCHASEREQUIREMENTREPORT',
    formats: ['xlsx'],
    route: '/reports/purchase-requirement',
    async generate() {
      const service = await importPurchaseRequirement();
      const blob = await service.exportReport({});
      return asFile(
        blob,
        stamp('Purchase_Requirement', 'xlsx'),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    },
  },
  {
    key: 'asset-report',
    label: 'Asset Report',
    description: 'Open Asset Report, export PDF/Excel, then upload here',
    appId: 'ASSETREPORT',
    formats: ['pdf', 'xlsx'],
    route: '/reports/asset-report',
  },
  {
    key: 'inspection-related',
    label: 'Inspection / Audit Report',
    description: 'Open Audit or QA report, export, then upload here',
    appId: 'AUDITREPORT',
    formats: ['pdf', 'xlsx'],
    route: '/reports/audit-reports',
  },
  {
    key: 'consolidated-asset-register',
    label: 'Consolidated Asset Register',
    description: 'Open register, export PDF/Excel, then upload here',
    appId: 'CONSOLIDATEDASSETREPORT',
    formats: ['pdf', 'xlsx'],
    route: '/reports/consolidated-asset-register',
  },
  {
    key: 'custom-upload',
    label: 'Other downloadable report (upload file)',
    description: 'Upload any authorized PDF or Excel report from your device',
    appId: null,
    formats: ['pdf', 'xlsx'],
    route: null,
  },
];

export function fileTypeLabel(file) {
  if (!file) return '';
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'PDF';
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) return 'Excel';
  return file.type || 'Document';
}
