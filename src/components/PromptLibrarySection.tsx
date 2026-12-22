import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { PROMPT_LIBRARY, TRANSLATIONS, type Lang, type PromptCategory } from '../data/translations';
import { SpotlightCard } from './SpotlightCard';
import { Reveal } from './Reveal';

interface PromptLibrarySectionProps {
  lang: Lang;
  onToast: (message: string) => void;
}

const FILTER_KEYS: PromptCategory[] = ['all', 'structural', 'site', 'software', 'study'];

export const PromptLibrarySection: React.FC<PromptLibrarySectionProps> = ({ lang, onToast }) => {
  const t = TRANSLATIONS[lang].prompts;
  const [filter, setFilter] = useState<PromptCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visiblePrompts =
    filter === 'all' ? PROMPT_LIBRARY : PROMPT_LIBRARY.filter((item) => item.category === filter);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast(t.copied);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      onToast(t.copied);
    }
  };

  return (
    <section id="prompts" className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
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

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/60 dark:border-white/10 self-start">
            {FILTER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-[#7B2CBF] text-[#12121A] dark:text-white shadow-sm'
                    : 'text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white'
                }`}
              >
                {t.filters[key]}
              </button>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visiblePrompts.map((item, idx) => {
          const isCopied = copiedId === item.id;
          return (
            <Reveal key={item.id} delayMs={idx * 60}>
              <SpotlightCard className="p-6 h-full flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#6A1B9A] dark:text-[#00F5D4]">
                    {t.filters[item.category]}
                  </div>
                  <h3 className="text-xl font-bold text-[#12121A] dark:text-white">
                    {item.title[lang]}
                  </h3>
                  <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] leading-relaxed">
                    {item.preview[lang]}
                  </p>
                  <pre
                    dir="ltr"
                    className="p-3.5 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-700 dark:text-[#D5D0EA] whitespace-pre-wrap leading-relaxed line-clamp-4 text-left"
                  >
                    {item.fullPrompt}
                  </pre>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.fullPrompt)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#6A1B9A] hover:bg-[#581682] dark:bg-gradient-to-r dark:from-[#7B2CBF] dark:to-[#9D4EDD] dark:hover:brightness-110 text-white shadow-md'
                    }`}
                  >
                    {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {isCopied ? t.copied : t.copy}
                  </button>
                </div>
              </SpotlightCard>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
};
