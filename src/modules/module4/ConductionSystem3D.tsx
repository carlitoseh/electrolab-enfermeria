import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { HeartModelSource, Pathology3DId } from './types3d';
import { getCardiacCyclePhase } from '../../engine/ecgEngine';

interface ConductionSystem3DProps {
  simTimeRef: React.MutableRefObject<number>;
  bpm: number;
  pathology: Pathology3DId;
  showLabels: boolean;
  modelSource?: HeartModelSource;
}

/**
 * 3D Electrical Conduction System with emissive anatomical tracts and traveling light pulses:
 * - SA Node (Nodo Sinoauricular)
 * - Internodal Tracts + Bachmann's Bundle (Haces internodales)
 * - AV Node (Nodo Auriculoventricular)
 * - Bundle of His (Haz de His)
 * - Right Bundle Branch (Rama Derecha)
 * - Left Bundle Branch (Fascículo Anterior y Posterior)
 * - Purkinje Fiber Network (Red de Purkinje)
 * Coordinates dynamically adapt to either the real NIH Visible Human .glb anatomy
 * or the procedural schematic heart, staying strictly synchronized with the live ECG!
 */
export const ConductionSystem3D: React.FC<ConductionSystem3DProps> = ({
  simTimeRef,
  bpm,
  pathology,
  showLabels,
  modelSource = 'glb',
}) => {
  const saNodeRef = useRef<THREE.Mesh>(null);
  const avNodeRef = useRef<THREE.Mesh>(null);
  const avBlockRingRef = useRef<THREE.Mesh>(null);

  const pulseInternodal1 = useRef<THREE.Mesh>(null);
  const pulseInternodal2 = useRef<THREE.Mesh>(null);
  const pulseBachmann = useRef<THREE.Mesh>(null);
  const pulseHis = useRef<THREE.Mesh>(null);
  const pulseRBB = useRef<THREE.Mesh>(null);
  const pulseLAF = useRef<THREE.Mesh>(null);
  const pulseLPF = useRef<THREE.Mesh>(null);
  const pulsePurkinjeR = useRef<THREE.Mesh>(null);
  const pulsePurkinjeL = useRef<THREE.Mesh>(null);

  const ectopicRefs = useRef<(THREE.Mesh | null)[]>([]);

  const paths = useMemo(() => {
    if (modelSource === 'glb') {
      // Exact anatomical coordinates calibrated to the NIH Visible Human .glb sub-meshes
      // (VH_M_right_cardiac_atrium, VH_M_left_cardiac_atrium, VH_M_interventricular_septum, RV & LV)
      const saPos = new THREE.Vector3(-1.05, 0.78, -0.05);
      const avPos = new THREE.Vector3(-0.3, 0.06, -0.02);
      const hisSplit = new THREE.Vector3(0.18, -0.18, 0.22);

      const internodalAnt = new THREE.CatmullRomCurve3([
        saPos,
        new THREE.Vector3(-0.82, 0.56, 0.22),
        new THREE.Vector3(-0.52, 0.28, 0.16),
        avPos,
      ]);
      const internodalMid = new THREE.CatmullRomCurve3([
        saPos,
        new THREE.Vector3(-0.96, 0.34, -0.18),
        new THREE.Vector3(-0.62, 0.12, -0.12),
        avPos,
      ]);
      const bachmann = new THREE.CatmullRomCurve3([
        saPos,
        new THREE.Vector3(-0.74, 0.72, -0.42),
        new THREE.Vector3(-0.46, 0.56, -0.68),
        new THREE.Vector3(-0.12, 0.42, -0.78),
      ]);
      const hisBundle = new THREE.CatmullRomCurve3([
        avPos,
        new THREE.Vector3(-0.04, -0.04, 0.11),
        hisSplit,
      ]);

      // Right Bundle Branch descending right face of VH_M_interventricular_septum into RV
      const rbb = new THREE.CatmullRomCurve3([
        hisSplit,
        new THREE.Vector3(0.14, -0.52, 0.48),
        new THREE.Vector3(-0.06, -0.84, 0.64),
        new THREE.Vector3(-0.34, -0.94, 0.62),
      ]);
      const purkinjeR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, -0.94, 0.62),
        new THREE.Vector3(-0.58, -0.68, 0.66),
        new THREE.Vector3(-0.64, -0.26, 0.62),
        new THREE.Vector3(-0.48, 0.14, 0.54),
      ]);

      // Left Bundle Branch dividing into Anterior & Posterior Fascicles along left septal face into LV
      const laf = new THREE.CatmullRomCurve3([
        hisSplit,
        new THREE.Vector3(0.42, -0.42, 0.38),
        new THREE.Vector3(0.68, -0.74, 0.42),
        new THREE.Vector3(0.86, -0.92, 0.28),
      ]);
      const lpf = new THREE.CatmullRomCurve3([
        hisSplit,
        new THREE.Vector3(0.38, -0.46, -0.04),
        new THREE.Vector3(0.62, -0.78, -0.14),
        new THREE.Vector3(0.86, -0.92, 0.28),
      ]);
      const purkinjeL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.86, -0.92, 0.28),
        new THREE.Vector3(1.12, -0.64, 0.24),
        new THREE.Vector3(1.18, -0.22, 0.16),
        new THREE.Vector3(1.04, 0.18, 0.06),
      ]);

      return {
        saPos,
        avPos,
        hisSplit,
        internodalAnt,
        internodalMid,
        bachmann,
        hisBundle,
        rbb,
        purkinjeR,
        laf,
        lpf,
        purkinjeL,
        hisLabelPos: [0.08, -0.02, 0.32] as [number, number, number],
        purkinjeLabelPos: [1.22, -0.58, 0.3] as [number, number, number],
      };
    }

    // Procedural schematic heart coordinates
    const saPos = new THREE.Vector3(-0.62, 0.82, 0.14);
    const avPos = new THREE.Vector3(-0.08, 0.24, 0.12);
    const hisSplit = new THREE.Vector3(0.0, -0.1, 0.12);

    const internodalAnt = new THREE.CatmullRomCurve3([
      saPos,
      new THREE.Vector3(-0.36, 0.72, 0.26),
      new THREE.Vector3(-0.18, 0.48, 0.22),
      avPos,
    ]);
    const internodalMid = new THREE.CatmullRomCurve3([
      saPos,
      new THREE.Vector3(-0.56, 0.52, 0.08),
      new THREE.Vector3(-0.3, 0.34, 0.1),
      avPos,
    ]);
    const bachmann = new THREE.CatmullRomCurve3([
      saPos,
      new THREE.Vector3(-0.12, 0.84, 0.14),
      new THREE.Vector3(0.32, 0.74, -0.02),
      new THREE.Vector3(0.64, 0.58, -0.14),
    ]);
    const hisBundle = new THREE.CatmullRomCurve3([
      avPos,
      new THREE.Vector3(-0.04, 0.08, 0.13),
      hisSplit,
    ]);
    const rbb = new THREE.CatmullRomCurve3([
      hisSplit,
      new THREE.Vector3(-0.09, -0.45, 0.18),
      new THREE.Vector3(-0.18, -0.88, 0.22),
      new THREE.Vector3(-0.42, -1.04, 0.24),
    ]);
    const purkinjeR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.42, -1.04, 0.24),
      new THREE.Vector3(-0.68, -0.78, 0.28),
      new THREE.Vector3(-0.78, -0.35, 0.25),
      new THREE.Vector3(-0.66, -0.02, 0.22),
    ]);
    const laf = new THREE.CatmullRomCurve3([
      hisSplit,
      new THREE.Vector3(0.12, -0.38, 0.22),
      new THREE.Vector3(0.28, -0.82, 0.26),
      new THREE.Vector3(0.46, -1.12, 0.18),
    ]);
    const lpf = new THREE.CatmullRomCurve3([
      hisSplit,
      new THREE.Vector3(0.14, -0.42, -0.1),
      new THREE.Vector3(0.34, -0.88, -0.16),
      new THREE.Vector3(0.52, -1.14, -0.05),
    ]);
    const purkinjeL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, -1.12, 0.18),
      new THREE.Vector3(0.76, -0.86, 0.14),
      new THREE.Vector3(0.88, -0.42, 0.06),
      new THREE.Vector3(0.78, 0.02, 0.02),
    ]);

    return {
      saPos,
      avPos,
      hisSplit,
      internodalAnt,
      internodalMid,
      bachmann,
      hisBundle,
      rbb,
      purkinjeR,
      laf,
      lpf,
      purkinjeL,
      hisLabelPos: [0.25, -0.08, 0.2] as [number, number, number],
      purkinjeLabelPos: [0.88, -0.78, 0.2] as [number, number, number],
    };
  }, [modelSource]);

  const geometries = useMemo(() => {
    const mk = (c: THREE.CatmullRomCurve3, r = 0.026) => new THREE.TubeGeometry(c, 28, r, 10, false);
    return {
      internodalAnt: mk(paths.internodalAnt, 0.024),
      internodalMid: mk(paths.internodalMid, 0.022),
      bachmann: mk(paths.bachmann, 0.024),
      hisBundle: mk(paths.hisBundle, 0.036),
      rbb: mk(paths.rbb, 0.028),
      purkinjeR: mk(paths.purkinjeR, 0.02),
      laf: mk(paths.laf, 0.028),
      lpf: mk(paths.lpf, 0.024),
      purkinjeL: mk(paths.purkinjeL, 0.02),
    };
  }, [paths]);

  const afibSpots = useMemo(
    () =>
      modelSource === 'glb'
        ? [
            new THREE.Vector3(-0.32, 0.56, -0.78),
            new THREE.Vector3(-0.12, 0.34, -0.68),
            new THREE.Vector3(-0.92, 0.44, -0.08),
            new THREE.Vector3(-0.62, 0.68, -0.45),
            new THREE.Vector3(-1.02, 0.14, 0.12),
            new THREE.Vector3(-0.48, 0.24, -0.58),
          ]
        : [
            new THREE.Vector3(0.62, 0.72, -0.18),
            new THREE.Vector3(0.42, 0.52, -0.25),
            new THREE.Vector3(-0.48, 0.64, 0.2),
            new THREE.Vector3(0.28, 0.76, 0.05),
            new THREE.Vector3(-0.72, 0.42, 0.14),
            new THREE.Vector3(0.7, 0.44, -0.14),
          ],
    [modelSource]
  );

  const vfSpots = useMemo(
    () =>
      modelSource === 'glb'
        ? [
            new THREE.Vector3(0.68, -0.48, 0.34),
            new THREE.Vector3(-0.18, -0.46, 0.62),
            new THREE.Vector3(0.46, -0.82, 0.32),
            new THREE.Vector3(0.95, -0.26, 0.18),
            new THREE.Vector3(-0.38, -0.68, 0.46),
            new THREE.Vector3(0.55, -0.35, -0.24),
          ]
        : [
            new THREE.Vector3(0.45, -0.65, 0.35),
            new THREE.Vector3(-0.42, -0.58, 0.36),
            new THREE.Vector3(0.22, -1.05, 0.24),
            new THREE.Vector3(0.68, -0.35, 0.12),
            new THREE.Vector3(-0.55, -0.88, 0.16),
            new THREE.Vector3(0.32, -0.42, -0.25),
          ],
    [modelSource]
  );

  const movePulse = (
    mesh: THREE.Mesh | null,
    curve: THREE.CatmullRomCurve3,
    u: number,
    visible: boolean
  ) => {
    if (!mesh) return;
    mesh.visible = visible;
    if (!visible) return;
    const clamped = Math.max(0, Math.min(1, u));
    curve.getPointAt(clamped, mesh.position);
    const pulseScale = 0.9 + 0.38 * Math.sin(clamped * Math.PI);
    mesh.scale.setScalar(pulseScale);
  };

  useFrame(() => {
    const t = simTimeRef.current;

    const showEctopic = pathology === 'afib' || pathology === 'vt_vf';
    const spots = pathology === 'afib' ? afibSpots : vfSpots;
    ectopicRefs.current.forEach((m, idx) => {
      if (!m) return;
      m.visible = showEctopic;
      if (!showEctopic) return;
      const base = spots[idx % spots.length];
      const freq = pathology === 'vt_vf' ? 14 + idx * 3.1 : 11 + idx * 2.4;
      const wave = 0.5 + 0.5 * Math.sin(t * freq + idx * 1.9);
      m.position.set(
        base.x + 0.08 * Math.sin(t * 7 + idx),
        base.y + 0.08 * Math.cos(t * 6.3 + idx),
        base.z + 0.06 * Math.sin(t * 8.1 - idx)
      );
      m.scale.setScalar(0.5 + 0.85 * wave);
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.9 + 2.3 * wave;
    });

    if (pathology === 'avb3') {
      const aCycle = getCardiacCyclePhase(t, 82);
      const vCycle = getCardiacCyclePhase(t, 36);

      const saFire = aCycle.stage === 'sa_atria';
      if (saNodeRef.current) saNodeRef.current.scale.setScalar(saFire ? 1.5 : 1.0);
      movePulse(pulseInternodal1.current, paths.internodalAnt, aCycle.stageProgress, saFire);
      movePulse(pulseInternodal2.current, paths.internodalMid, aCycle.stageProgress, saFire);
      movePulse(pulseBachmann.current, paths.bachmann, aCycle.stageProgress, saFire);

      if (avBlockRingRef.current) {
        avBlockRingRef.current.visible = true;
        avBlockRingRef.current.scale.setScalar(1 + 0.18 * Math.sin(t * 7));
      }

      const vFire = vCycle.stage === 'his_purkinje';
      movePulse(pulseHis.current, paths.hisBundle, 1, false);
      const uBundle = vFire ? Math.min(1, vCycle.stageProgress * 1.6) : 0;
      const uPurk = vFire && vCycle.stageProgress > 0.45 ? (vCycle.stageProgress - 0.45) / 0.55 : 0;
      movePulse(pulseRBB.current, paths.rbb, uBundle, vFire);
      movePulse(pulseLAF.current, paths.laf, uBundle, vFire);
      movePulse(pulseLPF.current, paths.lpf, uBundle, vFire);
      movePulse(pulsePurkinjeR.current, paths.purkinjeR, uPurk, vFire && uPurk > 0);
      movePulse(pulsePurkinjeL.current, paths.purkinjeL, uPurk, vFire && uPurk > 0);
      return;
    }

    if (avBlockRingRef.current) avBlockRingRef.current.visible = false;

    if (pathology === 'vt_vf') {
      [
        pulseInternodal1,
        pulseInternodal2,
        pulseBachmann,
        pulseHis,
        pulseRBB,
        pulseLAF,
        pulseLPF,
        pulsePurkinjeR,
        pulsePurkinjeL,
      ].forEach((ref) => {
        if (ref.current) ref.current.visible = false;
      });
      return;
    }

    const cycle = getCardiacCyclePhase(t, bpm);
    const isAFib = pathology === 'afib';

    const saActive = !isAFib && cycle.stage === 'sa_atria';
    if (saNodeRef.current) saNodeRef.current.scale.setScalar(saActive ? 1.55 : 1.0);
    movePulse(pulseInternodal1.current, paths.internodalAnt, cycle.stageProgress, saActive);
    movePulse(pulseInternodal2.current, paths.internodalMid, cycle.stageProgress, saActive);
    movePulse(pulseBachmann.current, paths.bachmann, cycle.stageProgress, saActive);

    const avActive = cycle.stage === 'av_delay';
    if (avNodeRef.current) avNodeRef.current.scale.setScalar(avActive ? 1.55 : 1.0);

    const qrsActive = cycle.stage === 'his_purkinje';
    const p = cycle.stageProgress;
    const hisU = p < 0.25 ? p / 0.25 : 1;
    const branchU = p >= 0.2 && p < 0.7 ? (p - 0.2) / 0.5 : p >= 0.7 ? 1 : 0;
    const purkU = p >= 0.6 ? (p - 0.6) / 0.4 : 0;

    movePulse(pulseHis.current, paths.hisBundle, hisU, qrsActive && p < 0.35);
    movePulse(pulseRBB.current, paths.rbb, branchU, qrsActive && p >= 0.18 && p < 0.78);
    movePulse(pulseLAF.current, paths.laf, branchU, qrsActive && p >= 0.18 && p < 0.78);
    movePulse(pulseLPF.current, paths.lpf, branchU, qrsActive && p >= 0.18 && p < 0.78);
    movePulse(pulsePurkinjeR.current, paths.purkinjeR, purkU, qrsActive && p >= 0.55);
    movePulse(pulsePurkinjeL.current, paths.purkinjeL, purkU, qrsActive && p >= 0.55);
  });

  const tractColor = '#facc15';
  const pulseColor = '#fef08a';

  return (
    <group position={modelSource === 'glb' ? [0, 0, 0] : [0, -0.05, 0]}>
      {/* Conduction Tracts (Always unclipped so Haz de His & Purkinje shine through dissection!) */}
      <mesh geometry={geometries.internodalAnt} renderOrder={4}>
        <meshStandardMaterial color={tractColor} emissive="#eab308" emissiveIntensity={0.85} />
      </mesh>
      <mesh geometry={geometries.internodalMid} renderOrder={4}>
        <meshStandardMaterial color={tractColor} emissive="#eab308" emissiveIntensity={0.75} />
      </mesh>
      <mesh geometry={geometries.bachmann} renderOrder={4}>
        <meshStandardMaterial color={tractColor} emissive="#eab308" emissiveIntensity={0.75} />
      </mesh>
      <mesh geometry={geometries.hisBundle} renderOrder={4}>
        <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.1} />
      </mesh>
      <mesh geometry={geometries.rbb} renderOrder={4}>
        <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.95} />
      </mesh>
      <mesh geometry={geometries.laf} renderOrder={4}>
        <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.95} />
      </mesh>
      <mesh geometry={geometries.lpf} renderOrder={4}>
        <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.85} />
      </mesh>
      <mesh geometry={geometries.purkinjeR} renderOrder={4}>
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.9} />
      </mesh>
      <mesh geometry={geometries.purkinjeL} renderOrder={4}>
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.9} />
      </mesh>

      {/* SA Node */}
      <mesh ref={saNodeRef} position={paths.saPos} renderOrder={5}>
        <sphereGeometry args={[0.1, 20, 20]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.8} />
        {showLabels && (
          <Html distanceFactor={7.2} position={[-0.36, 0.22, 0]} center>
            <div className="pointer-events-none whitespace-nowrap rounded-md bg-slate-950/90 border border-sky-500/60 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 shadow">
              Nodo SA
            </div>
          </Html>
        )}
      </mesh>

      {/* AV Node */}
      <mesh ref={avNodeRef} position={paths.avPos} renderOrder={5}>
        <sphereGeometry args={[0.095, 20, 20]} />
        <meshStandardMaterial
          color={pathology === 'avb3' ? '#ef4444' : '#f59e0b'}
          emissive={pathology === 'avb3' ? '#dc2626' : '#f59e0b'}
          emissiveIntensity={1.8}
        />
        {showLabels && (
          <Html distanceFactor={7.2} position={[-0.36, 0.02, 0.14]} center>
            <div className="pointer-events-none whitespace-nowrap rounded-md bg-slate-950/90 border border-amber-500/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shadow">
              {pathology === 'avb3' ? 'BLOQUEO AV 3.º' : 'Nodo AV'}
            </div>
          </Html>
        )}
      </mesh>

      {/* Red Block Ring for Complete AV Block */}
      <mesh ref={avBlockRingRef} position={paths.avPos} visible={false} renderOrder={5}>
        <torusGeometry args={[0.17, 0.032, 12, 24]} />
        <meshStandardMaterial color="#ef4444" emissive="#ff1e42" emissiveIntensity={2.4} />
      </mesh>

      {showLabels && (
        <>
          <Html distanceFactor={7.2} position={paths.hisLabelPos} center>
            <div className="pointer-events-none whitespace-nowrap rounded-md bg-slate-950/85 border border-yellow-500/50 px-1.5 py-0.5 text-[9.5px] font-bold text-yellow-200">
              Haz de His
            </div>
          </Html>
          <Html distanceFactor={7.2} position={paths.purkinjeLabelPos} center>
            <div className="pointer-events-none whitespace-nowrap rounded-md bg-slate-950/85 border border-yellow-500/50 px-1.5 py-0.5 text-[9.5px] font-bold text-yellow-200">
              Red de Purkinje
            </div>
          </Html>
        </>
      )}

      {/* Animated Luminous Pulses */}
      {[
        pulseInternodal1,
        pulseInternodal2,
        pulseBachmann,
        pulseHis,
        pulseRBB,
        pulseLAF,
        pulseLPF,
        pulsePurkinjeR,
        pulsePurkinjeL,
      ].map((ref, i) => (
        <mesh key={i} ref={ref} visible={false} renderOrder={6}>
          <sphereGeometry args={[0.078, 14, 14]} />
          <meshStandardMaterial color="#ffffff" emissive={pulseColor} emissiveIntensity={3.4} />
        </mesh>
      ))}

      {/* Chaotic Ectopic Focus Pulses */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={`ect-${i}`}
          ref={(el) => {
            ectopicRefs.current[i] = el;
          }}
          visible={false}
          renderOrder={6}
        >
          <sphereGeometry args={[0.08, 14, 14]} />
          <meshStandardMaterial
            color={pathology === 'vt_vf' ? '#fb7185' : '#fde047'}
            emissive={pathology === 'vt_vf' ? '#f43f5e' : '#f59e0b'}
            emissiveIntensity={2.6}
          />
        </mesh>
      ))}
    </group>
  );
};
