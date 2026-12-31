import * as THREE from 'three';
import raw from './heartAtlas.json';

export type FiberKind = 'atrial' | 'his' | 'bundle' | 'purkinje';

interface AtlasData {
  anchors: Record<string, number[]>;
  up: number[];
  avCenter: number[];
  lvCenter: number[];
  atrialCenter: number[];
  paths: { id: string; kind: string; t0: number; t1: number; points: number[][] }[];
}

const data = raw as unknown as AtlasData;
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

export const HEART_MODEL_URL = `${import.meta.env.BASE_URL}models/heart-atlas.glb`;

export const ANCHORS: Record<string, THREE.Vector3> = Object.fromEntries(
  Object.entries(data.anchors).map(([k, p]) => [k, v3(p)])
);

/** Eje largo del corazón (del ápex a la base), usado para la contracción. */
export const LONG_AXIS = v3(data.up).normalize();
export const AV_CENTER = v3(data.avCenter);
export const LV_CENTER = v3(data.lvCenter);
export const ATRIAL_CENTER = v3(data.atrialCenter);

export const FIBERS = data.paths.map((p) => ({
  id: p.id,
  kind: p.kind as FiberKind,
  t0: p.t0,
  t1: p.t1,
  points: p.points.map(v3),
}));

/** Colores del recorrido eléctrico: los mismos en 3D, etiquetas, leyenda y fases del ECG. */
export const ELECTRIC = {
  sa: '#38bdf8',
  av: '#fb923c',
  his: '#fde047',
  repol: '#34d399',
} as const;
