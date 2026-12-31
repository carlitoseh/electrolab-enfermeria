import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Ruler,
  Monitor,
  FileSpreadsheet,
  Sliders,
  ChevronRight,
  ChevronLeft,
  Info,
  Calculator,
  Compass,
  Play,
  Pause,
} from 'lucide-react';
import { ECGCanvas, ECGHighlightBand } from '../../components/ecg/ECGCanvas';
import { ECGParams, CaliperMeasurement } from '../../types/ecg';

interface StepDefinition {
  id: number;
  title: string;
  shortTitle: string;
  summary: string;
  keyValues: string[];
  clinicalTip: string;
  practiceTask: string;
}

const STEPS: StepDefinition[] = [
  {
    id: 1,
    title: '1. Verificación Técnica y Calibración',
    shortTitle: 'Verificación técnica',
    summary:
      'Antes de interpretar un ECG, confirma siempre el estándar de registro: velocidad de 25 mm/s (1 cuadrito = 0,04 s; 1 cuadro grande = 0,20 s) y ganancia de 10 mm/mV (rectángulo de calibración de 10 mm de alto × 5 mm de ancho). Comprueba la correcta colocación de cables: aVR debe ser predominantemente negativa (P, QRS y T negativas).',
    keyValues: [
      'Velocidad estándar: 25 mm/s → 1 mm = 40 ms · 5 mm = 200 ms',
      'Voltaje estándar: 10 mm/mV → 1 mm = 0,1 mV · 10 mm = 1,0 mV',
      'aVR negativa confirma que no hay intercambio brazo derecho/izquierdo',
    ],
    clinicalTip:
      'Si aVR aparece positiva con DI completamente negativa, sospecha inversión de electrodos de miembros superiores (Rojo ↔ Amarillo) antes de diagnosticar dextrocardia.',
    practiceTask:
      'Activa el compás digital en modo Papel y mide el ancho del rectángulo de calibración (200 ms) y su altura (1,0 mV).',
  },
  {
    id: 2,
    title: '2. Análisis del Ritmo y Regularidad R-R',
    shortTitle: 'Ritmo y R-R',
    summary:
      'Determina si el ritmo es regular o irregular comparando las distancias R-R consecutivas con el compás. Para ser Ritmo Sinusal Normal debe cumplir 4 criterios: onda P positiva en II/III/aVF (negativa en aVR), cada P seguida de un QRS, PR constante (0,12–0,20 s) y frecuencia entre 60 y 100 lpm.',
    keyValues: [
      'Regular: intervalos R-R constantes (variación < 120 ms)',
      'Sinusal: P positiva en DII precediendo cada QRS 1:1',
      'Irregularmente irregular sin P → sospecha Fibrilación Auricular',
    ],
    clinicalTip:
      'En jóvenes sanos existe la arritmia sinusal respiratoria (el R-R se acorta en inspiración y se alarga en espiración): es fisiológica.',
    practiceTask:
      'Cambia entre Sinusal, Fibrilación Auricular y Flutter, y usa el compás digital para comprobar si dos intervalos R-R consecutivos miden lo mismo.',
  },
  {
    id: 3,
    title: '3. Cálculo de la Frecuencia Cardíaca (FC)',
    shortTitle: 'Frecuencia cardíaca',
    summary:
      'En ritmos regulares usa la Regla de los 300 (300 ÷ cuadros grandes entre R-R) o la Regla de los 1500 (1500 ÷ cuadritos de 1 mm entre R-R) para máxima precisión. En ritmos irregulares (como la FA) cuenta los complejos QRS en 6 segundos (30 cuadros grandes) y multiplica por 10.',
    keyValues: [
      'Normal adulto: 60–100 lpm (<60 bradicardia · >100 taquicardia)',
      'Regla 300: 1 cuadro = 300 · 2 = 150 · 3 = 100 · 4 = 75 · 5 = 60 · 6 = 50 lpm',
      'Ritmos irregulares: QRS en 30 cuadros grandes (6 s) × 10',
    ],
    clinicalTip:
      'Si el registro está impreso a 50 mm/s en vez de 25 mm/s, ¡la regla de 300 dará la mitad de la FC real! Verifica siempre el paso 1.',
    practiceTask:
      'Ajusta la FC con el deslizador y verifica el cálculo colocando las dos barras del compás digital exactamente de pico R a pico R.',
  },
  {
    id: 4,
    title: '4. Onda P y Eje Eléctrico Básico (DI y aVF)',
    shortTitle: 'Onda P y Eje',
    summary:
      'La onda P representa la despolarización auricular (normal: < 0,12 s de ancho y < 0,25 mV de altura, redondeada y positiva en DII). Para estimar rápidamente el eje eléctrico del QRS en el plano frontal, observa la polaridad neta del QRS en DI (0°) y aVF (+90°).',
    keyValues: [
      'Onda P normal: duración 80–110 ms (< 3 mm), amplitud < 2,5 mm',
      'DI (+) y aVF (+) → Eje normal (0° a +90°)',
      'DI (+) y aVF (-) → Desviación izquierda · DI (-) y aVF (+) → Desviación derecha',
    ],
    clinicalTip:
      'Si DI (+) y aVF (-) hay que mirar DII: si DII es positivo el eje está entre 0° y -30° (todavía dentro del rango normal fisiológico -30° a +90°).',
    practiceTask:
      'Usa el selector interactivo de cuadrantes DI / aVF inferior para explorar los 4 cuadrantes del eje eléctrico cardíaco.',
  },
  {
    id: 5,
    title: '5. Intervalo PR (Conducción Auriculoventricular)',
    shortTitle: 'Intervalo PR',
    summary:
      'Se mide desde el inicio de la onda P hasta el inicio del complejo QRS (incluye la onda P y el retraso fisiológico en el nodo AV). Un PR > 0,20 s indica bloqueo AV; un PR < 0,12 s sugiere preexcitación (síndrome de Wolff-Parkinson-White con onda delta) o ritmo de la unión.',
    keyValues: [
      'Rango normal: 0,12 a 0,20 s (3 a 5 cuadritos pequeños)',
      'PR > 200 ms constante → Bloqueo AV de 1.º grado',
      'PR < 120 ms + empastamiento inicial (onda delta) → Síndrome de WPW',
    ],
    clinicalTip:
      'Observa siempre si el PR es constante latido a latido o se alarga progresivamente (fenómeno de Wenckebach / Mobitz I).',
    practiceTask:
      'Alterna entre PR Normal, BAV 1.º grado y WPW, y mide con el compás desde el inicio de P hasta el inicio del QRS.',
  },
  {
    id: 6,
    title: '6. Complejo QRS (Despolarización Ventricular)',
    shortTitle: 'Complejo QRS',
    summary:
      'Representa la despolarización ventricular rápida a través del sistema His-Purkinje. El dato clave en urgencias y enfermería es distinguir QRS estrecho (< 0,12 s / < 3 cuadritos: origen supraventricular) de QRS ancho (≥ 0,12 s / ≥ 3 cuadritos: origen ventricular, bloqueo de rama o hiperpotasemia).',
    keyValues: [
      'QRS estrecho (normal): 0,08–0,11 s (< 3 cuadritos)',
      'QRS ancho (patológico): ≥ 0,12 s (≥ 3 cuadritos)',
      'Taquicardia regular de QRS ancho = Taquicardia Ventricular hasta demostrar lo contrario',
    ],
    clinicalTip:
      'En BRIHH o BRDHH el QRS es ancho pero precedido de onda P sinusal con PR normal; en la TV no hay relación P-QRS (disociación AV).',
    practiceTask:
      'Compara QRS estrecho, BRIHH y TV con el compás digital midiendo desde el inicio de la Q/R hasta el punto J.',
  },
  {
    id: 7,
    title: '7. Segmento ST, Onda T e Intervalo QTc',
    shortTitle: 'ST, T y QTc',
    summary:
      'El segmento ST (desde el punto J hasta el inicio de la onda T) debe ser isoeléctrico respecto a la línea TP/PR. Una elevación ≥ 1 mm (≥ 2 mm en V2-V3) en derivaciones contiguas indica lesión transmural (SCACEST). La onda T refleja la repolarización ventricular y el QTc (fórmula de Bazett) predice riesgo de Torsades de Pointes.',
    keyValues: [
      'ST isoeléctrico: elevación = SCACEST · descenso = isquemia/SCASEST',
      'Onda T picuda y simétrica en tienda de campaña → alerta de Hiperpotasemia',
      'QTc normal: < 450 ms (hombres) / < 460 ms (mujeres) · > 500 ms alto riesgo de TdP',
    ],
    clinicalTip:
      'En pacientes con fármacos que prolongan el QT (amiodarona, haloperidol, ondansetrón, macrólidos) monitoriza el QTc diariamente.',
    practiceTask:
      'Prueba la calculadora de QTc (Bazett) y usa el compás horizontal (ΔV) para medir la elevación del ST en milivoltios (0,1 mV = 1 mm).',
  },
];

export const SystematicReadingModule: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(0);
  const [displayMode, setDisplayMode] = useState<'paper' | 'monitor'>('paper');
  const [isPaused, setIsPaused] = useState(false);
  const [showCaliper, setShowCaliper] = useState(true);
  const [caliperData, setCaliperData] = useState<CaliperMeasurement | null>(null);

  // Interactive step-specific states
  const [step1Lead, setStep1Lead] = useState<'DII' | 'aVR'>('DII');
  const [step2Rhythm, setStep2Rhythm] = useState<'sinus' | 'afib' | 'aflutter'>('sinus');
  const [step3Hr, setStep3Hr] = useState(75);
  const [axisLead1, setAxisLead1] = useState<'+' | '-'>('+');
  const [axisLeadAvf, setAxisLeadAvf] = useState<'+' | '-'>('+');
  const [step5Variant, setStep5Variant] = useState<'normal' | 'avb1' | 'wpw'>('normal');
  const [step6Variant, setStep6Variant] = useState<'narrow' | 'lbbb' | 'vt'>('narrow');
  const [step7Variant, setStep7Variant] = useState<'normal' | 'stemi' | 'hyperk' | 'longqt'>('stemi');
  const [qtMeasuredMs, setQtMeasuredMs] = useState(400);
  const [rrMeasuredMs, setRrMeasuredMs] = useState(800);

  const currentStep = STEPS[stepIdx];

  const activeParams = useMemo<ECGParams>(() => {
    switch (currentStep.id) {
      case 1:
        return {
          mode: 'sinus',
          heartRate: 75,
          invertLead: step1Lead === 'aVR',
        };
      case 2:
        if (step2Rhythm === 'afib') {
          return { mode: 'afib', heartRate: 105, seed: 42 };
        }
        if (step2Rhythm === 'aflutter') {
          return { mode: 'aflutter', heartRate: 100, atrialRate: 300, flutterRatio: 3 };
        }
        return { mode: 'sinus', heartRate: 75 };
      case 3:
        return { mode: 'sinus', heartRate: step3Hr };
      case 4:
        return { mode: 'sinus', heartRate: 72, pAmp: 0.17 };
      case 5:
        if (step5Variant === 'avb1') {
          return { mode: 'avb1', heartRate: 68, prMs: 280 };
        }
        if (step5Variant === 'wpw') {
          return { mode: 'sinus', heartRate: 78, prMs: 100, qrsMs: 126, deltaWave: true };
        }
        return { mode: 'sinus', heartRate: 72, prMs: 160 };
      case 6:
        if (step6Variant === 'lbbb') {
          return {
            mode: 'sinus',
            heartRate: 72,
            qrsMs: 148,
            qAmp: 0,
            rAmp: 1.05,
            rPrimeAmp: 0.92,
            rPrimeOffsetMs: 92,
            sAmp: -0.1,
            tAmp: -0.35,
          };
        }
        if (step6Variant === 'vt') {
          return { mode: 'vt_mono', heartRate: 170, qrsMs: 165 };
        }
        return { mode: 'sinus', heartRate: 75, qrsMs: 88 };
      case 7:
        if (step7Variant === 'stemi') {
          return {
            mode: 'sinus',
            heartRate: 82,
            stElevationMv: 0.36,
            stSlope: 'convex',
            tAmp: 0.42,
          };
        }
        if (step7Variant === 'hyperk') {
          return {
            mode: 'sinus',
            heartRate: 66,
            pAmp: 0.08,
            prMs: 205,
            qrsMs: 112,
            tAmp: 0.85,
            tWidthMs: 115,
            tPeaked: true,
          };
        }
        if (step7Variant === 'longqt') {
          return {
            mode: 'sinus',
            heartRate: 62,
            tOffsetMs: 430,
            tAmp: 0.32,
          };
        }
        return { mode: 'sinus', heartRate: 72 };
      default:
        return { mode: 'sinus', heartRate: 72 };
    }
  }, [
    currentStep.id,
    step1Lead,
    step2Rhythm,
    step3Hr,
    step5Variant,
    step6Variant,
    step7Variant,
  ]);

  // Synchronized visual highlight bands over beat #2 (starts at t ≈ 0.45 + RR)
  const highlightBands = useMemo<ECGHighlightBand[]>(() => {
    if (displayMode !== 'paper') return [];
    const hr = activeParams.heartRate || 75;
    const rr = 60 / hr;
    const b1 = 0.45;
    const b2 = b1 + rr;

    switch (currentStep.id) {
      case 1:
        return [
          { startSec: -0.32, endSec: -0.12, label: 'Cal 1mV/200ms', color: 'rgba(14, 165, 233, 0.22)' },
        ];
      case 2:
        return step2Rhythm === 'sinus'
          ? [
              { startSec: b1 + 0.04, endSec: b2 + 0.04, label: 'Intervalo R-R', color: 'rgba(16, 185, 129, 0.18)' },
            ]
          : [];
      case 3:
        return [
          {
            startSec: b1 + 0.04,
            endSec: b2 + 0.04,
            label: `R-R = ${Math.round(rr * 1000)} ms (${hr} lpm)`,
            color: 'rgba(16, 185, 129, 0.20)',
          },
        ];
      case 4:
        return [
          { startSec: b2 - 0.17, endSec: b2 - 0.07, label: 'Onda P', color: 'rgba(99, 102, 241, 0.26)' },
        ];
      case 5: {
        const prSec = (activeParams.prMs ?? 160) / 1000;
        return [
          {
            startSec: b2 - prSec,
            endSec: b2,
            label: `PR ${activeParams.prMs ?? 160} ms`,
            color: 'rgba(245, 158, 11, 0.26)',
          },
        ];
      }
      case 6: {
        const qrsSec = (activeParams.qrsMs ?? 88) / 1000;
        return [
          {
            startSec: b2,
            endSec: b2 + qrsSec,
            label: `QRS ${activeParams.qrsMs ?? 88} ms`,
            color: 'rgba(239, 68, 68, 0.24)',
          },
        ];
      }
      case 7:
        return [
          {
            startSec: b2 + 0.08,
            endSec: b2 + 0.22,
            label: 'Seg. ST',
            color: 'rgba(244, 63, 94, 0.25)',
          },
          {
            startSec: b2 + ((activeParams.tOffsetMs ?? 275) - 70) / 1000,
            endSec: b2 + ((activeParams.tOffsetMs ?? 275) + 75) / 1000,
            label: 'Onda T',
            color: 'rgba(168, 85, 247, 0.22)',
          },
        ];
      default:
        return [];
    }
  }, [currentStep.id, displayMode, activeParams, step2Rhythm]);

  // Axis interpretation
  const axisResult = useMemo(() => {
    if (axisLead1 === '+' && axisLeadAvf === '+') {
      return {
        label: 'Eje Normal (0° a +90°)',
        color: 'text-emerald-600 dark:text-emerald-400',
        desc: 'Despolarización ventricular dirigida hacia abajo y a la izquierda. Fisiológico en la mayoría de adultos.',
      };
    }
    if (axisLead1 === '+' && axisLeadAvf === '-') {
      return {
        label: 'Desviación Izquierda (0° a -90°)',
        color: 'text-amber-600 dark:text-amber-400',
        desc: 'Revisar DII: si DII es negativo, eje patológico < -30° (hemibloqueo anterior izquierdo, HVI, IAM inferior).',
      };
    }
    if (axisLead1 === '-' && axisLeadAvf === '+') {
      return {
        label: 'Desviación Derecha (+90° a +180°)',
        color: 'text-orange-600 dark:text-orange-400',
        desc: 'Asociada a sobrecarga ventricular derecha, TEP, EPOC, hemibloqueo posterior izquierdo o pacientes muy delgados.',
      };
    }
    return {
      label: 'Eje Extremo / Indeterminado (-90° a ±180°)',
      color: 'text-rose-600 dark:text-rose-400',
      desc: 'Tierra de nadie: altamente sugestivo de origen ventricular (TV), sobrecarga derecha severa o error de electrodos.',
    };
  }, [axisLead1, axisLeadAvf]);

  const qtcBazett = useMemo(() => {
    const rrSec = Math.max(0.3, rrMeasuredMs / 1000);
    return Math.round(qtMeasuredMs / Math.sqrt(rrSec));
  }, [qtMeasuredMs, rrMeasuredMs]);

  const rrBoxesLarge = (60 / step3Hr) / 0.2;
  const rrBoxesSmall = (60 / step3Hr) / 0.04;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Módulo 1 · Lectura Estructurada
          </span>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight">
            Sistemática de Lectura del Electrocardiograma
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Domina los 7 pasos clínicos sobre trazados interactivos con compás digital en tiempo real.
          </p>
        </div>

        {/* Display controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setDisplayMode('paper')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                displayMode === 'paper'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Papel 25 mm/s
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('monitor')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                displayMode === 'monitor'
                  ? 'bg-slate-950 text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Monitor 60 FPS
            </button>
          </div>

          {displayMode === 'monitor' && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-500" /> : <Pause className="h-3.5 w-3.5 text-amber-500" />}
              {isPaused ? 'Reanudar' : 'Congelar'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCaliper((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              showCaliper
                ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            {showCaliper ? 'Ocultar Compás' : 'Activar Compás'}
          </button>
        </div>
      </div>

      {/* Main 2-column layout: 7-Step Rail + Interactive Canvas & Clinical Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Stepper Rail */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Secuencia Sistemática (7 pasos)
            </div>
            {STEPS.map((step, idx) => {
              const active = idx === stepIdx;
              const completed = idx < stepIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500/40 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? 'bg-emerald-500 text-white'
                        : completed
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.id}
                  </span>
                  <span className="text-xs sm:text-sm truncate">{step.shortTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Live Caliper Readout Card */}
          {showCaliper && caliperData && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 dark:bg-sky-950/30 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <Ruler className="h-4 w-4" />
                Lectura del Compás
              </div>
              <div className="grid grid-cols-2 gap-2 clinical-mono">
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 p-2 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500">Tiempo (Δt)</div>
                  <div className="text-base font-bold text-sky-600 dark:text-sky-300">
                    {caliperData.dtMs} ms
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {(caliperData.dtMs / 1000).toFixed(2)} s · {caliperData.smallBoxesX} mm
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 p-2 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500">FC equivalente</div>
                  <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {caliperData.equivalentBpm > 0 ? `${caliperData.equivalentBpm} lpm` : '--'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {caliperData.largeBoxesX} cuadros 5mm
                  </div>
                </div>
                <div className="col-span-2 rounded-lg bg-white/80 dark:bg-slate-900/80 p-2 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-500">Amplitud vertical (ΔV)</div>
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {caliperData.dvMv.toFixed(2)} mV ({(caliperData.dvMv * 10).toFixed(1)} mm)
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400">10 mm = 1 mV</span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Interactive Workspace */}
        <section className="lg:col-span-9 space-y-4">
          {/* Interactive ECG Strip */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-md bg-emerald-500/15 px-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Paso {currentStep.id} / 7
                </span>
                <h3 className="text-base sm:text-lg font-bold">{currentStep.title}</h3>
              </div>

              {/* Contextual Interactive Controls per Step */}
              <div className="flex flex-wrap items-center gap-1.5">
                {currentStep.id === 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStep1Lead('DII')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        step1Lead === 'DII'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Derivación DII (Positiva)
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep1Lead('aVR')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        step1Lead === 'aVR'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Derivación aVR (Negativa ✓)
                    </button>
                  </>
                )}

                {currentStep.id === 2 && (
                  <>
                    {(
                      [
                        ['sinus', 'Sinusal (Regular)'],
                        ['afib', 'FA (Irregular)'],
                        ['aflutter', 'Flutter 3:1 (Regular)'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStep2Rhythm(k)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          step2Rhythm === k
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </>
                )}

                {currentStep.id === 5 && (
                  <>
                    {(
                      [
                        ['normal', 'PR Normal (160 ms)'],
                        ['avb1', 'PR Largo · BAV 1.º (280 ms)'],
                        ['wpw', 'PR Corto · WPW (100 ms)'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStep5Variant(k)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          step5Variant === k
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </>
                )}

                {currentStep.id === 6 && (
                  <>
                    {(
                      [
                        ['narrow', 'QRS Estrecho (88 ms)'],
                        ['lbbb', 'QRS Ancho · BRIHH (148 ms)'],
                        ['vt', 'QRS Ancho · TV (165 ms)'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStep6Variant(k)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          step6Variant === k
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </>
                )}

                {currentStep.id === 7 && (
                  <>
                    {(
                      [
                        ['normal', 'Normal'],
                        ['stemi', 'SCACEST (+3,5 mm ST)'],
                        ['hyperk', 'Hiperpotasemia (T picuda)'],
                        ['longqt', 'QT Prolongado'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setStep7Variant(k)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          step7Variant === k
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            <ECGCanvas
              params={activeParams}
              displayMode={displayMode}
              isPaused={isPaused}
              leadLabel={currentStep.id === 1 ? step1Lead : 'DII'}
              height={250}
              showCaliper={showCaliper}
              highlightBands={highlightBands}
              onCaliperChange={setCaliperData}
            />
          </div>

          {/* Step-Specific Interactive Tools (Step 3 HR Calculator, Step 4 Axis Explorer, Step 7 QTc Bazett) */}
          {currentStep.id === 3 && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <Sliders className="h-4 w-4" />
                  Simulador de Frecuencia Cardíaca y Reglas de Cálculo
                </div>
                <span className="clinical-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {step3Hr} lpm
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={180}
                value={step3Hr}
                onChange={(e) => setStep3Hr(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs clinical-mono">
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 font-sans font-semibold">Regla de los 300</div>
                  <div className="mt-1 text-sm font-bold">
                    300 ÷ {rrBoxesLarge.toFixed(2)} cuadros = {Math.round(300 / rrBoxesLarge)} lpm
                  </div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 font-sans font-semibold">Regla de los 1500</div>
                  <div className="mt-1 text-sm font-bold">
                    1500 ÷ {rrBoxesSmall.toFixed(1)} mm = {Math.round(1500 / rrBoxesSmall)} lpm
                  </div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 font-sans font-semibold">Conteo 6 s (Irregulares)</div>
                  <div className="mt-1 text-sm font-bold">
                    ~{(step3Hr / 10).toFixed(1)} QRS × 10 = {step3Hr} lpm
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep.id === 4 && (
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-700 dark:text-indigo-300 mb-3">
                <Compass className="h-4 w-4" />
                Determinación Rápida del Eje Eléctrico (Método DI y aVF)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Polaridad QRS en DI (0°):</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAxisLead1('+')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                        axisLead1 === '+' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Positivo (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAxisLead1('-')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                        axisLead1 === '-' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Negativo (−)
                    </button>
                  </div>

                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 pt-1">Polaridad QRS en aVF (+90°):</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAxisLeadAvf('+')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                        axisLeadAvf === '+' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Positivo (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAxisLeadAvf('-')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                        axisLeadAvf === '-' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Negativo (−)
                    </button>
                  </div>
                </div>

                {/* Mini Quadrant SVG */}
                <div className="flex justify-center">
                  <svg viewBox="0 0 160 160" className="h-36 w-36">
                    <circle cx="80" cy="80" r="62" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
                    {/* Highlight active quadrant */}
                    <path
                      d={
                        axisLead1 === '+' && axisLeadAvf === '+'
                          ? 'M80,80 L142,80 A62,62 0 0,1 80,142 Z'
                          : axisLead1 === '+' && axisLeadAvf === '-'
                            ? 'M80,80 L80,18 A62,62 0 0,1 142,80 Z'
                            : axisLead1 === '-' && axisLeadAvf === '+'
                              ? 'M80,80 L80,142 A62,62 0 0,1 18,80 Z'
                              : 'M80,80 L18,80 A62,62 0 0,1 80,18 Z'
                      }
                      fill={
                        axisLead1 === '+' && axisLeadAvf === '+'
                          ? 'rgba(16, 185, 129, 0.35)'
                          : axisLead1 === '-' && axisLeadAvf === '-'
                            ? 'rgba(244, 63, 94, 0.35)'
                            : 'rgba(245, 158, 11, 0.35)'
                      }
                    />
                    <line x1="12" y1="80" x2="148" y2="80" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 3" />
                    <line x1="80" y1="12" x2="80" y2="148" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 3" />
                    <text x="145" y="76" fontSize="9" textAnchor="end" fill="currentColor">DI (0°)</text>
                    <text x="80" y="156" fontSize="9" textAnchor="middle" fill="currentColor">aVF (+90°)</text>
                    <text x="80" y="11" fontSize="9" textAnchor="middle" fill="currentColor">-90°</text>
                    <text x="14" y="76" fontSize="9" textAnchor="start" fill="currentColor">±180°</text>
                  </svg>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 p-3.5 border border-slate-200 dark:border-slate-800">
                  <div className={`text-sm font-bold ${axisResult.color}`}>{axisResult.label}</div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {axisResult.desc}
                  </p>
                </div>
              </div>
            </div>
          )}

          {currentStep.id === 7 && (
            <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-purple-700 dark:text-purple-300 mb-3">
                <Calculator className="h-4 w-4" />
                Calculadora Interactiva de QTc (Fórmula de Bazett: QTc = QT / √RR)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>QT medido</span>
                    <strong className="clinical-mono">{qtMeasuredMs} ms</strong>
                  </div>
                  <input
                    type="range"
                    min={280}
                    max={600}
                    step={10}
                    value={qtMeasuredMs}
                    onChange={(e) => setQtMeasuredMs(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Intervalo R-R</span>
                    <strong className="clinical-mono">
                      {rrMeasuredMs} ms ({Math.round(60000 / rrMeasuredMs)} lpm)
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={1400}
                    step={20}
                    value={rrMeasuredMs}
                    onChange={(e) => setRrMeasuredMs(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800 text-center">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">QT Corregido</div>
                  <div
                    className={`clinical-mono text-2xl font-extrabold ${
                      qtcBazett >= 500
                        ? 'text-rose-500'
                        : qtcBazett >= 460
                          ? 'text-amber-500'
                          : qtcBazett < 350
                            ? 'text-sky-500'
                            : 'text-emerald-500'
                    }`}
                  >
                    {qtcBazett} ms
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {qtcBazett >= 500
                      ? 'Alto riesgo de Torsades de Pointes'
                      : qtcBazett >= 460
                        ? 'QTc prolongado (vigilar fármacos/K+/Mg2+)'
                        : qtcBazett < 350
                          ? 'QTc corto (sospechar hipercalcemia)'
                          : 'Dentro de rango normal'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Clinical Theory + Nursing Tip Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Fundamento Clínico y Valores de Referencia
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentStep.summary}
              </p>
              <ul className="space-y-2 pt-1">
                {currentStep.keyValues.map((kv, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                    <span>{kv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <div className="space-y-3">
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    <Info className="h-3.5 w-3.5" />
                    Perla Clínica de Enfermería
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                    {currentStep.clinicalTip}
                  </p>
                </div>

                <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    <Ruler className="h-3.5 w-3.5" />
                    Práctica con el Compás Digital
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-sky-950 dark:text-sky-100 leading-relaxed">
                    {currentStep.practiceTask}
                  </p>
                </div>
              </div>

              {/* Next / Prev Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Paso anterior
                </button>
                <button
                  type="button"
                  disabled={stepIdx === STEPS.length - 1}
                  onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 hover:bg-emerald-500 transition-colors"
                >
                  Siguiente paso
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
