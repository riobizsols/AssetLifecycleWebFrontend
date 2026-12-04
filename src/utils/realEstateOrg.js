export const REAL_ESTATE_ORG_ID = "ORG007";

/** Tenant login puts the registry org (ORG007) on the token, not always on the working org id. */
export function readTokenOrgId(token) {
  if (!token || typeof token !== "string") return "";
  const segment = token.split(".")[1];
  if (!segment) return "";
  try {
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json = JSON.parse(atob(padded));
    return String(json?.org_id || "").trim().toUpperCase();
  } catch {
    return "";
  }
}

export function isRealEstateOrgId(user, token, appliedOrgId) {
  const registryOrgId = String(
    user?.registry_org_id || user?.tenant_org_id || readTokenOrgId(token || user?.token) || ""
  )
    .trim()
    .toUpperCase();
  if (registryOrgId) return registryOrgId === REAL_ESTATE_ORG_ID;
  const activeOrgId = String(appliedOrgId || user?.org_id || "").trim().toUpperCase();
  return activeOrgId === REAL_ESTATE_ORG_ID;
}
