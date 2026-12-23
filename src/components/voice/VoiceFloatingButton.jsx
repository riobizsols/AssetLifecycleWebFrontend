import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mic } from 'lucide-react';

/**
 * Floating entry to Voice Assistant — enabled for all RIO tenants.
 */
export default function VoiceFloatingButton() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (pathname.startsWith('/voice-assistant')) return null;

  return (
    <button
      type="button"
      onClick={() => navigate('/voice-assistant')}
      title="Voice Assistant — Corrective maintenance & talk to asset"
      className="fixed bottom-24 right-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0E2F4B] text-white shadow-lg transition hover:bg-[#14395c] focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]/40"
      aria-label="Open Voice Assistant"
    >
      <Mic className="h-6 w-6" />
    </button>
  );
}
