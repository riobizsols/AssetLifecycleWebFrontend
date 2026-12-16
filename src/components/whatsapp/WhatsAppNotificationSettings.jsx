import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  getWhatsAppProfileStatus,
  updateWhatsAppProfile,
  sendWhatsAppTest,
} from '../../services/whatsappProfileService';

const COUNTRY_DIAL_CODES = [
  { dial: '+91', label: 'India (+91)' },
  { dial: '+1', label: 'United States (+1)' },
  { dial: '+44', label: 'United Kingdom (+44)' },
  { dial: '+971', label: 'UAE (+971)' },
  { dial: '+65', label: 'Singapore (+65)' },
  { dial: '+61', label: 'Australia (+61)' },
  { dial: '+49', label: 'Germany (+49)' },
  { dial: '+33', label: 'France (+33)' },
  { dial: '+81', label: 'Japan (+81)' },
  { dial: '+86', label: 'China (+86)' },
  { dial: '+966', label: 'Saudi Arabia (+966)' },
  { dial: '+974', label: 'Qatar (+974)' },
  { dial: '+60', label: 'Malaysia (+60)' },
  { dial: '+62', label: 'Indonesia (+62)' },
  { dial: '+27', label: 'South Africa (+27)' },
];

const DEFAULT_DIAL = '+91';

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

function splitPhone(rawPhone) {
  const digits = digitsOnly(rawPhone);
  if (!digits) {
    return { dial: DEFAULT_DIAL, local: '' };
  }

  // Prefer longest matching dial code first (e.g. +971 before +91)
  const sorted = [...COUNTRY_DIAL_CODES].sort(
    (a, b) => digitsOnly(b.dial).length - digitsOnly(a.dial).length,
  );
  for (const item of sorted) {
    const code = digitsOnly(item.dial);
    if (digits.startsWith(code) && digits.length > code.length) {
      return { dial: item.dial, local: digits.slice(code.length) };
    }
  }

  // Fallback: treat as local India number if 10 digits
  if (digits.length === 10) {
    return { dial: DEFAULT_DIAL, local: digits };
  }

  return { dial: DEFAULT_DIAL, local: digits };
}

function buildFullPhone(dial, local) {
  const localDigits = digitsOnly(local);
  if (!localDigits) return '';
  return `${digitsOnly(dial)}${localDigits}`;
}

export default function WhatsAppNotificationSettings({ open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [countryDial, setCountryDial] = useState(DEFAULT_DIAL);
  const [localPhone, setLocalPhone] = useState('');
  const [optedIn, setOptedIn] = useState(false);
  const [phoneMasked, setPhoneMasked] = useState('');

  const fullPhonePreview = useMemo(
    () => buildFullPhone(countryDial, localPhone),
    [countryDial, localPhone],
  );

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const data = await getWhatsAppProfileStatus();
        if (cancelled) return;
        const profile = data?.profile || {};
        setCloudReady(Boolean(data?.cloud?.configured));
        const split = splitPhone(profile.phone || profile.fallbackPhone || '');
        setCountryDial(split.dial);
        setLocalPhone(split.local);
        setOptedIn(Boolean(profile.optedIn));
        setPhoneMasked(profile.phoneMasked || '');
      } catch (error) {
        console.error('[WhatsAppSettings] load:', error);
        if (!cancelled) {
          toast.error(
            error.response?.data?.message || 'Failed to load WhatsApp settings',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleSave = async () => {
    const fullPhone = buildFullPhone(countryDial, localPhone);
    if (optedIn && !digitsOnly(localPhone)) {
      toast.error('Enter your WhatsApp mobile number');
      return;
    }
    if (optedIn && digitsOnly(localPhone).length < 6) {
      toast.error('Enter a valid mobile number');
      return;
    }

    setSaving(true);
    try {
      const result = await updateWhatsAppProfile({
        phone: fullPhone,
        optedIn,
      });
      const saved = result?.data?.phone || fullPhone;
      const split = splitPhone(saved);
      setCountryDial(split.dial);
      setLocalPhone(split.local);
      setPhoneMasked(result?.data?.phoneMasked || '');
      setOptedIn(Boolean(result?.data?.optedIn));
      toast.success(result?.message || 'WhatsApp settings saved');
    } catch (error) {
      console.error('[WhatsAppSettings] save:', error);
      toast.error(
        error.response?.data?.message || 'Failed to save WhatsApp settings',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const result = await sendWhatsAppTest();
      toast.success(result?.message || 'Test message sent');
    } catch (error) {
      console.error('[WhatsAppSettings] test:', error);
      toast.error(
        error.response?.data?.message ||
          'Failed to send WhatsApp test. Save phone + opt-in first.',
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-label="Close WhatsApp settings"
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="border-b-4 border-[#FFC107] bg-[#0E2F4B] px-6 py-4 text-white">
          <h2 className="text-lg font-semibold">WhatsApp Notifications</h2>
          <p className="mt-1 text-xs text-white/80">
            Receive maintenance and approval alerts on WhatsApp
          </p>
        </div>

        <div className="space-y-4 p-6">
          {loading ? (
            <p className="text-sm text-gray-500">Loading settings…</p>
          ) : (
            <>
              {!cloudReady ? (
                <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  WhatsApp Cloud API is not fully configured on the server yet.
                  You can still save your number for when it is enabled.
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="wa_notify_phone"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  WhatsApp mobile number
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={countryDial}
                    onChange={(e) => setCountryDial(e.target.value)}
                    aria-label="Country code"
                    className="w-full shrink-0 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B] sm:w-44"
                  >
                    {COUNTRY_DIAL_CODES.map(({ dial, label }) => (
                      <option key={dial} value={dial}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="wa_notify_phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={localPhone}
                    onChange={(e) => setLocalPhone(digitsOnly(e.target.value))}
                    placeholder="9876543210"
                    className="w-full flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {fullPhonePreview
                    ? `Will be saved as ${fullPhonePreview}`
                    : 'Select country code and enter your local mobile number.'}
                  {phoneMasked ? ` · Saved: ${phoneMasked}` : ''}
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-gray-200 px-3 py-3">
                <input
                  type="checkbox"
                  checked={optedIn}
                  onChange={(e) => setOptedIn(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-[#0E2F4B] focus:ring-[#0E2F4B]"
                />
                <span>
                  <span className="block text-sm font-medium text-gray-800">
                    Enable WhatsApp alerts
                  </span>
                  <span className="mt-0.5 block text-xs text-gray-500">
                    Send maintenance, approval, stock, and warranty notifications
                    to this number.
                  </span>
                </span>
              </label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            disabled={saving || testing}
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleTest}
            className="rounded-md border border-[#0E2F4B] px-4 py-2 text-sm text-[#0E2F4B] hover:bg-slate-50 disabled:opacity-50"
            disabled={loading || saving || testing || !optedIn}
          >
            {testing ? 'Sending…' : 'Send test'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-md bg-[#0E2F4B] px-4 py-2 text-sm text-white hover:bg-[#143d65] disabled:opacity-50"
            disabled={loading || saving || testing}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
