// src/layouts/MainLayout.jsx
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import DatabaseSidebar from "../components/DatabaseSidebar";
import WhatsAppFloatingButton from "../components/whatsapp/WhatsAppFloatingButton";
import RioAiAssistant from "../components/rio/RioAiAssistant";
import Header from "./Header";
import { markAppShellActive } from "../utils/appShell";

export default function MainLayout({ children }) {
  const { pathname } = useLocation();

  // Clear leftover modal scroll locks when switching screens
  useEffect(() => {
    document.body.style.overflow = "";
  }, [pathname]);

  // Per-tab marker so Production Dashboard can detect "opened in a new tab"
  useEffect(() => {
    markAppShellActive();
  }, []);

  return (
    <div className="flex h-screen overflow-hidden">
      <DatabaseSidebar />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-gray-200 p-2 sm:p-4 lg:p-6">
          {/* Remount page content on path change so heavy report screens never keep a stale tree */}
          <div key={pathname} className="min-h-0 min-w-0">
            {children}
          </div>
        </main>
      </div>

      {/* RIO AI chatbot + voice (mic) — all tenants; CM hidden for now */}
      <RioAiAssistant />
      {/* ORG004-only WhatsApp document sharing */}
      <WhatsAppFloatingButton />
    </div>
  );
}
