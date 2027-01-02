import React, { useState, useMemo, useCallback } from 'react';
import {
  Search,
  Zap,
  ShieldAlert,
  HeartPulse,
  Stethoscope,
  ClipboardList,
  GraduationCap,
  BookOpen,
  Play,
  Pause,
  Monitor,
  FileSpreadsheet,
  Ruler,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Activity,
  Gauge,
} from 'lucide-react';
import { ECGCanvas } from '../../components/ecg/ECGCanvas';
import {
  RHYTHMS_DATABASE,
  RHYTHM_CATEGORIES,
  SHOCK_CLASS_OPTIONS,
} from '../../data/rhythmsDatabase';
import { RhythmCase, RhythmCategory, ShockClassification } from '../../types/ecg';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface QuizQuestion {
  target: RhythmCase;
  rhythmOptions: RhythmCase[];
  interventionOptions: string[];
}

function generateQuizQuestion(pool: RhythmCase[], excludeId?: string): QuizQuestion {
  const candidates = pool.length > 1 && excludeId ? pool.filter((r) => r.id !== excludeId) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)];

  // Pick 3 plausible distractors (prioritize same category for realism)
  const sameCat = shuffleArray(RHYTHMS_DATABASE.filter((r) => r.id !== target.id && r.category === target.category));
  const otherCat = shuffleArray(RHYTHMS_DATABASE.filter((r) => r.id !== target.id && r.category !== target.category));
  const distractors = [...sameCat.slice(0, 2), ...otherCat].slice(0, 3);
  const rhythmOptions = shuffleArray([target, ...distractors]);

  const interventionOptions = shuffleArray([
    target.priorityIntervention,
    ...target.distractorInterventions,
  ]);

  return { target, rhythmOptions, interventionOptions };
}

const SEVERITY_BADGE: Record<RhythmCase['severity'], string> = {
  normal: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  precaucion: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  urgente: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  critico: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
};

const SEVERITY_LABEL: Record<RhythmCase['severity'], string> = {
  normal: 'Normal / Estable',
  precaucion: 'Precaución',
  urgente: 'Urgente',
  critico: 'Crítico / Emergencia',
};

export const RhythmSimulatorModule: React.FC = () => {
  const [mode, setMode] = useState<'study' | 'quiz'>('study');
  const [selectedCategory, setSelectedCategory] = useState<RhythmCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRhythmId, setSelectedRhythmId] = useState<string>(RHYTHMS_DATABASE[0].id);

  // Monitor controls
  const [displayMode, setDisplayMode] = useState<'monitor' | 'paper'>('monitor');
  const [speedMm, setSpeedMm] = useState<25 | 50>(25);
  const [isPaused, setIsPaused] = useState(false);
  const [showCaliper, setShowCaliper] = useState(false);

  // Quiz state
  const [quizFilter, setQuizFilter] = useState<'all' | 'pcr' | RhythmCategory>('all');
  const quizPool = useMemo(() => {
    if (quizFilter === 'all') return RHYTHMS_DATABASE;
    if (quizFilter === 'pcr') {
      return RHYTHMS_DATABASE.filter(
        (r) => r.category === 'desfibrilables' || r.category === 'no_desfibrilables'
      );
    }
    return RHYTHMS_DATABASE.filter((r) => r.category === quizFilter);
  }, [quizFilter]);

  const [quizQuestion, setQuizQuestion] = useState<QuizQuestion>(() =>
    generateQuizQuestion(RHYTHMS_DATABASE)
  );
  const [ansRhythmId, setAnsRhythmId] = useState<string>('');
  const [ansShockClass, setAnsShockClass] = useState<ShockClassification | ''>('');
  const [ansIntervention, setAnsIntervention] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);

  const [score, setScore] = useState(0);
  const [totalCases, setTotalCases] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const filteredRhythms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RHYTHMS_DATABASE.filter((r) => {
      if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.shortName.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const activeStudyCase = useMemo(
    () => RHYTHMS_DATABASE.find((r) => r.id === selectedRhythmId) ?? RHYTHMS_DATABASE[0],
    [selectedRhythmId]
  );

  const displayedCase = mode === 'study' ? activeStudyCase : quizQuestion.target;

  const startNextQuizCase = useCallback(
    (customPool?: RhythmCase[]) => {
      const poolToUse = customPool && customPool.length > 0 ? customPool : quizPool;
      setQuizQuestion(generateQuizQuestion(poolToUse, quizQuestion.target.id));
      setAnsRhythmId('');
      setAnsShockClass('');
      setAnsIntervention('');
      setSubmitted(false);
      setIsPaused(false);
    },
    [quizPool, quizQuestion.target.id]
  );

  const handleChangeQuizFilter = (next: 'all' | 'pcr' | RhythmCategory) => {
    setQuizFilter(next);
    const nextPool =
      next === 'all'
        ? RHYTHMS_DATABASE
        : next === 'pcr'
          ? RHYTHMS_DATABASE.filter(
              (r) => r.category === 'desfibrilables' || r.category === 'no_desfibrilables'
            )
          : RHYTHMS_DATABASE.filter((r) => r.category === next);
    startNextQuizCase(nextPool);
  };

  const handleSubmitQuiz = () => {
    if (!ansRhythmId || !ansShockClass || !ansIntervention || submitted) return;
    const t = quizQuestion.target;
    const c1 = ansRhythmId === t.id;
    const c2 = ansShockClass === t.shockClass;
    const c3 = ansIntervention === t.priorityIntervention;
    const earned = (c1 ? 1 : 0) + (c2 ? 1 : 0) + (c3 ? 1 : 0);

    setScore((s) => s + earned);
    setTotalCases((n) => n + 1);
    if (c1 && c2 && c3) {
      setStreak((st) => {
        const nextSt = st + 1;
        setBestStreak((b) => Math.max(b, nextSt));
        return nextSt;
      });
    } else {
      setStreak(0);
    }
    setSubmitted(true);
  };

  const resetQuizStats = () => {
    setScore(0);
    setTotalCases(0);
    setStreak(0);
    startNextQuizCase();
  };

  const shockMeta = SHOCK_CLASS_OPTIONS.find((o) => o.id === displayedCase.shockClass)!;

  return (
    <div className="space-y-5">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Módulo 3 · {RHYTHMS_DATABASE.length} Escenarios Clínicos Reales
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              Motor Sintético 60 FPS · Guías ERC 2025
            </span>
          </div>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight">
            Simulador Clínico de Ritmos y Soporte Vital
          </h2>
        </div>

        {/* Mode Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setMode('study')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                mode === 'study'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Modo Estudio ({RHYTHMS_DATABASE.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                mode === 'quiz'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Modo Evaluación (Quiz Clínico)
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {mode === 'study' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Rhythm Selector Sidebar (58 rhythms) */}
          <aside className="xl:col-span-4 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden max-h-[820px]">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar ritmo (ej. FV, Mobitz, WPW, hiperK, MCP)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  Todos ({RHYTHMS_DATABASE.length})
                </button>
                {RHYTHM_CATEGORIES.map((cat) => {
                  const count = RHYTHMS_DATABASE.filter((r) => r.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                        selectedCategory === cat.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredRhythms.map((r) => {
                const active = r.id === activeStudyCase.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedRhythmId(r.id);
                      setIsPaused(false);
                    }}
                    className={`w-full rounded-xl p-2.5 text-left transition-all border ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/50 shadow-sm'
                        : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="clinical-mono text-[10px] font-bold text-slate-400">
                        {r.code}
                      </span>
                      <div className="flex items-center gap-1">
                        {r.isShockable && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-500 dark:text-rose-300">
                            <Zap className="h-2.5 w-2.5" />
                            DESF
                          </span>
                        )}
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${SEVERITY_BADGE[r.severity]}`}
                        >
                          {r.vitals.hrDisplay} lpm
                        </span>
                      </div>
                    </div>
                    <div
                      className={`mt-1 text-xs font-semibold leading-snug ${
                        active
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {r.name}
                    </div>
                  </button>
                );
              })}
              {filteredRhythms.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400">
                  No se encontraron ritmos para "{searchQuery}".
                </div>
              )}
            </div>
          </aside>

          {/* Right Clinical Monitor + Protocol Details */}
          <section className="xl:col-span-8 space-y-4">
            {/* ICU Multiparameter Monitor Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-slate-100 shadow-xl">
              {/* Monitor Top Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="clinical-mono rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-300">
                      {activeStudyCase.code}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {activeStudyCase.name}
                    </h3>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${shockMeta.badgeClass}`}>
                      {activeStudyCase.isShockable ? (
                        <Zap className="h-3 w-3" />
                      ) : (
                        <ShieldAlert className="h-3 w-3" />
                      )}
                      {shockMeta.shortLabel}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_BADGE[activeStudyCase.severity]}`}>
                      {SEVERITY_LABEL[activeStudyCase.severity]}
                    </span>
                  </div>
                </div>

                {/* Monitor Hardware Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDisplayMode((d) => (d === 'monitor' ? 'paper' : 'monitor'))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    {displayMode === 'monitor' ? (
                      <>
                        <FileSpreadsheet className="h-3.5 w-3.5 text-rose-400" />
                        Papel
                      </>
                    ) : (
                      <>
                        <Monitor className="h-3.5 w-3.5 text-emerald-400" />
                        Monitor
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeedMm((s) => (s === 25 ? 50 : 25))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 clinical-mono"
                  >
                    <Gauge className="h-3.5 w-3.5 text-amber-400" />
                    {speedMm} mm/s
                  </button>
                  {displayMode === 'monitor' && (
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      {isPaused ? (
                        <Play className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Pause className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      {isPaused ? 'Live' : 'Congelar'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCaliper((c) => !c)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      showCaliper
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Compás
                  </button>
                </div>
              </div>

              {/* Waveform + Multiparameter Telemetry Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                <div className="lg:col-span-9">
                  <ECGCanvas
                    params={activeStudyCase.ecgParams}
                    displayMode={displayMode}
                    speedMmPerSec={speedMm}
                    isPaused={isPaused}
                    leadLabel={activeStudyCase.leadLabel}
                    height={235}
                    showCaliper={showCaliper}
                  />
                </div>

                {/* Live Telemetry Vitals Column */}
                <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2 clinical-mono">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-sans uppercase text-slate-400">FC (lpm)</div>
                      <div
                        className={`text-2xl font-extrabold ${
                          !activeStudyCase.vitals.pulsePresent
                            ? 'text-rose-400 animate-pulse'
                            : 'text-emerald-400'
                        }`}
                      >
                        {activeStudyCase.vitals.hrDisplay}
                      </div>
                    </div>
                    <HeartPulse
                      className={`h-6 w-6 ${
                        !activeStudyCase.vitals.pulsePresent
                          ? 'text-rose-500'
                          : 'text-emerald-500 animate-pulse'
                      }`}
                    />
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-sans uppercase text-slate-400">SpO₂</div>
                      <div className="text-xl font-bold text-cyan-400">
                        {activeStudyCase.vitals.spo2}
                      </div>
                    </div>
                    <Activity className="h-5 w-5 text-cyan-500" />
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
                    <div className="text-[10px] font-sans uppercase text-slate-400">TA (mmHg)</div>
                    <div className="text-base font-bold text-fuchsia-400">
                      {activeStudyCase.vitals.bp}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-2.5 font-sans ${
                      activeStudyCase.vitals.pulsePresent
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-rose-500/50 bg-rose-500/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        {activeStudyCase.vitals.pulsePresent ? 'Pulso Presente' : 'SIN PULSO · PCR'}
                      </span>
                      <span className="text-[10px] opacity-80">{activeStudyCase.vitals.rr}</span>
                    </div>
                    <div className="mt-1 text-[11px] leading-tight text-slate-200">
                      {activeStudyCase.vitals.consciousness}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Clinical Breakdown Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* ECG Criteria */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Activity className="h-4 w-4" />
                  Criterios ECG
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeStudyCase.ecgCriteria.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* ERC Algorithm */}
              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 dark:bg-rose-950/20 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  <Zap className="h-4 w-4" />
                  Algoritmo de Tratamiento (ERC 2025)
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {activeStudyCase.ercAlgorithm.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Nursing Care */}
              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 dark:bg-sky-950/20 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  <Stethoscope className="h-4 w-4" />
                  Cuidados de Enfermería
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {activeStudyCase.nursingCare.map((nc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
                      <span>{nc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* ======================== CLINICAL QUIZ MODE ======================== */
        <div className="space-y-5">
          {/* Quiz Stats & Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1">Banco de casos:</span>
              <button
                type="button"
                onClick={() => handleChangeQuizFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  quizFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Todos ({RHYTHMS_DATABASE.length})
              </button>
              <button
                type="button"
                onClick={() => handleChangeQuizFilter('pcr')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  quizFilter === 'pcr'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Solo Parada (Desf / No Desf)
              </button>
              {RHYTHM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChangeQuizFilter(cat.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    quizFilter === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 clinical-mono text-xs">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 font-bold text-amber-600 dark:text-amber-300">
                <Flame className="h-4 w-4 text-amber-500" />
                Racha: {streak} (Máx {bestStreak})
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                <Trophy className="h-4 w-4 text-emerald-500" />
                Puntos: {score} / {totalCases * 3}
              </div>
              <button
                type="button"
                onClick={resetQuizStats}
                title="Reiniciar puntuación"
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Clinical Case Monitor (Rhythm name hidden until submitted) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-slate-100 shadow-xl space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Caso Clínico en Vivo — Evalúa al paciente y al monitor
                </div>
                <p className="mt-1 text-sm text-slate-100 leading-relaxed">
                  {quizQuestion.target.clinicalVignette}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDisplayMode((d) => (d === 'monitor' ? 'paper' : 'monitor'))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold hover:bg-slate-800"
                >
                  {displayMode === 'monitor' ? 'Ver Papel' : 'Ver Monitor'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCaliper((c) => !c)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    showCaliper
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  Compás
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-9">
                <ECGCanvas
                  params={quizQuestion.target.ecgParams}
                  displayMode={displayMode}
                  speedMmPerSec={25}
                  isPaused={isPaused}
                  leadLabel={quizQuestion.target.leadLabel}
                  height={220}
                  showCaliper={showCaliper}
                />
              </div>
              <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2 clinical-mono">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                  <div className="text-[10px] font-sans uppercase text-slate-400">FC Monitor</div>
                  <div className="text-2xl font-extrabold text-emerald-400">
                    {quizQuestion.target.vitals.hrDisplay}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                  <div className="text-[10px] font-sans uppercase text-slate-400">SpO₂ / TA</div>
                  <div className="text-sm font-bold text-cyan-400">
                    {quizQuestion.target.vitals.spo2} ·{' '}
                    <span className="text-fuchsia-400">{quizQuestion.target.vitals.bp}</span>
                  </div>
                </div>
                <div
                  className={`col-span-2 lg:col-span-1 rounded-xl border p-2.5 font-sans ${
                    quizQuestion.target.vitals.pulsePresent
                      ? 'border-emerald-500/30 bg-emerald-500/10'
                      : 'border-rose-500/50 bg-rose-500/20'
                  }`}
                >
                  <div className="text-[11px] font-bold">
                    {quizQuestion.target.vitals.pulsePresent ? 'PULSO PALPABLE' : 'AUSENCIA DE PULSO'}
                  </div>
                  <div className="text-[11px] text-slate-200 mt-0.5">
                    {quizQuestion.target.vitals.consciousness}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Clinical Decisions Form */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Decision 1: Identify Rhythm */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                1. Identifica el Ritmo ECG
              </div>
              <div className="space-y-2">
                {quizQuestion.rhythmOptions.map((opt) => {
                  const selected = ansRhythmId === opt.id;
                  const isCorrect = opt.id === quizQuestion.target.id;
                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/70 dark:bg-slate-950/60';
                  if (submitted) {
                    if (isCorrect) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                    else if (selected) style = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                  } else if (selected) {
                    style = 'border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-500';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnsRhythmId(opt.id)}
                      className={`w-full rounded-xl border p-3 text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 ${style}`}
                    >
                      <span>{opt.name}</span>
                      {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      {submitted && selected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Decision 2: Shockable / Electrical Strategy */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                2. Clasificación Eléctrica / ERC
              </div>
              <div className="space-y-2">
                {SHOCK_CLASS_OPTIONS.map((opt) => {
                  const selected = ansShockClass === opt.id;
                  const isCorrect = opt.id === quizQuestion.target.shockClass;
                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-rose-400 bg-slate-50/70 dark:bg-slate-950/60';
                  if (submitted) {
                    if (isCorrect) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                    else if (selected) style = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                  } else if (selected) {
                    style = 'border-rose-500 bg-rose-500/15 ring-1 ring-rose-500';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnsShockClass(opt.id)}
                      className={`w-full rounded-xl border p-2.5 text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 ${style}`}
                    >
                      <span>{opt.label}</span>
                      {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      {submitted && selected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Decision 3: Priority Nursing / ERC Intervention */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                3. Intervención Prioritaria
              </div>
              <div className="space-y-2">
                {quizQuestion.interventionOptions.map((opt, idx) => {
                  const selected = ansIntervention === opt;
                  const isCorrect = opt === quizQuestion.target.priorityIntervention;
                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-emerald-400 bg-slate-50/70 dark:bg-slate-950/60';
                  if (submitted) {
                    if (isCorrect) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                    else if (selected) style = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                  } else if (selected) {
                    style = 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnsIntervention(opt)}
                      className={`w-full rounded-xl border p-3 text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 ${style}`}
                    >
                      <span>{opt}</span>
                      {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      {submitted && selected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit / Feedback Footer */}
          {!submitted ? (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!ansRhythmId || !ansShockClass || !ansIntervention}
                onClick={handleSubmitQuiz}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-40 transition-all"
              >
                <CheckCircle2 className="h-4 w-4" />
                Validar Decisiones Clínicas
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {ansRhythmId === quizQuestion.target.id &&
                  ansShockClass === quizQuestion.target.shockClass &&
                  ansIntervention === quizQuestion.target.priorityIntervention ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      ¡3/3 Aciertos! Actuación clínica excelente
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                      <ShieldAlert className="h-4 w-4" />
                      Revisa el razonamiento clínico ERC
                    </span>
                  )}
                  <span className="text-sm font-bold">
                    Diagnóstico: {quizQuestion.target.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => startNextQuizCase()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
                >
                  Siguiente Caso Clínico
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-l-4 border-indigo-500 pl-3.5">
                {quizQuestion.target.feedbackRationale}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-rose-500 mb-1.5">Resumen ERC clave:</div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {quizQuestion.target.ercAlgorithm.slice(0, 3).map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-sky-500 mb-1.5">Cuidados clave de enfermería:</div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {quizQuestion.target.nursingCare.slice(0, 3).map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
