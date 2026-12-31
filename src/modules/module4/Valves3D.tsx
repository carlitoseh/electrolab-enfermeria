import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { HeartModelSource, VALVES_INFO, ValveId, Pathology3DId } from './types3d';
import { getCardiacCyclePhase } from '../../engine/ecgEngine';

interface Valves3DProps {
  simTimeRef: React.MutableRefObject<number>;
  bpm: number;
  pathology: Pathology3DId;
  selectedValve: ValveId | null;
  onSelectValve: (id: ValveId) => void;
  showLabels: boolean;
  modelSource?: HeartModelSource;
}

/**
 * Interactive 3D Cardiac Valves overlay (Tricuspid, Pulmonary, Mitral, Aortic).
 * - In `glb` mode: anchors interactive animated rings + clickable labels directly at the
 *   exact coordinates of the 4 real NIH Visible Human valve meshes inside the GLB!
 * - In `procedural` mode: renders full articulated 3D valve cusps opening/closing with systole/diastole.
 */
export const Valves3D: React.FC<Valves3DProps> = ({
  simTimeRef,
  bpm,
  pathology,
  selectedValve,
  onSelectValve,
  showLabels,
  modelSource = 'glb',
}) => {
  const leafletRefs = useRef<Record<string, THREE.Group | null>>({});

  useFrame(() => {
    const t = simTimeRef.current;
    const effectiveBpm = pathology === 'avb3' ? 36 : bpm;
    const cycle = getCardiacCyclePhase(t, effectiveBpm);

    let systole = cycle.ventricularContraction;
    if (pathology === 'vt_vf') {
      systole = 0.15 + 0.1 * Math.sin(t * 28);
    }

    const avOpenAngle = THREE.MathUtils.lerp(0.78, 0.04, Math.min(1, systole * 1.45));
    const semiOpenAngle = THREE.MathUtils.lerp(0.04, 0.85, Math.min(1, systole * 1.35));
    const aorticOpenAngle =
      pathology === 'aortic_stenosis' ? semiOpenAngle * 0.34 : semiOpenAngle;

    VALVES_INFO.forEach((v) => {
      const count = v.id === 'mitral' ? 2 : 3;
      const isAV = v.id === 'tricuspid' || v.id === 'mitral';
      const angle = isAV ? avOpenAngle : v.id === 'aortic' ? aorticOpenAngle : semiOpenAngle;
      for (let i = 0; i < count; i++) {
        const g = leafletRefs.current[`${v.id}-${i}`];
        if (g) {
          g.rotation.x = isAV ? angle : -angle;
        }
      }
    });
  });

  const isGlb = modelSource === 'glb';

  return (
    <group position={isGlb ? [0, 0, 0] : [0, -0.05, 0]}>
      {VALVES_INFO.map((valve) => {
        const isSelected = selectedValve === valve.id;
        const isStenotic = valve.id === 'aortic' && pathology === 'aortic_stenosis';
        const leafletCount = valve.id === 'mitral' ? 2 : 3;
        const ringRadius = valve.id === 'tricuspid' || valve.id === 'mitral' ? 0.2 : 0.16;
        const pos = isGlb ? valve.glbPosition : valve.position;

        return (
          <group
            key={valve.id}
            position={pos}
            rotation={valve.rotation}
            onClick={(e) => {
              e.stopPropagation();
              onSelectValve(valve.id);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            {/* Luminous Valve Annulus Ring (also complements real NIH GLB valves) */}
            <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
              <torusGeometry
                args={[
                  isGlb ? ringRadius * 0.92 : ringRadius,
                  isSelected ? 0.036 : 0.022,
                  14,
                  28,
                ]}
              />
              <meshStandardMaterial
                color={isStenotic ? '#cbd5e1' : valve.color}
                emissive={isSelected ? valve.color : isStenotic ? '#f59e0b' : valve.color}
                emissiveIntensity={isSelected ? 1.9 : isStenotic ? 1.0 : 0.65}
                roughness={isStenotic ? 0.85 : 0.3}
              />
            </mesh>

            {/* Articulated Leaflets (full in procedural mode, subtle functional cusps in GLB mode) */}
            {Array.from({ length: leafletCount }).map((_, idx) => {
              const theta = (idx / leafletCount) * Math.PI * 2;
              return (
                <group key={idx} rotation={[0, theta, 0]}>
                  <group
                    position={[0, 0, ringRadius * 0.82]}
                    ref={(el) => {
                      leafletRefs.current[`${valve.id}-${idx}`] = el;
                    }}
                  >
                    <mesh position={[0, 0, -ringRadius * 0.4]}>
                      <boxGeometry args={[ringRadius * 0.86, 0.02, ringRadius * 0.78]} />
                      <meshStandardMaterial
                        color={isStenotic ? '#e2e8f0' : '#fce7f3'}
                        emissive={isSelected ? valve.color : '#831843'}
                        emissiveIntensity={isSelected ? 0.7 : 0.15}
                        transparent={isGlb}
                        opacity={isGlb ? 0.62 : 1}
                        roughness={isStenotic ? 0.9 : 0.4}
                      />
                    </mesh>
                  </group>
                </group>
              );
            })}

            {/* Clickable 3D Valve Pill */}
            {(showLabels || isSelected) && (
              <Html distanceFactor={7.6} position={[0, 0.24, 0]} center>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectValve(valve.id);
                  }}
                  className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[9.5px] font-bold shadow transition-all ${
                    isSelected
                      ? 'bg-emerald-500 text-slate-950 ring-2 ring-white scale-105'
                      : 'bg-slate-950/90 text-slate-100 border border-slate-600 hover:border-emerald-400'
                  }`}
                >
                  {valve.name.replace('Válvula ', '')}
                  {isStenotic ? ' (Estenosis)' : ''}
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
};
