import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mic, RotateCw, Send, Trash2, X } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../data/translations';
import { KurdistanFlag } from './KurdistanFlag';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
  retryQuery?: string;
}

type ChatLangMode = 'auto' | Lang;

interface KurdishChatbotProps {
  lang: Lang;
  onToast: (message: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

// Clean endpoint constant so live AI provider can be swapped easily without touching UI
const CHAT_API_ENDPOINT = '/api/chat';

function formatTimestamp(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Safe inline message formatter: renders bold `**text**` and clickable `https://` links
 * without using dangerouslySetInnerHTML.
 */
function renderSafeRichText(text: string): React.ReactNode {
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+|t\.me\/[A-Za-z0-9_]+)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    const mdLink = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if (mdLink) {
      return (
        <a
          key={idx}
          href={mdLink[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#00F5D4]/70 underline-offset-2 text-[#6A1B9A] dark:text-[#00F5D4] font-medium"
        >
          {mdLink[1]}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('https://') || part.startsWith('http://')) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#00F5D4]/70 underline-offset-2 text-[#6A1B9A] dark:text-[#00F5D4] break-all"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith('t.me/')) {
      return (
        <a
          key={idx}
          href={`https://${part}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#00F5D4]/70 underline-offset-2 text-[#6A1B9A] dark:text-[#00F5D4] break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const KurdishChatbot: React.FC<KurdishChatbotProps> = ({
  lang,
  onToast,
  open: controlledOpen,
  onOpenChange,
}) => {
  const t = TRANSLATIONS[lang].chatbot;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (controlledOpen === undefined) {
      setInternalOpen(resolved);
    }
    onOpenChange?.(resolved);
  };
  const [chatLangMode, setChatLangMode] = useState<ChatLangMode>('auto');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: TRANSLATIONS[lang].chatbot.welcome,
      timestamp: formatTimestamp(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Sync welcome text only when no user messages have been sent yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ ...prev[0], text: TRANSLATIONS[lang].chatbot.welcome }];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (rawText: string) => {
    const cleaned = rawText.trim();
    if (!cleaned || loading) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleaned,
      timestamp: formatTimestamp(),
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch(CHAT_API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          lang: chatLangMode,
          history: historyForApi,
        }),
        signal: controller.signal,
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      if (!res.ok || typeof data?.reply !== 'string') {
        if (res.status === 404 || !contentType.includes('application/json')) {
          throw new Error(
            lang === 'ku'
              ? 'سێرڤەری چات (/api/chat) لەسەر ئەم لینکە چالاک نییە. دڵنیابە لەوەی وەک ئەپێکی Full-Stack (Node.js) پابلیش کراوە.'
              : lang === 'ar'
              ? 'خادم الدردشة (/api/chat) غير متاح على هذا الرابط. تأكد من النشر كتطبيق Full-Stack (Node.js).'
              : 'The chat backend (/api/chat) is not reachable on this host. Please publish with the Node.js server enabled.'
          );
        }
        throw new Error(data?.error || t.errorMsg);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          timestamp: formatTimestamp(),
        },
      ]);
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: isTimeout
            ? t.errorMsg
            : err instanceof Error
            ? err.message
            : t.errorMsg,
          timestamp: formatTimestamp(),
          isError: true,
          retryQuery: cleaned,
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: t.welcome,
        timestamp: formatTimestamp(),
      },
    ]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast(t.micUnsupported);
      return;
    }
    try {
      const recognition = new SpeechRec();
      recognition.lang =
        chatLangMode === 'ku'
          ? 'ckb-IQ'
          : chatLangMode === 'ar'
          ? 'ar-IQ'
          : chatLangMode === 'en'
          ? 'en-US'
          : lang === 'en'
          ? 'en-US'
          : 'ar-IQ';
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => onToast(t.micUnsupported);
      recognition.start();
    } catch {
      onToast(t.micUnsupported);
    }
  };

  return (
    <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] end-5 z-[80] flex flex-col items-end gap-3">
      {/* Floating Chat Window */}
      <div
        className={`w-[calc(100vw-2.5rem)] sm:w-[390px] max-h-[75vh] flex flex-col rounded-2xl overflow-hidden glass-card shadow-[0_24px_70px_-15px_rgba(123,44,191,0.45)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] origin-bottom ${
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto border border-[#7B2CBF]/35 dark:border-[#9D4EDD]/45'
            : 'opacity-0 scale-95 translate-y-4 pointer-events-none h-0 border-0'
        }`}
        aria-hidden={!open}
      >
        {/* Header with Kurdistan Flag + explicit title "چات بوتی کوردی" */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-[#6A1B9A] via-[#7B2CBF] to-[#3F51B5] text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <KurdistanFlag className="w-7 h-5" />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">{t.title}</p>
              <p className="text-[11px] text-white/85 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                {t.online}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleClear}
              title={t.clearChat}
              aria-label={t.clearChat}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              title={t.closeChat}
              aria-label={t.closeChat}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Language Mode Pills inside Chat */}
        <div className="flex items-center gap-1 px-3 py-2 bg-slate-100/90 dark:bg-black/35 border-b border-slate-200 dark:border-white/10 shrink-0">
          {(
            [
              { id: 'auto', label: t.modeAuto },
              { id: 'ku', label: 'کوردی' },
              { id: 'ar', label: 'العربية' },
              { id: 'en', label: 'English' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setChatLangMode(mode.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                chatLangMode === mode.id
                  ? 'bg-[#6A1B9A] dark:bg-[#9D4EDD] text-white'
                  : 'text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 min-h-[240px] max-h-[340px] bg-white/95 dark:bg-[#0D0A1B]/95"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`group flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`relative max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    isUser
                      ? 'bg-[#6A1B9A] dark:bg-gradient-to-br dark:from-[#7B2CBF] dark:to-[#9D4EDD] text-white rounded-be-sm'
                      : msg.isError
                      ? 'bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-bs-sm'
                      : 'bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-[#12121A] dark:text-[#EAE7F8] rounded-bs-sm'
                  }`}
                >
                  {renderSafeRichText(msg.text)}
                  {msg.isError && msg.retryQuery && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => void sendMessage(msg.retryQuery!)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold underline cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        {t.retry}
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 px-1 text-[10px] text-[#4B5563] dark:text-[#A8A2C5]">
                  <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  {!isUser && !msg.isError && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      title={t.copyMsg}
                      aria-label={t.copyMsg}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:text-[#12121A] dark:hover:text-white cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start">
              <div className="px-4 py-3 rounded-2xl rounded-bs-sm bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#7B2CBF] dark:bg-[#00F5D4] typing-dot" />
                <span
                  className="w-2 h-2 rounded-full bg-[#7B2CBF] dark:bg-[#00F5D4] typing-dot"
                  style={{ animationDelay: '0.18s' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-[#7B2CBF] dark:bg-[#00F5D4] typing-dot"
                  style={{ animationDelay: '0.36s' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Quick-reply suggestion chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 bg-slate-50 dark:bg-[#110D22] border-t border-slate-200 dark:border-white/10 shrink-0">
          {t.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void sendMessage(chip)}
              disabled={loading}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[#12121A] dark:text-[#D5D0EA] hover:border-[#7B2CBF] dark:hover:border-[#00F5D4] whitespace-nowrap transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-1.5 px-3 py-2.5 bg-white dark:bg-[#0A0814] border-t border-slate-200 dark:border-white/10 shrink-0"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            title={t.micTooltip}
            aria-label={t.micTooltip}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.placeholder}
            className="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-sm text-[#12121A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#7F799C] focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send"
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#6A1B9A] dark:bg-gradient-to-br dark:from-[#7B2CBF] dark:to-[#9D4EDD] text-white hover:brightness-110 disabled:opacity-45 transition-all cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Floating Launcher Button with Kurdistan Flag + explicit label "چات بوتی کوردی" */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#6A1B9A] via-[#7B2CBF] to-[#3F51B5] text-white shadow-[0_12px_32px_rgba(123,44,191,0.45)] hover:shadow-[0_16px_40px_rgba(157,78,221,0.65)] transition-all hover:-translate-y-0.5 cursor-pointer"
        aria-expanded={open}
        aria-label={t.title}
      >
        <span
          className="absolute inset-0 rounded-full border-2 border-[#00F5D4]/60 animate-ring-pulse pointer-events-none"
          aria-hidden="true"
        />
        <KurdistanFlag className="w-7 h-5" />
        <span className="text-sm font-bold whitespace-nowrap">{t.title}</span>
      </button>
    </div>
  );
};
