import * as THREE from 'three';
import raw from './torsoAtlas.json';

export interface SurfacePoint {
  p: THREE.Vector3;
  n: THREE.Vector3;
}

const data = raw as unknown as {
  points: Record<string, { p: number[]; n: number[] }>;
  lines: Record<string, number[][]>;
};
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

export const TORSO_MODEL_URL = `${import.meta.env.BASE_URL}models/torso-atlas.glb`;

/** Puntos sobre la piel calculados a partir del esqueleto. 1 unidad = 10 cm; +x es la izquierda del paciente. */
export const POINTS: Record<string, SurfacePoint> = Object.fromEntries(
  Object.entries(data.points).map(([k, s]) => [k, { p: v3(s.p), n: v3(s.n).normalize() }])
);

export const LINES: Record<string, THREE.Vector3[]> = Object.fromEntries(
  Object.entries(data.lines).map(([k, l]) => [k, l.map(v3)])
);

export const LANDMARK_COLOR = {
  bone: '#7dd3fc',
  space4: '#fbbf24',
  space5: '#34d399',
  mcl: '#5eead4',
  aal: '#a5b4fc',
  mal: '#d8b4fe',
} as const;

/** Radio de la zona de exclusión alrededor del generador implantado (8 cm). */
export const DEVICE_CLEARANCE = 0.8;
export const DEVICE_RADIUS = 0.24;
