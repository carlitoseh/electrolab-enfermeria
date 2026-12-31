import React, { useState, useRef } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Eye,
  EyeOff,
  AlertTriangle,
  Zap,
  Activity,
  Info,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';

type PracticeMode = 'ecg12' | 'pads_al' | 'pads_ap';

interface TargetItem {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  textColor?: string;
  borderColor?: string;
  view: 'front' | 'back';
  targetX: number; // SVG coords in 0..420
  targetY: number; // SVG coords in 0..480
  tolerance: number;
  anatomicalDesc: string;
  isPad?: boolean;
  padRotation?: number;
}

interface PlacedState {
  x: number;
  y: number;
  view: 'front' | 'back';
  isCorrect: boolean;
  feedback: string;
}

// IEC European Color Standard for 12-Lead ECG
const ECG12_ITEMS: TargetItem[] = [
  {
    id: 'RA',
    label: 'R (Rojo) — Brazo Derecho',
    shortLabel: 'R',
    color: '#ef4444',
    view: 'front',
    targetX: 88,
    targetY: 165,
    tolerance: 34,
    anatomicalDesc: 'Extremidad superior derecha (muñeca o deltoides/infraclavicular derecho en monitorización). Código IEC: Rojo.',
  },
  {
    id: 'LA',
    label: 'L (Amarillo) — Brazo Izquierdo',
    shortLabel: 'L',
    color: '#eab308',
    textColor: '#0f172a',
    view: 'front',
    targetX: 332,
    targetY: 165,
    tolerance: 34,
    anatomicalDesc: 'Extremidad superior izquierda (muñeca o región subclavicular/deltoidea izquierda). Código IEC: Amarillo.',
  },
  {
    id: 'RL',
    label: 'N (Negro) — Pierna Derecha (Neutro)',
    shortLabel: 'N',
    color: '#1e293b',
    borderColor: '#94a3b8',
    view: 'front',
    targetX: 132,
    targetY: 425,
    tolerance: 36,
    anatomicalDesc: 'Extremidad inferior derecha (tobillo derecho o cresta ilíaca derecha). Electrodo de tierra/neutro. Código IEC: Negro.',
  },
  {
    id: 'LL',
    label: 'F (Verde) — Pierna Izquierda',
    shortLabel: 'F',
    color: '#22c55e',
    view: 'front',
    targetX: 288,
    targetY: 425,
    tolerance: 36,
    anatomicalDesc: 'Extremidad inferior izquierda (tobillo izquierdo o fosa ilíaca izquierda). Código IEC: Verde.',
  },
  {
    id: 'V1',
    label: 'V1 (C1) — 4.º EIC Borde Esternal Derecho',
    shortLabel: 'V1',
    color: '#dc2626',
    view: 'front',
    targetX: 186,
    targetY: 222,
    tolerance: 19,
    anatomicalDesc: '4.º espacio intercostal derecho, inmediatamente junto al borde esternal derecho (palpar Ángulo de Louis = 2.ª costilla y bajar dos espacios).',
  },
  {
    id: 'V2',
    label: 'V2 (C2) — 4.º EIC Borde Esternal Izquierdo',
    shortLabel: 'V2',
    color: '#facc15',
    textColor: '#0f172a',
    view: 'front',
    targetX: 234,
    targetY: 222,
    tolerance: 19,
    anatomicalDesc: '4.º espacio intercostal izquierdo, inmediatamente junto al borde esternal izquierdo (simétrico a V1).',
  },
  {
    id: 'V3',
    label: 'V3 (C3) — Punto Medio entre V2 y V4',
    shortLabel: 'V3',
    color: '#16a34a',
    view: 'front',
    targetX: 256,
    targetY: 244,
    tolerance: 19,
    anatomicalDesc: 'Exactamente a mitad de camino en línea diagonal entre V2 y V4 (sobre la 5.ª costilla izquierda). Colocar siempre después de V4.',
  },
  {
    id: 'V4',
    label: 'V4 (C4) — 5.º EIC Línea Medioclavicular Izq.',
    shortLabel: 'V4',
    color: '#92400e',
    view: 'front',
    targetX: 278,
    targetY: 266,
    tolerance: 20,
    anatomicalDesc: '5.º espacio intercostal izquierdo, en la intersección con la línea medioclavicular (en mujeres, debajo del pliegue mamario).',
  },
  {
    id: 'V5',
    label: 'V5 (C5) — 5.º EIC Línea Axilar Anterior Izq.',
    shortLabel: 'V5',
    color: '#111827',
    borderColor: '#cbd5e1',
    view: 'front',
    targetX: 304,
    targetY: 266,
    tolerance: 20,
    anatomicalDesc: 'Mismo plano horizontal que V4 (5.º EIC izquierdo), sobre la línea axilar anterior izquierda.',
  },
  {
    id: 'V6',
    label: 'V6 (C6) — 5.º EIC Línea Axilar Media Izq.',
    shortLabel: 'V6',
    color: '#9333ea',
    view: 'front',
    targetX: 325,
    targetY: 266,
    tolerance: 20,
    anatomicalDesc: 'Mismo plano horizontal que V4 y V5 (5.º EIC izquierdo), en la línea axilar media izquierda.',
  },
];

const PADS_AL_ITEMS: TargetItem[] = [
  {
    id: 'PAD_STERNAL',
    label: 'Parche Esternal (Infraclavicular Derecho)',
    shortLabel: 'ESTERNAL',
    color: '#0284c7',
    view: 'front',
    targetX: 152,
    targetY: 162,
    tolerance: 36,
    anatomicalDesc: 'Debajo de la clavícula derecha, inmediatamente a la derecha del esternón (evitando hueso clavicular y tejido mamario).',
    isPad: true,
    padRotation: 0,
  },
  {
    id: 'PAD_APEX',
    label: 'Parche Apical (Lateral Izquierdo)',
    shortLabel: 'ÁPEX',
    color: '#0ea5e9',
    view: 'front',
    targetX: 312,
    targetY: 274,
    tolerance: 36,
    anatomicalDesc: 'Línea axilar media izquierda a la altura de V6 (5.º–6.º EIC izquierdo), claramente por debajo y lateral al tejido mamario (eje longitudinal craneocaudal).',
    isPad: true,
    padRotation: 8,
  },
];

const PADS_AP_ITEMS: TargetItem[] = [
  {
    id: 'PAD_ANT',
    label: 'Parche Anterior (Precordial Izquierdo)',
    shortLabel: 'ANTERIOR',
    color: '#0284c7',
    view: 'front',
    targetX: 256,
    targetY: 238,
    tolerance: 36,
    anatomicalDesc: 'Región precordial izquierda sobre el ápex / borde esternal izquierdo, manteniendo ≥ 8 cm de distancia respecto al generador de marcapasos/DAI subclavicular.',
    isPad: true,
    padRotation: 0,
  },
  {
    id: 'PAD_POST',
    label: 'Parche Posterior (Subescapular Izquierdo)',
    shortLabel: 'POSTERIOR',
    color: '#0ea5e9',
    view: 'back',
    targetX: 165,
    targetY: 215,
    tolerance: 40,
    anatomicalDesc: 'Espalda: debajo de la escápula izquierda, lateral a la columna vertebral torácica, directamente opuesto al parche anterior ("en sándwich" sobre el corazón).',
    isPad: true,
    padRotation: 0,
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
  const [showTargetHints, setShowTargetHints] = useState(true);
  const [placed, setPlaced] = useState<Record<string, PlacedState>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>('RA');
  const [dragging, setDragging] = useState<{
    itemId: string;
    view: 'front' | 'back';
    x: number;
    y: number;
  } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  const frontSvgRef = useRef<SVGSVGElement>(null);
  const backSvgRef = useRef<SVGSVGElement>(null);

  const items =
    practiceMode === 'ecg12'
      ? ECG12_ITEMS
      : practiceMode === 'pads_al'
        ? PADS_AL_ITEMS
        : PADS_AP_ITEMS;

  const switchMode = (next: PracticeMode) => {
    setPracticeMode(next);
    setPlaced({});
    setLastFeedback(null);
    const first =
      next === 'ecg12'
        ? ECG12_ITEMS[0].id
        : next === 'pads_al'
          ? PADS_AL_ITEMS[0].id
          : PADS_AP_ITEMS[0].id;
    setSelectedItemId(first);
  };

  const evaluatePlacement = (item: TargetItem, x: number, y: number, view: 'front' | 'back') => {
    // Check wrong face (front vs back) in AP mode
    if (view !== item.view) {
      const msg =
        item.view === 'back'
          ? `El ${item.label} debe colocarse en la vista POSTERIOR (espalda, bajo la escápula izquierda).`
          : `El ${item.label} debe colocarse en la vista ANTERIOR (tórax anterior).`;
      return { isCorrect: false, feedback: msg };
    }

    // Specific clinical hazard detection!
    // 1. Simulated implanted pacemaker in left infraclavicular region (x≈286, y≈150) during AP mode
    if (practiceMode === 'pads_ap' && view === 'front') {
      const distPacemaker = Math.hypot(x - 284, y - 150);
      if (distPacemaker < 42) {
        return {
          isCorrect: false,
          feedback:
            '¡PELIGRO CLÍNICO! Has colocado el parche demasiado cerca del generador del marcapasos/DAI implantado. Las guías ERC exigen mantener al menos 8 cm de separación.',
        };
      }
    }

    // 2. Limb lead swap (Rojo <-> Amarillo)
    if (practiceMode === 'ecg12') {
      if (item.id === 'RA' && Math.hypot(x - 332, y - 165) < 42) {
        return {
          isCorrect: false,
          feedback:
            '¡Error frecuente! Has colocado el electrodo ROJO (R) en el lado izquierdo del paciente. Recuerda la visión anatómica en espejo: el brazo derecho del paciente está a tu izquierda.',
        };
      }
      if (item.id === 'LA' && Math.hypot(x - 88, y - 165) < 42) {
        return {
          isCorrect: false,
          feedback:
            '¡Error frecuente! Has invertido el electrodo AMARILLO (L) en el lado derecho del paciente. Esto invertiría DI y aVR.',
        };
      }
      if ((item.id === 'V1' || item.id === 'V2') && y < 192 && Math.abs(x - 210) < 48) {
        return {
          isCorrect: false,
          feedback:
            '¡Demasiado alto! Estás en el 2.º–3.º espacio intercostal. Localiza el Ángulo de Louis (2.ª costilla) y desciende hasta el 4.º espacio intercostal.',
        };
      }
    }

    // 3. Breast tissue zone warning on apical pad if placed medially/high over breast (x 245..290, y 220..255)
    if (practiceMode === 'pads_al' && item.id === 'PAD_APEX' && x > 235 && x < 285 && y > 210 && y < 252) {
      return {
        isCorrect: false,
        feedback:
          'Has colocado el parche apical sobre el área mamaria anterior. Desplázalo lateralmente a la línea axilar media izquierda (nivel de V6) para reducir impedancia.',
      };
    }

    const dist = Math.hypot(x - item.targetX, y - item.targetY);
    if (dist <= item.tolerance) {
      return {
        isCorrect: true,
        feedback: `¡Correcto! ${item.anatomicalDesc}`,
      };
    }

    // Helpful directional hint
    const horiz = x < item.targetX - 18 ? 'más hacia la izquierda del paciente' : x > item.targetX + 18 ? 'más hacia la derecha del paciente' : '';
    const vert = y < item.targetY - 18 ? 'más abajo (caudal)' : y > item.targetY + 18 ? 'más arriba (craneal)' : '';
    const dir = [vert, horiz].filter(Boolean).join(' y ');
    return {
      isCorrect: false,
      feedback: `Posición imprecisa para ${item.shortLabel}. Intenta moverlo ${dir || 'ligeramente más cerca de la referencia anatómica'}. Referencia: ${item.anatomicalDesc}`,
    };
  };

  const commitPlacement = (itemId: string, x: number, y: number, view: 'front' | 'back') => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const { isCorrect, feedback } = evaluatePlacement(item, x, y, view);

    // Snap cleanly to anatomical anchor when correct so the diagram looks crisp
    const finalX = isCorrect ? item.targetX : x;
    const finalY = isCorrect ? item.targetY : y;

    setPlaced((prev) => ({
      ...prev,
      [itemId]: { x: finalX, y: finalY, view, isCorrect, feedback },
    }));

    setLastFeedback({
      type: isCorrect ? 'success' : 'error',
      title: isCorrect ? `${item.label} — Ubicación Correcta` : `${item.label} — Revisar Ubicación`,
      message: feedback,
    });

    // Auto-select next unplaced or incorrect item
    if (isCorrect) {
      const nextPending = items.find(
        (it) => it.id !== itemId && (!placed[it.id] || !placed[it.id].isCorrect)
      );
      setSelectedItemId(nextPending ? nextPending.id : null);
    }
  };

  const svgCoordsFromEvent = (
    e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>,
    svgEl: SVGSVGElement | null
  ) => {
    if (!svgEl) return { x: 210, y: 240 };
    const rect = svgEl.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 420;
    const y = ((e.clientY - rect.top) / rect.height) * 480;
    return {
      x: Math.max(18, Math.min(402, Math.round(x))),
      y: Math.max(18, Math.min(462, Math.round(y))),
    };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>, view: 'front' | 'back') => {
    if (dragging) return;
    if (!selectedItemId) return;
    const svgEl = view === 'front' ? frontSvgRef.current : backSvgRef.current;
    const { x, y } = svgCoordsFromEvent(e, svgEl);
    commitPlacement(selectedItemId, x, y, view);
  };

  const handleDragStartFromPalette = (itemId: string) => {
    setSelectedItemId(itemId);
  };

  const handleSvgDragOver = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
  };

  const handleSvgDrop = (e: React.DragEvent<SVGSVGElement>, view: 'front' | 'back') => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain') || selectedItemId;
    if (!itemId) return;
    const svgEl = view === 'front' ? frontSvgRef.current : backSvgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 420);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 480);
    commitPlacement(itemId, x, y, view);
  };

  // Pointer drag for already-placed markers directly on SVG
  const handleMarkerPointerDown = (
    e: React.PointerEvent,
    itemId: string,
    view: 'front' | 'back',
    x: number,
    y: number
  ) => {
    e.stopPropagation();
    setSelectedItemId(itemId);
    setDragging({ itemId, view, x, y });
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>, view: 'front' | 'back') => {
    if (!dragging || dragging.view !== view) return;
    const svgEl = view === 'front' ? frontSvgRef.current : backSvgRef.current;
    const { x, y } = svgCoordsFromEvent(e, svgEl);
    setDragging((d) => (d ? { ...d, x, y } : null));
  };

  const handleSvgPointerUp = (view: 'front' | 'back') => {
    if (!dragging || dragging.view !== view) return;
    const { itemId, x, y } = dragging;
    setDragging(null);
    commitPlacement(itemId, x, y, view);
  };

  const correctCount = items.filter((it) => placed[it.id]?.isCorrect).length;
  const allCorrect = correctCount === items.length;

  const autoSolveDemo = () => {
    const solved: Record<string, PlacedState> = {};
    for (const it of items) {
      solved[it.id] = {
        x: it.targetX,
        y: it.targetY,
        view: it.view,
        isCorrect: true,
        feedback: it.anatomicalDesc,
      };
    }
    setPlaced(solved);
    setSelectedItemId(null);
    setLastFeedback({
      type: 'info',
      title: 'Solución anatómica mostrada',
      message: 'Observa la relación exacta con el Ángulo de Louis, 4.º y 5.º espacios intercostales y líneas axilares. Pulsa Reiniciar para practicar sin ayuda.',
    });
  };

  const renderTorsoSVG = (view: 'front' | 'back') => {
    const isFront = view === 'front';
    const viewItems = items.filter((it) => it.view === view);
    const svgRef = isFront ? frontSvgRef : backSvgRef;

    return (
      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-slate-100 to-slate-200/70 dark:from-slate-900 dark:to-slate-950 p-3 flex flex-col items-center">
        <div className="w-full flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-1">
          <span>{isFront ? 'Vista Anterior (Tórax)' : 'Vista Posterior (Espalda)'}</span>
          <span>{isFront ? 'Der. Pac. ← · → Izq. Pac.' : 'Izq. Pac. ← · → Der. Pac.'}</span>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 420 480"
          className="w-full max-w-[430px] h-auto select-none cursor-crosshair"
          onClick={(e) => handleSvgClick(e, view)}
          onDragOver={handleSvgDragOver}
          onDrop={(e) => handleSvgDrop(e, view)}
          onPointerMove={(e) => handleSvgPointerMove(e, view)}
          onPointerUp={() => handleSvgPointerUp(view)}
        >
          <defs>
            <linearGradient id={`skin-${view}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2c4b0" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#d1ae97" stopOpacity="0.88" />
            </linearGradient>
            <filter id="softGlow">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Anatomical Torso Silhouette */}
          <path
            d="M178,24 C178,56 174,76 154,88 C126,102 88,108 72,134 C56,162 50,218 56,282 L88,282 C92,226 102,188 110,178 L112,350 C112,395 104,432 104,468 L316,468 C316,432 308,395 308,350 L310,178 C318,188 328,226 332,282 L364,282 C370,218 364,162 348,134 C332,108 294,102 266,88 C246,76 242,56 242,24 Z"
            fill={`url(#skin-${view})`}
            stroke="#94a3b8"
            strokeWidth="2"
          />

          {/* Subtle Heart Shadow Reference */}
          {showLandmarks && (
            <path
              d={
                isFront
                  ? 'M208,185 C190,185 182,210 192,238 C202,262 238,280 256,274 C272,266 266,225 248,198 C236,184 222,185 208,185 Z'
                  : 'M208,185 C226,185 234,210 224,238 C214,262 178,280 160,274 C144,266 150,225 168,198 C180,184 194,185 208,185 Z'
              }
              fill="rgba(225, 29, 72, 0.14)"
              stroke="rgba(225, 29, 72, 0.32)"
              strokeDasharray="4 3"
              strokeWidth="1.2"
            />
          )}

          {/* FRONT BONY LANDMARKS */}
          {isFront && (
            <g opacity={showLandmarks ? 0.92 : 0.28}>
              {/* Clavicles */}
              <path
                d="M196,112 C164,106 130,112 96,126"
                fill="none"
                stroke="#f8fafc"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M224,112 C256,106 290,112 324,126"
                fill="none"
                stroke="#f8fafc"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Sternum (Manubrium + Body + Xiphoid) */}
              <path
                d="M198,116 L222,116 L226,154 L220,264 L210,282 L200,264 L194,154 Z"
                fill="rgba(248, 250, 252, 0.62)"
                stroke="#64748b"
                strokeWidth="1.2"
              />

              {/* Angle of Louis (Sternal angle = 2nd rib level) */}
              <line x1="194" y1="154" x2="226" y2="154" stroke="#0284c7" strokeWidth="2.5" />
              {showLandmarks && (
                <g>
                  <line x1="210" y1="154" x2="210" y2="132" stroke="#0284c7" strokeWidth="1" />
                  <rect x="148" y="122" width="124" height="16" rx="4" fill="#0f172a" opacity="0.82" />
                  <text x="210" y="133" textAnchor="middle" fontSize="9" fill="#38bdf8" fontWeight="700">
                    Ángulo de Louis (2.ª cost.)
                  </text>
                </g>
              )}

              {/* Ribs 2 to 6 */}
              {[
                { rib: 2, y: 156 },
                { rib: 3, y: 184 },
                { rib: 4, y: 212 },
                { rib: 5, y: 242 },
                { rib: 6, y: 274 },
              ].map(({ rib, y }) => (
                <g key={rib}>
                  {/* Right ribs */}
                  <path
                    d={`M196,${y} C166,${y + 4} 134,${y + 12} 118,${y + 22}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.62)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  {/* Left ribs */}
                  <path
                    d={`M224,${y} C254,${y + 4} 286,${y + 12} 302,${y + 22}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.62)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              ))}

              {/* 4th and 5th Intercostal Space Labels */}
              {showLandmarks && (
                <>
                  <text x="142" y="228" fontSize="9.5" fill="#0f172a" fontWeight="700">
                    4.º EIC
                  </text>
                  <text x="142" y="264" fontSize="9.5" fill="#0f172a" fontWeight="700">
                    5.º EIC
                  </text>

                  {/* Vertical Reference Lines on Patient's Left Side */}
                  {/* Midclavicular line (LMC) */}
                  <line x1="278" y1="110" x2="278" y2="335" stroke="#0f766e" strokeWidth="1.2" strokeDasharray="4 3" />
                  <text x="278" y="346" textAnchor="middle" fontSize="8.5" fill="#0f766e" fontWeight="700">
                    LMC
                  </text>

                  {/* Anterior axillary line (LAA) */}
                  <line x1="304" y1="138" x2="304" y2="335" stroke="#6366f1" strokeWidth="1.2" strokeDasharray="4 3" />
                  <text x="304" y="346" textAnchor="middle" fontSize="8.5" fill="#6366f1" fontWeight="700">
                    LAA
                  </text>

                  {/* Mid-axillary line (LAM) */}
                  <line x1="325" y1="158" x2="325" y2="335" stroke="#9333ea" strokeWidth="1.2" strokeDasharray="4 3" />
                  <text x="325" y="346" textAnchor="middle" fontSize="8.5" fill="#9333ea" fontWeight="700">
                    LAM
                  </text>
                </>
              )}

              {/* Simulated Implanted Pacemaker/ICD Generator in AP Mode */}
              {practiceMode === 'pads_ap' && (
                <g>
                  <rect
                    x="266"
                    y="136"
                    width="34"
                    height="26"
                    rx="7"
                    fill="#334155"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                  <text x="283" y="152" textAnchor="middle" fontSize="8" fill="#fef08a" fontWeight="800">
                    DAI/MCP
                  </text>
                  <circle
                    cx="283"
                    cy="149"
                    r="38"
                    fill="rgba(245, 158, 11, 0.12)"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <text x="283" y="196" textAnchor="middle" fontSize="8" fill="#b45309" fontWeight="700">
                    Zona exclusión ≥ 8 cm
                  </text>
                </g>
              )}
            </g>
          )}

          {/* BACK BONY LANDMARKS (Scapulae + Spine) */}
          {!isFront && (
            <g opacity={showLandmarks ? 0.9 : 0.35}>
              {/* Thoracic Spine */}
              <line x1="210" y1="90" x2="210" y2="410" stroke="#f8fafc" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
              {[110, 138, 166, 194, 222, 250, 278, 306, 334].map((vy) => (
                <rect key={vy} x="203" y={vy} width="14" height="10" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.9" />
              ))}
              {/* Left Scapula (on viewer's left in posterior view!) */}
              <path
                d="M126,136 L190,142 L176,226 L138,212 Z"
                fill="rgba(248,250,252,0.55)"
                stroke="#64748b"
                strokeWidth="1.4"
              />
              {/* Right Scapula */}
              <path
                d="M294,136 L230,142 L244,226 L282,212 Z"
                fill="rgba(248,250,252,0.55)"
                stroke="#64748b"
                strokeWidth="1.4"
              />
              {showLandmarks && (
                <>
                  <text x="158" y="176" textAnchor="middle" fontSize="9" fill="#0f172a" fontWeight="700">
                    Escápula Izq.
                  </text>
                  <text x="262" y="176" textAnchor="middle" fontSize="9" fill="#0f172a" fontWeight="700">
                    Escápula Der.
                  </text>
                  <text x="210" y="426" textAnchor="middle" fontSize="9" fill="#0f172a" fontWeight="700">
                    Columna Torácica
                  </text>
                </>
              )}
            </g>
          )}

          {/* Optional Target Guide Rings */}
          {showTargetHints &&
            viewItems.map((it) => {
              const isSelected = selectedItemId === it.id;
              const isDone = placed[it.id]?.isCorrect;
              if (isDone) return null;
              return it.isPad ? (
                <g key={`hint-${it.id}`} transform={`translate(${it.targetX}, ${it.targetY}) rotate(${it.padRotation ?? 0})`}>
                  <rect
                    x="-28"
                    y="-38"
                    width="56"
                    height="76"
                    rx="10"
                    fill={isSelected ? 'rgba(14, 165, 233, 0.22)' : 'rgba(15, 23, 42, 0.10)'}
                    stroke={isSelected ? '#0284c7' : '#475569'}
                    strokeWidth={isSelected ? 2.4 : 1.4}
                    strokeDasharray="5 4"
                  />
                  <text y="4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
                    {it.shortLabel}
                  </text>
                </g>
              ) : (
                <g key={`hint-${it.id}`}>
                  <circle
                    cx={it.targetX}
                    cy={it.targetY}
                    r={isSelected ? 15 : 11}
                    fill={isSelected ? 'rgba(16, 185, 129, 0.25)' : 'rgba(15, 23, 42, 0.14)'}
                    stroke={isSelected ? '#059669' : '#334155'}
                    strokeWidth={isSelected ? 2.2 : 1.2}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={it.targetX}
                    y={it.targetY + 3}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {it.shortLabel}
                  </text>
                </g>
              );
            })}

          {/* Placed Electrodes / Pads */}
          {items.map((it) => {
            const p = placed[it.id];
            const isBeingDragged = dragging?.itemId === it.id && dragging.view === view;
            if (!isBeingDragged && (!p || p.view !== view)) return null;
            const px = isBeingDragged ? dragging.x : p!.x;
            const py = isBeingDragged ? dragging.y : p!.y;
            const ok = !isBeingDragged && p?.isCorrect;

            if (it.isPad) {
              return (
                <g
                  key={`placed-${it.id}`}
                  transform={`translate(${px}, ${py}) rotate(${it.padRotation ?? 0})`}
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => handleMarkerPointerDown(e, it.id, view, px, py)}
                >
                  <rect
                    x="-28"
                    y="-38"
                    width="56"
                    height="76"
                    rx="10"
                    fill={ok ? '#0284c7' : '#e11d48'}
                    fillOpacity="0.88"
                    stroke={ok ? '#bbf7d0' : '#fecdd3'}
                    strokeWidth="2.5"
                    filter="url(#softGlow)"
                  />
                  <Zap x="-7" y="-22" width="14" height="14" color="#fef08a" />
                  <text y="6" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ffffff">
                    {it.shortLabel}
                  </text>
                  <text y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#e0f2fe">
                    {ok ? '✓ OK' : 'Revisar'}
                  </text>
                </g>
              );
            }

            return (
              <g
                key={`placed-${it.id}`}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => handleMarkerPointerDown(e, it.id, view, px, py)}
              >
                <circle
                  cx={px}
                  cy={py}
                  r="14"
                  fill={it.color}
                  stroke={ok ? '#22c55e' : '#f43f5e'}
                  strokeWidth="3"
                  filter="url(#softGlow)"
                />
                <text
                  x={px}
                  y={py + 3.5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="800"
                  fill={it.textColor ?? '#ffffff'}
                >
                  {it.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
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
            Arrastra o selecciona cada electrodo/parche y colócalo sobre el torso usando las referencias óseas reales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => switchMode('ecg12')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                practiceMode === 'ecg12'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              ECG 12 Derivaciones
            </button>
            <button
              type="button"
              onClick={() => switchMode('pads_al')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                practiceMode === 'pads_al'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Parches Anterolateral
            </button>
            <button
              type="button"
              onClick={() => switchMode('pads_ap')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                practiceMode === 'pads_ap'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Parches Anteroposterior (MCP/DAI)
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Tray: Electrodes / Pads + Controls */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {practiceMode === 'ecg12'
                  ? 'Bandeja IEC (4 Miembros + 6 Precordiales)'
                  : 'Parches Multifunción (DESA / MCP)'}
              </h3>
              <span className="clinical-mono rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                {correctCount} / {items.length}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arrastra un elemento hacia el torso o haz clic en él y luego toca su punto anatómico exacto.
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
                      handleDragStartFromPalette(it.id);
                    }}
                    onClick={() => setSelectedItemId(it.id)}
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
                onClick={autoSolveDemo}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 px-2.5 py-2 text-xs font-semibold hover:bg-sky-600/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ver Solución
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaced({});
                  setLastFeedback(null);
                  setSelectedItemId(items[0].id);
                }}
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
              {practiceMode === 'ecg12'
                ? 'Regla Nemotécnica IEC (Europa)'
                : practiceMode === 'pads_al'
                  ? 'Posición Anterolateral (Estándar ERC)'
                  : 'Posición Anteroposterior (ERC)'}
            </div>
            {practiceMode === 'ecg12' ? (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>"RANA VERDE"</strong> (sentido horario mirando al paciente):{' '}
                <span className="text-rose-500 font-bold">Rojo</span> (brazo derecho),{' '}
                <span className="text-amber-500 font-bold">Amarillo</span> (brazo izquierdo),{' '}
                <span className="text-emerald-500 font-bold">Verde</span> (pierna izquierda) y{' '}
                <span className="font-bold">Negro</span> (pierna derecha / neutro). Para precordiales: palpa siempre el <strong>Ángulo de Louis</strong> (2.ª costilla) → desciende al 4.º EIC para V1 y V2 → coloca V4 (5.º EIC LMC) antes de V3.
              </p>
            ) : practiceMode === 'pads_al' ? (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                Es la posición de elección en la mayoría de paradas cardiorrespiratorias (FV/TVSP): permite colocar los parches sin interrumpir ni movilizar al paciente durante las compresiones torácicas.
              </p>
            ) : (
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                De elección en <strong>marcapasos transcutáneo</strong>, pacientes portadores de <strong>DAI/marcapasos implantado</strong> (evita colocar el parche a menos de 8 cm del generador) y cardioversión de fibrilación auricular refractaria.
              </p>
            )}
          </div>
        </aside>

        {/* Right Interactive Torso Area + Validation Feedback + Clinical Errors */}
        <section className="lg:col-span-8 space-y-4">
          {/* Immediate Validation Banner */}
          {allCorrect ? (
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
          ) : null}

          {/* Torso SVG Viewport(s) */}
          <div className={practiceMode === 'pads_ap' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''}>
            {renderTorsoSVG('front')}
            {practiceMode === 'pads_ap' && renderTorsoSVG('back')}
          </div>

          {/* Common Clinical Errors Reference Grid */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Errores Frecuentes en la Práctica Clínica de Enfermería
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COMMON_CLINICAL_ERRORS.map((err, i) => (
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
