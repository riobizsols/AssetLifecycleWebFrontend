import { getActiveOrgId } from './acmContext';
import { readTokenOrgId } from './realEstateOrg';

/** WhatsApp document sharing is enabled only for ORG004. */
export const WHATSAPP_SHARE_ORG_ID = 'ORG004';

/**
 * Master UI switch for the floating WhatsApp share button.
 * Keep false until Meta Cloud API credentials are configured.
 * Flip to true (or set VITE_WHATSAPP_SHARE_UI_ENABLED=true) to show it again.
 */
export const WHATSAPP_SHARE_UI_ENABLED =
  String(import.meta.env.VITE_WHATSAPP_SHARE_UI_ENABLED || 'false').toLowerCase() === 'true';

export function isOrg004Id(orgId) {
  return String(orgId || '').trim().toUpperCase() === WHATSAPP_SHARE_ORG_ID;
}

/**
 * Enabled only when the authenticated org context is ORG004.
 * Prefer registry/JWT org (tenant identity); also allow user.org_id / ACM
 * applied org so ORG004 working context qualifies. Other orgs never match.
 */
export function isOrg004WhatsAppShareEnabled(user, token, appliedOrgId) {
  if (!WHATSAPP_SHARE_UI_ENABLED) return false;

  const registryOrgId =
    user?.registry_org_id || user?.tenant_org_id || readTokenOrgId(token || user?.token);
  if (isOrg004Id(registryOrgId)) return true;
  return isOrg004Id(appliedOrgId || getActiveOrgId() || user?.org_id);
}
