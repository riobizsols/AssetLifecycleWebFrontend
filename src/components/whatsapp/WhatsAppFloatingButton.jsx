import { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAcmContextStore } from '../../store/useAcmContextStore';
import { isOrg004WhatsAppShareEnabled } from '../../utils/orgFeatureFlags';
import WhatsAppSharePopup from './WhatsAppSharePopup';

function WhatsAppGlyph({ className }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M16.01 3C9.39 3 4.02 8.36 4.02 14.97c0 2.64.86 5.08 2.33 7.07L4 29l7.2-2.28a12 12 0 0 0 4.8.99h.01c6.62 0 11.99-5.36 11.99-11.97C28 8.36 22.63 3 16.01 3zm6.98 16.96c-.29.82-1.7 1.5-2.38 1.6-.61.08-1.38.12-2.23-.14-.51-.15-1.17-.38-2.02-.74-3.55-1.54-5.86-5.12-6.04-5.36-.17-.24-1.42-1.89-1.42-3.61 0-1.71.9-2.55 1.22-2.9.32-.35.7-.44.93-.44h.67c.21 0 .5-.08.78.6.29.7.98 2.4 1.07 2.57.09.17.14.38.03.61-.12.24-.17.38-.34.59-.17.2-.36.45-.51.6-.17.17-.35.35-.15.69.2.35.9 1.48 1.93 2.4 1.33 1.18 2.45 1.55 2.8 1.72.35.17.55.14.75-.09.2-.24.87-1.01 1.1-1.36.23-.35.47-.29.79-.17.32.12 2.03.96 2.38 1.13.35.17.58.26.67.41.08.14.08.83-.21 1.65z"
      />
    </svg>
  );
}

/**
 * ORG004-only floating WhatsApp share control.
 * Positioned above the bottom-right toast stack to avoid overlap.
 */
export default function WhatsAppFloatingButton() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const appliedOrgId = useAcmContextStore((s) => s.appliedOrgId);
  const [open, setOpen] = useState(false);

  const enabled =
    isAuthenticated &&
    isOrg004WhatsAppShareEnabled(user, token, appliedOrgId);

  if (!enabled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Share reports via WhatsApp"
        title="Share via WhatsApp"
        className="fixed bottom-20 right-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-900/25 transition hover:scale-105 hover:bg-[#1ebe57] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:bottom-24 sm:right-6 sm:h-14 sm:w-14 md:bottom-24 md:right-8"
      >
        <WhatsAppGlyph className="h-8 w-8" />
        <span className="sr-only">WhatsApp share</span>
      </button>

      <WhatsAppSharePopup open={open} onClose={() => setOpen(false)} />
    </>
  );
}
