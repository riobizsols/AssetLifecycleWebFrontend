import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Loader2, Mic, MicOff, Send, Sparkles, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { rioAssistantApi } from '../../services/rioAssistantService';

const LANG_KEY = 'rio_ai_lang';

const WELCOME_EN = {
  id: 'welcome',
  role: 'assistant',
  reply:
    "Hi — I'm **RIO AI**. Type or tap the **mic**. Ask for any module or report (e.g. “I need breakdown history”), ask an asset, create maintenance, or check what needs attention. Switch to **தமிழ்** to speak and get answers in Tamil.",
  suggestions: [
    'Which spares need restock?',
    'Are all production machines running?',
    'Spare parts less than 20',
    'What needs my attention?',
    'Ask Furnace last maintenance',
  ],
  links: [],
};

const WELCOME_TA = {
  id: 'welcome',
  role: 'assistant',
  reply:
    'வணக்கம் — நான் **RIO AI**. தட்டச்சு செய்யுங்கள் அல்லது **மைக்** அழுத்துங்கள். தமிழில் பேசினால் பதிலும் தமிழில் வரும். மாடியூல் / அறிக்கை, அசெட் கேள்வி, பராமரிப்பு அல்லது கவனம் தேவைப்பட்டதைக் கேளுங்கள்.',
  suggestions: [
    'எந்த உதிரி பாகங்கள் ரீஸ்டாக் வேண்டும்?',
    'உற்பத்தியில் எல்லா இயந்திரங்களும் இயங்குகின்றனவா?',
    '20க்கு குறைவான உதிரி பாகங்கள்',
    'எனக்கு என்ன கவனம் தேவை?',
    'ஃபர்னேஸ் கடைசி பராமரிப்பு எப்போது?',
  ],
  links: [],
};

function loadLang() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

function speakText(text, lang) {
  try {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const plain = String(text).replace(/\*\*/g, '');
    const u = new SpeechSynthesisUtterance(plain);
    u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    u.rate = 1;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const match = voices.find((v) =>
      lang === 'ta'
        ? /^ta/i.test(v.lang) || /tamil/i.test(v.name)
        : /^en/i.test(v.lang),
    );
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

function renderMarkdownLite(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function useSpeechRecognition({ onResult, onError, lang = 'en' }) {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const sttLang = lang === 'ta' ? 'ta-IN' : 'en-IN';

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return undefined;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = sttLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      onResult?.(text);
    };
    recognition.onerror = (event) => {
      setListening(false);
      onError?.(event?.error || 'speech_error');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.stop();
      } catch {
        /* ignore */
      }
    };
  }, [onResult, onError, sttLang]);

  const start = () => {
    if (!recognitionRef.current) {
      toast.error('Speech not supported here. Use Chrome, or type instead.');
      return;
    }
    try {
      recognitionRef.current.start();
      setListening(true);
    } catch (err) {
      toast.error(err?.message || 'Could not start microphone');
    }
  };

  const stop = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  };

  return { listening, supported, start, stop };
}

function MessageBubble({ msg, lang, actionsLive, onSuggestion, onLink, onPickAsset, onPickChoice, onTypeReason, onConfirm, onCancel }) {
  const isUser = msg.role === 'user';
  const [typingReason, setTypingReason] = useState(false);
  const [reasonText, setReasonText] = useState('');
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-[#0E2F4B] text-white rounded-br-md'
            : 'bg-slate-100 text-slate-800 rounded-bl-md border border-slate-200'
        }`}
      >
        {isUser ? msg.reply : renderMarkdownLite(msg.reply)}

        {!isUser && msg.links?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {msg.links.map((link) => (
              <button
                key={`${link.path}-${link.label}`}
                type="button"
                onClick={() => onLink(link.path)}
                className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-50"
              >
                {link.label} →
              </button>
            ))}
          </div>
        )}

        {!isUser && actionsLive && msg.needs_confirm && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Confirm create
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        )}

        {!isUser && actionsLive && msg.choices?.length > 0 && (
          <div className="mt-2.5 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              {msg.choice_prompt || 'Choose'}
            </p>
            {msg.choices.slice(0, 20).map((c) =>
              c.kind === 'reason_type' ? (
                <div key={`${c.kind}-${c.id}`} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setTypingReason(true)}
                    className="block w-full rounded-lg border border-dashed border-[#0E2F4B]/40 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#0E2F4B] hover:bg-slate-50"
                  >
                    {lang === 'ta' ? 'இங்கே தட்டச்சு செய்' : 'Type here'}
                  </button>
                  {typingReason && (
                    <form
                      className="flex items-end gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = reasonText.trim();
                        if (!text) return;
                        onTypeReason?.(text, msg);
                        setReasonText('');
                        setTypingReason(false);
                      }}
                    >
                      <textarea
                        value={reasonText}
                        onChange={(e) => setReasonText(e.target.value)}
                        rows={2}
                        autoFocus
                        placeholder={lang === 'ta' ? 'பழுதுக்கான காரணத்தை எழுதுங்கள்…' : 'Enter the breakdown reason…'}
                        className="min-h-[40px] flex-1 resize-none rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]/30"
                      />
                      <button
                        type="submit"
                        disabled={!reasonText.trim()}
                        className="rounded-lg bg-[#0E2F4B] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40"
                      >
                        {lang === 'ta' ? 'அனுப்பு' : 'Send'}
                      </button>
                    </form>
                  )}
                </div>
              ) : c.button ? (
                <div
                  key={`${c.kind}-${c.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {c.asset_name || c.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {c.asset_id || c.id}
                      {c.asset_type_name ? ` · ${c.asset_type_name}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPickChoice(c, msg)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white ${
                      c.button === 'Unassign'
                        ? 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-[#0E2F4B] hover:bg-[#1a4971]'
                    }`}
                  >
                    {c.button}
                  </button>
                </div>
              ) : (
                <button
                  key={`${c.kind}-${c.id}`}
                  type="button"
                  onClick={() => onPickChoice(c, msg)}
                  className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#0E2F4B]/40 hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-900">{c.label}</span>
                </button>
              ),
            )}
          </div>
        )}

        {!isUser && actionsLive && msg.needs_asset_choice && msg.candidates?.length > 0 && (
          <div className="mt-2.5 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Choose asset</p>
            {msg.candidates.slice(0, 8).map((c) => (
              <button
                key={c.asset_id}
                type="button"
                onClick={() => onPickAsset(c)}
                className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#0E2F4B]/40 hover:bg-slate-50"
              >
                <span className="font-medium text-slate-900">{c.asset_name}</span>
                <span className="text-slate-500"> · {c.asset_id}</span>
                {c.asset_type_name ? (
                  <span className="text-slate-400"> · {c.asset_type_name}</span>
                ) : null}
              </button>
            ))}
          </div>
        )}

        {!isUser && actionsLive && msg.suggestions?.length > 0 && !msg.needs_confirm && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {msg.suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSuggestion(s)}
                className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:border-slate-400"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Floating RIO AI Assistant — chat + voice (mic). CM create with confirm.
 */
export default function RioAiAssistant() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState(loadLang);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState(() => [lang === 'ta' ? WELCOME_TA : WELCOME_EN]);
  const [pendingIntent, setPendingIntent] = useState(null);
  const [pendingDraft, setPendingDraft] = useState(null);
  const [lastUserMessage, setLastUserMessage] = useState('');
  const listRef = useRef(null);
  const sendRef = useRef(null);
  const langRef = useRef(lang);
  const messagesRef = useRef(messages);
  langRef.current = lang;
  messagesRef.current = messages;

  const setAssistantLang = (next) => {
    const v = next === 'ta' ? 'ta' : 'en';
    setLang(v);
    try {
      localStorage.setItem(LANG_KEY, v);
    } catch {
      /* ignore */
    }
    setMessages((prev) => {
      const rest = prev.filter((m) => m.id !== 'welcome');
      return [v === 'ta' ? WELCOME_TA : WELCOME_EN, ...rest];
    });
  };

  const onSpeechResult = useCallback((text) => {
    const t = String(text || '').trim();
    if (!t) return;
    setInput(t);
    // Auto-send spoken question
    sendRef.current?.(t);
  }, []);

  const onSpeechError = useCallback((err) => {
    if (err === 'not-allowed') {
      toast.error('Microphone permission denied');
    } else if (err !== 'aborted' && err !== 'no-speech') {
      toast.error('Could not hear that — try again or type');
    }
  }, []);

  const { listening, supported, start, stop } = useSpeechRecognition({
    onResult: onSpeechResult,
    onError: onSpeechError,
    lang,
  });

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open, loading]);

  const pushAssistant = (data) => {
    const reply = data.reply || (langRef.current === 'ta' ? 'முடிந்தது.' : 'Done.');
    const assignmentEnded =
      (data.intent === 'dept_assign' || data.intent === 'emp_assign') && !data.draft;
    setMessages((prev) => [
      ...(assignmentEnded
        ? prev.map((m) =>
            m.draft?.source === 'dept_assign' || m.draft?.source === 'emp_assign'
              ? { ...m, draft: null, choices: [], suggestions: [], choice_prompt: null }
              : m,
          )
        : prev),
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        reply,
        links: data.links || [],
        suggestions: data.suggestions || [],
        needs_confirm: Boolean(data.needs_confirm),
        needs_reason: Boolean(data.needs_reason),
        needs_asset_choice: Boolean(data.needs_asset_choice),
        candidates: data.candidates || [],
        choices: data.choices || [],
        choice_prompt:
          langRef.current === 'ta'
            ? {
                'Select branch': 'கிளையைத் தேர்ந்தெடு',
                'Select department': 'துறையைத் தேர்ந்தெடு',
                'Assign asset': 'அசெட்டை ஒதுக்கு',
                'Select employee': 'பணியாளரைத் தேர்ந்தெடு',
                'Assigned and available assets': 'ஒதுக்கப்பட்ட மற்றும் கிடைக்கும் அசெட்கள்',
                'Select reason code': 'காரணக் குறியீட்டைத் தேர்ந்தெடு',
                Reason: 'காரணம்',
              }[data.choice_prompt] || data.choice_prompt || null
            : data.choice_prompt || null,
        draft: data.draft || null,
        pending_intent: data.pending_intent || null,
      },
    ]);
    if ((data.needs_confirm || data.needs_reason) && data.draft) setPendingDraft(data.draft);
    if (data.draft?.source === 'dept_assign' || data.draft?.source === 'emp_assign') setPendingDraft(data.draft);
    else if ((data.intent === 'dept_assign' || data.intent === 'emp_assign') && !data.draft) setPendingDraft(null);
    if (data.pending_intent) setPendingIntent(data.pending_intent);
    else if (data.intent === 'dept_assign' || data.intent === 'emp_assign') setPendingIntent(null);
    if (data.draft?.description && data.needs_asset_choice) setPendingDraft(data.draft);
    if (data.lang === 'ta' || langRef.current === 'ta') {
      speakText(reply, 'ta');
    }
  };

  const sendChat = async (payload, userText) => {
    if (userText) {
      setLastUserMessage(userText);
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', reply: userText },
      ]);
    }
    setLoading(true);
    try {
      const data = await rioAssistantApi.chat({
        ...payload,
        lang: langRef.current,
      });
      pushAssistant(data || { reply: 'No response from assistant.' });
    } catch (err) {
      pushAssistant({
        reply:
          err?.response?.data?.error ||
          err?.message ||
          (langRef.current === 'ta'
            ? 'ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.'
            : 'Something went wrong. Please try again.'),
        suggestions:
          langRef.current === 'ta'
            ? ['உதவி', 'எனக்கு என்ன கவனம் தேவை?']
            : ['Help', 'What needs my attention?'],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSend = useCallback(
    async (text) => {
      const message = String(text || input).trim();
      if (!message || loading) return;
      setInput('');
      const wizardDraft =
        pendingDraft?.source === 'dept_assign' || pendingDraft?.source === 'emp_assign'
          ? pendingDraft
          : null;
      const cmDraft =
        pendingDraft?.awaiting_reason || pendingDraft?.step === 'reason' || pendingDraft?.step === 'reason_code'
          ? pendingDraft
          : null;
      await sendChat(
        {
          message,
          draft: wizardDraft || cmDraft,
          pending_intent: wizardDraft
            ? pendingIntent || wizardDraft.source
            : cmDraft
              ? 'create_cm'
              : null,
        },
        message,
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [input, loading, pendingDraft, pendingIntent],
  );

  sendRef.current = handleSend;

  const handleConfirm = async () => {
    if (!pendingDraft || loading) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', reply: 'Confirm create' },
    ]);
    setLoading(true);
    try {
      const data = await rioAssistantApi.chat({
        action: 'confirm_cm',
        draft: pendingDraft,
        message: 'confirm',
      });
      setPendingDraft(null);
      setPendingIntent(null);
      pushAssistant(data || { reply: 'Created.' });
    } catch (err) {
      pushAssistant({
        reply: err?.response?.data?.error || err?.message || 'Could not create maintenance.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setPendingDraft(null);
    setPendingIntent(null);
    await sendChat({ action: 'cancel_cm', message: 'cancel' }, 'Cancel');
  };

  const handleTypeReason = async (text, msg) => {
    const reason = String(text || '').trim();
    if (!reason || loading) return;
    const draft = msg?.draft || pendingDraft;
    await sendChat(
      {
        message: reason,
        draft,
        pending_intent: 'create_cm',
      },
      reason,
    );
  };

  const handlePickChoice = async (choice, msg) => {
    if (!choice?.id || loading) return;
    const latestAssistant = [...messagesRef.current].reverse().find((m) => m.role !== 'user');
    if (!latestAssistant || msg?.id !== latestAssistant.id) return;
    const assignChoice =
      msg?.draft?.source === 'dept_assign' ||
      msg?.draft?.source === 'emp_assign' ||
      /^(select_branch|select_department|select_employee|assign_emp_asset|unassign_emp_asset|switch_employee|assign_dept_asset|cancel_emp_assign|cancel_dept_assign)$/.test(
        choice.action || '',
      );
    if (assignChoice && !pendingDraft) return;
    const draft = pendingDraft || msg?.draft;
    if (choice.action === 'type_cm_reason') return;
    if (choice.action === 'select_cm_reason') {
      await sendChat(
        {
          action: 'select_cm_reason',
          message: choice.label,
          reason_id: choice.id,
          draft,
          pending_intent: 'create_cm',
        },
        choice.label,
      );
      return;
    }
    const payload = {
      action: choice.action,
      message: choice.label,
      draft,
      pending_intent: draft?.source || 'dept_assign',
      branch_id: choice.kind === 'branch' ? choice.id : draft?.branch_id || null,
      dept_id: choice.kind === 'department' ? choice.id : draft?.dept_id || null,
      employee_id: choice.kind === 'employee' ? choice.id : draft?.employee_id || null,
      emp_int_id: choice.kind === 'employee' ? choice.emp_int_id : draft?.emp_int_id || null,
      asset_id:
        choice.kind === 'asset' || choice.kind === 'assigned'
          ? choice.asset_id || choice.id
          : null,
      asset_assign_id: choice.kind === 'assigned' ? choice.id : null,
    };
    const userText =
      choice.kind === 'asset'
        ? `Assign ${choice.label}`
        : choice.kind === 'assigned'
          ? `Unassign ${choice.label}`
          : choice.label;
    await sendChat(payload, userText);
  };

  const handlePickAsset = async (asset) => {
    if (!asset?.asset_id || loading) return;
    const latestAssistant = [...messagesRef.current].reverse().find((m) => m.role !== 'user');
    if (!latestAssistant?.needs_asset_choice) return;
    const label = `${asset.asset_name} (${asset.asset_id})`;
    await sendChat(
      {
        action: 'select_asset',
        asset_id: asset.asset_id,
        message: lastUserMessage || pendingDraft?.description || 'status',
        pending_intent: pendingIntent || 'ask_asset',
        draft: pendingDraft,
      },
      `Use ${label}`,
    );
  };

  const toggleMic = () => {
    if (listening) stop();
    else start();
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="RIO AI Assistant"
          className="fixed bottom-6 right-6 z-50 inline-flex h-14 items-center gap-2 rounded-full bg-[#0E2F4B] pl-3.5 pr-5 text-white shadow-lg transition hover:bg-[#14395c] focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]/40"
          aria-label="Open RIO AI Assistant"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-[#0E2F4B]">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold tracking-wide">RIO AI</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-6 right-6 z-50 flex h-[min(640px,78vh)] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center justify-between gap-2 bg-[#0E2F4B] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#0E2F4B]">
                <Bot className="h-4 w-4" />
              </span>
              <p className="text-sm font-semibold truncate">
                {lang === 'ta' ? 'RIO AI உதவியாளர்' : 'RIO AI Assistant'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <div className="mr-1 flex rounded-lg bg-white/10 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setAssistantLang('en')}
                  className={`rounded-md px-2 py-1 ${
                    lang === 'en' ? 'bg-white text-[#0E2F4B]' : 'text-white/80 hover:text-white'
                  }`}
                  title="English"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setAssistantLang('ta')}
                  className={`rounded-md px-2 py-1 ${
                    lang === 'ta' ? 'bg-white text-[#0E2F4B]' : 'text-white/80 hover:text-white'
                  }`}
                  title="தமிழ்"
                >
                  தமிழ்
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setOpen(false);
                }}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-3 py-3">
            {messages.map((msg, index) => {
              const latestAssistantIndex = messages.reduce(
                (found, item, i) => (item.role !== 'user' ? i : found),
                -1,
              );
              return (
              <MessageBubble
                key={msg.id}
                msg={msg}
                lang={lang}
                actionsLive={index === latestAssistantIndex && !loading}
                onSuggestion={handleSend}
                onLink={(path) => {
                  setOpen(false);
                  navigate(path);
                }}
                onPickAsset={handlePickAsset}
                onPickChoice={handlePickChoice}
                onTypeReason={handleTypeReason}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
              />
              );
            })}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {lang === 'ta' ? 'சிந்திக்கிறேன்…' : 'Thinking…'}
              </div>
            )}
            {listening && (
              <div className="flex items-center gap-2 text-xs text-rose-600 px-1">
                <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                {lang === 'ta' ? 'கேட்கிறேன்… இப்போது பேசுங்கள்' : 'Listening… speak now'}
              </div>
            )}
          </div>

          <form
            className="border-t border-slate-200 bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
          >
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={toggleMic}
                disabled={loading || !supported}
                title={supported ? (listening ? 'Stop listening' : 'Speak') : 'Mic not supported'}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition disabled:opacity-40 ${
                  listening
                    ? 'border-rose-300 bg-rose-50 text-rose-600'
                    : 'border-slate-300 bg-white text-[#0E2F4B] hover:bg-slate-50'
                }`}
                aria-label={listening ? 'Stop microphone' : 'Start microphone'}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(input);
                  }
                }}
                rows={2}
                placeholder={
                  listening
                    ? lang === 'ta'
                      ? 'கேட்கிறேன்…'
                      : 'Listening…'
                    : lang === 'ta'
                      ? 'கேளுங்கள் அல்லது மைக் அழுத்துங்கள்…'
                      : 'Ask or tap mic…'
                }
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E2F4B]/30"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0E2F4B] text-white disabled:opacity-40 hover:bg-[#14395c]"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
