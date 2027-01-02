import * as THREE from 'three';
import { DEVICE_CLEARANCE, DEVICE_RADIUS, POINTS, SurfacePoint } from './torso/torsoAtlas';

export type PracticeMode = 'ecg12' | 'right' | 'posterior' | 'pads_al' | 'pads_ap';
export type TorsoView = 'front' | 'chest' | 'side' | 'back' | 'chestR' | 'sideR' | 'backL';

export interface TargetItem {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  textColor?: string;
  borderColor?: string;
  /** Vista en la que mejor se aprecia el punto. */
  view: TorsoView;
  /** Margen de acierto en centímetros sobre la piel. */
  toleranceCm: number;
  anatomicalDesc: string;
  /** Tamaño del parche en cm (ancho x alto). */
  pad?: [number, number];
}

export interface PlacedState extends SurfacePoint {
  isCorrect: boolean;
  feedback: string;
}

// Código de colores IEC (Europa)
const ECG12_ITEMS: TargetItem[] = [
  {
    id: 'RA',
    label: 'R (Rojo) — Brazo Derecho',
    shortLabel: 'R',
    color: '#ef4444',
    view: 'front',
    toleranceCm: 5,
    anatomicalDesc: 'Extremidad superior derecha: cara interna de la muñeca en el ECG de 12 derivaciones; hombro o zona infraclavicular en monitorización. Código IEC: rojo.',
  },
  {
    id: 'LA',
    label: 'L (Amarillo) — Brazo Izquierdo',
    shortLabel: 'L',
    color: '#eab308',
    textColor: '#0f172a',
    view: 'front',
    toleranceCm: 5,
    anatomicalDesc: 'Extremidad superior izquierda: cara interna de la muñeca en el ECG de 12 derivaciones; hombro o zona infraclavicular en monitorización. Código IEC: amarillo.',
  },
  {
    id: 'RL',
    label: 'N (Negro) — Pierna Derecha (Neutro)',
    shortLabel: 'N',
    color: '#1e293b',
    borderColor: '#94a3b8',
    view: 'front',
    toleranceCm: 5,
    anatomicalDesc: 'Extremidad inferior derecha: por encima del tobillo; fosa ilíaca derecha en monitorización. Es el electrodo neutro. Código IEC: negro.',
  },
  {
    id: 'LL',
    label: 'F (Verde) — Pierna Izquierda',
    shortLabel: 'F',
    color: '#22c55e',
    view: 'front',
    toleranceCm: 5,
    anatomicalDesc: 'Extremidad inferior izquierda: por encima del tobillo; fosa ilíaca izquierda en monitorización. Código IEC: verde.',
  },
  {
    id: 'V1',
    label: 'V1 (C1) — 4.º EIC, borde esternal derecho',
    shortLabel: 'V1',
    color: '#dc2626',
    view: 'chest',
    toleranceCm: 1.5,
    anatomicalDesc: '4.º espacio intercostal, pegado al borde derecho del esternón. Palpa el ángulo de Louis (2.ª costilla): el espacio que queda debajo es el 2.º; baja dos más.',
  },
  {
    id: 'V2',
    label: 'V2 (C2) — 4.º EIC, borde esternal izquierdo',
    shortLabel: 'V2',
    color: '#facc15',
    textColor: '#0f172a',
    view: 'chest',
    toleranceCm: 1.5,
    anatomicalDesc: '4.º espacio intercostal, pegado al borde izquierdo del esternón, a la misma altura que V1.',
  },
  {
    id: 'V4',
    label: 'V4 (C4) — 5.º EIC, línea medioclavicular',
    shortLabel: 'V4',
    color: '#92400e',
    view: 'chest',
    toleranceCm: 1.6,
    anatomicalDesc: '5.º espacio intercostal izquierdo, sobre la línea medioclavicular (en mujeres, habitualmente bajo el pliegue mamario).',
  },
  {
    id: 'V3',
    label: 'V3 (C3) — Punto medio entre V2 y V4',
    shortLabel: 'V3',
    color: '#16a34a',
    view: 'chest',
    toleranceCm: 1.4,
    anatomicalDesc: 'A mitad de camino entre V2 y V4, sobre la 5.ª costilla izquierda. Por eso se coloca después de V4.',
  },
  {
    id: 'V5',
    label: 'V5 (C5) — Nivel de V4, línea axilar anterior',
    shortLabel: 'V5',
    color: '#111827',
    borderColor: '#cbd5e1',
    view: 'side',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V4, sobre la línea axilar anterior izquierda. No sigas el espacio intercostal: asciende hacia la espalda y V5 quedaría demasiado alto.',
  },
  {
    id: 'V6',
    label: 'V6 (C6) — Nivel de V4, línea axilar media',
    shortLabel: 'V6',
    color: '#9333ea',
    view: 'side',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V4 y V5, sobre la línea axilar media izquierda.',
  },
];

/** Derivaciones derechas: se mueven los cables de V3 a V6 al hemitórax derecho. */
const RIGHT_ITEMS: TargetItem[] = [
  {
    id: 'V4R',
    label: 'V4R — 5.º EIC derecho, línea medioclavicular',
    shortLabel: 'V4R',
    color: '#92400e',
    view: 'chestR',
    toleranceCm: 1.6,
    anatomicalDesc: '5.º espacio intercostal derecho, sobre la línea medioclavicular derecha: el espejo de V4. Es la derivación derecha más útil para detectar el infarto de ventrículo derecho.',
  },
  {
    id: 'V3R',
    label: 'V3R — Punto medio entre V1 y V4R',
    shortLabel: 'V3R',
    color: '#16a34a',
    view: 'chestR',
    toleranceCm: 1.4,
    anatomicalDesc: 'A mitad de camino entre V1 y V4R. Por eso se coloca después de V4R.',
  },
  {
    id: 'V5R',
    label: 'V5R — Nivel de V4R, línea axilar anterior',
    shortLabel: 'V5R',
    color: '#111827',
    borderColor: '#cbd5e1',
    view: 'sideR',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V4R, sobre la línea axilar anterior derecha.',
  },
  {
    id: 'V6R',
    label: 'V6R — Nivel de V4R, línea axilar media',
    shortLabel: 'V6R',
    color: '#9333ea',
    view: 'sideR',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V4R y V5R, sobre la línea axilar media derecha.',
  },
];

/** Derivaciones posteriores: se mueven los cables de V4, V5 y V6 a la espalda. */
const POSTERIOR_ITEMS: TargetItem[] = [
  {
    id: 'V7',
    label: 'V7 — Nivel de V6, línea axilar posterior',
    shortLabel: 'V7',
    color: '#92400e',
    view: 'backL',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V6, sobre la línea axilar posterior izquierda.',
  },
  {
    id: 'V8',
    label: 'V8 — Nivel de V6, punta de la escápula',
    shortLabel: 'V8',
    color: '#111827',
    borderColor: '#cbd5e1',
    view: 'backL',
    toleranceCm: 1.8,
    anatomicalDesc: 'Mismo plano horizontal que V6, sobre la línea medioescapular izquierda, justo por debajo de la punta de la escápula.',
  },
  {
    id: 'V9',
    label: 'V9 — Nivel de V6, borde izquierdo de la columna',
    shortLabel: 'V9',
    color: '#9333ea',
    view: 'backL',
    toleranceCm: 1.6,
    anatomicalDesc: 'Mismo plano horizontal que V6, V7 y V8, en la línea paravertebral izquierda. No lo pongas sobre las apófisis espinosas.',
  },
];

const PADS_AL_ITEMS: TargetItem[] = [
  {
    id: 'PAD_STERNAL',
    label: 'Parche Esternal (Infraclavicular Derecho)',
    shortLabel: 'ESTERNAL',
    color: '#0284c7',
    view: 'front',
    toleranceCm: 3.5,
    anatomicalDesc: 'Debajo de la clavícula derecha, a la derecha del esternón, sin apoyarlo sobre el hueso ni sobre tejido mamario.',
    pad: [9, 12],
  },
  {
    id: 'PAD_APEX',
    label: 'Parche Apical (Lateral Izquierdo)',
    shortLabel: 'ÁPEX',
    color: '#0ea5e9',
    view: 'side',
    toleranceCm: 3.5,
    anatomicalDesc: 'Línea axilar media izquierda, a la altura de V6, por debajo de la axila y lateral al tejido mamario, con el eje largo en sentido craneocaudal.',
    pad: [9, 12],
  },
];

const PADS_AP_ITEMS: TargetItem[] = [
  {
    id: 'PAD_ANT',
    label: 'Parche Anterior (Precordial Izquierdo)',
    shortLabel: 'ANTERIOR',
    color: '#0284c7',
    view: 'front',
    toleranceCm: 3.5,
    anatomicalDesc: 'Región precordial izquierda, junto al borde esternal, con el borde del parche a 8 cm o más del generador del marcapasos/DAI.',
    pad: [11, 9],
  },
  {
    id: 'PAD_POST',
    label: 'Parche Posterior (Subescapular Izquierdo)',
    shortLabel: 'POSTERIOR',
    color: '#0ea5e9',
    view: 'back',
    toleranceCm: 4,
    anatomicalDesc: 'Espalda: a la misma altura que el parche anterior, entre la columna y la vertical del borde interno de la escápula izquierda, con el corazón entre los dos.',
    pad: [9, 12],
  },
];

export const ITEMS: Record<PracticeMode, TargetItem[]> = {
  ecg12: ECG12_ITEMS,
  right: RIGHT_ITEMS,
  posterior: POSTERIOR_ITEMS,
  pads_al: PADS_AL_ITEMS,
  pads_ap: PADS_AP_ITEMS,
};

/** Electrodos ya puestos del ECG de 12 derivaciones que sirven de referencia en cada modo. */
export const REFERENCES: Partial<Record<PracticeMode, TargetItem[]>> = {
  right: ECG12_ITEMS.filter((i) => i.id === 'V1' || i.id === 'V2'),
  posterior: ECG12_ITEMS.filter((i) => i.id === 'V6'),
};

const cm = (a: THREE.Vector3, b: THREE.Vector3) => a.distanceTo(b) * 10;

/** Distancia (cm) del borde más próximo del parche al generador. */
export function padToDeviceCm(p: THREE.Vector3, pad: [number, number]): number {
  const d = POINTS.DEVICE.p;
  const dx = Math.max(0, Math.abs(d.x - p.x) - pad[0] / 20);
  const dy = Math.max(0, Math.abs(d.y - p.y) - pad[1] / 20);
  return (Math.hypot(dx, dy) - DEVICE_RADIUS) * 10;
}

function directionHint(target: SurfacePoint, p: THREE.Vector3): string {
  const out: string[] = [];
  const dy = target.p.y - p.y;
  if (Math.abs(dy) > 0.1) out.push(dy > 0 ? 'más arriba (craneal)' : 'más abajo (caudal)');
  const lateral = Math.abs(target.n.x) > 0.7;
  const d = lateral ? target.p.z - p.z : target.p.x - p.x;
  if (Math.abs(d) > 0.1) {
    out.push(lateral ? (d > 0 ? 'más hacia delante' : 'más hacia atrás') : `más hacia la ${d > 0 ? 'izquierda' : 'derecha'} del paciente`);
  }
  return out.join(' y ');
}

export function evaluatePlacement(item: TargetItem, { p, n }: SurfacePoint): { isCorrect: boolean; feedback: string } {
  const wrong = (feedback: string) => ({ isCorrect: false, feedback });
  const target = POINTS[item.id];
  const near = (id: string, r: number) => cm(p, POINTS[id].p) < r;

  const isRight = RIGHT_ITEMS.includes(item);
  const isPosterior = POSTERIOR_ITEMS.includes(item);

  if (isRight && p.x > 0.15) return wrong(`${item.shortLabel} va en el hemitórax DERECHO del paciente. Aquí estarías repitiendo una precordial izquierda.`);
  if (isPosterior && p.x < -0.1) return wrong(`${item.shortLabel} va en la espalda, en el lado IZQUIERDO del paciente: el corazón queda a la izquierda de la columna.`);
  if (isPosterior && n.z > 0.5) return wrong(`${item.shortLabel} va en la espalda. Gira el torso a la vista posterior.`);
  if (item.id === 'V9' && Math.abs(p.x) < 0.14) return wrong('Estás sobre la columna. V9 va justo a su izquierda, en la línea paravertebral.');
  if (item.view === 'back' && n.z > 0.2) return wrong(`El ${item.label} va en la espalda. Gira el torso a la vista posterior.`);
  if (!isPosterior && item.view !== 'back' && n.z < -0.75) return wrong(`${item.label}: no va en la espalda. Gira el torso a la vista ${item.view.startsWith('side') ? 'lateral' : 'anterior'}.`);

  if (item.id === 'PAD_ANT' && item.pad && padToDeviceCm(p, item.pad) < DEVICE_CLEARANCE * 10 - 0.5) {
    return wrong('¡PELIGRO CLÍNICO! El parche queda demasiado cerca del generador del marcapasos/DAI. Las guías ERC piden al menos 8 cm de separación.');
  }
  if (item.id === 'RA' && near('LA', 6)) {
    return wrong('¡Error frecuente! Has puesto el ROJO (R) en el lado izquierdo del paciente. Míralo en espejo: su brazo derecho está a tu izquierda.');
  }
  if (item.id === 'LA' && near('RA', 6)) {
    return wrong('¡Error frecuente! Has puesto el AMARILLO (L) en el lado derecho del paciente. Esto invierte DI e intercambia aVR y aVL.');
  }
  if ((item.id === 'V1' || item.id === 'V2') && p.y > target.p.y + 0.2 && Math.abs(p.x) < 0.8 && n.z > 0) {
    return wrong('¡Demasiado alto! Estás por encima del 4.º espacio. Localiza el ángulo de Louis (2.ª costilla) y cuenta los espacios hasta el 4.º.');
  }
  if (item.id === 'PAD_APEX' && p.z > 0.45 && p.x > 0.25 && p.y > -0.5 && p.y < 0.8) {
    return wrong('Has colocado el parche apical sobre el área mamaria anterior. Desplázalo hacia la línea axilar media, al nivel de V6: baja la impedancia y el corazón queda entre los dos parches.');
  }

  const dist = cm(p, target.p);
  if (dist <= item.toleranceCm) return { isCorrect: true, feedback: item.anatomicalDesc };
  const taken = [...RIGHT_ITEMS, ...POSTERIOR_ITEMS].find((o) => o.id !== item.id && (isRight || isPosterior) && near(o.id, 1.3));
  if (taken) return wrong(`Ese es el punto de ${taken.shortLabel}, no el de ${item.shortLabel}. Referencia: ${item.anatomicalDesc}`);
  const dir = directionHint(target, p);
  return wrong(`Estás a unos ${Math.max(1, Math.round(dist))} cm. Muévelo ${dir || 'ligeramente'}. Referencia: ${item.anatomicalDesc}`);
}
