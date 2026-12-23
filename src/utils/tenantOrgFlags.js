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

/** NGP tenant host (includes ngp.localhost for local ACM). */
export function isNgpTenant(hostname = typeof window !== 'undefined' ? window.location.hostname : '') {
  const host = String(hostname || '').toLowerCase();
  return host === 'ngp.rioassetmanagement.net' || host.startsWith('ngp.');
}

/** Manufacturing tenant host (production suite originated here). */
export function isManufacturingTenant(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
) {
  const host = String(hostname || '').toLowerCase();
  return host === 'manufacturing.rioassetmanagement.net' || host.startsWith('manufacturing.');
}

/** NGP Group (ORG003) + KMCH (ORG004) on the NGP tenant. */
export const PRODUCTION_FEATURE_ORG_IDS = new Set(['ORG003', 'ORG004']);

/**
 * Production Dashboard / Lines / Availability:
 * - Manufacturing tenant: all orgs on that host (e.g. ORG004 AGS, ORG005 Vinay)
 * - NGP tenant: ORG003 (NGP Group) + ORG004 (KMCH) only
 * `subdomain` covers mobile (apex host) where login payload carries tenant subdomain.
 */
export function isProductionFeatureOrg(orgId = getActiveOrgId(), { subdomain } = {}) {
  const id = String(orgId || '').toUpperCase().trim();
  const sub = String(subdomain || '').toLowerCase().trim();

  // Manufacturing: core production tenant — show for any active org on this host
  if (isManufacturingTenant() || sub === 'manufacturing') {
    return Boolean(id);
  }

  // NGP: only NGP Group + KMCH
  if (!PRODUCTION_FEATURE_ORG_IDS.has(id)) return false;
  if (isNgpTenant()) return true;
  return sub === 'ngp';
}

/** Sidebar / route app_ids to strip when Production is not enabled for the active org. */
export const PRODUCTION_NAV_APP_IDS = [
  'PRODUCTIONDASHBOARD',
  'PRODUCTIONLINES',
  'MACHAVAIL',
  'PRODUCTIONDATA',
  'PRODUCTIONAVAILREPORT',
];
