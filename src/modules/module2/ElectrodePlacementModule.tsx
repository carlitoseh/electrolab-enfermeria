import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Eye,
  EyeOff,
  AlertTriangle,
  Zap,
  Activity,
  Heart,
  Info,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { evaluatePlacement, ITEMS, PlacedState, PracticeMode, TorsoView } from './placement';
import { TorsoScene } from './torso/TorsoScene';
import { POINTS, SurfacePoint } from './torso/torsoAtlas';

const VIEW_LABEL: Record<TorsoView, string> = {
  front: 'Anterior',
  chest: 'Precordial',
  side: 'Lateral izq.',
  chestR: 'Precordial dcha.',
  sideR: 'Lateral dcha.',
  backL: 'Posterior izq.',
  back: 'Posterior',
};

interface ModeConfig {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: string;
  tray: string;
  tipTitle: string;
  views: TorsoView[];
  /** Vista al empezar y vista en la que se enseña la solución. */
  start: TorsoView;
  solution: TorsoView;
}

const MODES: Record<PracticeMode, ModeConfig> = {
  ecg12: {
    label: 'ECG 12 derivaciones',
    icon: Activity,
    active: 'bg-emerald-600',
    tray: 'Bandeja IEC (4 Miembros + 6 Precordiales)',
    tipTitle: 'Regla Nemotécnica IEC (Europa)',
    views: ['front', 'chest', 'side', 'back'],
    start: 'front',
    solution: 'chest',
  },
  right: {
    label: 'Derechas (V3R–V6R)',
    icon: Heart,
    active: 'bg-emerald-600',
    tray: 'Precordiales derechas',
    tipTitle: 'Cuándo y cómo: derivaciones derechas',
    views: ['front', 'chestR', 'sideR', 'back'],
    start: 'chestR',
    solution: 'chestR',
  },
  posterior: {
    label: 'Posteriores (V7–V9)',
    icon: Heart,
    active: 'bg-emerald-600',
    tray: 'Precordiales posteriores',
    tipTitle: 'Cuándo y cómo: derivaciones posteriores',
    views: ['front', 'side', 'backL', 'back'],
    start: 'backL',
    solution: 'backL',
  },
  pads_al: {
    label: 'Parches anterolateral',
    icon: Zap,
    active: 'bg-sky-600',
    tray: 'Parches Multifunción (DESA / MCP)',
    tipTitle: 'Posición Anterolateral (ERC 2025)',
    views: ['front', 'chest', 'side', 'back'],
    start: 'front',
    solution: 'front',
  },
  pads_ap: {
    label: 'Parches anteroposterior (MCP/DAI)',
    icon: ShieldAlert,
    active: 'bg-indigo-600',
    tray: 'Parches Multifunción (DESA / MCP)',
    tipTitle: 'Posición Anteroposterior (ERC 2025)',
    views: ['front', 'chest', 'side', 'back'],
    start: 'front',
    solution: 'front',
  },
};

const EXTRA_LEAD_ERRORS = [
  {
    title: 'No rotular el trazado con las derivaciones extra',
    detail:
      'El electrocardiógrafo seguirá imprimiendo «V3, V4, V5, V6». Tacha y escribe a mano V3R–V6R o V7–V9: sin rotular, otra persona lo leerá como un ECG estándar y puede errar el diagnóstico.',
  },
  {
    title: 'Retrasar el ECG de derechas en un infarto inferior',
    detail:
      'La elevación del ST en V4R puede desaparecer en pocas horas. Regístralas en cuanto veas elevación en DII, DIII y aVF. Si hay afectación del ventrículo derecho, los nitratos pueden causar hipotensión grave: avisa antes de administrarlos.',
  },
];

const COMMON_CLINICAL_ERRORS = [
  {
    title: 'Colocar electrodos o parches sobre tejido mamario',
    detail:
      'Aumenta la impedancia transtorácica y desplaza V4–V6 hacia arriba o abajo. En mujeres, elevar suavemente la mama y adherir V4–V6 y el parche apical debajo del pliegue submamario.',
  },
  {
    title: 'Parche de desfibrilación sobre Marcapasos o DAI implantado',
    detail:
      'Puede dañar el generador o bloquear la corriente hacia el miocardio. Mantener siempre ≥ 8 cm de distancia del dispositivo o elegir posición Anteroposterior.',
  },
  {
    title: 'Piel húmeda, diaforesis intensa o parches transdérmicos (nitroglicerina)',
    detail:
      'El agua crea cortocircuito cutáneo (quemaduras e ineficacia) y los parches de nitroglicerina con aluminio pueden producir arcos eléctricos o explosión. Secar vigorosamente y retirar parches previos.',
  },
  {
    title: 'Colocar V1 y V2 demasiado altos (2.º espacio intercostal)',
    detail:
      'Error más frecuente en enfermería. Genera falsos patrones de Brugada, ondas Q falsas o inversión de T. Palpar SIEMPRE el Ángulo de Louis (2.ª costilla) y descender al 4.º EIC.',
  },
  {
    title: 'Inversión de electrodos de miembros (Rojo ↔ Amarillo)',
    detail:
      'Invierte DI (se vuelve negativa) y vuelve positiva aVR, simulando una falsa dextrocardia. Recordar la regla IEC: Rojo–Amarillo arriba, Negro–Verde abajo.',
  },
];

export const ElectrodePlacementModule: React.FC = () => {
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('ecg12');
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showHeart, setShowHeart] = useState(false);
  const [showTargetHints, setShowTargetHints] = useState(true);
  const [placed, setPlaced] = useState<Record<string, PlacedState>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>('RA');
  const [camera, setCamera] = useState<{ view: TorsoView; tick: number }>({ view: 'front', tick: 0 });
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  const items = ITEMS[practiceMode];
  const config = MODES[practiceMode];
  const goTo = (view: TorsoView) => setCamera((c) => ({ view, tick: c.tick + 1 }));

  /** Con las guías visibles la cámara acompaña; en modo examen no, para no dar pistas. */
  const selectItem = (id: string | null) => {
    setSelectedItemId(id);
    const item = items.find((i) => i.id === id);
    if (item && showTargetHints && item.view !== camera.view) goTo(item.view);
  };

  const restart = (mode: PracticeMode) => {
    setPracticeMode(mode);
    setPlaced({});
    setLastFeedback(null);
    setSelectedItemId(ITEMS[mode][0].id);
    goTo(MODES[mode].start);
  };

  const place = (itemId: string, at: SurfacePoint) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const { isCorrect, feedback } = evaluatePlacement(item, at);
    // Al acertar, el elemento se ajusta al punto anatómico exacto
    const next = { ...placed, [itemId]: { ...(isCorrect ? POINTS[itemId] : at), isCorrect, feedback } };
    setPlaced(next);
    setLastFeedback({
      type: isCorrect ? 'success' : 'error',
      title: isCorrect ? `${item.label}: ubicación correcta` : `${item.label}: revisar ubicación`,
      message: feedback,
    });
    if (isCorrect) selectItem(items.find((it) => !next[it.id]?.isCorrect)?.id ?? null);
    else setSelectedItemId(itemId);
  };

  const correctCount = items.filter((it) => placed[it.id]?.isCorrect).length;
  const allCorrect = correctCount === items.length;

  const autoSolveDemo = () => {
    setPlaced(Object.fromEntries(items.map((it) => [it.id, { ...POINTS[it.id], isCorrect: true, feedback: it.anatomicalDesc }])));
    setSelectedItemId(null);
    setLastFeedback({
      type: 'info',
      title: 'Solución anatómica mostrada',
      message: 'Gira el torso y observa la relación con el ángulo de Louis, los espacios intercostales y las líneas axilares. Pulsa Reiniciar para practicar.',
    });
    goTo(config.solution);
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Módulo 2 · Entrenamiento Anatómico Interactivo
          </span>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight">
            Colocación de Electrodos (IEC) y Parches de Desfibrilación / Marcapasos
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Selecciona cada electrodo o parche y colócalo sobre el torso guiándote por las costillas, el esternón y las líneas axilares.
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-1 gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 sm:grid-cols-2">
          {(Object.keys(MODES) as PracticeMode[]).map((id) => {
            const { icon: Icon, label, active } = MODES[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => restart(id)}
                aria-pressed={practiceMode === id}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-left text-xs font-bold transition-all ${
                  id === 'ecg12' ? 'sm:col-span-2' : ''
                } ${practiceMode === id ? `${active} text-white shadow-sm` : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Tray: Electrodes / Pads + Controls */}
        <aside className="order-2 lg:order-1 lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {config.tray}
              </h3>
              <span className="clinical-mono rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                {correctCount} / {items.length}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elige un elemento y toca su punto en el torso, o arrástralo hasta él. Lo ya colocado también se puede mover.
            </p>

            <div className="space-y-1.5">
              {items.map((it) => {
                const state = placed[it.id];
                const isSelected = selectedItemId === it.id;
                return (
                  <div
                    key={it.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', it.id);
                      setSelectedItemId(it.id);
                    }}
                    onClick={() => selectItem(it.id)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectItem(it.id);
                      }
                    }}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 cursor-grab active:cursor-grabbing transition-all ${
                      state?.isCorrect
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : isSelected
                          ? 'border-sky-500 bg-sky-500/15 ring-1 ring-sky-500/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold shadow-sm"
                        style={{
                          backgroundColor: it.color,
                          color: it.textColor ?? '#ffffff',
                          border: it.borderColor ? `2px solid ${it.borderColor}` : undefined,
                        }}
                      >
                        {it.shortLabel.slice(0, 3)}
                      </span>
                      <span className="text-xs font-semibold truncate">{it.label}</span>
                    </div>
                    {state?.isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : state && !state.isCorrect ? (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">Pendiente</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Helper Controls */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowLandmarks((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {showLandmarks ? <Eye className="h-3.5 w-3.5 text-sky-500" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showLandmarks ? 'Ocultar Huesos' : 'Ver Huesos'}
              </button>
              <button
                type="button"
                onClick={() => setShowTargetHints((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {showTargetHints ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showTargetHints ? 'Modo Examen' : 'Ver Guías'}
              </button>
              <button
                type="button"
                onClick={() => setShowHeart((v) => !v)}
                aria-pressed={showHeart}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Heart className={`h-3.5 w-3.5 ${showHeart ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
                {showHeart ? 'Ocultar corazón' : 'Ver corazón dentro del tórax'}
              </button>
              <button
                type="button"
                onClick={autoSolveDemo}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 px-2.5 py-2 text-xs font-semibold hover:bg-sky-600/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ver Solución
              </button>
              <button
                type="button"
                onClick={() => restart(practiceMode)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar
              </button>
            </div>
          </div>

          {/* Mnemonic / Clinical Tip Card */}
          <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              <Info className="h-4 w-4" />
              {config.tipTitle}
            </div>
            {practiceMode === 'ecg12' ? (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>«RANA VERDE»</strong>: <span className="text-rose-500 font-bold">R</span>ojo (brazo derecho),{' '}
                <span className="text-amber-500 font-bold">A</span>marillo (brazo izquierdo),{' '}
                <span className="font-bold">N</span>egro (pierna derecha, neutro) y{' '}
                <span className="text-emerald-500 font-bold">Verde</span> (pierna izquierda). En las precordiales, palpa el{' '}
                <strong>ángulo de Louis</strong> (2.ª costilla), baja al 4.º espacio para V1 y V2 y coloca V4 antes que V3. V5 y V6
                van a la <strong>misma altura que V4</strong>.
                <span className="mt-2 block text-slate-500 dark:text-slate-400">
                  Aquí los electrodos de miembros se colocan en el tronco, como en monitorización. En un ECG de 12 derivaciones van en
                  muñecas y tobillos: en el tronco cambian el eje y la morfología.
                </span>
              </p>
            ) : practiceMode === 'right' ? (
              <div className="space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
                <p>
                  <strong>Cuándo:</strong> en todo infarto <strong>inferior</strong> (ST elevado en DII, DIII y aVF), para descartar
                  afectación del <strong>ventrículo derecho</strong>.
                </p>
                <p>
                  <strong>Cómo:</strong> deja V1 y V2 en su sitio y pasa los cables de V3, V4, V5 y V6 al lado derecho. Si solo hay tiempo
                  para una, registra <strong>V4R</strong>.
                </p>
                <p>
                  <strong>Qué buscar:</strong> elevación del ST ≥ 0,5 mm en V3R y V4R (≥ 1 mm en hombres menores de 30 años).
                </p>
              </div>
            ) : practiceMode === 'posterior' ? (
              <div className="space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
                <p>
                  <strong>Cuándo:</strong> si hay <strong>descenso del ST en V1–V3</strong>, sobre todo con R alta y T positiva, o sospecha de
                  infarto <strong>posterior</strong>.
                </p>
                <p>
                  <strong>Cómo:</strong> con el paciente incorporado o girado a su derecha, pasa los cables de V4, V5 y V6 a V7, V8 y V9,
                  todos <strong>a la altura de V6</strong>.
                </p>
                <p>
                  <strong>Qué buscar:</strong> elevación del ST ≥ 0,5 mm en V7–V9 (≥ 1 mm en hombres menores de 40 años).
                </p>
              </div>
            ) : practiceMode === 'pads_al' ? (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                Es la posición de elección en la mayoría de paradas cardiorrespiratorias (FV/TVSP): permite colocar los parches sin interrumpir ni movilizar al paciente durante las compresiones torácicas. El parche lateral va <strong>bajo la axila, en la línea axilar media</strong>: compruébalo siempre.
              </p>
            ) : (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                De elección en <strong>marcapasos transcutáneo</strong>, pacientes portadores de <strong>DAI/marcapasos implantado</strong> (evita colocar el parche a menos de 8 cm del generador) y niños de menos de 25 kg. El ERC 2025 también propone cambiar a esta posición si la FV persiste <strong>tras 3 descargas</strong>.
              </p>
            )}
          </div>
        </aside>

        {/* Right Interactive Torso Area + Validation Feedback + Clinical Errors */}
        <section className="order-1 lg:order-2 lg:col-span-8 space-y-4">
          {/* Torso 3D */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 px-3 py-2.5">
              {config.views.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => goTo(v)}
                  aria-pressed={camera.view === v}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    camera.view === v ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {VIEW_LABEL[v]}
                </button>
              ))}
              <span className="ml-auto hidden text-[11px] text-slate-400 md:inline">Arrastra para girar · toca la piel para colocar</span>
            </div>
            {/* En pantallas estrechas la bandeja queda debajo: selector rápido junto al torso */}
            <div className="flex flex-wrap gap-1 border-b border-slate-800 px-3 py-2 lg:hidden">
              {items.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => selectItem(it.id)}
                  aria-label={it.label}
                  aria-pressed={selectedItemId === it.id}
                  className={`h-7 min-w-7 shrink-0 rounded-full px-1 text-[10px] font-extrabold ${
                    selectedItemId === it.id ? 'outline outline-2 outline-sky-400' : placed[it.id]?.isCorrect ? 'outline outline-2 outline-emerald-500' : ''
                  }`}
                  style={{
                    backgroundColor: it.color,
                    color: it.textColor ?? '#ffffff',
                    border: it.borderColor ? `2px solid ${it.borderColor}` : undefined,
                  }}
                >
                  {it.shortLabel}
                </button>
              ))}
            </div>
            <TorsoScene
              mode={practiceMode}
              items={items}
              placed={placed}
              selectedId={selectedItemId}
              showHints={showTargetHints}
              showLandmarks={showLandmarks}
              showHeart={showHeart}
              showDevice={practiceMode === 'pads_ap'}
              view={camera.view}
              viewTick={camera.tick}
              onPlace={place}
              onSelect={setSelectedItemId}
            />
            <p className="border-t border-slate-800 px-3 py-1.5 text-center text-[10px] text-slate-400">
              BodyParts3D, © DBCLS, CC BY 4.0. Contorno sin brazos: reconstrucción didáctica
            </p>
          </div>

          {/* Corrección inmediata, pegada al torso para que siempre quede a la vista */}
          <div aria-live="polite">
          {allCorrect && lastFeedback?.type !== 'info' ? (
            <div className="rounded-2xl border border-emerald-500/50 bg-emerald-500/15 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  ¡Práctica completada al 100%! Colocación anatómica perfecta.
                </div>
                <p className="mt-0.5 text-xs text-emerald-900/80 dark:text-emerald-200/80">
                  Has posicionado correctamente todos los elementos respetando las referencias óseas y las recomendaciones de seguridad clínica. Prueba ahora el <strong>Modo Examen</strong> ocultando las guías.
                </p>
              </div>
            </div>
          ) : lastFeedback ? (
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                lastFeedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : lastFeedback.type === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10'
                    : 'border-sky-500/40 bg-sky-500/10'
              }`}
            >
              {lastFeedback.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5" />
              ) : lastFeedback.type === 'error' ? (
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500 mt-0.5" />
              ) : (
                <Info className="h-5 w-5 shrink-0 text-sky-500 mt-0.5" />
              )}
              <div>
                <div className="text-xs sm:text-sm font-bold">{lastFeedback.title}</div>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lastFeedback.message}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-sky-500/40 bg-sky-500/10 p-4 flex items-start gap-3">
              <Info className="h-5 w-5 shrink-0 text-sky-500 mt-0.5" />
              <div>
                <div className="text-xs sm:text-sm font-bold">{items.find((i) => i.id === selectedItemId)?.label ?? items[0].label}</div>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Toca su punto sobre la piel. Puedes girar el torso o cambiar de vista antes de colocarlo.
                </p>
              </div>
            </div>
          )}
          </div>

          {/* Common Clinical Errors Reference Grid */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Errores Frecuentes en la Práctica Clínica de Enfermería
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(practiceMode === 'right' || practiceMode === 'posterior' ? [...EXTRA_LEAD_ERRORS, ...COMMON_CLINICAL_ERRORS] : COMMON_CLINICAL_ERRORS).map((err, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {err.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {err.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
