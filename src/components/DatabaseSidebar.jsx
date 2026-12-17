import { useState, useContext, useMemo, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useNavigation } from "../hooks/useNavigation";
import {
  buildFlatAccessMap,
  hasViewAccess,
  normalizeAppId,
  resolveInheritedAccess,
} from "../utils/accessLevel";
import { useLanguage } from "../contexts/LanguageContext";
import { AdminSettingsContext } from "../contexts/AdminSettingsContext";
import { useScrapApprovalStore } from "../store/useScrapApprovalStore";
import { useMaintenanceSupervisorStore } from "../store/useMaintenanceSupervisorStore";
import { prefetchReportByAppId } from "../utils/reportCache";
import { useWorkOrderStore } from "../store/useWorkOrderStore";
import { useMaintenanceApprovalStore } from "../store/useMaintenanceApprovalStore";
import { useSparePartListStore } from "../store/useSparePartListStore";
import { useSparePartApprovalStore } from "../store/useSparePartApprovalStore";
import { useSerialNumberPrintStore } from "../store/useSerialNumberPrintStore";
import { useAuditLogConfigStore } from "../store/useAuditLogConfigStore";
import { useInspectionApprovalStore } from "../store/useInspectionApprovalStore";
import { useInspectionViewStore } from "../store/useInspectionViewStore";
import { useEmployeeReportBreakdownStore } from "../store/useEmployeeReportBreakdownStore";
import { useReportBreakdownStore } from "../store/useReportBreakdownStore";
import { useScrapSalesStore } from "../store/useScrapSalesStore";
import { useAssetTypeStore } from "../store/useAssetTypeStore";
import { useDepartmentsStore } from "../store/useDepartmentsStore";
import { useBranchesStore } from "../store/useBranchesStore";
import { useVendorsStore } from "../store/useVendorsStore";
import { useUserRolesStore } from "../store/useUserRolesStore";
import { useCertificationsStore } from "../store/useCertificationsStore";
import { useTechCertApprovalsStore } from "../store/useTechCertApprovalsStore";
import { useTechnicianCertificatesStore } from "../store/useTechnicianCertificatesStore";
import { useGroupAssetStore } from "../store/useGroupAssetStore";
import { useInspectionFrequencyStore } from "../store/useInspectionFrequencyStore";
import { useInspectionChecklistsStore } from "../store/useInspectionChecklistsStore";
import { useJobMonitorStore } from "../store/useJobMonitorStore";
import { useMaintenanceConfigStore } from "../store/useMaintenanceConfigStore";
import { usePropertiesStore } from "../store/usePropertiesStore";
import { useBreakdownReasonCodesStore } from "../store/useBreakdownReasonCodesStore";
import { useTextMessagesStore } from "../store/useTextMessagesStore";
import { useAuthStore } from "../store/useAuthStore";
import { useAcmContextStore } from "../store/useAcmContextStore";
import { isRealEstateOrgId } from "../utils/realEstateOrg";
import {
  ensureDefaultDashboardNav,
  ensureUsersInMasterData,
  hideSidebarNavItems,
  sortMasterDataNavOrder,
  sortScrapNavOrder,
  sortAdminSettingsNavOrder,
  sortInspectionNavOrder,
} from "../utils/navigationDefaults";
import {
  isRealEstateOrg007Ui,
  REAL_ESTATE_ORG007_HIDDEN_NAV_APP_IDS,
  isProductionFeatureOrg,
  PRODUCTION_NAV_APP_IDS,
} from "../utils/tenantOrgFlags";
import { getActiveOrgId } from "../utils/acmContext";
import {
  Menu,
  Edit,
  Shield,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Package,
  Users,
  Settings,
  FileText,
  Building,
  Wrench,
  CheckSquare,
  BarChart3,
  UserCheck,
  ClipboardList,
  ClipboardCheck,
  Truck,
  Briefcase,
  Home,
  Database,
  Calendar,
  History,
  DollarSign,
  GitBranch,
  Link2,
  Zap,
  AlertTriangle,
  Tag,
  Gauge,
  Printer,
  Clock,
  Activity,
  MessageSquareText,
  FileCheck,
  Cpu,
  Factory,
  ListTree,
  SlidersHorizontal,
  FolderTree,
  Building2,
  Boxes,
} from "lucide-react";

const normalizeNavAppId = (id) =>
  id == null ? "" : String(id).trim().replace(/\s+/g, " ").toUpperCase();

const compactNavAppId = (id) =>
  id == null ? "" : String(id).trim().replace(/\s+/g, "").toUpperCase();

const resolveNavAppId = (appId) => compactNavAppId(appId) || normalizeNavAppId(appId);

const isAdminSettingsHub = (appId, label) =>
  resolveNavAppId(appId) === "ADMINSETTINGS" ||
  String(label || "").trim().toLowerCase() === "admin settings";

const EMPLOYEE_TECH_CERT_APP_IDS = [
  "TECHCERTUPLOAD",
  "TECHNICIANCERTIFICATES",
  "EMPLOYEE TECH CERTIFICATION",
];

const SYNTHETIC_APPROVAL_APP_IDS = new Set(
  [
    "MAINTENANCEAPPROVAL",
    "INSPECTIONAPPROVAL",
    "SCRAPMAINTENANCEAPPROVAL",
    "VENDORRENEWALAPPROVAL",
    "HR/MANAGERAPPROVAL",
  ].map((id) => normalizeNavAppId(id)),
);

function hasGroupedApprovalItems(items) {
  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (!node.children?.length) continue;
      const hasApprovalChild = node.children.some(
        (child) =>
          child.app_id &&
          SYNTHETIC_APPROVAL_APP_IDS.has(normalizeNavAppId(child.app_id)),
      );
      if (hasApprovalChild) return true;
      if (walk(node.children)) return true;
    }
    return false;
  };
  return walk(items);
}

const DEFAULT_NAV_GROUP_MEMBERS = {
  Maintenance: [
    "SUPERVISORAPPROVAL",
    "MAINTENANCESCHEDULE",
    "MAINTENANCEAPPROVAL",
  ],
  "Spare Parts": ["SPAREPARTS", "SPAREPARTLIST", "SPAREPARTAPPROVAL", "SPAREPARTISSUE"],
  Scrap: ["SCRAPASSETS", "SCRAPMAINTENANCEAPPROVAL", "SCRAPSALES"],
  Utilities: ["UTILITYMASTER", "UTILITYATMAPPING", "UTILITYCONSUMPTION"],
  Consumables: ["CONSUMABLESMASTER", "CONSUMABLESINVENTORY", "CONSUMABLESUSAGE"],
  Inventory: [
    "INVENTORYCATEGORY",
    "ITEMBRAND",
    "ITEMMANUFACTURERS",
    "ITEMMODELS",
    "ATTRIBUTES",
    "ITEMSMASTER",
    "ITEMATTRIBUTES",
    "ITEMCATMAP",
    "SUPPLIERS",
  ],
  Inspection: [
    "INSPECTIONAPPROVAL",
    "INSPECTIONVIEW",
    "INSPECTION",
  ],
  "Admin Settings": ["AUDITLOGS", "AUDITLOGCONFIG"],
  "Asset Assignment": ["DEPTASSIGNMENT", "EMPASSIGNMENT"],
  "Master Data": [
    "ASSETTYPES",
    "BRANCHES",
    "BRANCHDEPTMAPPING",
    "AUDITATMAPPING",
    "DEPARTMENTS",
    "DEPARTMENTSADMIN",
    "DEPARTMENTSASSET",
    "ROLES",
    "USERS",
    "USERROLES",
    "PRODSERV",
    "VENDORS",
    "SPAREPARTSCONFIG",
    "SPAREPARTMASTER",
    "MAINTENANCESCHEDULE",
  ],
  Reports: [
    "ASSETLIFECYCLEREPORT",
    "ASSETREPORT",
    "MAINTENANCEHISTORY",
    "ASSETVALUATION",
    "ASSETWORKFLOWHISTORY",
    "BREAKDOWNHISTORY",
    "USAGEBASEDASSETREPORT",
    "REOPENEDBREAKDOWNS",
    "SLAREPORT",
    "QAAUDITREPORT",
    "AUDITREPORT",
    "CONSOLIDATEDASSETREPORT",
    "SLAVENDORPERFORMANCE",
    "CONSUMABLESREPORT",
    "MAINTENANCESTATUSREPORT",
    "UPCOMINGMAINTENANCESCHEDULE",
    "OUTOFSTOCKREPORT",
    "PURCHASEREQUIREMENTREPORT",
    "WORKFORCEREPORT",
    "SPAREPARTSREPORT",
    "SPAREPARTMGMT",
    "UTILITYREPORT",
  ],
};

const isNavGroup = (item) =>
  Boolean(
    item?.is_group === true ||
    item?.is_group === 1 ||
    item?.is_group === "Yes" ||
    item?.children?.length,
  );

const getNavItemKey = (item) =>
  item?.combineKey || item?.id || `${item?.app_id || "group"}-${item?.label || ""}`;

const SIDEBAR_MENU_GROUPS = [
  {
    id: "synthetic-approvals",
    app_id: "APPROVALS",
    label: "Approvals",
    children: [
      { app_id: "MAINTENANCEAPPROVAL", label: "Maintenance Approval" },
      { app_id: "INSPECTIONAPPROVAL", label: "Inspection Approval" },
      { app_id: "SCRAPMAINTENANCEAPPROVAL", label: "Scrap Approval" },
      { app_id: "VENDORRENEWALAPPROVAL", label: "Vendor Renewal Approval" },
      { app_id: "HR/MANAGERAPPROVAL", label: "HR/Manager Approval" },
    ],
  },
  {
    id: "synthetic-certificates",
    app_id: "CERTIFICATESGROUP",
    label: "Certificates",
    children: [
      { app_id: "CERTIFICATIONS", label: "Certificates" },
      {
        app_id: "EMPLOYEE TECH CERTIFICATION",
        label: "Employee Tech Certificate",
        aliases: EMPLOYEE_TECH_CERT_APP_IDS.filter(
          (id) => id !== "EMPLOYEE TECH CERTIFICATION"
        ),
      },
    ],
  },
  {
    id: "synthetic-report-breakdown",
    app_id: "REPORTBREAKDOWNGROUP",
    label: "Report Breakdown",
    children: [
      { app_id: "REPORTBREAKDOWN", label: "Report Breakdown" },
      {
        app_id: "EMPLOYEE REPORT BREAKDOWN",
        label: "Employee Report Breakdown",
        aliases: ["EMPLOYEEREPORTBREAKDOWN"],
        inheritAccessFrom: "REPORTBREAKDOWN",
      },
    ],
  },
];

function flattenNavItems(items, result = []) {
  if (!items?.length) return result;
  for (const item of items) {
    result.push(item);
    if (item.children?.length) {
      flattenNavItems(item.children, result);
    }
  }
  return result;
}

function removeAppIdsFromTree(items, appIdSet) {
  if (!items?.length) return [];
  return items
    .filter((item) => !appIdSet.has(normalizeNavAppId(item.app_id)))
    .map((item) => ({
      ...item,
      children: item.children?.length
        ? removeAppIdsFromTree(item.children, appIdSet)
        : item.children,
    }));
}

function resolveChildAccess(accessMap, childDef) {
  const candidateAppIds = [childDef.app_id, ...(childDef.aliases || [])];

  for (const appId of candidateAppIds) {
    const level = resolveInheritedAccess(
      (id) => accessMap.get(id),
      appId
    );
    if (hasViewAccess(level)) return level;
  }

  if (childDef.inheritAccessFrom) {
    const inherited = resolveInheritedAccess(
      (id) => accessMap.get(id),
      childDef.inheritAccessFrom
    );
    if (hasViewAccess(inherited)) return inherited;
  }

  return null;
}

function findNavMatch(flatItems, appIds, usedIds) {
  for (const appId of appIds) {
    const match = flatItems.find(
      (item) =>
        normalizeNavAppId(item.app_id) === normalizeNavAppId(appId) &&
        !usedIds.has(item.id)
    );
    if (match) return match;
  }
  return null;
}

function collectGroupChildren(flatItems, groupDef, accessMap, options = {}) {
  const { forceAllChildren = false, fallbackAccessLevel = null } = options;
  const children = [];
  const usedIds = new Set();
  const employeeTechCertIds = new Set(
    EMPLOYEE_TECH_CERT_APP_IDS.map((id) => normalizeNavAppId(id))
  );

  for (const childDef of groupDef.children) {
    const candidateAppIds = [childDef.app_id, ...(childDef.aliases || [])];

    if (employeeTechCertIds.has(normalizeNavAppId(childDef.app_id))) {
      if (
        children.some((child) =>
          employeeTechCertIds.has(normalizeNavAppId(child.app_id))
        )
      ) {
        continue;
      }
    }

    const match = findNavMatch(flatItems, candidateAppIds, usedIds);
    const accessLevel =
      resolveChildAccess(accessMap, childDef) ||
      match?.access_level ||
      (forceAllChildren ? fallbackAccessLevel : null);

    if (!hasViewAccess(accessLevel)) continue;

    if (match) usedIds.add(match.id);

    children.push({
      ...(match || {}),
      id:
        match?.id ||
        `synthetic-child-${normalizeNavAppId(childDef.app_id)}`,
      app_id: childDef.app_id,
      label: childDef.label || match?.label,
      access_level: accessLevel,
      is_group: false,
      children: undefined,
      seq: match?.seq,
    });
  }

  return children;
}

const normalizeGroupLabel = (label) =>
  String(label || "").trim().toLowerCase();

const CANONICAL_GROUP_LABELS = {
  maintainance: "maintenance",
};

function canonicalGroupLabel(label) {
  const normalized = normalizeGroupLabel(label);
  return CANONICAL_GROUP_LABELS[normalized] || normalized;
}

function findNavGroupByLabel(items, groupLabel) {
  const canonical = canonicalGroupLabel(groupLabel);
  return items.find(
    (item) => isNavGroup(item) && canonicalGroupLabel(item.label) === canonical,
  );
}

function isSyntheticNavGroup(item) {
  const id = String(item?.id || "");
  return (
    id.startsWith("ensure-") ||
    id.startsWith("repair-") ||
    id.startsWith("synthetic-")
  );
}

function isJobRoleConfiguredGroup(item) {
  return (
    isNavGroup(item) &&
    !isAdminSettingsHub(item.app_id, item.label) &&
    !isSyntheticNavGroup(item)
  );
}

function isNavMemberGrouped(items, member, groupLabel) {
  const canonical = canonicalGroupLabel(groupLabel);
  return items.some(
    (parent) =>
      isNavGroup(parent) &&
      canonicalGroupLabel(parent.label) === canonical &&
      (parent.children || []).some(
        (child) =>
          normalizeNavAppId(child.app_id) === normalizeNavAppId(member.app_id),
      ),
  );
}

/** True when app_id is already nested under any sidebar group (any label). */
function isNavMemberUnderAnyGroup(items, member) {
  const memberKey = normalizeNavAppId(member.app_id);
  const walk = (nodes) => {
    for (const item of nodes || []) {
      if (!isNavGroup(item)) continue;
      if (
        (item.children || []).some(
          (child) => normalizeNavAppId(child.app_id) === memberKey,
        )
      ) {
        return true;
      }
      if (walk(item.children)) return true;
    }
    return false;
  };
  return walk(items);
}

function getDbMenuGroupLabels(items) {
  const labels = new Set();
  const walk = (nodes) => {
    for (const item of nodes || []) {
      if (isNavGroup(item)) {
        labels.add(normalizeGroupLabel(item.label));
      }
      if (item.children?.length) walk(item.children);
    }
  };
  walk(items);
  return labels;
}

function getGroupedAppIdsForDefs(groupDefs) {
  const groupedAppIds = new Set();
  groupDefs.forEach((group) => {
    group.children.forEach((child) => {
      groupedAppIds.add(normalizeNavAppId(child.app_id));
      (child.aliases || []).forEach((alias) =>
        groupedAppIds.add(normalizeNavAppId(alias))
      );
    });
  });
  return groupedAppIds;
}

function pruneEmptyGroups(items) {
  if (!items?.length) return items;
  return items
    .map((item) => ({
      ...item,
      children: item.children?.length
        ? pruneEmptyGroups(item.children)
        : item.children,
    }))
    .filter((item) => !isNavGroup(item) || item.children?.length);
}

function dedupeTopLevelNavItems(items) {
  if (!items?.length) return items;

  const merged = [];
  const indexByKey = new Map();

  for (const item of items) {
    const key = isNavGroup(item)
      ? `group:${canonicalGroupLabel(item.label)}`
      : `app:${normalizeNavAppId(item.app_id) || item.id}`;

    if (!indexByKey.has(key)) {
      indexByKey.set(key, merged.length);
      merged.push(item);
      continue;
    }

    const existingIndex = indexByKey.get(key);
    const existing = merged[existingIndex];
    if (!isNavGroup(item) || !isNavGroup(existing) || !item.children?.length) {
      continue;
    }

    const childKeys = new Set(
      (existing.children || []).map(
        (child) => normalizeNavAppId(child.app_id) || String(child.id || ""),
      ),
    );
    const extraChildren = item.children.filter((child) => {
      const childKey = normalizeNavAppId(child.app_id) || String(child.id || "");
      return childKey && !childKeys.has(childKey);
    });

    if (extraChildren.length) {
      merged[existingIndex] = {
        ...existing,
        label: isSyntheticNavGroup(existing) ? item.label : existing.label,
        children: [...(existing.children || []), ...extraChildren],
      };
    }
  }

  return merged;
}

function rebuildNavigationTree(items) {
  const flat = flattenNavItems(items);
  const byId = new Map();

  flat.forEach((item) => {
    byId.set(item.id, { ...item, children: [] });
  });

  const roots = [];
  const seenRoots = new Set();

  flat.forEach((item) => {
    const node = byId.get(item.id);
    const parentKey = item.parent_id;

    if (parentKey) {
      const parent =
        byId.get(parentKey) ||
        [...byId.values()].find(
          (candidate) => candidate.combineKey === parentKey,
        );
      if (parent) {
        parent.children.push(node);
        return;
      }
    }

    if (!seenRoots.has(node.id)) {
      seenRoots.add(node.id);
      roots.push(node);
    }
  });

  return roots.sort((a, b) => (a.seq ?? 9999) - (b.seq ?? 9999));
}

function stripOrphanedTopLevelDuplicates(items) {
  const nestedChildKeys = new Set();

  const collectChildKeys = (nodes) => {
    for (const node of nodes || []) {
      if (!node.children?.length) continue;
      for (const child of node.children) {
        const key = normalizeNavAppId(child.app_id) || String(child.id || "");
        if (key) nestedChildKeys.add(key);
        collectChildKeys([child]);
      }
    }
  };

  collectChildKeys(items);

  return items.filter((item) => {
    if (isNavGroup(item)) return true;
    const key = normalizeNavAppId(item.app_id) || String(item.id || "");
    return !nestedChildKeys.has(key);
  });
}

function normalizeNavigationTree(items) {
  if (!items?.length) return items;

  const hasNestedGroups = items.some((item) => item.children?.length > 0);
  const hasParentRefs = items.some((item) => item.parent_id);

  let tree = items;

  if (!hasNestedGroups && hasParentRefs) {
    tree = rebuildNavigationTree(items);
  }

  tree = stripOrphanedTopLevelDuplicates(tree);

  return pruneEmptyGroups(tree);
}

const TOP_LEVEL_APPROVAL_APP_IDS = new Set([
  "VENDORRENEWALAPPROVAL",
  "HR/MANAGERAPPROVAL",
]);

function flattenApprovalsGroup(items) {
  const approvalsGroup = items.find(
    (item) =>
      isNavGroup(item) && normalizeGroupLabel(item.label) === "approvals",
  );
  if (!approvalsGroup) return items;

  const topLevelChildren = [];
  const nestedChildren = [];

  for (const child of approvalsGroup.children || []) {
    const appKey = normalizeNavAppId(child.app_id);
    if (TOP_LEVEL_APPROVAL_APP_IDS.has(appKey)) {
      topLevelChildren.push({ ...child, is_group: false, children: undefined });
    } else {
      nestedChildren.push({ ...child, is_group: false, children: undefined });
    }
  }

  let next = items.filter(
    (item) =>
      !(isNavGroup(item) && normalizeGroupLabel(item.label) === "approvals"),
  );

  for (const child of topLevelChildren) {
    const appKey = normalizeNavAppId(child.app_id);
    if (
      !next.some(
        (item) => normalizeNavAppId(item.app_id) === appKey,
      )
    ) {
      next.push(child);
    }
  }

  if (nestedChildren.length) {
    next = repairOrphanedNavGroups([...next, ...nestedChildren]);
  }

  return next;
}

/** Hide Reopened Breakdowns from sidebar (product request — menu item removed). */
function hideReopenedBreakdowns(items) {
  if (!items?.length) return items;

  const reopenKey = normalizeNavAppId("REOPENEDBREAKDOWNS");

  const stripReopened = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          return {
            ...item,
            children: stripReopened(item.children),
          };
        }
        if (normalizeNavAppId(item.app_id) === reopenKey) return null;
        return item;
      })
      .filter(Boolean);

  return stripReopened(items);
}

/** Production suite: manufacturing tenant + NGP (ORG003) / KMCH (ORG004). */
function hideProductionNavForOtherOrgs(items) {
  if (!items?.length || isProductionFeatureOrg(getActiveOrgId())) return items;

  const hidden = new Set(PRODUCTION_NAV_APP_IDS.map((id) => normalizeNavAppId(id)));

  const strip = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          const children = strip(item.children);
          const label = String(item.label || item.text || item.name || "").toLowerCase();
          if (
            (!children || children.length === 0) &&
            label.includes("production")
          ) {
            return null;
          }
          return { ...item, children };
        }
        if (hidden.has(normalizeNavAppId(item.app_id))) return null;
        const label = String(item.label || item.text || item.name || "").toLowerCase();
        if (label.includes("production dashboard") || label === "production") return null;
        return item;
      })
      .filter(Boolean);

  return strip(items);
}

/** Real Estate ORG007 only: strip Utilities, Consumables, Asset Workflow History. */
function hideRealEstateOrg007Nav(items) {
  if (!items?.length || !isRealEstateOrg007Ui(getActiveOrgId())) return items;

  const hidden = new Set(
    REAL_ESTATE_ORG007_HIDDEN_NAV_APP_IDS.map((id) => normalizeNavAppId(id)),
  );

  const strip = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          const children = strip(item.children);
          const label = String(item.label || item.text || item.name || "").toLowerCase();
          // Drop empty Utilities / Consumables groups even if children were already empty
          if (
            (!children || children.length === 0) &&
            (label.includes("utilit") || label.includes("consumable"))
          ) {
            return null;
          }
          return { ...item, children };
        }
        if (hidden.has(normalizeNavAppId(item.app_id))) return null;
        return item;
      })
      .filter(Boolean);

  return strip(items);
}

/** Move Spare Part consumption report from Spare Parts into the Reports menu group. */
function moveSparePartConsumptionReportToReports(items) {
  if (!items?.length) return items;

  const mgmtKey = normalizeNavAppId("SPAREPARTMGMT");
  let mgmtItem = null;

  const stripMgmt = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          const children = stripMgmt(item.children);
          const removed = (children || []).find(
            (child) => normalizeNavAppId(child.app_id) === mgmtKey,
          );
          if (removed) {
            mgmtItem = mgmtItem || removed;
          }
          return {
            ...item,
            children: (children || []).filter(
              (child) => normalizeNavAppId(child.app_id) !== mgmtKey,
            ),
          };
        }

        if (normalizeNavAppId(item.app_id) === mgmtKey) {
          mgmtItem = mgmtItem || item;
          return null;
        }

        return item;
      })
      .filter(Boolean);

  let result = stripMgmt(items);
  if (!mgmtItem) return result;

  mgmtItem = {
    ...mgmtItem,
    label: "Spare part consumption report",
    is_group: false,
    children: undefined,
  };

  const reportsGroup = findNavGroupByLabel(result, "Reports");
  if (!reportsGroup) {
    return [...result, mgmtItem];
  }

  const alreadyInReports = (reportsGroup.children || []).some(
    (child) => normalizeNavAppId(child.app_id) === mgmtKey,
  );
  if (alreadyInReports) {
    return result.map((item) => {
      if (!isNavGroup(item) || canonicalGroupLabel(item.label) !== "reports") {
        return item;
      }
      return {
        ...item,
        children: (item.children || []).map((child) =>
          normalizeNavAppId(child.app_id) === mgmtKey
            ? { ...child, label: "Spare part consumption report" }
            : child,
        ),
      };
    });
  }

  result = result.map((item) => {
    if (!isNavGroup(item) || canonicalGroupLabel(item.label) !== "reports") {
      return item;
    }
    return {
      ...item,
      children: [...(item.children || []), mgmtItem],
    };
  });

  return result;
}

/** Move Spare Part Lot / List / Approval into a top-level Spare Parts group. */
function moveSparePartsMenusToGroup(items) {
  if (!items?.length) return items;

  const memberKeys = ["SPAREPARTS", "SPAREPARTLIST", "SPAREPARTAPPROVAL", "SPAREPARTISSUE"].map(
    normalizeNavAppId,
  );
  const collected = new Map();

  const stripMembers = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          const children = stripMembers(item.children);
          for (const child of children || []) {
            const key = normalizeNavAppId(child.app_id);
            if (memberKeys.includes(key) && !collected.has(key)) {
              collected.set(key, { ...child, is_group: false, children: undefined });
            }
          }
          return {
            ...item,
            children: (children || []).filter(
              (child) => !memberKeys.includes(normalizeNavAppId(child.app_id)),
            ),
          };
        }

        const key = normalizeNavAppId(item.app_id);
        if (memberKeys.includes(key)) {
          if (!collected.has(key)) {
            collected.set(key, { ...item, is_group: false, children: undefined });
          }
          return null;
        }

        return item;
      })
      .filter(Boolean);

  let result = stripMembers(items);
  if (!collected.size) return result;

  const orderedChildren = memberKeys
    .map((key) => collected.get(key))
    .filter(Boolean)
    .map((item) => {
      if (normalizeNavAppId(item.app_id) === "SPAREPARTS") {
        return { ...item, label: "Spare Part Lot" };
      }
      return item;
    });

  const existing = findNavGroupByLabel(result, "Spare Parts");
  if (existing) {
    const existingKeys = new Set(
      (existing.children || []).map((c) => normalizeNavAppId(c.app_id)),
    );
    const mergedChildren = [
      ...(existing.children || []),
      ...orderedChildren.filter(
        (c) => !existingKeys.has(normalizeNavAppId(c.app_id)),
      ),
    ];
    mergedChildren.sort((a, b) => {
      const rankA = memberKeys.indexOf(normalizeNavAppId(a.app_id));
      const rankB = memberKeys.indexOf(normalizeNavAppId(b.app_id));
      return (rankA >= 0 ? rankA : 1000) - (rankB >= 0 ? rankB : 1000);
    });

    return result.map((item) => {
      if (
        !isNavGroup(item) ||
        canonicalGroupLabel(item.label) !== "spare parts"
      ) {
        return item;
      }
      return { ...item, label: "Spare Parts", children: mergedChildren };
    });
  }

  const group = {
    id: "ensure-spare-parts",
    label: "Spare Parts",
    is_group: true,
    seq: Math.min(...orderedChildren.map((m) => m.seq ?? 9999)),
    access_level: orderedChildren[0]?.access_level || "A",
    children: orderedChildren,
  };

  return [...result, group];
}

function ensureSparePartIssueMenu(items) {
  if (!items?.length) return items;

  const inject = (nodes) =>
    nodes.map((item) => {
      if (isNavGroup(item) && canonicalGroupLabel(item.label) === "spare parts") {
        const children = [...(item.children || [])];
        const hasIssue = children.some(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTISSUE",
        );
        const listItem = children.find(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTLIST",
        );
        if (hasIssue || !listItem) {
          return { ...item, children };
        }

        const issueItem = {
          id: "ensure-spare-part-issue",
          app_id: "SPAREPARTISSUE",
          label: "Spare Part Issue",
          is_group: false,
          children: undefined,
          access_level: listItem.access_level || "A",
          seq: 4,
        };
        const approvalIdx = children.findIndex(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTAPPROVAL",
        );
        const nextChildren = [...children];
        if (approvalIdx >= 0) {
          nextChildren.splice(approvalIdx + 1, 0, issueItem);
        } else {
          nextChildren.push(issueItem);
        }
        return { ...item, children: nextChildren };
      }
      if (item.children?.length) {
        return { ...item, children: inject(item.children) };
      }
      return item;
    });

  return inject(items);
}

function ensureSparePartManagementMenu(items) {
  if (!items?.length) return items;

  const inject = (nodes) =>
    nodes.map((item) => {
      if (isNavGroup(item) && canonicalGroupLabel(item.label) === "reports") {
        const children = [...(item.children || [])];
        const hasMgmt = children.some(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTMGMT",
        );
        if (hasMgmt) {
          return {
            ...item,
            children: children.map((child) =>
              normalizeNavAppId(child.app_id) === "SPAREPARTMGMT"
                ? { ...child, label: "Spare part consumption report" }
                : child,
            ),
          };
        }

        const anchor =
          children.find((child) => normalizeNavAppId(child.app_id) === "SPAREPARTSREPORT") ||
          children.find((child) => normalizeNavAppId(child.app_id) === "PURCHASEREQUIREMENTREPORT") ||
          children[children.length - 1];
        if (!anchor) {
          return { ...item, children };
        }

        const mgmtItem = {
          id: "ensure-spare-part-consumption-report",
          app_id: "SPAREPARTMGMT",
          label: "Spare part consumption report",
          is_group: false,
          children: undefined,
          access_level: anchor.access_level || "A",
          seq: (anchor.seq || 16) + 1,
        };
        return { ...item, children: [...children, mgmtItem] };
      }
      if (item.children?.length) {
        return { ...item, children: inject(item.children) };
      }
      return item;
    });

  return inject(items);
}

function ensureSparePartMasterMenu(items) {
  if (!items?.length) return items;

  const inject = (nodes) =>
    nodes.map((item) => {
      if (isNavGroup(item) && canonicalGroupLabel(item.label) === "master data") {
        const children = [...(item.children || [])];
        const hasMaster = children.some(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTMASTER",
        );
        if (hasMaster) {
          return { ...item, children };
        }

        const configItem = children.find(
          (child) => normalizeNavAppId(child.app_id) === "SPAREPARTSCONFIG",
        );
        if (!configItem) {
          return { ...item, children };
        }

        const masterItem = {
          id: "ensure-spare-part-master",
          app_id: "SPAREPARTMASTER",
          label: "Spare Part",
          is_group: false,
          children: undefined,
          access_level: configItem.access_level || "A",
          seq: (configItem.seq ?? 8) + 1,
        };
        const idx = children.indexOf(configItem);
        const nextChildren = [...children];
        nextChildren.splice(idx + 1, 0, masterItem);
        return { ...item, children: nextChildren };
      }
      if (item.children?.length) {
        return { ...item, children: inject(item.children) };
      }
      return item;
    });

  return inject(items);
}

function ensureUtilityReportMenu(items) {
  if (!items?.length) return items;

  const inject = (nodes) =>
    nodes.map((item) => {
      if (isNavGroup(item) && canonicalGroupLabel(item.label) === "reports") {
        const children = [...(item.children || [])];
        if (children.some((child) => normalizeNavAppId(child.app_id) === "UTILITYREPORT")) {
          return { ...item, children };
        }
        const anchor = children[children.length - 1];
        children.push({
          id: "ensure-utility-report",
          app_id: "UTILITYREPORT",
          label: "Utility Consumption Report",
          is_group: false,
          children: undefined,
          access_level: anchor?.access_level || "A",
          seq: (anchor?.seq || 20) + 1,
        });
        return { ...item, children };
      }
      if (item.children?.length) {
        return { ...item, children: inject(item.children) };
      }
      return item;
    });

  return inject(items);
}

const UTILITY_MENU_DEFS = [
  { app_id: "UTILITYMASTER", label: "Utility Master", seq: 1 },
  { app_id: "UTILITYATMAPPING", label: "Utility – Asset Type Mapping", seq: 2 },
  { app_id: "UTILITYCONSUMPTION", label: "Record Consumption", seq: 3 },
];

const CONSUMABLES_MENU_DEFS = [
  { app_id: "CONSUMABLESMASTER", label: "Consumables", seq: 1 },
  { app_id: "CONSUMABLESINVENTORY", label: "Consumables Inventory", seq: 2 },
  { app_id: "CONSUMABLESUSAGE", label: "Consumables Usage", seq: 3 },
];

/** All inventory apps (kept in nav tree for RBAC / tab gating). */
const INVENTORY_MENU_DEFS = [
  { app_id: "INVENTORYCATEGORY", label: "Catalog", seq: 1 },
  { app_id: "ITEMSMASTER", label: "Items", seq: 2 },
  { app_id: "SUPPLIERS", label: "Suppliers", seq: 3 },
  { app_id: "ITEMBRAND", label: "Brands", seq: 4 },
  { app_id: "ATTRIBUTES", label: "Attributes", seq: 5 },
  { app_id: "ITEMATTRIBUTES", label: "Item Attributes", seq: 6 },
  { app_id: "ITEMCATMAP", label: "Item Category Map", seq: 7 },
  { app_id: "ITEMMANUFACTURERS", label: "Manufacturers", seq: 8 },
  { app_id: "ITEMMODELS", label: "Item Models", seq: 9 },
];

/** Only these appear as Inventory sidebar children. */
const INVENTORY_HUB_APP_IDS = new Set(
  ["INVENTORYCATEGORY", "ITEMSMASTER", "SUPPLIERS"].map(normalizeNavAppId),
);

const INVENTORY_CATALOG_APP_IDS = new Set(
  [
    "INVENTORYCATEGORY",
    "ITEMBRAND",
    "ITEMMANUFACTURERS",
    "ITEMMODELS",
    "ATTRIBUTES",
  ].map(normalizeNavAppId),
);

/** Build the 3-hub Inventory submenu for display (RBAC apps remain in the tree). */
function getInventoryHubChildrenForDisplay(children = []) {
  const byApp = new Map(
    (children || []).map((c) => [normalizeNavAppId(c.app_id), c]),
  );
  const hubs = [];

  const catalogSeed =
    byApp.get("INVENTORYCATEGORY") ||
    [...INVENTORY_CATALOG_APP_IDS]
      .map((id) => byApp.get(id))
      .find(Boolean);
  if (catalogSeed) {
    hubs.push({
      ...catalogSeed,
      id: catalogSeed.id || "inventory-hub-catalog",
      app_id: "INVENTORYCATEGORY",
      label: "Catalog",
    });
  }

  const items = byApp.get("ITEMSMASTER");
  if (items) {
    hubs.push({ ...items, label: "Items", app_id: "ITEMSMASTER" });
  }

  const suppliers = byApp.get("SUPPLIERS");
  if (suppliers) {
    hubs.push({ ...suppliers, label: "Suppliers", app_id: "SUPPLIERS" });
  }

  return hubs;
}

/**
 * Ensure a menu group + its screens appear for admin/master-data users
 * even when tenant nav has not been backfilled yet.
 */
function ensureMenuGroup(items, { defs, groupLabel, groupSeq, idPrefix }) {
  if (!items?.length) return items;

  const flat = flattenNavItems(items);
  const existingKeys = new Set(
    flat
      .filter((item) => item.app_id)
      .map((item) => normalizeNavAppId(item.app_id)),
  );

  const hasAny = defs.some((def) =>
    existingKeys.has(normalizeNavAppId(def.app_id)),
  );
  let group = findNavGroupByLabel(items, groupLabel);

  if (hasAny && group) {
    const childKeys = new Set(
      (group.children || []).map((child) => normalizeNavAppId(child.app_id)),
    );
    const missing = defs.filter(
      (def) => !childKeys.has(normalizeNavAppId(def.app_id)),
    );
    if (!missing.length) return items;
  }

  // Only regroup items that already exist in the role nav.
  // Do NOT invent Utilities/Consumables just because Master Data / Admin Settings exist —
  // that undoes intentional Job Role removals (e.g. Real Estate tenant).
  if (!hasAny) return items;

  const accessLevel =
    group?.access_level ||
    findNavGroupByLabel(items, "Master Data")?.access_level ||
    findNavGroupByLabel(items, "Admin Settings")?.access_level ||
    "A";

  const children = [...(group?.children || [])];
  for (const def of defs) {
    const key = normalizeNavAppId(def.app_id);
    if (children.some((child) => normalizeNavAppId(child.app_id) === key)) {
      continue;
    }
    const fromFlat = flat.find(
      (item) => normalizeNavAppId(item.app_id) === key,
    );
    children.push({
      id: fromFlat?.id || `ensure-${idPrefix}-${key}`,
      app_id: def.app_id,
      label: fromFlat?.label || def.label,
      is_group: false,
      children: undefined,
      access_level: fromFlat?.access_level || accessLevel,
      seq: fromFlat?.seq ?? def.seq,
    });
  }

  children.sort((a, b) => {
    const rankA = defs.findIndex(
      (d) => normalizeNavAppId(d.app_id) === normalizeNavAppId(a.app_id),
    );
    const rankB = defs.findIndex(
      (d) => normalizeNavAppId(d.app_id) === normalizeNavAppId(b.app_id),
    );
    const safeA = rankA >= 0 ? rankA : 1000;
    const safeB = rankB >= 0 ? rankB : 1000;
    if (safeA !== safeB) return safeA - safeB;
    return (a.seq ?? 9999) - (b.seq ?? 9999);
  });

  const ensuredGroup = {
    id: group?.id || `ensure-${idPrefix}`,
    label: groupLabel,
    is_group: true,
    seq: group?.seq ?? groupSeq,
    access_level: accessLevel,
    children,
  };

  const withoutLoose = items.filter(
    (item) =>
      isNavGroup(item) ||
      !defs.some(
        (def) => normalizeNavAppId(def.app_id) === normalizeNavAppId(item.app_id),
      ),
  );

  if (group) {
    const groupKey = canonicalGroupLabel(groupLabel);
    return withoutLoose.map((item) =>
      isNavGroup(item) && canonicalGroupLabel(item.label) === groupKey
        ? ensuredGroup
        : item,
    );
  }

  return [...withoutLoose, ensuredGroup];
}

function ensureUtilityMenus(items) {
  return ensureMenuGroup(items, {
    defs: UTILITY_MENU_DEFS,
    groupLabel: "Utilities",
    groupSeq: 12,
    idPrefix: "utilities",
  });
}

function ensureConsumablesMenus(items) {
  return ensureMenuGroup(items, {
    defs: CONSUMABLES_MENU_DEFS,
    groupLabel: "Consumables",
    groupSeq: 13,
    idPrefix: "consumables",
  });
}

function ensureInventoryMenus(items) {
  return ensureMenuGroup(items, {
    defs: INVENTORY_MENU_DEFS,
    groupLabel: "Inventory",
    groupSeq: 15,
    idPrefix: "inventory",
  });
}

/** Keep Item Brand / Items Master under Inventory (not Master Data). */
function moveInventoryItemMenusToGroup(items) {
  if (!items?.length) return items;

  const memberKeys = [
    "ITEMBRAND",
    "ITEMSMASTER",
    "ATTRIBUTES",
    "ITEMATTRIBUTES",
    "ITEMCATMAP",
    "ITEMMANUFACTURERS",
    "ITEMMODELS",
    "SUPPLIERS",
  ].map(normalizeNavAppId);
  const collected = new Map();

  const stripMembers = (nodes) =>
    (nodes || [])
      .map((item) => {
        if (isNavGroup(item)) {
          const children = stripMembers(item.children);
          for (const child of children || []) {
            const key = normalizeNavAppId(child.app_id);
            if (memberKeys.includes(key) && !collected.has(key)) {
              collected.set(key, { ...child, is_group: false, children: undefined });
            }
          }
          return {
            ...item,
            children: (children || []).filter(
              (child) => !memberKeys.includes(normalizeNavAppId(child.app_id)),
            ),
          };
        }

        const key = normalizeNavAppId(item.app_id);
        if (memberKeys.includes(key)) {
          if (!collected.has(key)) {
            collected.set(key, { ...item, is_group: false, children: undefined });
          }
          return null;
        }
        return item;
      })
      .filter(Boolean);

  let result = stripMembers(items);
  if (!collected.size) return result;

  const labelByApp = {
    ITEMSMASTER: "Items",
    INVENTORYCATEGORY: "Catalog",
    SUPPLIERS: "Suppliers",
    ITEMBRAND: "Brands",
    ATTRIBUTES: "Attributes",
    ITEMATTRIBUTES: "Item Attributes",
    ITEMCATMAP: "Item Category Map",
    ITEMMANUFACTURERS: "Manufacturers",
    ITEMMODELS: "Item Models",
  };
  const orderedChildren = memberKeys
    .map((key) => collected.get(key))
    .filter(Boolean)
    .map((item) => ({
      ...item,
      label: labelByApp[normalizeNavAppId(item.app_id)] || item.label,
    }));

  const existing = findNavGroupByLabel(result, "Inventory");
  if (existing) {
    const existingKeys = new Set(
      (existing.children || []).map((c) => normalizeNavAppId(c.app_id)),
    );
    const mergedChildren = [
      ...(existing.children || []),
      ...orderedChildren.filter(
        (c) => !existingKeys.has(normalizeNavAppId(c.app_id)),
      ),
    ];
    const inventoryOrder = INVENTORY_MENU_DEFS.map((d) =>
      normalizeNavAppId(d.app_id),
    );
    mergedChildren.sort((a, b) => {
      const rankA = inventoryOrder.indexOf(normalizeNavAppId(a.app_id));
      const rankB = inventoryOrder.indexOf(normalizeNavAppId(b.app_id));
      return (rankA >= 0 ? rankA : 1000) - (rankB >= 0 ? rankB : 1000);
    });

    return result.map((item) => {
      if (
        !isNavGroup(item) ||
        canonicalGroupLabel(item.label) !== "inventory"
      ) {
        return item;
      }
      return { ...item, label: "Inventory", children: mergedChildren };
    });
  }

  return [
    ...result,
    {
      id: "ensure-inventory-items",
      label: "Inventory",
      is_group: true,
      seq: 15,
      access_level: orderedChildren[0]?.access_level || "A",
      children: orderedChildren,
    },
  ];
}

function ensureDomainNavGroups(items) {
  const flat = flattenNavItems(items);
  let result = [...items];

  for (const [groupLabel, appIds] of Object.entries(DEFAULT_NAV_GROUP_MEMBERS)) {
    const groupKey = canonicalGroupLabel(groupLabel);
    const memberKeys = appIds.map(normalizeNavAppId);

    let group = findNavGroupByLabel(result, groupLabel);

    const looseMembers = flat.filter(
      (item) =>
        !isNavGroup(item) &&
        item.app_id &&
        memberKeys.includes(normalizeNavAppId(item.app_id)) &&
        !isNavMemberGrouped(result, item, groupLabel) &&
        !isNavMemberUnderAnyGroup(result, item),
    );

    if (!looseMembers.length) continue;

    if (!group) {
      group = {
        id: `ensure-${groupKey}`,
        label: groupLabel,
        is_group: true,
        seq: Math.min(...looseMembers.map((m) => m.seq ?? 9999)),
        access_level: looseMembers[0].access_level,
        children: [],
      };
      result.push(group);
    } else {
      group = {
        ...group,
        children: [...(group.children || [])],
      };
      result = result.map((item) =>
        isNavGroup(item) &&
        canonicalGroupLabel(item.label) === groupKey
          ? group
          : item,
      );
    }

    for (const member of looseMembers) {
      const appKey = normalizeNavAppId(member.app_id);
      if (
        !group.children.some(
          (child) => normalizeNavAppId(child.app_id) === appKey,
        )
      ) {
        group.children.push({
          ...member,
          is_group: false,
          children: undefined,
        });
      }
    }

    group.children.sort((a, b) => {
      const rankA = memberKeys.indexOf(normalizeNavAppId(a.app_id));
      const rankB = memberKeys.indexOf(normalizeNavAppId(b.app_id));
      const safeA = rankA >= 0 ? rankA : 1000;
      const safeB = rankB >= 0 ? rankB : 1000;
      if (safeA !== safeB) return safeA - safeB;
      return (a.seq ?? 9999) - (b.seq ?? 9999);
    });

    result = result.filter(
      (item) =>
        isNavGroup(item) ||
        !memberKeys.includes(normalizeNavAppId(item.app_id)),
    );
  }

  return result;
}

const SIDEBAR_LABEL_ORDER = [
  "dashboard",
  "assets",
  "asset assignment",
  "maintenance",
  "spare parts",
  "inspection",
  "utilities",
  "consumables",
  "inventory",
  "reports",
  "land availability report",
  "scrap",
  "admin settings",
  "master data",
  "workorder management",
  "serial number print",
  "vendor renewal approval",
  "hr/manager approval",
  "certificates",
  "report breakdown",
  "asset groups",
  "group asset",
];

function sortSidebarNav(items) {
  const rank = (item) => {
    const label = normalizeGroupLabel(item.label);
    const idx = SIDEBAR_LABEL_ORDER.indexOf(label);
    if (idx >= 0) return idx;
    return 1000 + (item.seq ?? 9999);
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

function finalizeSidebarNavigation(items) {
  if (!items?.length) return items;

  let tree = normalizeNavigationTree(items);
  tree = ensureDefaultDashboardNav(tree);
  tree = ensureUsersInMasterData(tree);
  tree = reorganizeSidebarGroups(tree);
  tree = repairOrphanedNavGroups(tree);
  tree = flattenApprovalsGroup(tree);
  tree = hideReopenedBreakdowns(tree);
  tree = hideProductionNavForOtherOrgs(tree);
  tree = hideRealEstateOrg007Nav(tree);
  tree = moveSparePartsMenusToGroup(tree);
  tree = moveSparePartConsumptionReportToReports(tree);
  tree = ensureSparePartManagementMenu(tree);
  tree = ensureSparePartIssueMenu(tree);
  tree = ensureSparePartMasterMenu(tree);
  tree = ensureUtilityMenus(tree);
  tree = ensureUtilityReportMenu(tree);
  tree = ensureConsumablesMenus(tree);
  tree = ensureInventoryMenus(tree);
  tree = moveInventoryItemMenusToGroup(tree);
  tree = ensureDomainNavGroups(tree);
  tree = sortMasterDataNavOrder(tree);
  tree = sortScrapNavOrder(tree);
  tree = sortAdminSettingsNavOrder(tree);
  tree = sortInspectionNavOrder(tree);
  tree = hideSidebarNavItems(tree);
  // Re-apply after ensure* so ORG007 never gets Utilities/Consumables re-injected
  tree = hideRealEstateOrg007Nav(tree);
  // Re-apply so Production is never re-injected for non-NGP/KMCH orgs
  tree = hideProductionNavForOtherOrgs(tree);
  tree = stripOrphanedTopLevelDuplicates(tree);
  tree = pruneEmptyGroups(tree);
  return dedupeTopLevelNavItems(sortSidebarNav(tree));
}

const REAL_ESTATE_CONSUMABLE_APP_IDS = new Set(
  [
    "CONSUMABLES",
    "CONSUMABLESMASTER",
    "CONSUMABLESINVENTORY",
    "CONSUMABLESUSAGE",
    "CONSUMABLESREPORT",
  ].map(normalizeNavAppId),
);

const REAL_ESTATE_REPORT_APP_IDS = new Set(
  (DEFAULT_NAV_GROUP_MEMBERS.Reports || []).map(normalizeNavAppId),
);

const REAL_ESTATE_HIDDEN_TOP_LEVEL = new Set(
  [
    "WORKORDERMANAGEMENT",
    "SERIALNUMBERPRINT",
    "SNOPRINT",
    "VENDORRENEWALAPPROVAL",
    "HR/MANAGERAPPROVAL",
    "PRODUCTIONAVAILREPORT",
    "PRODUCTIONDASHBOARD",
    "PRODUCTIONLINES",
    "MACHAVAIL",
    "PRODUCTIONDATA",
    "UTILITIES",
    "UTILITYMASTER",
    "UTILITYATMAPPING",
    "UTILITYCONSUMPTION",
    "UTILITYREPORT",
  ].map(normalizeNavAppId),
);

const REAL_ESTATE_HIDDEN_TOP_LABELS = new Set([
  "workorder management",
  "work order management",
  "serial number print",
  "vendor renewal approval",
  "hr/manager approval",
  "hr manager approval",
  "production availability",
  "utilities",
]);

/** Master Data items kept for ORG007, through Users, plus Organisation. */
const REAL_ESTATE_MASTER_DATA_KEEP = [
  "ASSETTYPES",
  "BRANCHES",
  "BRANCHDEPTMAPPING",
  "AUDITATMAPPING",
  "DEPARTMENTS",
  "DEPARTMENTSADMIN",
  "DEPARTMENTSASSET",
  "ROLES",
  "USERS",
  "ORGANIZATIONS",
].map(normalizeNavAppId);

const REAL_ESTATE_MASTER_DATA_KEEP_SET = new Set(REAL_ESTATE_MASTER_DATA_KEEP);

const isConsumablesNavItem = (item) => {
  const appId = normalizeNavAppId(item?.app_id);
  if (appId && REAL_ESTATE_CONSUMABLE_APP_IDS.has(appId)) return true;
  return String(item?.label || "").trim().toLowerCase() === "consumables";
};

const isReportsNavGroup = (item) => {
  if (!isNavGroup(item)) return false;
  const appId = normalizeNavAppId(item?.app_id);
  const label = String(item?.label || "").trim().toLowerCase();
  return appId === "REPORTS" || label === "reports";
};

const isMasterDataNavGroup = (item) => {
  if (!isNavGroup(item)) return false;
  const appId = normalizeNavAppId(item?.app_id);
  const label = String(item?.label || "").trim().toLowerCase();
  return appId === "MASTERDATA" || label === "master data";
};

const isHiddenRealEstateTopItem = (item) => {
  const appId = normalizeNavAppId(item?.app_id);
  if (appId && REAL_ESTATE_HIDDEN_TOP_LEVEL.has(appId)) return true;
  const label = String(item?.label || "").trim().toLowerCase();
  return REAL_ESTATE_HIDDEN_TOP_LABELS.has(label);
};

const keepRealEstateMasterDataChild = (child) => {
  const childId = normalizeNavAppId(child?.app_id);
  if (childId && REAL_ESTATE_MASTER_DATA_KEEP_SET.has(childId)) return true;
  const label = String(child?.label || "").trim().toLowerCase();
  return label === "organization" || label === "organisations" || label === "organizations";
};

const findNavByAppId = (items, appId) => {
  const target = normalizeNavAppId(appId);
  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (normalizeNavAppId(node?.app_id) === target) return node;
      const found = walk(node?.children);
      if (found) return found;
    }
    return null;
  };
  return walk(items);
};

/** ORG007 only: trim Master Data and hide menus that are not used for real estate. */
function applyRealEstateSidebar(items) {
  if (!Array.isArray(items) || !items.length) return items;

  const consolidated = findNavByAppId(items, "CONSOLIDATEDASSETREPORT");
  const hasReportsGroup = items.some(isReportsNavGroup);

  return items
    .filter((item) => !isConsumablesNavItem(item) && !isHiddenRealEstateTopItem(item))
    .map((item) => {
      if (isMasterDataNavGroup(item)) {
        const children = (item.children || [])
          .filter(keepRealEstateMasterDataChild)
          .sort((a, b) => {
            const rank = (child) => {
              const id = normalizeNavAppId(child?.app_id);
              if (id === "ORGANIZATIONS") return REAL_ESTATE_MASTER_DATA_KEEP.length;
              const idx = REAL_ESTATE_MASTER_DATA_KEEP.indexOf(id);
              return idx >= 0 ? idx : REAL_ESTATE_MASTER_DATA_KEEP.length - 1;
            };
            return rank(a) - rank(b);
          });
        if (!children.length) return null;
        return { ...item, children };
      }

      if (isReportsNavGroup(item)) {
        if (!consolidated) return null;
        return {
          ...consolidated,
          id: consolidated.id || "consolidated-asset-reports",
          app_id: "CONSOLIDATEDASSETREPORT",
          label: "Land Availability Report",
          is_group: false,
          children: undefined,
          seq: item.seq ?? consolidated.seq,
          access_level: consolidated.access_level || item.access_level,
        };
      }

      const appId = normalizeNavAppId(item?.app_id);
      if (appId && REAL_ESTATE_REPORT_APP_IDS.has(appId)) {
        if (appId !== "CONSOLIDATEDASSETREPORT" || hasReportsGroup) return null;
        return {
          ...item,
          label: "Land Availability Report",
          is_group: false,
          children: undefined,
        };
      }

      if (!item.children?.length) return item;
      const children = item.children.filter((child) => {
        if (isConsumablesNavItem(child) || isHiddenRealEstateTopItem(child)) return false;
        const childId = normalizeNavAppId(child?.app_id);
        return !childId || !REAL_ESTATE_REPORT_APP_IDS.has(childId);
      });
      if (!children.length && isNavGroup(item)) return null;
      return { ...item, children };
    })
    .filter(Boolean);
}

function repairOrphanedNavGroups(items) {
  if (!items?.length) return items;

  const repairedGroups = new Map();

  for (const item of items) {
    if (!isNavGroup(item)) continue;
    repairedGroups.set(canonicalGroupLabel(item.label), {
      ...item,
      children: [...(item.children || [])],
    });
  }

  const absorbed = new Set();

  for (const item of items) {
    if (isNavGroup(item)) continue;

    const appKey = normalizeNavAppId(item.app_id);
    if (!appKey) continue;

    for (const [groupLabel, appIds] of Object.entries(DEFAULT_NAV_GROUP_MEMBERS)) {
      if (!appIds.map(normalizeNavAppId).includes(appKey)) continue;

      const groupKey = canonicalGroupLabel(groupLabel);
      if (!repairedGroups.has(groupKey)) {
        repairedGroups.set(groupKey, {
          id: `repair-${groupKey}`,
          label: groupLabel,
          is_group: true,
          seq: item.seq ?? 9999,
          access_level: item.access_level,
          children: [],
        });
      }

      const group = repairedGroups.get(groupKey);
      if (
        !group.children.some(
          (child) => normalizeNavAppId(child.app_id) === appKey,
        )
      ) {
        group.children.push(item);
      }
      absorbed.add(appKey);
      break;
    }
  }

  const result = [];
  const addedGroups = new Set();

  for (const item of items) {
    if (isNavGroup(item)) {
      const groupKey = canonicalGroupLabel(item.label);
      if (addedGroups.has(groupKey)) continue;
      const repaired = repairedGroups.get(groupKey);
      if (repaired?.children?.length) {
        result.push(repaired);
        addedGroups.add(groupKey);
      }
      continue;
    }

    if (!absorbed.has(normalizeNavAppId(item.app_id))) {
      result.push(item);
    }
  }

  for (const [groupKey, group] of repairedGroups) {
    if (!addedGroups.has(groupKey) && group.children?.length) {
      result.push(group);
    }
  }

  return result.sort((a, b) => (a.seq ?? 9999) - (b.seq ?? 9999));
}

/** Groups Approvals, Certificates, and Report Breakdown into dropdown menus. */
function reorganizeSidebarGroups(items) {
  if (!items?.length) return items;

  const flatItems = flattenNavItems(items);
  const accessMap = buildFlatAccessMap(flatItems);
  const dbGroupLabels = getDbMenuGroupLabels(items);
  const syntheticGroupDefs = SIDEBAR_MENU_GROUPS.filter((groupDef) => {
    if (groupDef.id === "synthetic-approvals") return false;

    const label = normalizeGroupLabel(groupDef.label);
    if (dbGroupLabels.has(label)) return false;
    if (label === "approvals" && dbGroupLabels.has("approval")) return false;
    if (groupDef.id === "synthetic-approvals" && hasGroupedApprovalItems(items)) {
      return false;
    }
    if (
      groupDef.id === "synthetic-approvals" &&
      (dbGroupLabels.has("maintenance") ||
        dbGroupLabels.has("inspection") ||
        dbGroupLabels.has("scrap"))
    ) {
      return false;
    }
    return true;
  });

  if (!syntheticGroupDefs.length) {
    return pruneEmptyGroups(items);
  }

  const syntheticGroups = syntheticGroupDefs
    .map((groupDef) => {
      const isReportBreakdownGroup = groupDef.id === "synthetic-report-breakdown";
      const reportBreakdownAccess = resolveInheritedAccess(
        (id) => accessMap.get(id),
        "REPORTBREAKDOWN",
      );

      const children = collectGroupChildren(flatItems, groupDef, accessMap, {
        forceAllChildren:
          isReportBreakdownGroup && hasViewAccess(reportBreakdownAccess),
        fallbackAccessLevel: reportBreakdownAccess,
      });

      if (!children.length) return null;

      const minSeq = Math.min(...children.map((child) => child.seq ?? 9999));

      return {
        id: groupDef.id,
        app_id: groupDef.app_id,
        label: groupDef.label,
        is_group: true,
        seq: minSeq,
        access_level: children.some((child) => child.access_level === "A")
          ? "A"
          : children[0].access_level,
        children,
      };
    })
    .filter(Boolean);

  if (!syntheticGroups.length) {
    return pruneEmptyGroups(items);
  }

  const groupedAppIds = getGroupedAppIdsForDefs(
    syntheticGroupDefs.filter((groupDef) =>
      syntheticGroups.some((group) => group.id === groupDef.id),
    ),
  );
  const remainingItems = pruneEmptyGroups(
    removeAppIdsFromTree(items, groupedAppIds),
  );
  return [...remainingItems, ...syntheticGroups].sort(
    (a, b) => (a.seq ?? 9999) - (b.seq ?? 9999),
  );
}

/** Admin configuration modules under the Admin Settings sidebar group (excludes Text Messages). */
const ADMIN_SETTINGS_GROUP_MODULES = [
  { app_id: "USERROLES", label: "Job Roles", seq: 20 },
  { app_id: "COLUMNACCESSCONFIG", label: "Column Access Config", seq: 30 },
  { app_id: "BULKSERIALNUMBERPRINT", label: "Bulk Serial Number Print", seq: 40 },
  { app_id: "MAINTENANCECONFIG", label: "Maintenance Configuration", seq: 50 },
  { app_id: "INSPECTIONWORKFLOW", label: "Inspection Workflow", seq: 55 },
  { app_id: "PROPERTIES", label: "Properties", seq: 60 },
  { app_id: "BREAKDOWNREASONCODES", label: "Breakdown Reason Codes", seq: 70 },
  { app_id: "CERTIFICATIONS", label: "Certifications", seq: 80 },
  { app_id: "INSPECTIONFREQUENCY", label: "Inspection Frequency", seq: 85 },
  { app_id: "INSPECTIONCHECKLISTS", label: "Inspection Checklist", seq: 86 },
  {
    app_id: "ASSETTYPECHECKLISTMAPPING",
    label: "Asset Type - Inspection Checklist Mapping",
    seq: 87,
  },
  { app_id: "OPCCONFIG", label: "OPC Configuration", seq: 88 },
  { app_id: "JOBMONITOR", label: "Job Monitor", seq: 90 },
];

const MASTER_DATA_CRON_MODULE = {
  app_id: "ONETIMECRON",
  label: "One Time Cron",
  seq: 10,
};

function canAccessAdminSidebarItem(appId, accessMap, getAccessLevelFn) {
  const lookup = (id) =>
    accessMap.get(normalizeAppId(id)) ?? getAccessLevelFn(id);
  const resolve = (id) => resolveInheritedAccess(lookup, id) ?? lookup(id);
  const key = normalizeAppId(appId);

  if (key === "ONETIMECRON") {
    return (
      hasViewAccess(resolve("ONETIMECRON")) ||
      hasViewAccess(resolve("ADMINSETTINGS"))
    );
  }
  if (key === "JOBMONITOR" || key === "OPCCONFIG") {
    return (
      hasViewAccess(resolve(key)) ||
      hasViewAccess(resolve("ADMINSETTINGS"))
    );
  }
  if (key === "CERTIFICATIONS") {
    return (
      hasViewAccess(resolve("CERTIFICATIONS")) ||
      hasViewAccess(resolve("ADMINSETTINGS"))
    );
  }
  if (
    key === "INSPECTIONWORKFLOW" ||
    key === "INSPECTIONFREQUENCY" ||
    key === "INSPECTIONCHECKLISTS" ||
    key === "ASSETTYPECHECKLISTMAPPING"
  ) {
    return (
      hasViewAccess(resolve(key)) ||
      hasViewAccess(resolve("ADMINSETTINGS"))
    );
  }
  return hasViewAccess(resolve(appId));
}

function buildAdminSettingsModuleChild(mod, flatItems, accessMap, getAccessLevelFn, idx) {
  if (!canAccessAdminSidebarItem(mod.app_id, accessMap, getAccessLevelFn)) {
    return null;
  }

  const lookup = (id) =>
    accessMap.get(normalizeAppId(id)) ?? getAccessLevelFn(id);
  const resolveItemAccess = (appId) =>
    resolveInheritedAccess(lookup, appId) ?? lookup(appId);

  const navMatch = flatItems.find(
    (item) => resolveNavAppId(item.app_id) === resolveNavAppId(mod.app_id),
  );

  return {
    id: navMatch?.id || `admin-sidebar-${resolveNavAppId(mod.app_id)}`,
    app_id: mod.app_id,
    label: navMatch?.label || navMatch?.app_name || mod.label,
    access_level: resolveItemAccess(mod.app_id),
    is_group: false,
    seq: navMatch?.seq ?? mod.seq ?? idx,
  };
}

/** Grouped admin-settings sidebar: Admin Settings + Master Data (One Time Cron only). */
function buildAdminSettingsSidebarNav(navigation, getAccessLevelFn) {
  const flatItems = flattenNavItems(navigation);
  const accessMap = buildFlatAccessMap(flatItems);

  const lookup = (id) =>
    accessMap.get(normalizeAppId(id)) ?? getAccessLevelFn(id);
  const resolveItemAccess = (appId) =>
    resolveInheritedAccess(lookup, appId) ?? lookup(appId);

  const adminSettingsChildren = ADMIN_SETTINGS_GROUP_MODULES.map((mod, idx) =>
    buildAdminSettingsModuleChild(mod, flatItems, accessMap, getAccessLevelFn, idx),
  )
    .filter(Boolean)
    .sort((a, b) => (a.seq ?? 9999) - (b.seq ?? 9999));

  const masterDataChildren = [
    buildAdminSettingsModuleChild(
      MASTER_DATA_CRON_MODULE,
      flatItems,
      accessMap,
      getAccessLevelFn,
      0,
    ),
  ].filter(Boolean);

  const groups = [];

  if (adminSettingsChildren.length) {
    groups.push({
      id: "admin-settings-sidebar-group",
      app_id: "ADMINSETTINGS",
      label: "Admin Settings",
      is_group: true,
      access_level:
        resolveItemAccess("ADMINSETTINGS") ||
        adminSettingsChildren[0]?.access_level,
      seq: 10,
      children: adminSettingsChildren,
    });
  }

  if (masterDataChildren.length) {
    groups.push({
      id: "master-data-sidebar-group",
      app_id: "MASTERDATA",
      label: "Master Data",
      is_group: true,
      access_level: masterDataChildren[0]?.access_level,
      seq: 20,
      children: masterDataChildren,
    });
  }

  return groups;
}

const DatabaseSidebar = () => {
  const {
    navigation,
    loading,
    error,
    getAccessLevel,
  } = useNavigation();
  const location = useLocation();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const lastAutoOpenPathRef = useRef(null);
  const { t } = useLanguage();
  const authUser = useAuthStore((s) => s.user);
  const authToken = useAuthStore((s) => s.token);
  const appliedOrgId = useAcmContextStore((s) => s.appliedOrgId);
  const isRealEstateOrg = isRealEstateOrgId(authUser, authToken, appliedOrgId);
  // Get admin settings mode from context (may be undefined if not in provider)
  const adminSettingsContext = useContext(AdminSettingsContext);
  const isAdminSettingsMode = adminSettingsContext?.isAdminSettingsMode || false;

  const navigationForRender = useMemo(() => {
    if (isAdminSettingsMode) {
      return buildAdminSettingsSidebarNav(navigation, getAccessLevel);
    }
    const tree = finalizeSidebarNavigation(navigation);
    return isRealEstateOrg ? applyRealEstateSidebar(tree) : tree;
  }, [navigation, isAdminSettingsMode, getAccessLevel, isRealEstateOrg, appliedOrgId]);

  const toggleDropdown = (id) => {
    setOpenDropdown((current) => (current === id ? null : id));
  };

  const toggleSidebar = () => setCollapsed(!collapsed);

  /**
   * Passed to NavLink so admin screens can show a header breadcrumb.
   * parentAdminFrom preserves the chain (e.g. Configuration) when drilling hub → A → B
   * so the breadcrumb link from B → A restores A’s own “from” state.
   */
  const navLinkState = {
    adminFrom: { pathname: location.pathname, search: location.search },
    parentAdminFrom: location.state?.adminFrom,
    grandparentAdminFrom: location.state?.parentAdminFrom,
  };

  // Translate navigation labels
  const translateLabel = (label, appId = null) => {
    if (normalizeNavAppId(appId) === "USERS") {
      return t("navigation.users");
    }
    if (normalizeNavAppId(appId) === "SPAREPARTS") {
      return t("navigation.sparePartLot");
    }
    if (normalizeNavAppId(appId) === "SPAREPARTISSUE") {
      return t("navigation.sparePartIssue");
    }
    if (normalizeNavAppId(appId) === "SPAREPARTMGMT") {
      return t("navigation.sparePartConsumptionReport");
    }
    if (normalizeNavAppId(appId) === "SPAREPARTSCONFIG") {
      return t("navigation.sparePartsConfiguration");
    }
    if (normalizeNavAppId(appId) === "SPAREPARTMASTER") {
      return t("navigation.sparePartMaster");
    }
    if (normalizeNavAppId(appId) === "MAINTENANCESTATUSREPORT") {
      return t("navigation.maintenanceStatusReport");
    }
    if (normalizeNavAppId(appId) === "UPCOMINGMAINTENANCESCHEDULE") {
      return t("navigation.upcomingMaintenanceScheduleReport");
    }
    // Create a mapping from English labels to translation keys
    const labelMap = {
      'Dashboard': t('navigation.dashboard'),
      'Assets': t('navigation.assets'),
      'Asset Types': t('navigation.assetTypes'),
      'Organizations': t('navigation.organizations'),
      'Departments': t('navigation.departments'),
      'Departments Admin': t('navigation.departmentsAdmin'),
      'Departments Asset': t('navigation.departmentsAsset'),
      'Departments Asset...': t('navigation.departmentsAsset'),
      'Departments Ass...': t('navigation.departmentsAsset'),
      'Departments Asset type': t('navigation.departmentsAsset'),
      'Departments Asset typ...': t('navigation.departmentsAsset'),
      'Department Asset': t('navigation.departmentsAsset'),
      'Department Asset type': t('navigation.departmentsAsset'),
      'Manage Departments Assets Type': t('navigation.departmentsAsset'),
      'Branches': t('navigation.branches'),
      'Branch – Department Mapping': t('navigation.branchDeptMapping'),
      'Branch - Department Mapping': t('navigation.branchDeptMapping'),
      'Vendors': t('navigation.vendors'),
      'Spare Parts': t('navigation.spareParts'),
      'Spare Part Lot': t('navigation.sparePartLot'),
      'Spare Part Issue': t('navigation.sparePartIssue'),
      'Spare Part Management': t('navigation.sparePartConsumptionReport'),
      'Spare Part Report': t('navigation.sparePartConsumptionReport'),
      'Spare part consumption report': t('navigation.sparePartConsumptionReport'),
      'Spare Parts Configuration': t('navigation.sparePartsConfiguration'),
      'Spare Part Category': t('navigation.sparePartsConfiguration'),
      'SPARE PART': t('navigation.sparePartMaster'),
      'Spare Part': t('navigation.sparePartMaster'),
      'Products/Services': t('navigation.productsServices'),
      'Roles': t('navigation.roles'),
      'Users': t('navigation.users'),
      'User Roles': t('navigation.userRoles'),
      'Column Access Config': t('navigation.columnAccessConfig'),
      'One Time Cron': t('navigation.oneTimeCron'),
      'Text Messages': 'Text Messages',
      'Job Monitor': 'Job Monitor',
      'Maintenance Configuration': 'Maintenance Configuration',
      'Breakdown Reason Codes': 'Breakdown Reason Codes',
      'Bulk Upload': t('navigation.bulkUpload'),
      'Asset Assignment': t('navigation.assetAssignment'),
      'Cost Center Transfer': t('navigation.costCenterTransfer'),
      'Department Assignment': t('navigation.departmentAssignment'),
      'Employee Assignment': t('navigation.employeeAssignment'),
      'Workorder Management': t('navigation.workorderManagement'),
      'Maintenance Approval': t('navigation.maintenanceApproval'),
      'Maintenance List': t('maintenance.maintenanceList'),
      'Spare Part List': t('sparePartList.sparePartRequest'),
      'Spare Part Approval': t('sparePartApproval.title'),
      'Maintenance Schedule': t('navigation.maintenanceSchedule'),
      'Maintenance Sche...': t('navigation.maintenanceSchedule'),
      'Supervisor Approval': t('navigation.supervisorApproval'),
      'Serial Number Print': t('navigation.serialNumberPrint'),
      'Report Breakdown': t('navigation.reportBreakdown'),
      'Reports': t('navigation.reports'),
      'Admin Settings': t('navigation.adminSettings'),
      'Master Data': t('navigation.masterData'),
      'Asset Type - Inspection CheckList mapping': t('navigation.assetTypeChecklistMapping'),
      'Inspection CheckList mapping': t('navigation.assetTypeChecklistMapping'),
      'Inspection Frequency': t('masterDataTitles.inspectionFrequency'),
      'Inspection Checklists': t('masterDataTitles.inspectionChecklists'),
      'Inspection Checklist': t('masterDataTitles.inspectionChecklists'),
      'Inspection Checkli...': t('masterDataTitles.inspectionChecklists'),
      'Scrap Sales': t('navigation.scrapSales'),
      'Scrap Assets': t('navigation.scrapAssets'),
      'Group Asset': t('navigation.groupAsset'),
      'Audit Logs': t('navigation.auditLogs'),
      'Certifications': t('navigation.certifications'),
      'Technician Certificates': t('navigation.employeeTechCertificate'),
      'Employee Tech Certification': t('navigation.employeeTechCertificate'),
      'Technician Certificate Approvals': t('navigation.hrManagerApproval'),
      'HR/Manager Approval': t('navigation.hrManagerApproval'),
      'Scrap Approval': t('navigation.scrapApproval'),
      'Inspection': t('navigation.inspection'),
      'Inspection Approval': t('navigation.inspectionApproval'),
      'Inspection Approvals': t('navigation.inspectionApproval'),
      'Inspection List': t('navigation.inspectionList'),
      'Reopened Breakdowns': t('navigation.reopenedBreakdowns'),
      'Employee Report Breakdown': t('navigation.employeeReportBreakdown'),
      'Vendor Renewal Approval': t('navigation.vendorRenewalApproval'),
      'Approvals': t('navigation.approvalsGroup'),
      'Certificates': t('navigation.certificatesGroup'),
      'Employee Tech Certificate': t('navigation.employeeTechCertificate'),
      // Report sub-items
      'Asset Lifecycle Report': t('navigation.assetLifecycleReport'),
      'Asset Lifecycle Re...': t('navigation.assetLifecycleReport'),
      'Asset Report': t('navigation.assetReport'),
      'Maintenance History': t('navigation.maintenanceHistory'),
      'Maintenance Histo...': t('navigation.maintenanceHistory'),
      'Maintenance History of Asset': t('navigation.maintenanceHistoryOfAsset'),
      'Asset Valuation': t('navigation.assetValuation'),
      'Asset Workflow History': t('navigation.assetWorkflowHistory'),
      'Asset Workflow Hi...': t('navigation.assetWorkflowHistory'),
      'Breakdown History': t('navigation.breakdownHistory'),
      'Usage-Based Asset Report': t('navigation.usageBasedAssetReport'),
      'SLA Reports': t('navigation.slaReport'),
      'Usage-Based Asset...': t('navigation.usageBasedAssetReport'),
      'Maintenance Status Report': t('navigation.maintenanceStatusReport'),
      'Maintenance Status Rep...': t('navigation.maintenanceStatusReport'),
      'Facility Maintenance Report': t('navigation.maintenanceStatusReport'),
      'Spare Parts Report': t('navigation.sparePartsReport'),
    };

    if (labelMap[label]) return labelMap[label];

    const normalized = String(label || '').trim();
    if (/^departments?\s+asset/i.test(normalized)) {
      return t('navigation.departmentsAsset');
    }
    if (/^inspection\s+checklist/i.test(normalized)) {
      return t('masterDataTitles.inspectionChecklists');
    }
    if (/^inspection\s+frequency/i.test(normalized)) {
      return t('masterDataTitles.inspectionFrequency');
    }

    return label;
  };

  // Map app_id to route paths
  const appIdToPath = {
    DASHBOARD: "/dashboard",
    ASSETS: "/assets", //done
    ADDASSET: "/assets/add", //done
    ASSETASSIGNMENT: "/assign-department-assets",
    COSTCENTERTRANSFER: "/cost-center-transfer",
    VENDORS: "/master-data/vendors", //done
    SPAREPARTS: "/master-data/spare-parts",
    SPAREPARTSCONFIG: "/master-data/spare-parts-configuration",
    SPAREPARTMASTER: "/master-data/spare-part",
    ITEMBRAND: "/inventory/catalog?tab=brands",
    ITEMSMASTER: "/inventory/items",
    ATTRIBUTES: "/inventory/catalog?tab=attributes",
    ITEMATTRIBUTES: "/inventory/items",
    ITEMCATMAP: "/inventory/items",
    ITEMMANUFACTURERS: "/inventory/catalog?tab=manufacturers",
    ITEMMODELS: "/inventory/catalog?tab=models",
    SUPPLIERS: "/inventory/suppliers",
    INSPECTIONCHECKLISTS: "/adminsettings/configuration/inspection-checklists",
    INSPECTIONFREQUENCY: "/adminsettings/configuration/inspection-frequency",
    ASSETTYPECHECKLISTMAPPING: "/adminsettings/configuration/asset-type-checklist-mapping",
    DEPTASSIGNMENT: "/assign-department-assets",
    EMPASSIGNMENT: "/assign-employee-assets",
    WORKORDERMANAGEMENT: "/workorder-management", // Separate route for maintenance  //done
    INSPECTION: "/inspection-view", // Legacy inspection ID
    INSPECTIONVIEW: "/inspection-view", // New Inspection Execution ID
    INSPECTIONAPPROVAL: "/inspection-approval", // New Inspection Approval ID
    MAINTENANCEAPPROVAL: "/maintenance-approval",
    VENDORRENEWALAPPROVAL: "/vendor-renewal-approval",
    APPROVALS: null,
    CERTIFICATESGROUP: null,
    REPORTBREAKDOWNGROUP: null,
    SCRAPMAINTENANCEAPPROVAL: "/scrap-approval",
    SUPERVISORAPPROVAL: "/maintenance-list", //done
    SPAREPARTLIST: "/spare-part-list",
    SPAREPARTISSUE: "/spare-part-issue",
    SPAREPARTAPPROVAL: "/spare-part-approval",
    SPAREPARTMGMT: "/spare-part-management",
    REPORTBREAKDOWN: "/report-breakdown", // Unique route for reports //done
    "EMPLOYEE REPORT BREAKDOWN": "/employee-report-breakdown", // Employee Report Breakdown route //done
    // Report routes
    ASSETLIFECYCLEREPORT: "/reports/asset-lifecycle-report",  //done
    SPAREPARTSREPORT: "/reports/spare-parts-report",
    ASSETREPORT: "/reports/asset-report",  //done
    MAINTENANCEHISTORY: "/reports/maintenance-history", //done
    ASSETVALUATION: "/reports/asset-valuation",  //done
    ASSETWORKFLOWHISTORY: "/reports/asset-workflow-history", //done
    SERIALNUMBERPRINT: "/serial-number-print", //not required
    BULKSERIALNUMBERPRINT: "/bulk-serial-number-print", // Bulk Serial Number Print route
    BREAKDOWNHISTORY: "/reports/breakdown-history",  //done
    BREAKDOWNREOPENDETAILS: "/reports/breakdown-reopen-details",
      REOPENEDBREAKDOWNS: "/reports/reopened-breakdowns",
    USAGEBASEDASSETREPORT: "/reports/usage-based-asset",  //done
    SLAREPORT: "/reports/sla-report",  //done
    QAAUDITREPORT: "/reports/qa-audit-report",  //done
    AUDITREPORT: "/reports/audit-reports",
    CONSOLIDATEDASSETREPORT: "/reports/consolidated-asset-register",
    SLAVENDORPERFORMANCE: "/reports/sla-vendor-performance",
    CONSUMABLESREPORT: "/reports/consumables",
    MAINTENANCESTATUSREPORT: "/reports/maintenance-status",
    UPCOMINGMAINTENANCESCHEDULE: "/reports/upcoming-maintenance-schedule",
    OUTOFSTOCKREPORT: "/reports/purchase-requirement",
    PURCHASEREQUIREMENTREPORT: "/reports/purchase-requirement",
    WORKFORCEREPORT: "/reports/workforce",
    PRODUCTIONAVAILREPORT: "/reports/production-availability",
    PRODUCTIONDASHBOARD: "/production/dashboard",
    PRODUCTIONLINES: "/production/lines",
    MACHAVAIL: "/production/machine-availability",
    PRODUCTIONDATA: "/production/data-entry",
    ADMINSETTINGS: "/admin-settings-view", // Unique route for admin settings  //done
    MASTERDATA: "/master-data/vendors",  //done
    ORGANIZATIONS: "/master-data/organizations",  //done
    ASSETTYPES: "/master-data/asset-types",  //done
    DEPARTMENTS: "/master-data/departments",  //done
    DEPARTMENTSADMIN: "/master-data/departments-admin",  //not required
    DEPARTMENTSASSET: "/master-data/departments-asset",  //not required
    BRANCHES: "/master-data/branches", //done
    BRANCHDEPTMAPPING: "/master-data/branch-dept-mapping",
    AUDITATMAPPING: "/master-data/audit-type-mapping",
    OPCCOMPONENTS: "/adminsettings/configuration/opc-configuration",
    UTILITYMASTER: "/utilities/master",
    UTILITYATMAPPING: "/utilities/asset-type-mapping",
    UTILITYCONSUMPTION: "/utilities/consumption",
    UTILITYREPORT: "/reports/utility-consumption",
    CONSUMABLESMASTER: "/consumables/master",
    CONSUMABLESINVENTORY: "/consumables/inventory",
    CONSUMABLESUSAGE: "/consumables/usage",
    INVENTORYCATEGORY: "/inventory/catalog",
    PRODSERV: "/master-data/prod-serv",  //no required
    ROLES: "/master-data/uploads",
    USERS: "/master-data/user-roles",
    USERROLES: "/master-data/job-roles", // Job Roles route
    MAINTENANCESCHEDULE: "/maintenance-schedule-view", // Unique route
    AUDITLOGS: "/audit-logs-view", // Unique route  //done
    AUDITLOGCONFIG: "/audit-log-config", // Audit Log Config route  //done
    COLUMNACCESSCONFIG: "/adminsettings/configuration/data-config", // Column Access Config route
    MAINTENANCECONFIG: "/adminsettings/configuration/maintenance-config", // Maintenance Configuration route
    INSPECTIONWORKFLOW: "/adminsettings/configuration/inspection-workflow",
    CERTIFICATIONS: "/certifications", // Certifications route
    TECHCERTUPLOAD: "/technician-certificates",
    TECHNICIANCERTIFICATES: "/technician-certificates",
    PROPERTIES: "/adminsettings/configuration/properties", // Properties route
    BREAKDOWNREASONCODES: "/adminsettings/configuration/breakdown-reason-codes", // Breakdown Reason Codes route
    ONETIMECRON: "/adminsettings/configuration/one-time-cron",
    TEXTMESSAGES: "/adminsettings/configuration/text-messages",
    JOBMONITOR: "/adminsettings/configuration/job-monitor",
    OPCCONFIG: "/adminsettings/configuration/opc-configuration",
    GROUPASSET: "/group-asset", // Group Asset route
    CREATEGROUPASSET: "/group-asset/create", // Create Group Asset route
    SCRAPSALES: "/scrap-sales", // Scrap Sales route
    SCRAPASSETS: "/scrap-assets", // Scrap Assets route  //done
    "EMPLOYEE TECH CERTIFICATION": "/technician-certificates",
    "HR/MANAGERAPPROVAL": "/tech-cert-approvals",
  };

  const prefetchRouteData = (appId) => {
    if (appId === "SCRAPMAINTENANCEAPPROVAL") {
      useScrapApprovalStore.getState().prefetchApprovals();
    }
    if (appId === "SUPERVISORAPPROVAL") {
      useMaintenanceSupervisorStore.getState().prefetchSchedules();
    }
    if (appId === "WORKORDERMANAGEMENT") {
      useWorkOrderStore.getState().prefetchWorkOrders();
    }
    if (appId === "MAINTENANCEAPPROVAL") {
      useMaintenanceApprovalStore.getState().prefetchApprovals();
    }
    if (appId === "SPAREPARTLIST" || appId === "SPAREPARTISSUE") {
      useSparePartListStore.getState().fetchList({ revalidate: true }).catch(() => {});
    }
    if (appId === "SPAREPARTAPPROVAL") {
      useSparePartApprovalStore.getState().fetchApprovals({ revalidate: true }).catch(() => {});
    }
    if (appId === "SERIALNUMBERPRINT") {
      useSerialNumberPrintStore.getState().prefetchSerialNumberPrint('New');
    }
    if (appId === "AUDITLOGCONFIG") {
      useAuditLogConfigStore.getState().prefetchAuditLogConfig();
    }
    if (appId === "INSPECTIONVIEW" || appId === "INSPECTION") {
      useInspectionViewStore.getState().prefetchSchedules();
    }
    if (appId === "INSPECTIONAPPROVAL") {
      useInspectionApprovalStore.getState().prefetchApprovals();
    }
    if (appId === "EMPLOYEE REPORT BREAKDOWN") {
      const user = useAuthStore.getState().user;
      useEmployeeReportBreakdownStore.getState().prefetchBreakdowns(user);
    }
    if (appId === "REPORTBREAKDOWN") {
      useReportBreakdownStore.getState().prefetchReports();
    }
    if (appId === "SCRAPSALES") {
      useScrapSalesStore.getState().prefetchScrapSales();
    }
    if (appId === "ASSETTYPES") {
      useAssetTypeStore.getState().prefetchAssetTypes();
    }
    if (appId === "DEPARTMENTS") {
      useDepartmentsStore.getState().prefetchDepartments();
    }
    if (appId === "BRANCHES") {
      useBranchesStore.getState().prefetchBranches();
    }
    if (appId === "VENDORS") {
      useVendorsStore.getState().prefetchVendors();
    }
    if (appId === "USERS") {
      useUserRolesStore.getState().prefetchUserRoles();
    }
    if (appId === "CERTIFICATIONS") {
      useCertificationsStore.getState().prefetchCertifications();
    }
    if (appId === "HR/MANAGERAPPROVAL") {
      useTechCertApprovalsStore.getState().prefetchTechCertApprovals();
    }
    if (appId === "TECHCERTUPLOAD" || appId === "TECHNICIANCERTIFICATES" || appId === "EMPLOYEE TECH CERTIFICATION") {
      useTechnicianCertificatesStore.getState().prefetchTechnicianCertificates();
    }
    if (appId === "GROUPASSET" || appId === "CREATEGROUPASSET") {
      useGroupAssetStore.getState().prefetchGroupAssets();
    }
    if (appId === "SCRAPASSETS") {
      useScrapAssetsStore.getState().prefetchScrapAssets();
    }
    if (appId === "INSPECTIONFREQUENCY") {
      useInspectionFrequencyStore.getState().prefetchInspectionFrequencies();
    }
    if (appId === "INSPECTIONCHECKLISTS") {
      useInspectionChecklistsStore.getState().prefetchInspectionChecklists();
    }
    if (appId === "JOBMONITOR") {
      useJobMonitorStore.getState().prefetchJobs();
    }
    if (appId === "MAINTENANCECONFIG") {
      useMaintenanceConfigStore.getState().prefetchMaintenanceConfig();
    }
    if (appId === "PROPERTIES") {
      usePropertiesStore.getState().prefetchProperties();
    }
    if (appId === "BREAKDOWNREASONCODES") {
      useBreakdownReasonCodesStore.getState().prefetchBreakdownReasonCodes();
    }
    if (appId === "TEXTMESSAGES") {
      useTextMessagesStore.getState().prefetchTextMessages();
    }
    prefetchReportByAppId(appId);
  };

  // Dynamic icon component
  const getIconComponent = (appId, label) => {
    const resolvedAppId = resolveAppIdForPath(appId, label);
    const iconMap = {
      DASHBOARD: LayoutDashboard,
      ASSETS: Package,
      ADDASSET: Package,
      ASSETASSIGNMENT: Users,
      COSTCENTERTRANSFER: GitBranch,
      DEPTASSIGNMENT: Building,
      EMPASSIGNMENT: UserCheck,
      WORKORDERMANAGEMENT: Wrench,
      INSPECTION: CheckSquare,
      INSPECTIONVIEW: CheckSquare, // Execution
      INSPECTIONAPPROVAL: ClipboardList, // Approval
      INSPECTIONWORKFLOW: ClipboardCheck,
      MAINTENANCEAPPROVAL: ClipboardList,
      VENDORRENEWALAPPROVAL: ClipboardList,
      SCRAPMAINTENANCEAPPROVAL: ClipboardList,
      APPROVALS: ClipboardList,
      CERTIFICATESGROUP: FileText,
      REPORTBREAKDOWNGROUP: BarChart3,
      REPORTS: Building,
      SUPERVISORAPPROVAL: UserCheck,
      SPAREPARTLIST: Package,
      SPAREPARTISSUE: Package,
      SPAREPARTAPPROVAL: ClipboardList,
      SPAREPARTMGMT: FileText,
      SPAREPARTSGROUP: Package,
      REPORTBREAKDOWN: BarChart3,
      "EMPLOYEE REPORT BREAKDOWN": BarChart3,
      REOPENEDBREAKDOWNS: BarChart3,
      // Report icons
      ASSETLIFECYCLEREPORT: FileText,
      SPAREPARTSREPORT: Package,
      ASSETREPORT: FileText,
      MAINTENANCEHISTORY: Wrench,
      ASSETVALUATION: DollarSign,
      ASSETWORKFLOWHISTORY: GitBranch,
      SERIALNUMBERPRINT: History,
      BREAKDOWNHISTORY: AlertTriangle,
      USAGEBASEDASSETREPORT: Gauge,
      SLAREPORT: FileText,
      QAAUDITREPORT: FileText,
      AUDITREPORT: FileText,
      CONSOLIDATEDASSETREPORT: FileText,
      SLAVENDORPERFORMANCE: FileText,
      CONSUMABLESREPORT: Package,
      MAINTENANCESTATUSREPORT: Wrench,
      UPCOMINGMAINTENANCESCHEDULE: Calendar,
      OUTOFSTOCKREPORT: Package,
      PURCHASEREQUIREMENTREPORT: Package,
      WORKFORCEREPORT: Users,
      PRODUCTIONAVAILREPORT: BarChart3,
      PRODUCTIONDASHBOARD: Activity,
      PRODUCTIONLINES: Factory,
      MACHAVAIL: Clock,
      PRODUCTIONDATA: ClipboardList,
      ADMINSETTINGS: Settings,
      MASTERDATA: Database,
      ORGANIZATIONS: Building,
      ASSETTYPES: Package,
      DEPARTMENTS: Users,
      DEPARTMENTSADMIN: UserCheck,
      DEPARTMENTSASSET: Package,
      BRANCHES: Home,
      BRANCHDEPTMAPPING: GitBranch,
      AUDITATMAPPING: Link2,
      OPCCOMPONENTS: Cpu,
      UTILITYMASTER: Zap,
      UTILITYATMAPPING: Link2,
      UTILITYCONSUMPTION: Zap,
      UTILITYREPORT: BarChart3,
      CONSUMABLESMASTER: Package,
      CONSUMABLESINVENTORY: Database,
      CONSUMABLESUSAGE: ClipboardList,
      INVENTORYCATEGORY: Tag,
      VENDORS: Truck,
      SPAREPARTS: Package,
      SPAREPARTSCONFIG: Package,
      SPAREPARTMASTER: Package,
      ITEMBRAND: Tag,
      ITEMSMASTER: Package,
      ATTRIBUTES: ListTree,
      ITEMATTRIBUTES: SlidersHorizontal,
      ITEMCATMAP: FolderTree,
      ITEMMANUFACTURERS: Building2,
      ITEMMODELS: Boxes,
      SUPPLIERS: Truck,
      INSPECTIONCHECKLISTS: ClipboardList,
      PRODSERV: Briefcase,
      ROLES: Shield,
      USERS: Users,
      MAINTENANCESCHEDULE: Calendar,
      AUDITLOGS: History,
      AUDITLOGCONFIG: Settings,
      COLUMNACCESSCONFIG: Settings,
      TEXTMESSAGES: MessageSquareText,
      BULKSERIALNUMBERPRINT: Printer,
      MAINTENANCECONFIG: Wrench,
      PROPERTIES: Tag,
      BREAKDOWNREASONCODES: AlertTriangle,
      ONETIMECRON: Clock,
      JOBMONITOR: Activity,
      OPCCONFIG: Gauge,
      CERTIFICATIONS: FileCheck,
      USERROLES: Users,
      TECHCERTUPLOAD: FileText,
      TECHNICIANCERTIFICATES: FileText,
      GROUPASSET: Package,
      SCRAPSALES: Package,
      SCRAPASSETS: Package,
      "EMPLOYEE TECH CERTIFICATION": FileText,
      "HR/MANAGERAPPROVAL": FileText,
    };

    const IconComponent =
      iconMap[resolvedAppId] ||
      iconMap[appId] ||
      iconMap[resolveNavAppId(resolvedAppId)] ||
      iconMap[resolveNavAppId(appId)] ||
      Building;
    return () => <IconComponent size={16} />;
  };

  const resolveEffectiveAccess = (appId, fallbackLevel) => {
    const key = resolveNavAppId(appId);
    if (key === "TEXTMESSAGES") {
      return (
        getAccessLevel("TEXTMESSAGES") ||
        getAccessLevel("ADMINSETTINGS") ||
        fallbackLevel
      );
    }
    if (key === "ONETIMECRON") {
      return (
        getAccessLevel("ONETIMECRON") ||
        getAccessLevel("ADMINSETTINGS") ||
        getAccessLevel("MASTERDATA") ||
        fallbackLevel
      );
    }
    if (key === "JOBMONITOR" || key === "OPCCONFIG") {
      return (
        getAccessLevel(key) ||
        getAccessLevel("ADMINSETTINGS") ||
        fallbackLevel
      );
    }
    if (key === "CERTIFICATIONS") {
      return (
        getAccessLevel("CERTIFICATIONS") ||
        getAccessLevel("ADMINSETTINGS") ||
        fallbackLevel
      );
    }
    if (
      key === "INSPECTIONFREQUENCY" ||
      key === "INSPECTIONCHECKLISTS" ||
      key === "ASSETTYPECHECKLISTMAPPING"
    ) {
      return (
        getAccessLevel(key) ||
        getAccessLevel("ADMINSETTINGS") ||
        fallbackLevel
      );
    }
    return fallbackLevel;
  };

  const LABEL_TO_APP_ID = {
    "job monitor": "JOBMONITOR",
    "admin settings": "ADMINSETTINGS",
    maintenance: "WORKORDERMANAGEMENT",
    inspection: "INSPECTION",
    scrap: "SCRAPASSETS",
    reports: "REPORTS",
    certificates: "CERTIFICATESGROUP",
    approval: "APPROVALS",
    approvals: "APPROVALS",
    "report breakdown": "REPORTBREAKDOWNGROUP",
    "spare parts": "SPAREPARTSGROUP",
    "master data": "MASTERDATA",
    "asset assignment": "ASSETASSIGNMENT",
  };

  const resolveAppIdForPath = (appId, label) => {
    const key = resolveNavAppId(appId);
    if (key) return appId;
    const fromLabel = LABEL_TO_APP_ID[String(label || "").trim().toLowerCase()];
    return fromLabel || appId;
  };

  // Get path - in admin settings mode, use simplified paths under /adminsettings/configuration
  const getPath = (appId, label) => {
    if (isAdminSettingsHub(appId, label)) {
      return isAdminSettingsMode
        ? "/adminsettings/configuration"
        : "/admin-settings-view";
    }

    const pathAppId = resolveAppIdForPath(appId, label);
    const navKey = resolveNavAppId(pathAppId);
    const basePath = appIdToPath[pathAppId] || appIdToPath[navKey];
    if (!basePath) {
      return isAdminSettingsMode ? "/adminsettings/configuration" : null;
    }
    
    // If in admin settings mode, use simplified paths
    if (isAdminSettingsMode) {
      // For admin settings itself, return configuration path
      if (appId === "ADMINSETTINGS") {
        return "/adminsettings/configuration";
      }
      
      // For admin settings only items, use simplified paths
      // Add custom path mappings here for admin settings items
      const adminSettingsPathMap = {
        TEXTMESSAGES: "/adminsettings/configuration/text-messages",
        USERROLES: "/adminsettings/configuration/job-roles",
        BULKSERIALNUMBERPRINT: "/adminsettings/configuration/bulk-serial-number-print",
        COLUMNACCESSCONFIG: "/adminsettings/configuration/data-config",
        MAINTENANCECONFIG: "/adminsettings/configuration/maintenance-config",
        INSPECTIONWORKFLOW: "/adminsettings/configuration/inspection-workflow",
        PROPERTIES: "/adminsettings/configuration/properties",
        BREAKDOWNREASONCODES: "/adminsettings/configuration/breakdown-reason-codes",
        CERTIFICATIONS: "/adminsettings/configuration/certifications",
        INSPECTIONFREQUENCY: "/adminsettings/configuration/inspection-frequency",
        INSPECTIONCHECKLISTS: "/adminsettings/configuration/inspection-checklists",
        ASSETTYPECHECKLISTMAPPING:
          "/adminsettings/configuration/asset-type-checklist-mapping",
        ONETIMECRON: "/adminsettings/configuration/one-time-cron",
        JOBMONITOR: "/adminsettings/configuration/job-monitor",
        OPCCONFIG: "/adminsettings/configuration/opc-configuration",
      };
      
      if (adminSettingsPathMap[appId] || adminSettingsPathMap[navKey]) {
        return adminSettingsPathMap[appId] || adminSettingsPathMap[navKey];
      }
      
      // For all other routes, prefix with /adminsettings/configuration
      // Remove leading slash from basePath to avoid double slashes
      const cleanPath = basePath.startsWith('/') ? basePath.substring(1) : basePath;
      return `/adminsettings/configuration/${cleanPath}`;
    }
    
    // Normal mode - use base path
    return basePath;
  };

  // Extra routes that should keep a sidebar item highlighted (e.g. create screens)
  const getRelatedActivePaths = (appId) => {
    const key = resolveNavAppId(appId);
    if (key === "VENDORS") {
      return [
        "/master-data/vendors",
        "/master-data/add-vendor",
        "/master-data/vendors/add",
      ];
    }
    if (key === "SPAREPARTLIST") {
      return ["/spare-part-list", "/spare-part-list-detail"];
    }
    if (key === "SPAREPARTMGMT") {
      return ["/spare-part-management"];
    }
    if (key === "SPAREPARTISSUE") {
      return ["/spare-part-issue"];
    }
    if (key === "SPAREPARTAPPROVAL") {
      return ["/spare-part-approval", "/spare-part-approval-detail"];
    }
    if (key === "REPORTBREAKDOWN") {
      return [
        "/report-breakdown",
        "/breakdown-selection",
        "/breakdown-details",
        "/edit-breakdown",
      ];
    }
    if (
      key === "EMPLOYEEREPORTBREAKDOWN" ||
      key === "EMPLOYEE REPORT BREAKDOWN"
    ) {
      return [
        "/employee-report-breakdown",
        "/breakdown-selection2",
        "/breakdown-details2",
      ];
    }
    if (key === "INSPECTIONFREQUENCY") {
      return [
        "/adminsettings/configuration/inspection-frequency",
        "/master-data/inspection-frequency",
      ];
    }
    if (key === "INSPECTIONCHECKLISTS") {
      return [
        "/adminsettings/configuration/inspection-checklists",
        "/master-data/inspection-checklists",
      ];
    }
    if (key === "ASSETTYPECHECKLISTMAPPING") {
      return [
        "/adminsettings/configuration/asset-type-checklist-mapping",
        "/master-data/asset-type-checklist-mapping",
      ];
    }
    if (key === "ITEMSMASTER") {
      return ["/inventory/items", "/inventory/items-master"];
    }
    if (key === "INVENTORYCATEGORY") {
      return [
        "/inventory/catalog",
        "/inventory/category",
        "/inventory/item-brand",
        "/inventory/attributes",
        "/inventory/manufacturers",
        "/inventory/item-models",
        "/inventory/sub-category",
      ];
    }
    if (key === "SUPPLIERS") {
      return ["/inventory/suppliers"];
    }
    return null;
  };

  const isNavItemPathActive = (appId, basePath, pathname = location.pathname) => {
    if (!basePath) return false;
    const key = resolveNavAppId(appId);
    // Exact match for column access config (same as existing sidebar behavior)
    if (key === "COLUMNACCESSCONFIG") {
      return pathname === basePath;
    }
    const related = getRelatedActivePaths(appId);
    if (related?.length) {
      return related.some(
        (p) => pathname === p || pathname.startsWith(`${p}/`)
      );
    }
    return pathname === basePath || pathname.startsWith(`${basePath}/`);
  };

  useEffect(() => {
    if (isAdminSettingsMode || collapsed) return;
    if (!navigationForRender?.length) return;

    const shouldAutoSync =
      lastAutoOpenPathRef.current === null ||
      lastAutoOpenPathRef.current !== location.pathname;

    if (!shouldAutoSync) return;

    lastAutoOpenPathRef.current = location.pathname;

    const activeGroup = navigationForRender.find((item) => {
      if (!isNavGroup(item) || !item.children?.length) return false;
      const kids =
        canonicalGroupLabel(item.label) === "inventory"
          ? getInventoryHubChildrenForDisplay(item.children)
          : item.children;
      return kids.some((child) => {
        const childPath = getPath(child.app_id, child.label);
        return isNavItemPathActive(child.app_id, childPath);
      });
    });

    if (activeGroup) {
      setOpenDropdown(getNavItemKey(activeGroup));
      return;
    }

    if (location.pathname === "/adminsettings/configuration") {
      const adminGroup = navigationForRender.find((item) =>
        isAdminSettingsHub(item.app_id, item.label),
      );
      if (adminGroup) {
        setOpenDropdown(getNavItemKey(adminGroup));
      }
      return;
    }

    setOpenDropdown(null);
  }, [location.pathname, navigationForRender, isAdminSettingsMode, collapsed]);

  // App IDs that should only be visible in admin settings mode (/adminsettings/configuration routes)
  // Add more app IDs here as needed for future admin settings menu items
  const adminSettingsOnlyAppIds = [
    ...ADMIN_SETTINGS_GROUP_MODULES.map((mod) => mod.app_id),
    MASTER_DATA_CRON_MODULE.app_id,
  ];
  const adminSettingsRoutes = [
    "COLUMNACCESSCONFIG",
    "MAINTENANCECONFIG",
    "INSPECTIONWORKFLOW",
    "PROPERTIES",
    "BREAKDOWNREASONCODES",
    "USERROLES",
    "BULKSERIALNUMBERPRINT",
    "ONETIMECRON",
    "JOBMONITOR",
    "OPCCONFIG",
  ];
  const isAdminSettingsOnlyAppId = (appId, label) =>
    adminSettingsOnlyAppIds.some(
      (id) => resolveNavAppId(id) === resolveNavAppId(appId)
    ) ||
    String(label || "").trim().toLowerCase() === "job monitor";
  const isAdminSettingsRouteAppId = (appId, label) =>
    adminSettingsRoutes.some(
      (id) => resolveNavAppId(id) === resolveNavAppId(appId)
    ) ||
    String(label || "").trim().toLowerCase() === "job monitor";
  // Filter navigation items - admin settings only items visible only in admin settings mode
  const shouldShowItem = (item) => {
    if (isAdminSettingsMode) {
      return true;
    }

    const isAdminSettingsOnlyItem = isAdminSettingsOnlyAppId(item.app_id, item.label);

    // Admin Settings dropdown (with audit children) or legacy hub link.
    if (!isAdminSettingsMode && isAdminSettingsHub(item.app_id, item.label)) {
      return hasViewAccess(
        resolveEffectiveAccess("ADMINSETTINGS", item.access_level)
      );
    }
    
    // Hide admin settings only items when NOT in admin settings mode
    if (!isAdminSettingsMode) {
      if (isAdminSettingsOnlyItem) {
        return false;
      }
      // Check if any child is an admin settings only item and hide the parent if needed
      if (item.children && item.children.length > 0) {
        const hasAdminSettingsChild = item.children.some(child => 
          isAdminSettingsOnlyAppId(child.app_id, child.label)
        );
        if (hasAdminSettingsChild) {
          // Hide parent groups that only contain admin settings items
          const nonAdminSettingsChildren = item.children.filter(child => 
            !isAdminSettingsOnlyAppId(child.app_id, child.label)
          );
          // If all children are admin settings items, hide the parent
          if (nonAdminSettingsChildren.length === 0 && !isJobRoleConfiguredGroup(item)) {
            return false;
          }
        }
      }
      // Show all other items normally
      return true;
    }

    return false;
  };

  // Render navigation item
  const renderNavigationItem = (item) => {
    // Filter items when in admin settings mode
    if (!shouldShowItem(item)) {
      return null;
    }

    const path = getPath(item.app_id, item.label);

    // Empty group headers should not render as links (avoids false /dashboard highlight)
    if (isNavGroup(item) && !item.children?.length && !isAdminSettingsHub(item.app_id, item.label)) {
      return null;
    }

    const isDropdownGroup = isNavGroup(item) && item.children?.length > 0;

    if (isDropdownGroup) {
      const accessLevel = resolveEffectiveAccess(
        isAdminSettingsHub(item.app_id, item.label) ? "ADMINSETTINGS" : item.app_id,
        item.access_level || getAccessLevel(item.app_id)
      );
      const IconComponent = getIconComponent(
        isAdminSettingsHub(item.app_id, item.label) ? "ADMINSETTINGS" : item.app_id,
        item.label
      );
      const hasChildren = true;
      const displayChildren =
        canonicalGroupLabel(item.label) === "inventory"
          ? getInventoryHubChildrenForDisplay(item.children)
          : item.children;
      const isAnyChildActive =
        hasChildren &&
        displayChildren.some((child) => {
          const childPath = getPath(child.app_id, child.label);
          return isNavItemPathActive(child.app_id, childPath);
        });

      return (
        <li key={getNavItemKey(item)} className="mb-2">
          <div
            onClick={() => toggleDropdown(getNavItemKey(item))}
            className={`group flex items-center justify-between px-3 py-2 cursor-pointer rounded ${
              isAnyChildActive
                ? "bg-[#FFC107] text-white"
                : "hover:bg-[#143d65] text-white"
            }`}
            title={!collapsed ? translateLabel(item.label, item.app_id) : ""}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {IconComponent && <IconComponent className="flex-shrink-0" />}
              {!collapsed && (
                <span className="truncate text-sm font-medium">
                  {translateLabel(item.label, item.app_id)}
                </span>
              )}
            </div>
            {!collapsed && hasChildren && (
              <span className="flex-shrink-0 ml-2">
                {openDropdown === getNavItemKey(item) ? (
                  <ChevronDown size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </span>
            )}
          </div>

          {!collapsed && openDropdown === getNavItemKey(item) && hasChildren && (
            <ul className="ml-6 mt-1 space-y-1">
              {(canonicalGroupLabel(item.label) === "inventory"
                ? getInventoryHubChildrenForDisplay(item.children)
                : item.children
              ).map((child) => {
                const isAdminSettingsOnlyChild = isAdminSettingsOnlyAppId(child.app_id, child.label);
                const allowConfiguredAdminChild =
                  !isAdminSettingsMode &&
                  isAdminSettingsOnlyChild &&
                  isJobRoleConfiguredGroup(item);

                if (!isAdminSettingsMode && isAdminSettingsOnlyChild && !allowConfiguredAdminChild) {
                  return null;
                }

                if (isAdminSettingsMode && !isAdminSettingsOnlyChild) {
                  return null;
                }

                const childPath = getPath(child.app_id, child.label);
                if (!childPath) return null;
                const childAccessLevel = resolveEffectiveAccess(
                  child.app_id,
                  child.access_level || getAccessLevel(child.app_id)
                );
                const ChildIconComponent = getIconComponent(child.app_id, child.label);

                if (!hasViewAccess(childAccessLevel)) return null;

                const requiresExactMatch = isAdminSettingsRouteAppId(child.app_id, child.label);
                const childActive = requiresExactMatch
                  ? location.pathname === childPath
                  : isNavItemPathActive(child.app_id, childPath);
                const openProductionFullscreen =
                  normalizeNavAppId(child.app_id) === "PRODUCTIONDASHBOARD";

                return (
                  <li key={child.id} className="mb-1">
                    <NavLink
                      to={
                        openProductionFullscreen
                          ? "/production/dashboard?fullscreen=1"
                          : childPath
                      }
                      state={openProductionFullscreen ? undefined : navLinkState}
                      end={requiresExactMatch}
                      target={openProductionFullscreen ? "_blank" : undefined}
                      rel={openProductionFullscreen ? "noopener noreferrer" : undefined}
                      onMouseEnter={() => prefetchRouteData(child.app_id)}
                      className={() => {
                        return `group flex items-center gap-2 px-4 py-2 rounded text-sm ${
                          childActive
                            ? "bg-[#FFC107] text-white"
                            : "hover:bg-[#143d65] text-white"
                        }`;
                      }}
                      title={
                        openProductionFullscreen
                          ? `${translateLabel(child.label, child.app_id)} (opens full screen)`
                          : translateLabel(child.label, child.app_id)
                      }
                    >
                      {ChildIconComponent && (
                        <ChildIconComponent className="flex-shrink-0" />
                      )}
                      <span className="truncate flex-1 min-w-0">
                        {translateLabel(child.label, child.app_id)}
                      </span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          )}
        </li>
      );
    }

    if (!path) {
      return null;
    }

    // Legacy hub: only link when Admin Settings is not a dropdown group (normal app mode).
    if (
      !isAdminSettingsMode &&
      isAdminSettingsHub(item.app_id, item.label) &&
      item.is_group &&
      item.children?.length > 0
    ) {
      return null;
    }

    const accessLevel = resolveEffectiveAccess(
      isAdminSettingsHub(item.app_id, item.label) ? "ADMINSETTINGS" : item.app_id,
      item.access_level || getAccessLevel(item.app_id)
    );
    const IconComponent = getIconComponent(
      isAdminSettingsHub(item.app_id, item.label) ? "ADMINSETTINGS" : item.app_id,
      item.label
    );

    const effectiveAccess = resolveEffectiveAccess(
      item.app_id,
      accessLevel || item.access_level
    );
    if (!hasViewAccess(effectiveAccess)) return null;

    const requiresExactMatch = isAdminSettingsRouteAppId(item.app_id, item.label);
    const isActiveForAdminRoute = requiresExactMatch
      ? location.pathname === path
      : undefined;
    const openProductionFullscreen =
      normalizeNavAppId(item.app_id) === "PRODUCTIONDASHBOARD";

    return (
      <li key={getNavItemKey(item)} className="mb-2">
        <NavLink
          to={
            openProductionFullscreen
              ? "/production/dashboard?fullscreen=1"
              : path
          }
          state={openProductionFullscreen ? undefined : navLinkState}
          end={requiresExactMatch || resolveNavAppId(item.app_id) === "DASHBOARD"}
          target={openProductionFullscreen ? "_blank" : undefined}
          rel={openProductionFullscreen ? "noopener noreferrer" : undefined}
          onMouseEnter={() => prefetchRouteData(item.app_id)}
          className={({ isActive }) => {
            const active = requiresExactMatch
              ? isActiveForAdminRoute
              : isActive;
            return `group flex items-center gap-2 px-3 py-2 rounded ${
              active
                ? "bg-[#FFC107] text-white"
                : "hover:bg-[#143d65] text-white"
            }`;
          }}
          title={
            !collapsed
              ? openProductionFullscreen
                ? `${translateLabel(item.label, item.app_id)} (opens full screen)`
                : translateLabel(item.label, item.app_id)
              : ""
          }
        >
          {IconComponent && <IconComponent className="flex-shrink-0" />}
          {!collapsed && (
            <span className="truncate flex-1 min-w-0 text-sm font-medium">
              {translateLabel(item.label, item.app_id)}
            </span>
          )}
        </NavLink>
      </li>
    );
  };

  if (loading) {
    return (
      <aside className="w-64 h-screen shrink-0 bg-[#0E2F4B] text-white shadow overflow-hidden">
        <div className="flex justify-center items-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
            <p>{t('common.loading')}</p>
          </div>
        </div>
      </aside>
    );
  }

  if (error) {
    return (
      <aside className="w-64 h-screen shrink-0 bg-[#0E2F4B] text-white shadow overflow-hidden">
        <div className="flex justify-center items-center h-full">
          <div className="text-center text-red-300">
            <p>{t('common.error')}</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`${
        collapsed ? "w-16" : "w-64"
      } h-screen shrink-0 bg-[#0E2F4B] text-white shadow flex flex-col overflow-hidden transition-all duration-300 relative`}
    >
      {/* Logo & Toggle Button */}
      <div className="flex justify-center items-center mb-6 px-4 shrink-0">
        {!collapsed && (
          <img src="/logo.png" alt="Logo" className="h-10 md:h-[60px] w-auto" />
        )}
        <button className="md:hidden text-white ml-20" onClick={toggleSidebar}>
          <Menu size={20} />
        </button>
      </div>

      {/* Navigation Items */}
      <ul className="px-2 pb-4 flex-1 min-h-0 overflow-y-auto no-scrollbar">
        {isAdminSettingsMode && (
          <li className="mb-2">
            <NavLink
              to="/adminsettings/configuration"
              state={navLinkState}
              end
              className={({ isActive }) =>
                `group flex items-center gap-2 px-4 py-2 rounded ${
                  isActive
                    ? "bg-[#FFC107] text-white"
                    : "hover:bg-[#143d65] text-white"
                }`
              }
              title={!collapsed ? "Admin Dashboard" : ""}
            >
              <Settings size={16} className="flex-shrink-0" />
              {!collapsed && (
                <span className="truncate flex-1 min-w-0 text-sm font-medium">
                  Admin Dashboard
                </span>
              )}
            </NavLink>
          </li>
        )}
        {navigationForRender.length === 0 ? (
          <li className="text-center py-4 text-gray-300">
            <div className="text-sm">
              <p>No navigation items found.</p>
              <p className="text-xs mt-1">
                Try logging out and back in. If menus are still missing, run the setup wizard at /setup.
              </p>
            </div>
          </li>
        ) : (
          <>
            {navigationForRender.map((item) => renderNavigationItem(item))}
          </>
        )}
      </ul>
    </aside>
  );
};

export default DatabaseSidebar;
