import { create } from 'zustand';
import API from '../lib/axios';
import {
  buildCacheKey,
  fetchWithCache,
  fetchWithRevalidate,
  peekCache,
  acmCacheSegment,
} from '../utils/apiCache';
import { useAcmContextStore } from './useAcmContextStore';

const DASHBOARD_TTL_MS = 3 * 60 * 1000;
const acmSeg = () => acmCacheSegment(useAcmContextStore.getState());
const KEYS = {
  summary: () => buildCacheKey(['dashboard', 'summary', acmSeg()]),
  department: () => buildCacheKey(['dashboard', 'department', acmSeg()]),
  top5: () => buildCacheKey(['dashboard', 'top5', acmSeg()]),
};

const DEPT_COLORS = [
  '#3b82f6', '#06b6d4', '#fbbf24', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1',
];

const TOP5_COLORS = [
  'bg-blue-500', 'bg-blue-400', 'bg-blue-300', 'bg-blue-200', 'bg-blue-100',
];

function mapDepartmentChart(rows) {
  const byName = new Map();
  for (const dept of rows || []) {
    const name = String(dept.name || 'Unknown').trim();
    const value = Number(dept.value) || 0;
    if (!value) continue;
    byName.set(name, (byName.get(name) || 0) + value);
  }

  return Array.from(byName.entries())
    .map(([name, value], index) => ({
      name,
      value,
      color: DEPT_COLORS[index % DEPT_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

function mapTop5Chart(rows) {
  return (rows || []).map((type, index) => ({
    name: type.name,
    count: type.count,
    color: TOP5_COLORS[index % TOP5_COLORS.length],
  }));
}

function selectDashboardAlerts(transformedAlerts) {
  const isInspection = (alert) =>
    alert.alertType === 'Inspection' || alert.workflowType === 'INSPECTION';
  const isUtility = (alert) =>
    alert.workflowType === 'CONSUMPTION_MISS' ||
    alert.alertType === 'Consumption Miss Alert';
  const isInventory = (alert) =>
    alert.workflowType === 'STOCK_OUT_OF_STOCK' ||
    alert.workflowType === 'STOCK_NEEDS_PURCHASE' ||
    alert.workflowType === 'STOCK_REORDER' ||
    alert.alertType === 'Out of stock' ||
    alert.alertType === 'Needs purchase' ||
    alert.alertType === 'Restock — Fast mover';

  const isTax = (alert) => alert.workflowType === 'TAX';
  const taxAlerts = transformedAlerts.filter(isTax);
  const utilityAlerts = transformedAlerts.filter(isUtility);
  const inventoryAlerts = transformedAlerts.filter(isInventory);
  const inspectionAlerts = transformedAlerts.filter(isInspection);
  const maintenanceAlerts = transformedAlerts.filter(
    (alert) => !isInspection(alert) && !isUtility(alert) && !isInventory(alert) && !isTax(alert),
  );

  // Reserve slots so utility + inventory are not squeezed out by maintenance/inspection.
  const picked = [];
  const takeFirst = (pool) => {
    if (pool.length && picked.length < 4) picked.push(pool[0]);
  };
  takeFirst(taxAlerts);
  takeFirst(utilityAlerts);
  takeFirst(inventoryAlerts);
  takeFirst(maintenanceAlerts);
  takeFirst(inspectionAlerts);

  for (const pool of [
    taxAlerts.slice(1),
    utilityAlerts.slice(1),
    inventoryAlerts.slice(1),
    maintenanceAlerts.slice(1),
    inspectionAlerts.slice(1),
  ]) {
    for (const alert of pool) {
      if (picked.length >= 4) break;
      if (!picked.includes(alert)) picked.push(alert);
    }
    if (picked.length >= 4) break;
  }

  return picked;
}

function formatNotificationDate(dateString) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString();
}

function transformNotifications(notifications) {
  const transformed = (notifications || []).map((notification) => {
    let alertType = 'Regular Maintenance';
    if (notification.workflowType === 'INSPECTION') {
      alertType = 'Inspection';
    } else if (notification.workflowType === 'TAX') {
      alertType = 'Land Tax';
    } else if (notification.workflowType === 'WARRANTY') {
      alertType = 'Warranty Expiry';
    } else if (notification.workflowType === 'SPARE_APPROVAL' || notification.workflowType === 'SPARE_REQUESTED') {
      alertType = 'Spare Part Approval';
    } else if (notification.workflowType === 'SPARE_ISSUED') {
      alertType = 'Spare Part Issued';
    } else if (notification.workflowType === 'SPARE_CONFIRMED') {
      alertType = 'Spare Part Confirmed';
    } else if (notification.workflowType === 'CONSUMPTION_MISS') {
      alertType = 'Consumption Miss Alert';
    } else if (notification.workflowType === 'STOCK_OUT_OF_STOCK') {
      alertType = 'Out of stock';
    } else if (notification.workflowType === 'STOCK_NEEDS_PURCHASE') {
      alertType = 'Needs purchase';
    } else if (notification.workflowType === 'STOCK_REORDER') {
      alertType = 'Restock — Fast mover';
    } else if (notification.isCbm || notification.source === 'cbm') {
      alertType = notification.maintenanceType || 'Condition Based Maintenance';
    } else if (notification.maintenanceType) {
      alertType = notification.maintenanceType;
    }

    const isCbm =
      !!notification.isCbm ||
      notification.source === 'cbm' ||
      String(alertType || '').toLowerCase().includes('cbm') ||
      String(alertType || '').toLowerCase().includes('condition based');

    let alertText = '';
    if (alertType === 'Inspection') {
      alertText = `${notification.assetTypeName} Inspection`;
    } else if (alertType === 'Land Tax' || alertType === 'Tax Due' || alertType === 'Tax Due Missed') {
      alertText = notification.body || `${notification.assetId} - Land Tax`;
    } else if (alertType === 'Warranty Expiry') {
      alertText = `${notification.assetId} - ${notification.title || 'Warranty Expiry'}`;
    } else if (alertType === 'Consumption Miss Alert') {
      alertText =
        notification.body ||
        `${notification.assetId} — ${notification.categoryName || notification.utilitySh || 'Utility'} reading missed`;
    } else if (
      alertType === 'Spare Part Approval' ||
      alertType === 'Spare Part Requested' ||
      alertType === 'Spare Part Issued' ||
      alertType === 'Spare Part Confirmed'
    ) {
      alertText = `${notification.assetTypeName || 'Asset'}`;
    } else if (
      alertType === 'Out of stock' ||
      alertType === 'Needs purchase' ||
      alertType === 'Restock — Fast mover'
    ) {
      alertText = notification.body || `${notification.assetTypeName || notification.categoryName || 'Part'}`;
    } else if (String(notification.maintenanceType || '').toLowerCase().includes('subscription')) {
      alertText = `${notification.assetTypeName}`;
    } else if (alertType === 'Vendor Contract Renewal') {
      alertText = `${notification.assetTypeName}`;
    } else if (notification.isGroupMaintenance && notification.groupName) {
      alertText = `${notification.groupName} (${notification.groupAssetCount} assets)`;
    } else if (isCbm) {
      alertText = `${notification.assetId || notification.assetTypeName || 'Asset'} — condition based maintenance needs approval`;
    } else {
      alertText = `${notification.assetTypeName} Maintenance`;
    }

    return {
      alertType,
      alertText,
      isCbm,
      source: notification.source || (isCbm ? 'cbm' : undefined),
      dueOn: formatNotificationDate(notification.dueDate),
      actionBy:
        notification.workflowType === 'CONSUMPTION_MISS'
          ? 'You'
          : notification.userName || 'Unassigned',
      cutoffDate: formatNotificationDate(notification.cutoffDate),
      isUrgent:
        notification.workflowType === 'SPARE_APPROVAL' ||
        notification.workflowType === 'SPARE_REQUESTED' ||
        notification.workflowType === 'SPARE_ISSUED' ||
        notification.workflowType === 'SPARE_CONFIRMED' ||
        notification.workflowType === 'STOCK_OUT_OF_STOCK' ||
        notification.workflowType === 'STOCK_NEEDS_PURCHASE' ||
        notification.workflowType === 'STOCK_REORDER'
          ? false
          : notification.workflowType === 'CONSUMPTION_MISS'
            ? true
            : notification.daysUntilCutoff != null && notification.daysUntilCutoff <= 2,
      wfamshId: notification.wfamshId,
      route: notification.route,
      workflowType: notification.workflowType,
      workflowId: notification.workflowId,
      id: notification.id,
      daysUntilCutoff: notification.daysUntilCutoff,
      assetId: notification.assetId,
      isGroupMaintenance: notification.isGroupMaintenance || false,
      groupId: notification.groupId,
      groupName: notification.groupName,
      groupAssetCount: notification.groupAssetCount,
      assetTypeName: notification.assetTypeName,
      categoryName: notification.categoryName,
      maintenanceId: notification.maintenanceId,
      quantityIssued: notification.quantityIssued,
      statusLabel: notification.statusLabel,
      notifyId: notification.notifyId,
      notificationStatus: notification.notificationStatus,
      canChangeVendor: !!notification.canChangeVendor,
      body: notification.body,
      title: notification.title,
      spcId: notification.spcId,
    };
  });

  return selectDashboardAlerts(transformed);
}

const emptyMetrics = {
  totalAssets: 0,
  assignedAssets: 0,
  underMaintenance: 0,
  decommissioned: 0,
  summary: null,
};

const cachedSummary = peekCache(KEYS.summary(), DASHBOARD_TTL_MS);

export const useDashboardStore = create((set, get) => ({
  metrics: cachedSummary?.metrics || emptyMetrics,
  departmentChart: mapDepartmentChart(peekCache(KEYS.department(), DASHBOARD_TTL_MS)) || [],
  top5AssetTypes: mapTop5Chart(peekCache(KEYS.top5(), DASHBOARD_TTL_MS)) || [],
  notifications: [],
  metricsLoading: !cachedSummary,
  departmentLoading: !peekCache(KEYS.department(), DASHBOARD_TTL_MS),
  top5Loading: !peekCache(KEYS.top5(), DASHBOARD_TTL_MS),
  notificationsLoading: true,

  fetchMetrics: async ({ revalidate = false, onFresh } = {}) => {
    const summaryKey = KEYS.summary();
    const apply = (payload) => {
      set({ metrics: payload, metricsLoading: false });
      onFresh?.(payload);
    };

    const fetcher = async () => {
      const response = await API.get('/assets/dashboard-summary');
      const summary = response.data?.success ? response.data.summary : null;
      return {
        totalAssets: summary?.total_assets || 0,
        assignedAssets: summary?.assigned || 0,
        underMaintenance: summary?.under_maintenance || 0,
        decommissioned: summary?.decommissioned || 0,
        summary,
      };
    };

    if (revalidate) {
      const cached = peekCache(summaryKey, DASHBOARD_TTL_MS);
      if (cached) apply(cached);
      const { data } = await fetchWithRevalidate(summaryKey, fetcher, {
        ttlMs: DASHBOARD_TTL_MS,
        onFresh: apply,
      });
      return data;
    }

    const { data } = await fetchWithCache(summaryKey, fetcher, {
      ttlMs: DASHBOARD_TTL_MS,
    });
    apply(data);
    return data;
  },

  fetchDepartmentChart: async ({ revalidate = false, onFresh } = {}) => {
    const deptKey = KEYS.department();
    const apply = (rows) => {
      const chart = mapDepartmentChart(rows);
      set({ departmentChart: chart, departmentLoading: false });
      onFresh?.(chart);
    };

    const fetcher = async () => {
      const response = await API.get('/assets/department-distribution');
      return response.data?.success ? response.data.data : [];
    };

    if (revalidate) {
      const cached = peekCache(deptKey, DASHBOARD_TTL_MS);
      if (cached) apply(cached);
      const { data } = await fetchWithRevalidate(deptKey, fetcher, {
        ttlMs: DASHBOARD_TTL_MS,
        onFresh: (rows) => apply(rows),
      });
      return mapDepartmentChart(data);
    }

    const { data } = await fetchWithCache(deptKey, fetcher, {
      ttlMs: DASHBOARD_TTL_MS,
    });
    apply(data);
    return mapDepartmentChart(data);
  },

  fetchTop5AssetTypes: async ({ revalidate = false, onFresh } = {}) => {
    const top5Key = KEYS.top5();
    const apply = (rows) => {
      const chart = mapTop5Chart(rows);
      set({ top5AssetTypes: chart, top5Loading: false });
      onFresh?.(chart);
    };

    const fetcher = async () => {
      const response = await API.get('/assets/top-5-asset-types');
      return response.data?.success ? response.data.data : [];
    };

    if (revalidate) {
      const cached = peekCache(top5Key, DASHBOARD_TTL_MS);
      if (cached) apply(cached);
      const { data } = await fetchWithRevalidate(top5Key, fetcher, {
        ttlMs: DASHBOARD_TTL_MS,
        onFresh: (rows) => apply(rows),
      });
      return mapTop5Chart(data);
    }

    const { data } = await fetchWithCache(top5Key, fetcher, {
      ttlMs: DASHBOARD_TTL_MS,
    });
    apply(data);
    return mapTop5Chart(data);
  },

  fetchNotifications: async (empIntId, { revalidate = false, onFresh } = {}) => {
    if (!empIntId) {
      set({ notifications: [], notificationsLoading: false });
      return [];
    }

    const cacheKey = buildCacheKey(['dashboard', 'notifications', empIntId]);
    const apply = (alerts) => {
      set({ notifications: alerts, notificationsLoading: false });
      onFresh?.(alerts);
    };

    const fetcher = async () => {
      const response = await API.get(`/notifications/user/${empIntId}`);
      return transformNotifications(response.data?.data || []);
    };

    if (revalidate) {
      const cached = peekCache(cacheKey, DASHBOARD_TTL_MS);
      if (cached) apply(cached);
      const { data } = await fetchWithRevalidate(cacheKey, fetcher, {
        ttlMs: DASHBOARD_TTL_MS,
        onFresh: apply,
      });
      return data;
    }

    const { data } = await fetchWithCache(cacheKey, fetcher, {
      ttlMs: DASHBOARD_TTL_MS,
    });
    apply(data);
    return data;
  },

  loadDashboard: async (empIntId) => {
    await Promise.all([
      get().fetchMetrics({ revalidate: true }),
      get().fetchDepartmentChart({ revalidate: true }),
      get().fetchTop5AssetTypes({ revalidate: true }),
      get().fetchNotifications(empIntId, { revalidate: true }),
    ]);
  },

  setNotifications: (notifications) => set({ notifications }),
}));
