import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Pathology3DId, ValveId, ViewPreset3D } from './types3d';
import { HEART_MODEL_URL } from './atlas/heartAtlas';
import { heartUniforms, makeTissue, TissueOptions } from './atlas/tissue';

interface HeartMeshProps {
  pathology: Pathology3DId;
  viewPreset: ViewPreset3D;
  clipPlane: THREE.Plane;
  clippingActive: boolean;
  selectedValve: ValveId | null;
  onSelectValve: (id: ValveId) => void;
}

type Look = Omit<TissueOptions, 'clip' | 'xray'>;

/** Código de color anatómico: sangre oxigenada en rojo, venosa en azul, válvulas en marfil. */
const LOOK: Record<string, Look> = {
  ventricles: { color: '#c4504f', cutColor: '#74343a', kind: 'ventricle', vertexColors: true },
  papillary: { color: '#cf6a5c', cutColor: '#74343a', kind: 'ventricle' },
  atrium_right: { color: '#a8697f', cutColor: '#5f3148', kind: 'atrium' },
  atrium_left: { color: '#c9746c', cutColor: '#7a3234', kind: 'atrium' },
  aorta: { color: '#d8443f', cutColor: '#5e2226', kind: 'vessel', roughness: 0.42 },
  pulmonary_artery: { color: '#4a72ae', cutColor: '#2b3a58', kind: 'vessel', roughness: 0.42 },
  pulmonary_veins: { color: '#d9695f', cutColor: '#8c2a2a', kind: 'vessel', roughness: 0.42 },
  vena_cava: { color: '#3f629c', cutColor: '#27344f', kind: 'vessel', roughness: 0.42 },
  coronary_lad: { color: '#ef4b45', kind: 'coronary', roughness: 0.35 },
  coronary_lcx: { color: '#ef4b45', kind: 'coronary', roughness: 0.35 },
  coronary_rca: { color: '#ef4b45', kind: 'coronary', roughness: 0.35 },
  cardiac_veins: { color: '#54709f', kind: 'coronary', roughness: 0.4 },
};

/** En la vista de válvulas se retira todo lo que las tapa desde arriba. */
const HIDDEN_IN_VALVES = new Set(['aorta', 'pulmonary_artery', 'pulmonary_veins', 'vena_cava', 'atrium_left', 'atrium_right']);
const HIDDEN_IN_XRAY = new Set(['cardiac_veins', 'coronary_lad', 'coronary_lcx', 'coronary_rca', 'pulmonary_veins', 'valve_mitral', 'valve_tricuspid', 'valve_aortic', 'valve_pulmonary']);

const valveOf = (name: string) => (name.startsWith('valve_') ? (name.slice(6) as ValveId) : null);

export const HeartMesh: React.FC<HeartMeshProps> = ({
  pathology,
  viewPreset,
  clipPlane,
  clippingActive,
  selectedValve,
  onSelectValve,
}) => {
  const { scene } = useGLTF(HEART_MODEL_URL);

  const meshes = useMemo(() => {
    const list: { name: string; geometry: THREE.BufferGeometry }[] = [];
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = (o.geometry as THREE.BufferGeometry).clone();
      const act = g.getAttribute('_act');
      if (act) g.setAttribute('aAct', act);
      const disp = g.getAttribute('_disp');
      if (disp) g.setAttribute('aDisp', disp);
      list.push({ name: o.name, geometry: g });
    });
    return list;
  }, [scene]);

  const openings = useMemo<Record<ValveId, { value: number }>>(
    () => ({
      mitral: { value: 0 },
      tricuspid: { value: 0 },
      aortic: { value: 0 },
      pulmonary: { value: 0 },
    }),
    []
  );

  const xray = viewPreset === 'xray';

  const materials = useMemo(() => {
    const clip = clippingActive ? [clipPlane] : [];
    return Object.fromEntries(
      meshes.map(({ name }) => {
        const valve = valveOf(name);
        if (valve) {
          const stenotic = valve === 'aortic' && pathology === 'aortic_stenosis';
          return [
            name,
            makeTissue({
              color: stenotic ? '#a8a08c' : '#d9b9a0',
              cutColor: '#a88468',
              clip: viewPreset === 'valves' ? [] : clip,
              kind: 'valve',
              roughness: stenotic ? 0.95 : 0.45,
              open: openings[valve],
              selected: selectedValve === valve,
            }),
          ];
        }
        const look = LOOK[name] ?? LOOK.aorta;
        return [name, makeTissue({ ...look, xray, clip: viewPreset === 'valves' ? [] : clip })];
      })
    );
  }, [meshes, clipPlane, clippingActive, xray, viewPreset, pathology, selectedValve, openings]);

  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  useFrame(() => {
    const systole = Math.min(1, heartUniforms.uVC.value * 1.5);
    const vf = heartUniforms.uVF.value;
    const semi = vf ? 0.05 : systole;
    openings.aortic.value = pathology === 'aortic_stenosis' ? semi * 0.28 : semi;
    openings.pulmonary.value = semi;
    openings.mitral.value = openings.tricuspid.value = vf ? 0.25 : 0.75 * (1 - systole);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const valve = valveOf(e.object.name);
    if (!valve || e.delta > 4) return;
    e.stopPropagation();
    onSelectValve(valve);
  };

  return (
    <group onClick={handleClick}>
      {meshes.map(({ name, geometry }) => (
        <mesh
          key={name}
          name={name}
          geometry={geometry}
          material={materials[name]}
          visible={!(viewPreset === 'valves' && HIDDEN_IN_VALVES.has(name)) && !(xray && HIDDEN_IN_XRAY.has(name))}
          renderOrder={xray && !valveOf(name) ? 5 : 1}
          frustumCulled={false}
        />
      ))}
    </group>
  );
};

useGLTF.preload(HEART_MODEL_URL);
