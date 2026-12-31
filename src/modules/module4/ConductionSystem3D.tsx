import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ANCHORS, ELECTRIC, FIBERS, FiberKind } from './atlas/heartAtlas';
import { heartUniforms, makeFiberMaterial } from './atlas/tissue';

const RADIUS: Record<FiberKind, number> = { atrial: 0.011, his: 0.024, bundle: 0.016, purkinje: 0.0065 };

function buildFibers(kind: FiberKind): THREE.BufferGeometry {
  const tubes = FIBERS.filter((f) => f.kind === kind).map((f) => {
    const curve = new THREE.CatmullRomCurve3(f.points, false, 'centripetal');
    const segments = Math.max(6, f.points.length * 2);
    const sides = kind === 'purkinje' ? 5 : 8;
    const g = new THREE.TubeGeometry(curve, segments, RADIUS[kind], sides, false);
    const u = new Float32Array(g.getAttribute('position').count);
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j <= sides; j++) {
        u[i * (sides + 1) + j] = f.t0 + ((f.t1 - f.t0) * i) / segments;
      }
    }
    g.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    return g;
  });
  const merged = mergeGeometries(tubes);
  tubes.forEach((g) => g.dispose());
  return merged;
}

/** Nodo con halo: pequeño, para no tapar la anatomía, pero visible a través de la pared. */
const Node: React.FC<{
  position: THREE.Vector3;
  color: string;
  size: number;
  level: () => number;
}> = ({ position, color, size, level }) => {
  const core = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const k = level();
    core.current?.scale.setScalar(1 + 0.35 * k);
    if (halo.current) {
      halo.current.scale.setScalar(1 + 1.1 * k);
      (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.42 * k;
    }
  });
  return (
    <group position={position}>
      <mesh ref={core} renderOrder={9} scale={1}>
        <sphereGeometry args={[size, 20, 16]} />
        <meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} />
      </mesh>
      <Billboard>
        <mesh ref={halo} renderOrder={8}>
          <circleGeometry args={[size * 1.9, 28]} />
          <meshBasicMaterial color={color} transparent opacity={0.2} depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
};

export const ConductionSystem3D: React.FC<{ blockedAV: boolean; showAtrial: boolean; clipPlane: THREE.Plane | null }> = ({
  blockedAV,
  showAtrial,
  clipPlane,
}) => {
  // El corte retira también la red de Purkinje de la pared eliminada; los haces se conservan enteros.
  const clip = useMemo(() => ({ value: new THREE.Vector4(0, 0, 0, 1) }), []);
  const noClip = useMemo(() => ({ value: new THREE.Vector4(0, 0, 0, 1) }), []);
  useFrame(() => {
    if (clipPlane) clip.value.set(clipPlane.normal.x, clipPlane.normal.y, clipPlane.normal.z, clipPlane.constant);
    else clip.value.set(0, 0, 0, 1);
  });

  const layers = useMemo(
    () =>
      (['atrial', 'his', 'bundle', 'purkinje'] as const).map((kind) => {
        const opts = { atrial: kind === 'atrial', hisBundle: kind === 'his', escape: ANCHORS.escape, clip: kind === 'purkinje' ? clip : noClip };
        return {
          kind,
          geometry: buildFibers(kind),
          solid: makeFiberMaterial({ ...opts, ghost: false }),
          ghost: makeFiberMaterial({ ...opts, ghost: true }),
        };
      }),
    [clip, noClip]
  );

  useEffect(
    () => () =>
      layers.forEach((l) => {
        l.geometry.dispose();
        l.solid.dispose();
        l.ghost.dispose();
      }),
    [layers]
  );

  const saLevel = () => {
    const a = heartUniforms.uA.value;
    return heartUniforms.uAF.value ? 0 : Math.exp(-((a / 0.5) ** 2));
  };
  const avLevel = () => {
    if (heartUniforms.uAF.value) return 0.5 + 0.5 * Math.sin(heartUniforms.uTime.value * 31);
    const arriving = Math.exp(-(((heartUniforms.uA.value - 0.75) / 0.35) ** 2));
    return Math.max(heartUniforms.uAvHold.value * 0.9, arriving);
  };

  return (
    <group>
      {layers.map((l) => (
        <group key={l.kind} visible={showAtrial || l.kind !== 'atrial'}>
          <mesh geometry={l.geometry} material={l.ghost} renderOrder={6} frustumCulled={false} />
          <mesh geometry={l.geometry} material={l.solid} renderOrder={7} frustumCulled={false} />
        </group>
      ))}
      {showAtrial && <Node position={ANCHORS.sa} color={ELECTRIC.sa} size={0.04} level={saLevel} />}
      <Node position={ANCHORS.av} color={blockedAV ? '#ef4444' : ELECTRIC.av} size={0.035} level={avLevel} />
      {blockedAV && (
        <Billboard position={ANCHORS.av}>
          <mesh renderOrder={10}>
            <ringGeometry args={[0.085, 0.1, 40]} />
            <meshBasicMaterial color="#ef4444" depthTest={false} transparent toneMapped={false} />
          </mesh>
          <mesh renderOrder={10} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[0.19, 0.016]} />
            <meshBasicMaterial color="#ef4444" depthTest={false} transparent toneMapped={false} />
          </mesh>
        </Billboard>
      )}
    </group>
  );
};
