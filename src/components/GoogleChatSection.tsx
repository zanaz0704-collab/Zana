import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../data/translations';
import {
  ChatApiError,
  clearCachedAccessToken,
  fetchChatSpaces,
  fetchSpaceMessages,
  GOOGLE_CHAT_CONSOLE_URL,
  initChatAuth,
  sendSpaceMessage,
  signInWithGoogleForChat,
  signOutGoogleChat,
  type ChatMessage,
  type ChatSpace,
} from '../lib/firebaseAuth';
import { SpotlightCard } from './SpotlightCard';
import { Reveal } from './Reveal';

interface GoogleChatSectionProps {
  lang: Lang;
  onToast: (message: string) => void;
}

const GoogleLogoIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full block" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export const GoogleChatSection: React.FC<GoogleChatSectionProps> = ({ lang, onToast }) => {
  const t = TRANSLATIONS[lang].googleChat;

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [spacesError, setSpacesError] = useState<{ status?: number; message: string } | null>(null);

  const [selectedSpace, setSelectedSpace] = useState<ChatSpace | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<{ status?: number; message: string } | null>(
    null
  );

  const [draftText, setDraftText] = useState('');
  const [pendingConfirmText, setPendingConfirmText] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const loadSpaces = async (token: string) => {
    setLoadingSpaces(true);
    setSpacesError(null);
    try {
      const list = await fetchChatSpaces(token);
      setSpaces(list);
      if (list.length > 0) {
        const first = list[0];
        setSelectedSpace(first);
        void loadMessages(token, first);
      } else {
        setSelectedSpace(null);
        setMessages([]);
      }
    } catch (err) {
      if (err instanceof ChatApiError) {
        if (err.status === 401) {
          clearCachedAccessToken();
          setAccessToken(null);
          setNeedsAuth(true);
          setAuthNotice(t.authError);
          return;
        }
        setSpacesError({ status: err.status, message: err.message });
      } else {
        setSpacesError({
          message: err instanceof Error ? err.message : 'Could not load Google Chat spaces.',
        });
      }
    } finally {
      setLoadingSpaces(false);
    }
  };

  const loadMessages = async (token: string, space: ChatSpace) => {
    setLoadingMessages(true);
    setMessagesError(null);
    try {
      const list = await fetchSpaceMessages(token, space.name);
      setMessages(list);
    } catch (err) {
      if (err instanceof ChatApiError) {
        if (err.status === 401) {
          clearCachedAccessToken();
          setAccessToken(null);
          setNeedsAuth(true);
          setAuthNotice(t.authError);
          return;
        }
        setMessagesError({ status: err.status, message: err.message });
      } else {
        setMessagesError({
          message: err instanceof Error ? err.message : 'Could not load messages.',
        });
      }
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initChatAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void loadSpaces(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setSpaces([]);
        setSelectedSpace(null);
        setMessages([]);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await signInWithGoogleForChat();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await loadSpaces(result.accessToken);
    } catch (err) {
      console.error('Google Chat sign-in error:', err);
      setAuthNotice(t.authError);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleChat();
    setUser(null);
    setAccessToken(null);
    setSpaces([]);
    setSelectedSpace(null);
    setMessages([]);
    setNeedsAuth(true);
  };

  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned || !selectedSpace) return;
    // Require explicit confirmation modal before executing the Chat write call
    setPendingConfirmText(cleaned);
  };

  const handleConfirmSend = async () => {
    if (!pendingConfirmText || !selectedSpace || !accessToken) return;
    setSending(true);
    try {
      const created = await sendSpaceMessage(accessToken, selectedSpace.name, pendingConfirmText);
      setMessages((prev) => [...prev, created]);
      setDraftText('');
      setPendingConfirmText(null);
      onToast(t.sentToast);
    } catch (err) {
      if (err instanceof ChatApiError && err.status === 401) {
        clearCachedAccessToken();
        setAccessToken(null);
        setNeedsAuth(true);
        setPendingConfirmText(null);
        setAuthNotice(t.authError);
        return;
      }
      setMessagesError({
        status: err instanceof ChatApiError ? err.status : undefined,
        message: err instanceof Error ? err.message : 'Failed to send message.',
      });
      setPendingConfirmText(null);
    } finally {
      setSending(false);
    }
  };

  const renderApiError = (error: { status?: number; message: string }, onRetry: () => void) => {
    const isAppNotFound =
      error.status === 404 || error.message.toLowerCase().includes('chat app not found');
    return (
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-sm space-y-2.5">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p className="leading-relaxed break-words">{error.message}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAppNotFound && (
            <a
              href={GOOGLE_CHAT_CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors"
            >
              {t.consoleLink}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/20 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.retryBtn}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section id="google-chat" className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <Reveal>
        <div className="mb-10">
          <p className="text-sm font-semibold text-[#6A1B9A] dark:text-[#00F5D4] mb-2">
            {t.eyebrow}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12121A] dark:text-white">
            {t.title}
          </h2>
          <p className="mt-2 text-[#4B5563] dark:text-[#A8A2C5] max-w-2xl">
            {t.subtitle}
          </p>
        </div>
      </Reveal>

      <Reveal delayMs={80}>
        <SpotlightCard className="p-6 sm:p-8">
          {isCheckingAuth ? (
            <div className="py-12 flex items-center justify-center gap-3 text-[#4B5563] dark:text-[#A8A2C5]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm font-medium">{t.loadingLabel}</span>
            </div>
          ) : needsAuth ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#6A1B9A]/10 dark:bg-[#9D4EDD]/20 text-[#6A1B9A] dark:text-[#00F5D4] flex items-center justify-center">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-base text-[#12121A] dark:text-white font-semibold">
                  {t.connectPrompt}
                </p>
                {authNotice && (
                  <p className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {authNotice}
                  </p>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleSignIn}
                    disabled={isSigningIn}
                    className="gsi-material-button"
                  >
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon">
                        <GoogleLogoIcon />
                      </div>
                      <span>{isSigningIn ? '...' : t.signInBtn}</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-3 text-sm">
                <p className="font-semibold text-[#12121A] dark:text-white">{t.prereqTitle}</p>
                <ul className="space-y-2 text-[#4B5563] dark:text-[#A8A2C5] text-xs leading-relaxed list-disc list-inside">
                  <li>{t.prereq1}</li>
                  <li>{t.prereq2}</li>
                </ul>
                <a
                  href={GOOGLE_CHAT_CONSOLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6A1B9A] dark:text-[#00F5D4] hover:underline pt-1"
                >
                  {t.consoleLink}
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#6A1B9A]/15 dark:bg-[#9D4EDD]/25 text-[#6A1B9A] dark:text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {(user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#12121A] dark:text-white truncate">
                      {user?.displayName || 'Google Workspace User'}
                    </p>
                    <p className="text-xs text-[#4B5563] dark:text-[#A8A2C5] truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => accessToken && loadSpaces(accessToken)}
                    disabled={loadingSpaces}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-white/10 text-[#12121A] dark:text-white hover:bg-slate-200 dark:hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingSpaces ? 'animate-spin' : ''}`} />
                    {t.refreshBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t.signOutBtn}
                  </button>
                </div>
              </div>

              {spacesError ? (
                renderApiError(spacesError, () => accessToken && loadSpaces(accessToken))
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[300px]">
                  {/* Spaces list */}
                  <div className="lg:col-span-4 space-y-2">
                    <p className="text-xs font-semibold text-[#4B5563] dark:text-[#A8A2C5] mb-2">
                      {t.spacesLabel}
                    </p>
                    {loadingSpaces ? (
                      <div className="space-y-2">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="h-11 rounded-xl bg-slate-200/70 dark:bg-white/5 animate-pulse"
                          />
                        ))}
                      </div>
                    ) : spaces.length === 0 ? (
                      <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] p-4 rounded-xl bg-slate-100/70 dark:bg-white/[0.03]">
                        {t.noSpaces}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {spaces.map((space) => {
                          const isSelected = selectedSpace?.name === space.name;
                          return (
                            <button
                              key={space.name}
                              type="button"
                              onClick={() => {
                                setSelectedSpace(space);
                                if (accessToken) void loadMessages(accessToken, space);
                              }}
                              className={`w-full text-start px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer truncate ${
                                isSelected
                                  ? 'bg-[#6A1B9A] dark:bg-[#7B2CBF] text-white'
                                  : 'bg-slate-100/70 dark:bg-white/[0.03] text-[#12121A] dark:text-[#D5D0EA] hover:bg-slate-200/80 dark:hover:bg-white/10'
                              }`}
                            >
                              {space.displayName || space.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Messages pane */}
                  <div className="lg:col-span-8 flex flex-col justify-between gap-4 rounded-2xl bg-slate-100/60 dark:bg-black/25 border border-slate-200 dark:border-white/10 p-4">
                    {!selectedSpace ? (
                      <div className="flex-1 flex items-center justify-center text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                        {t.selectSpace}
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 space-y-3 max-h-[260px] overflow-y-auto pe-1">
                          {loadingMessages ? (
                            <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                              <Loader2 className="w-4 h-4 animate-spin" />
                            </div>
                          ) : messagesError ? (
                            renderApiError(
                              messagesError,
                              () => accessToken && loadMessages(accessToken, selectedSpace)
                            )
                          ) : messages.length === 0 ? (
                            <p className="py-10 text-center text-sm text-[#4B5563] dark:text-[#A8A2C5]">
                              {t.noMessages}
                            </p>
                          ) : (
                            messages.map((msg) => (
                              <div
                                key={msg.name}
                                className="p-3 rounded-xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563] dark:text-[#A8A2C5]">
                                  <span className="font-semibold text-[#12121A] dark:text-white">
                                    {msg.sender?.displayName || msg.sender?.type || 'Member'}
                                  </span>
                                  {msg.createTime && (
                                    <span className="font-mono tabular-nums">
                                      {new Date(msg.createTime).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-[#12121A] dark:text-[#E5E2F5] whitespace-pre-wrap break-words">
                                  {msg.text || msg.formattedText || ''}
                                </p>
                              </div>
                            ))
                          )}
                        </div>

                        <form onSubmit={handleRequestSend} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={draftText}
                            onChange={(e) => setDraftText(e.target.value)}
                            placeholder={t.messagePlaceholder}
                            className="flex-1 h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-slate-300 dark:border-white/15 text-sm text-[#12121A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                          />
                          <button
                            type="submit"
                            disabled={!draftText.trim() || sending}
                            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#6A1B9A] dark:bg-gradient-to-r dark:from-[#7B2CBF] dark:to-[#9D4EDD] text-white text-sm font-semibold hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer shrink-0"
                          >
                            <Send className="w-4 h-4" />
                            <span>{t.sendBtn}</span>
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </SpotlightCard>
      </Reveal>

      {/* Explicit confirmation dialog before sending a Google Chat message */}
      {pendingConfirmText && selectedSpace && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gchat-confirm-title"
        >
          <div className="glass-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="gchat-confirm-title"
                className="text-lg font-bold text-[#12121A] dark:text-white"
              >
                {t.confirmTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPendingConfirmText(null)}
                className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#A8A2C5] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5]">{t.confirmDesc}</p>
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-1.5 text-sm">
              <p className="text-xs font-semibold text-[#6A1B9A] dark:text-[#00F5D4]">
                {t.confirmSpaceLabel} {selectedSpace.displayName || selectedSpace.name}
              </p>
              <p className="text-[#12121A] dark:text-white whitespace-pre-wrap break-words">
                {pendingConfirmText}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirmText(null)}
                disabled={sending}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={sending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#6A1B9A] dark:bg-[#7B2CBF] text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {sending && <Loader2 className="w-4 h-4 animate-spin" />}
                {t.confirmSendBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
