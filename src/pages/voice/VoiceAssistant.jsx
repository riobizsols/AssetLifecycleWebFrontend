import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  Mic,
  MicOff,
  Wrench,
  MessageCircle,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Volume2,
} from 'lucide-react';
import { voiceAssistantService } from '../../services/voiceAssistantService';

const LANG_KEY = 'rio_ai_lang';

function loadLang() {
  try {
    return localStorage.getItem(LANG_KEY) === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

function speak(text, lang = 'en') {
  try {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\*\*/g, ''));
    u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    u.rate = 1;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const match = voices.find((v) =>
      lang === 'ta' ? /^ta/i.test(v.lang) || /tamil/i.test(v.name) : /^en/i.test(v.lang),
    );
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore TTS errors */
  }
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
      toast.error('Speech recognition is not supported in this browser. Use Chrome, or type instead.');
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

function CandidateList({ candidates, onPick }) {
  if (!candidates?.length) return null;
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Choose asset</p>
      {candidates.map((c) => (
        <button
          key={c.asset_id}
          type="button"
          onClick={() => onPick(c)}
          className="flex w-full items-start justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:border-[#0E2F4B] hover:bg-[#0E2F4B]/5"
        >
          <span>
            <span className="block font-medium text-slate-900">{c.asset_name}</span>
            <span className="text-xs text-slate-500">
              {c.asset_id}
              {c.serial_number ? ` · ${c.serial_number}` : ''}
              {c.asset_type_name ? ` · ${c.asset_type_name}` : ''}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

function VoicePanel({
  title,
  subtitle,
  icon: Icon,
  accent,
  placeholder,
  onSubmit,
  busy,
  lang = 'en',
  children,
}) {
  const [text, setText] = useState('');
  const handleResult = useCallback(
    (transcript) => {
      setText(transcript);
      onSubmit(transcript);
    },
    [onSubmit],
  );
  const handleError = useCallback((err) => {
    if (err === 'not-allowed') toast.error('Microphone permission denied');
    else if (err !== 'aborted') toast.error(`Mic error: ${err}`);
  }, []);
  const { listening, supported, start, stop } = useSpeechRecognition({
    onResult: handleResult,
    onError: handleError,
    lang,
  });

  return (
    <section className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-sm ${accent}`}>
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <div className="rounded-xl bg-[#0E2F4B] p-2.5 text-white">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Speak or type
        </label>
        <textarea
          className="min-h-[96px] w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-[#0E2F4B]/20 focus:ring-2"
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={listening ? stop : start}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
              listening ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0E2F4B] hover:bg-[#14395c]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? 'Stop' : 'Speak'}
          </button>
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => onSubmit(text.trim())}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
            Submit
          </button>
        </div>
        {!supported && (
          <p className="text-xs text-amber-700">
            Browser speech not available — type your request and press Submit.
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-slate-50 p-3">{children}</div>
      </div>
    </section>
  );
}

export default function VoiceAssistant() {
  const [lang, setLang] = useState(loadLang);
  const langRef = useRef(lang);
  langRef.current = lang;
  const [cmBusy, setCmBusy] = useState(false);
  const [askBusy, setAskBusy] = useState(false);
  const [cmState, setCmState] = useState({ transcript: '', draft: null, candidates: [], message: '', result: null });
  const [askState, setAskState] = useState({
    transcript: '',
    reply: '',
    candidates: [],
    facts: null,
    assetId: null,
  });

  const setAssistantLang = (next) => {
    const v = next === 'ta' ? 'ta' : 'en';
    setLang(v);
    try {
      localStorage.setItem(LANG_KEY, v);
    } catch {
      /* ignore */
    }
  };

  const runCm = useCallback(async (transcript, assetId) => {
    if (!transcript?.trim()) return;
    setCmBusy(true);
    setCmState((s) => ({ ...s, transcript, result: null, message: '' }));
    try {
      const data = await voiceAssistantService.draftCm({
        transcript,
        asset_id: assetId,
        lang: langRef.current,
      });
      if (data?.error) {
        toast.error(data.error);
        setCmState((s) => ({ ...s, message: data.error, draft: null, candidates: [] }));
        return;
      }
      if (data?.needs_asset_choice) {
        setCmState((s) => ({
          ...s,
          message: data.message || 'Choose an asset',
          candidates: data.candidates || [],
          draft: null,
        }));
        speak(data.message, langRef.current);
        return;
      }
      setCmState((s) => ({
        ...s,
        draft: data.draft,
        candidates: [],
        message: data.confirm_prompt || 'Confirm to create',
      }));
      speak(data.confirm_prompt, langRef.current);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'CM draft failed');
    } finally {
      setCmBusy(false);
    }
  }, []);

  const confirmCm = async () => {
    if (!cmState.draft) return;
    setCmBusy(true);
    try {
      const data = await voiceAssistantService.confirmCm(cmState.draft);
      setCmState((s) => ({
        ...s,
        result: data,
        message: data.spoken_reply || 'Created',
        draft: null,
      }));
      speak(data.spoken_reply || 'Corrective maintenance created', langRef.current);
      toast.success(data.spoken_reply || 'Created');
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Create failed');
    } finally {
      setCmBusy(false);
    }
  };

  const runAsk = useCallback(async (transcript, assetId) => {
    if (!transcript?.trim()) return;
    setAskBusy(true);
    setAskState((s) => ({ ...s, transcript, reply: '' }));
    try {
      const data = await voiceAssistantService.ask({
        transcript,
        asset_id: assetId || askState.assetId,
        lang: langRef.current,
      });
      if (data?.needs_asset_choice) {
        setAskState((s) => ({
          ...s,
          candidates: data.candidates || [],
          reply: data.spoken_reply || 'Choose an asset',
          facts: null,
        }));
        speak(data.spoken_reply, langRef.current);
        return;
      }
      setAskState((s) => ({
        ...s,
        candidates: [],
        reply: data.spoken_reply || '',
        facts: data.facts || null,
        assetId: data.asset?.asset_id || assetId || s.assetId,
      }));
      speak(data.spoken_reply, langRef.current);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Ask failed');
    } finally {
      setAskBusy(false);
    }
  }, [askState.assetId]);

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-slate-100/80">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#0E2F4B] p-3 text-white shadow-sm">
              <Mic className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice Assistant'}
              </h1>
              <p className="text-sm text-slate-500">
                {lang === 'ta'
                  ? 'தமிழில் பேசுங்கள் — பதிலும் தமிழில். பராமரிப்பு உருவாக்கம் அல்லது அசெட் கேள்வி.'
                  : 'Speak English or Tamil — raise corrective maintenance, or talk to an asset.'}
              </p>
            </div>
          </div>
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-sm">
            <button
              type="button"
              onClick={() => setAssistantLang('en')}
              className={`rounded-md px-3 py-1.5 ${
                lang === 'en' ? 'bg-[#0E2F4B] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setAssistantLang('ta')}
              className={`rounded-md px-3 py-1.5 ${
                lang === 'ta' ? 'bg-[#0E2F4B] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Left: Create CM */}
          <VoicePanel
            title={lang === 'ta' ? 'சரிசெய்தல் பராமரிப்பு' : 'Corrective maintenance'}
            subtitle={
              lang === 'ta'
                ? 'சிக்கலைச் சொல்லுங்கள். நாங்கள் வரைவை உருவாக்குவோம் — சேமிக்கும் முன் உறுதிப்படுத்தவும்.'
                : 'Describe the issue. We draft a breakdown / CM — you confirm before save.'
            }
            icon={Wrench}
            accent="border-amber-300"
            lang={lang}
            placeholder={
              lang === 'ta'
                ? 'எ.கா. "ஃபர்னேஸ் பர்னர் தீப்பிழம்பு தோல்வி, பராமரிப்பு வேண்டும்"'
                : 'e.g. "Furnace burner flame failed, need corrective maintenance"'
            }
            busy={cmBusy}
            onSubmit={(t) => runCm(t)}
          >
            {cmState.message && (
              <div className="mb-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{cmState.message}</span>
              </div>
            )}
            <CandidateList
              candidates={cmState.candidates}
              onPick={(c) => runCm(cmState.transcript, c.asset_id)}
            />
            {cmState.draft && (
              <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                <p>
                  <span className="font-semibold">Asset:</span> {cmState.draft.asset_name} (
                  {cmState.draft.asset_id})
                </p>
                <p>
                  <span className="font-semibold">Reason:</span> {cmState.draft.reason_text}
                </p>
                <p>
                  <span className="font-semibold">Issue:</span> {cmState.draft.description}
                </p>
                <button
                  type="button"
                  disabled={cmBusy}
                  onClick={confirmCm}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {cmBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Confirm & create
                </button>
              </div>
            )}
            {cmState.result?.abr_id && (
              <p className="mt-3 text-sm font-medium text-emerald-800">
                Created report {cmState.result.abr_id}
              </p>
            )}
          </VoicePanel>

          {/* Right: Talk to asset */}
          <VoicePanel
            title={lang === 'ta' ? 'அசெட்டுடன் பேசுங்கள்' : 'Talk to the asset'}
            subtitle={
              lang === 'ta'
                ? 'கடைசி பராமரிப்பு, நிலை, வரவிருக்கும் பணி — அசெட் போல் பதில்.'
                : 'Ask things like last maintenance, status, or upcoming work — answers as the asset.'
            }
            icon={MessageCircle}
            accent="border-sky-300"
            lang={lang}
            placeholder={
              lang === 'ta'
                ? 'எ.கா. "ஃபர்னேஸ் கடைசி பராமரிப்பு எப்போது?"'
                : 'e.g. "When was the last maintenance of Furnace?"'
            }
            busy={askBusy}
            onSubmit={(t) => runAsk(t)}
          >
            <CandidateList
              candidates={askState.candidates}
              onPick={(c) => runAsk(askState.transcript, c.asset_id)}
            />
            {askState.reply && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-sm text-sky-950">
                {askState.reply}
              </div>
            )}
            {askState.facts && (
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Status</dt>
                  <dd>{askState.facts.current_status || '—'}</dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Last maint.</dt>
                  <dd>{askState.facts.last_maintenance?.date || '—'}</dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Upcoming</dt>
                  <dd>{askState.facts.upcoming_maintenance || '—'}</dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Open issues</dt>
                  <dd>{askState.facts.open_breakdowns ?? '—'}</dd>
                </div>
              </dl>
            )}
          </VoicePanel>
        </div>
      </div>
    </div>
  );
}
