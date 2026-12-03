import { getActiveOrgId } from './acmContext';

/**
 * Real Estate tenant + ORG007 only UI flags.
 * Other domains / orgs must never match — check hostname AND org together.
 */

export function isRealEstateTenant(hostname = typeof window !== 'undefined' ? window.location.hostname : '') {
  const host = String(hostname || '').toLowerCase();
  return host === 'realestate.rioassetmanagement.net' || host.startsWith('realestate.');
}

export function isOrg007(orgId = getActiveOrgId()) {
  return String(orgId || '').toUpperCase() === 'ORG007';
}

/** Hide Asset Type / Asset form fields + Utilities / Consumables / Workflow History for Real Estate ORG007 only. */
export function isRealEstateOrg007Ui(orgId = getActiveOrgId()) {
  return isRealEstateTenant() && isOrg007(orgId);
}

/** Sidebar app_ids stripped for Real Estate ORG007. */
export const REAL_ESTATE_ORG007_HIDDEN_NAV_APP_IDS = [
  'UTILITYMASTER',
  'UTILITYATMAPPING',
  'UTILITYCONSUMPTION',
  'UTILITYREPORT',
  'CONSUMABLESMASTER',
  'CONSUMABLESINVENTORY',
  'CONSUMABLESUSAGE',
  'ASSETWORKFLOWHISTORY',
];
