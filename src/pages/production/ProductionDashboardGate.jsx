import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import MainLayout from '../../layouts/MainLayout';
import ProductionDashboard from './ProductionDashboard';
import { isAppShellActive } from '../../utils/appShell';

function isFullscreenRequest(searchParams) {
  const flag = String(searchParams.get('fullscreen') || searchParams.get('view') || '')
    .toLowerCase();
  return flag === '1' || flag === 'true' || flag === 'wall' || flag === 'kiosk';
}

/**
 * New tab / wallboard: no sidebar or header.
 * Same-tab navigation from the app shell keeps MainLayout.
 */
function shouldRenderFullscreen(searchParams) {
  if (isFullscreenRequest(searchParams)) return true;
  // sessionStorage is per-tab and not copied on "open in new tab"
  return !isAppShellActive();
}

export default function ProductionDashboardGate() {
  const [searchParams] = useSearchParams();
  const fullscreen = useMemo(
    () => shouldRenderFullscreen(searchParams),
    [searchParams],
  );

  if (fullscreen) {
    return (
      <div className="min-h-screen w-screen overflow-auto bg-slate-100">
        <ProductionDashboard fullscreen />
      </div>
    );
  }

  return (
    <MainLayout>
      <ProductionDashboard fullscreen={false} />
    </MainLayout>
  );
}
