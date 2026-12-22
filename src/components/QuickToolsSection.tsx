import React, { useState } from 'react';
import { Calculator, Layers, RotateCcw } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../data/translations';
import { SpotlightCard } from './SpotlightCard';
import { Reveal } from './Reveal';

interface QuickToolsSectionProps {
  lang: Lang;
}

export const QuickToolsSection: React.FC<QuickToolsSectionProps> = ({ lang }) => {
  const t = TRANSLATIONS[lang].tools;
  const [activeTab, setActiveTab] = useState<'block' | 'concrete'>('block');

  // Blockwork Estimator state
  const [wallLength, setWallLength] = useState('10');
  const [wallHeight, setWallHeight] = useState('3');
  const [openings, setOpenings] = useState('2.1');
  const [wastePct, setWastePct] = useState<0 | 5 | 10>(5);

  // Concrete Volume Calculator state
  const [concLength, setConcLength] = useState('6');
  const [concWidth, setConcWidth] = useState('4');
  const [concDepth, setConcDepth] = useState('0.2');
  const [addConcreteBuffer, setAddConcreteBuffer] = useState(true);

  const parsedWallL = Math.max(0, parseFloat(wallLength) || 0);
  const parsedWallH = Math.max(0, parseFloat(wallHeight) || 0);
  const parsedOpenings = Math.max(0, parseFloat(openings) || 0);
  const netWallArea = Math.max(0, parsedWallL * parsedWallH - parsedOpenings);
  const estimatedBlocks = Math.ceil(netWallArea * 12.5 * (1 + wastePct / 100));

  const parsedConcL = Math.max(0, parseFloat(concLength) || 0);
  const parsedConcW = Math.max(0, parseFloat(concWidth) || 0);
  const parsedConcD = Math.max(0, parseFloat(concDepth) || 0);
  const baseVolume = parsedConcL * parsedConcW * parsedConcD;
  const totalVolume = addConcreteBuffer ? baseVolume * 1.1 : baseVolume;

  const handleReset = () => {
    if (activeTab === 'block') {
      setWallLength('10');
      setWallHeight('3');
      setOpenings('2.1');
      setWastePct(5);
    } else {
      setConcLength('6');
      setConcWidth('4');
      setConcDepth('0.2');
      setAddConcreteBuffer(true);
    }
  };

  return (
    <section id="tools" className="py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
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
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/60 dark:border-white/10 shrink-0 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('block')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'block'
                  ? 'bg-white dark:bg-[#7B2CBF] text-[#12121A] dark:text-white shadow-sm'
                  : 'text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              {t.tabBlock}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('concrete')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'concrete'
                  ? 'bg-white dark:bg-[#7B2CBF] text-[#12121A] dark:text-white shadow-sm'
                  : 'text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white'
              }`}
            >
              <Calculator className="w-4 h-4" />
              {t.tabConcrete}
            </button>
          </div>
        </div>
      </Reveal>

      <Reveal delayMs={80}>
        <SpotlightCard className="p-6 sm:p-8">
          {activeTab === 'block' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.wallLength}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={wallLength}
                    onChange={(e) => setWallLength(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.wallHeight}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={wallHeight}
                    onChange={(e) => setWallHeight(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.openingsArea}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={openings}
                    onChange={(e) => setOpenings(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <div className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.wasteLabel}</span>
                  <div className="grid grid-cols-3 gap-1.5 h-11">
                    {([0, 5, 10] as const).map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setWastePct(pct)}
                        className={`rounded-xl text-sm font-mono tabular-nums font-semibold transition-all cursor-pointer border ${
                          wastePct === pct
                            ? 'bg-[#6A1B9A] dark:bg-[#9D4EDD] border-transparent text-white'
                            : 'bg-slate-50 dark:bg-black/30 border-slate-300 dark:border-white/15 text-[#4B5563] dark:text-[#A8A2C5] hover:border-[#7B2CBF]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-6 p-6 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
                  <span className="text-sm text-[#4B5563] dark:text-[#A8A2C5]">{t.wallArea}</span>
                  <span className="text-xl font-bold font-mono tabular-nums text-[#12121A] dark:text-white">
                    {netWallArea.toFixed(2)} m²
                  </span>
                </div>
                <div>
                  <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] mb-1">
                    {t.blocksNeeded}
                  </p>
                  <p className="text-4xl font-extrabold font-mono tabular-nums bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#C084FC] dark:to-[#00F5D4] bg-clip-text text-transparent">
                    {estimatedBlocks.toLocaleString('en-US')}
                  </p>
                  <p className="text-xs text-[#4B5563] dark:text-[#A8A2C5] mt-1">
                    {t.blocksUnit} · +{wastePct}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-2 self-start px-3.5 py-2 rounded-lg text-xs font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.concLength}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={concLength}
                    onChange={(e) => setConcLength(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.concWidth}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={concWidth}
                    onChange={(e) => setConcWidth(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-[#12121A] dark:text-[#E5E2F5]">
                  <span>{t.concDepth}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={concDepth}
                    onChange={(e) => setConcDepth(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-300 dark:border-white/15 text-[#12121A] dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7B2CBF]"
                  />
                </label>
                <div className="flex items-end pb-1">
                  <button
                    type="button"
                    onClick={() => setAddConcreteBuffer((prev) => !prev)}
                    className={`w-full h-11 px-4 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                      addConcreteBuffer
                        ? 'bg-[#6A1B9A] dark:bg-[#9D4EDD] border-transparent text-white'
                        : 'bg-slate-50 dark:bg-black/30 border-slate-300 dark:border-white/15 text-[#4B5563] dark:text-[#A8A2C5]'
                    }`}
                  >
                    {t.concBuffer}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-6 p-6 rounded-2xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
                  <span className="text-sm text-[#4B5563] dark:text-[#A8A2C5]">{t.concBase}</span>
                  <span className="text-xl font-bold font-mono tabular-nums text-[#12121A] dark:text-white">
                    {baseVolume.toFixed(2)} m³
                  </span>
                </div>
                <div>
                  <p className="text-sm text-[#4B5563] dark:text-[#A8A2C5] mb-1">{t.concVolume}</p>
                  <p className="text-4xl font-extrabold font-mono tabular-nums bg-gradient-to-r from-[#6A1B9A] to-[#3F51B5] dark:from-[#C084FC] dark:to-[#00F5D4] bg-clip-text text-transparent">
                    {totalVolume.toFixed(2)} m³
                  </p>
                  <p className="text-xs text-[#4B5563] dark:text-[#A8A2C5] mt-1">
                    {addConcreteBuffer ? '+10% waste buffer included' : 'Net geometric volume'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-2 self-start px-3.5 py-2 rounded-lg text-xs font-semibold text-[#4B5563] dark:text-[#A8A2C5] hover:text-[#12121A] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetBtn}
                </button>
              </div>
            </div>
          )}
        </SpotlightCard>
      </Reveal>
    </section>
  );
};
