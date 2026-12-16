import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useNavigation } from "../hooks/useNavigation";
import {
  isProductionFeatureOrg,
  PRODUCTION_NAV_APP_IDS,
} from "../utils/tenantOrgFlags";
import { getActiveOrgId } from "../utils/acmContext";

const PRODUCTION_APP_ID_SET = new Set(
  PRODUCTION_NAV_APP_IDS.map((id) => String(id).toUpperCase()),
);

export default function ProtectedRoute({
  children,
  allowedRoles = [],
  requiredAppId = null,
  /** If set, user needs access to at least one of these app IDs (e.g. ONETIMECRON or ADMINSETTINGS). */
  requiredAnyOfAppIds = null,
}) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const roles = useAuthStore((state) => state.roles) || [];
  const location = useLocation();
  const { hasAccess, navReady } = useNavigation();
  
  // Get user role IDs from tblUserJobRoles
  const userRoleIds = roles.map(role => role.job_role_id);
  
  // Fallback to legacy job_role_id for backward compatibility
  const legacyJobRoleId = user?.job_role_id || useAuthStore((state) => state.job_role_id);
  if (legacyJobRoleId && !userRoleIds.includes(legacyJobRoleId)) {
    userRoleIds.push(legacyJobRoleId);
  }

  if (!isAuthenticated) {
    return <Navigate to="/" />;
  }

  if (allowedRoles.length > 0) {
    // Check if user has any of the allowed roles
    const hasAllowedRole = allowedRoles.some(allowedRole => userRoleIds.includes(allowedRole));
    
    if (!hasAllowedRole) {
      console.log('Access denied. User roles:', userRoleIds, 'Allowed roles:', allowedRoles);
      return <Navigate to="/dashboard" />; // Redirect to dashboard instead of login
    }
  }

  // Wait for navigation to load before checking permissions
  if ((requiredAppId || (requiredAnyOfAppIds && requiredAnyOfAppIds.length)) && !navReady) {
    // Show a loading state while navigation permissions are being fetched
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (requiredAnyOfAppIds && requiredAnyOfAppIds.length > 0) {
    const allowed = requiredAnyOfAppIds.some((id) => hasAccess(id));
    if (!allowed) {
      console.log(
        "Access denied. User needs one of:",
        requiredAnyOfAppIds,
      );
      return (
        <Navigate
          to="/not-authorized"
          replace
          state={{ from: location.pathname, requiredAnyOfAppIds }}
        />
      );
    }
  } else if (requiredAppId && !hasAccess(requiredAppId)) {
    console.log("Access denied. User does not have access to app:", requiredAppId);
    return (
      <Navigate
        to="/not-authorized"
        replace
        state={{ from: location.pathname, requiredAppId }}
      />
    );
  }

  // Production suite: manufacturing tenant + NGP (ORG003) / KMCH (ORG004)
  if (
    requiredAppId &&
    PRODUCTION_APP_ID_SET.has(String(requiredAppId).toUpperCase()) &&
    !isProductionFeatureOrg(getActiveOrgId() || user?.org_id, {
      subdomain: user?.subdomain,
    })
  ) {
    return (
      <Navigate
        to="/not-authorized"
        replace
        state={{ from: location.pathname, requiredAppId }}
      />
    );
  }

  return children;
}
