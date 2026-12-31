import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  HeartModelSource,
  NIH_GLB_CENTER,
  NIH_GLB_MODEL_URL,
  NIH_GLB_SCALE,
  Pathology3DId,
  VALVES_INFO,
  ValveId,
  ViewPreset3D,
} from './types3d';
import { getCardiacCyclePhase } from '../../engine/ecgEngine';

export interface HeartMeshProps {
  simTimeRef: React.MutableRefObject<number>;
  bpm: number;
  pathology: Pathology3DId;
  viewPreset: ViewPreset3D;
  clipPlane: THREE.Plane;
  clippingActive: boolean;
  modelSource?: HeartModelSource;
  selectedValve?: ValveId | null;
  onSelectValve?: (id: ValveId) => void;
  externalModelUrl?: string;
}

const VALVE_MESH_TO_ID: Record<string, ValveId> = {
  VH_M_tricuspid_valve: 'tricuspid',
  VH_M_pulmonary_valve: 'pulmonary',
  VH_M_mitral_valve: 'mitral',
  VH_M_aortic_valve: 'aortic',
};

/**
 * Error boundary so if a .glb ever fails to load, the 3D lab seamlessly falls back
 * to the procedural anatomical heart without crashing the WebGL scene.
 */
class GLBErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Loads the real Creative Commons (CC BY 4.0) NIH Human Reference Atlas / Visible Human Project
 * anatomical heart (.glb) with separate sub-meshes for all 4 chambers, interventricular septum,
 * 5 papillary muscles, and 4 internal valves — fully preserving real-time ClippingPlanes,
 * X-Ray translucency, interactive valve clicks, and synchronized pathology mechanics.
 */
const NIHGLBHeart: React.FC<HeartMeshProps> = ({
  simTimeRef,
  bpm,
  pathology,
  viewPreset,
  clipPlane,
  clippingActive,
  selectedValve,
  onSelectValve,
  externalModelUrl = NIH_GLB_MODEL_URL,
}) => {
  const { scene } = useGLTF(externalModelUrl);
  const rootGroupRef = useRef<THREE.Group>(null);
  const ischemicPatchRef = useRef<THREE.Mesh>(null);

  // Clone the loaded scene once so each mount gets independent materials & transforms
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  // References to anatomical sub-meshes inside the NIH GLB for independent animation & styling
  const meshMapRef = useRef<{
    atria: THREE.Mesh[];
    ventricles: THREE.Mesh[];
    lvMesh: THREE.Mesh | null;
    valves: Partial<Record<ValveId, THREE.Mesh>>;
    allMyocardium: THREE.Mesh[];
  }>({
    atria: [],
    ventricles: [],
    lvMesh: null,
    valves: {},
    allMyocardium: [],
  });

  // Assign distinct anatomical materials and preserve ClippingPlanes + DoubleSide
  useEffect(() => {
    const atria: THREE.Mesh[] = [];
    const ventricles: THREE.Mesh[] = [];
    let lvMesh: THREE.Mesh | null = null;
    const valves: Partial<Record<ValveId, THREE.Mesh>> = {};
    const allMyocardium: THREE.Mesh[] = [];

    const isXray = viewPreset === 'xray';
    const planes = clippingActive ? [clipPlane] : [];

    clonedScene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const name = obj.name || '';
      const valveId = VALVE_MESH_TO_ID[name];

      if (valveId) {
        valves[valveId] = obj;
        const vInfo = VALVES_INFO.find((v) => v.id === valveId)!;
        const isSel = selectedValve === valveId;
        const isStenotic = valveId === 'aortic' && pathology === 'aortic_stenosis';

        obj.material = new THREE.MeshStandardMaterial({
          color: isStenotic ? '#cbd5e1' : isSel ? vInfo.color : '#f5d0d8',
          emissive: isSel ? vInfo.color : isStenotic ? '#f59e0b' : vInfo.color,
          emissiveIntensity: isSel ? 1.35 : isStenotic ? 0.85 : 0.32,
          roughness: isStenotic ? 0.85 : 0.32,
          metalness: 0.08,
          side: THREE.DoubleSide,
          // Keep valves clearly visible inside the dissected cavities!
          clippingPlanes: [],
        });
        obj.renderOrder = 3;
        return;
      }

      // Chamber / Septum / Papillary muscles
      allMyocardium.push(obj);
      let baseColor = '#b02d44';
      let emissiveColor = '#28070f';

      if (name.includes('right_cardiac_atrium')) {
        atria.push(obj);
        baseColor = isXray ? '#38bdf8' : '#8f2942';
        emissiveColor = isXray ? '#0284c7' : '#22060e';
      } else if (name.includes('left_cardiac_atrium')) {
        atria.push(obj);
        baseColor = isXray ? '#60a5fa' : '#ad2f49';
        emissiveColor = isXray ? '#2563eb' : '#2c0812';
      } else if (name.includes('right_ventricle')) {
        ventricles.push(obj);
        baseColor = isXray ? '#38bdf8' : '#a12a40';
        emissiveColor = isXray ? '#0284c7' : '#24070e';
      } else if (name.includes('left_ventricle')) {
        ventricles.push(obj);
        lvMesh = obj;
        baseColor = isXray
          ? '#fb7185'
          : pathology === 'aortic_stenosis'
            ? '#9d1734'
            : '#c22f47';
        emissiveColor = isXray ? '#e11d48' : '#330812';
      } else if (name.includes('interventricular_septum')) {
        ventricles.push(obj);
        baseColor = isXray ? '#f472b6' : '#962238';
        emissiveColor = isXray ? '#be185d' : '#24070f';
      } else if (name.includes('papillary_muscle')) {
        ventricles.push(obj);
        baseColor = isXray ? '#fca5a5' : '#c9455c';
        emissiveColor = isXray ? '#dc2626' : '#2b0910';
      }

      obj.material = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: emissiveColor,
        emissiveIntensity: isXray ? 0.28 : 0.14,
        roughness: isXray ? 0.2 : 0.42,
        metalness: isXray ? 0.12 : 0.05,
        side: THREE.DoubleSide,
        transparent: isXray,
        opacity: isXray ? 0.22 : 1.0,
        depthWrite: !isXray,
        clippingPlanes: planes,
        clipShadows: true,
      });
    });

    meshMapRef.current = { atria, ventricles, lvMesh, valves, allMyocardium };
  }, [clonedScene, clipPlane, clippingActive, viewPreset, pathology, selectedValve]);

  // Real-time physiological & pathological cardiac wall contraction synced with ECG
  useFrame(() => {
    const t = simTimeRef.current;
    const { atria, ventricles, lvMesh, valves } = meshMapRef.current;

    // Reset base scales gently each frame
    let atrialFactor = 1;
    let ventFactor = 1;
    let systole = 0;

    if (pathology === 'vt_vf') {
      // Chaotic ventricular fibrillation quiver with zero effective contraction
      ventFactor = 1 + 0.018 * Math.sin(t * 34) + 0.012 * Math.cos(t * 47);
      atrialFactor = 1;
      systole = 0.15;
    } else if (pathology === 'avb3') {
      // Complete AV dissociation: atria at 82 bpm, ventricular escape at 36 bpm
      const aCycle = getCardiacCyclePhase(t, 82);
      const vCycle = getCardiacCyclePhase(t, 36);
      atrialFactor = 1 - 0.05 * aCycle.atrialContraction;
      ventFactor = 1 - 0.065 * vCycle.ventricularContraction;
      systole = vCycle.ventricularContraction;
    } else {
      const cycle = getCardiacCyclePhase(t, bpm);
      systole = cycle.ventricularContraction;
      if (pathology === 'afib') {
        atrialFactor = 1 + 0.014 * Math.sin(t * 36) * Math.cos(t * 21);
      } else {
        atrialFactor = 1 - 0.048 * cycle.atrialContraction;
      }
      const strength = pathology === 'ischemia' ? 0.042 : pathology === 'aortic_stenosis' ? 0.055 : 0.068;
      ventFactor = 1 - strength * cycle.ventricularContraction;
    }

    // Subtle global heart beat around origin + per-chamber differential pulse
    if (rootGroupRef.current) {
      const s = NIH_GLB_SCALE * ventFactor;
      rootGroupRef.current.scale.set(s, s, s);
    }

    // Relative atrial motion on top of root beat
    const relAtria = atrialFactor / Math.max(0.85, ventFactor);
    atria.forEach((m) => {
      m.scale.setScalar(relAtria);
    });

    // Hypertrophic LV thickening in aortic stenosis
    ventricles.forEach((m) => {
      if (m === lvMesh && pathology === 'aortic_stenosis') {
        m.scale.set(1.06, 1.04, 1.06);
      } else {
        m.scale.setScalar(1);
      }
    });

    // Subtle real NIH valve mesh motion synchronized with systole/diastole
    (Object.entries(valves) as [ValveId, THREE.Mesh | undefined][]).forEach(([vid, mesh]) => {
      if (!mesh) return;
      const isAV = vid === 'tricuspid' || vid === 'mitral';
      const isStenotic = vid === 'aortic' && pathology === 'aortic_stenosis';
      const pulse = isAV
        ? 1 + 0.04 * (1 - systole)
        : 1 + (isStenotic ? 0.015 : 0.06) * systole;
      mesh.scale.setScalar(pulse);
    });

    // Ischemic hypokinetic zone pulsing highlight in STEMI
    if (ischemicPatchRef.current && pathology === 'ischemia') {
      const mat = ischemicPatchRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 5.4);
      const bulge = 1 + 0.05 * systole;
      ischemicPatchRef.current.scale.setScalar(bulge);
    }
  });

  const handlePointerClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object?.name || '';
    const valveId = VALVE_MESH_TO_ID[name];
    if (valveId && onSelectValve) {
      e.stopPropagation();
      onSelectValve(valveId);
    }
  };

  return (
    <group>
      {/* Centered & normalized NIH Visible Human GLB heart */}
      <group ref={rootGroupRef} scale={[NIH_GLB_SCALE, NIH_GLB_SCALE, NIH_GLB_SCALE]}>
        <primitive
          object={clonedScene}
          position={[-NIH_GLB_CENTER[0], -NIH_GLB_CENTER[1], -NIH_GLB_CENTER[2]]}
          onClick={handlePointerClick}
        />
      </group>

      {/* Anterior-Apical LV Ischemic Territory Overlay (STEMI Pathology) */}
      {pathology === 'ischemia' && (
        <mesh ref={ischemicPatchRef} position={[0.92, -0.58, 0.62]} rotation={[0.2, 0.45, 0.15]}>
          <sphereGeometry args={[0.42, 24, 24]} />
          <meshStandardMaterial
            color="#3b1d5a"
            emissive="#8b5cf6"
            emissiveIntensity={0.65}
            transparent
            opacity={0.72}
            clippingPlanes={clippingActive ? [clipPlane] : []}
            roughness={0.55}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Built-in procedural anatomical heart fallback (zero external dependencies)
 * used either as fallback or when the user toggles to schematic mode.
 */
const ProceduralHeartMesh: React.FC<HeartMeshProps> = ({
  simTimeRef,
  bpm,
  pathology,
  viewPreset,
  clipPlane,
  clippingActive,
}) => {
  const atriaGroupRef = useRef<THREE.Group>(null);
  const ventriclesGroupRef = useRef<THREE.Group>(null);
  const lvWallRef = useRef<THREE.Mesh>(null);
  const ischemicPatchRef = useRef<THREE.Mesh>(null);

  const isXray = viewPreset === 'xray';
  const clipPlanes = useMemo(
    () => (clippingActive ? [clipPlane] : []),
    [clippingActive, clipPlane]
  );

  const { aortaGeo, pulmMainGeo, pulmLeftGeo, pulmRightGeo, ladGeo } = useMemo(() => {
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.55, 0.05),
      new THREE.Vector3(0.18, 1.12, 0.08),
      new THREE.Vector3(0.05, 1.52, -0.05),
      new THREE.Vector3(-0.24, 1.5, -0.25),
      new THREE.Vector3(-0.32, 1.05, -0.45),
      new THREE.Vector3(-0.28, -0.35, -0.52),
    ]);
    const pulmMain = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.52, 0.42),
      new THREE.Vector3(-0.08, 0.96, 0.36),
      new THREE.Vector3(0.16, 1.18, 0.14),
    ]);
    const pulmLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 1.14, 0.16),
      new THREE.Vector3(0.68, 1.18, -0.06),
      new THREE.Vector3(0.95, 1.1, -0.22),
    ]);
    const pulmRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 1.12, 0.18),
      new THREE.Vector3(-0.55, 1.14, -0.18),
      new THREE.Vector3(-0.92, 1.06, -0.32),
    ]);
    const ladCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 0.56, 0.48),
      new THREE.Vector3(0.14, 0.18, 0.72),
      new THREE.Vector3(0.24, -0.36, 0.73),
      new THREE.Vector3(0.32, -0.95, 0.52),
      new THREE.Vector3(0.35, -1.26, 0.22),
    ]);

    return {
      aortaGeo: new THREE.TubeGeometry(aortaCurve, 44, 0.21, 18, false),
      pulmMainGeo: new THREE.TubeGeometry(pulmMain, 24, 0.18, 16, false),
      pulmLeftGeo: new THREE.TubeGeometry(pulmLeft, 18, 0.13, 14, false),
      pulmRightGeo: new THREE.TubeGeometry(pulmRight, 18, 0.13, 14, false),
      ladGeo: new THREE.TubeGeometry(ladCurve, 28, 0.032, 10, false),
    };
  }, []);

  useFrame(() => {
    const t = simTimeRef.current;

    if (pathology === 'vt_vf') {
      if (ventriclesGroupRef.current) {
        ventriclesGroupRef.current.scale.set(
          1 + 0.025 * Math.sin(t * 34),
          1 + 0.02 * Math.cos(t * 39),
          1 + 0.025 * Math.sin(t * 41 + 1.1)
        );
      }
      return;
    }

    if (pathology === 'avb3') {
      const aCycle = getCardiacCyclePhase(t, 82);
      const vCycle = getCardiacCyclePhase(t, 36);
      if (atriaGroupRef.current) {
        const s = 1 - 0.08 * aCycle.atrialContraction;
        atriaGroupRef.current.scale.set(s, 1 - 0.05 * aCycle.atrialContraction, s);
      }
      if (ventriclesGroupRef.current) {
        const s = 1 - 0.095 * vCycle.ventricularContraction;
        ventriclesGroupRef.current.scale.set(s, 1 - 0.065 * vCycle.ventricularContraction, s);
      }
      return;
    }

    const cycle = getCardiacCyclePhase(t, bpm);
    if (atriaGroupRef.current) {
      if (pathology === 'afib') {
        const f = 1 + 0.018 * Math.sin(t * 38) * Math.cos(t * 23);
        atriaGroupRef.current.scale.set(f, 1 + 0.012 * Math.cos(t * 31), f);
      } else {
        const s = 1 - 0.075 * cycle.atrialContraction;
        atriaGroupRef.current.scale.set(s, 1 - 0.05 * cycle.atrialContraction, s);
      }
    }

    if (ventriclesGroupRef.current) {
      const strength =
        pathology === 'ischemia' ? 0.075 : pathology === 'aortic_stenosis' ? 0.09 : 0.105;
      const s = 1 - strength * cycle.ventricularContraction;
      ventriclesGroupRef.current.scale.set(s, 1 - strength * 0.7 * cycle.ventricularContraction, s);
    }

    if (ischemicPatchRef.current && pathology === 'ischemia') {
      const mat = ischemicPatchRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 5.2);
      const bulge = 1 + 0.04 * cycle.ventricularContraction;
      ischemicPatchRef.current.scale.set(bulge, bulge, bulge);
    }

    if (lvWallRef.current) {
      lvWallRef.current.scale.x = THREE.MathUtils.lerp(
        lvWallRef.current.scale.x,
        pathology === 'aortic_stenosis' ? 1.16 : 1.0,
        0.1
      );
    }
  });

  const myocardiumMatProps = {
    clippingPlanes: clipPlanes,
    clipShadows: true,
    side: THREE.DoubleSide,
    transparent: isXray,
    opacity: isXray ? 0.22 : 1.0,
    depthWrite: !isXray,
    roughness: isXray ? 0.2 : 0.48,
    metalness: isXray ? 0.15 : 0.06,
  };

  return (
    <group position={[0, -0.05, 0]}>
      <group ref={atriaGroupRef}>
        <mesh position={[-0.64, 0.52, 0.08]} scale={[0.92, 0.96, 0.85]}>
          <sphereGeometry args={[0.62, 32, 32]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#38bdf8' : '#9f2c42'} />
        </mesh>
        <mesh position={[0.56, 0.58, -0.18]} scale={[0.95, 0.86, 0.84]}>
          <sphereGeometry args={[0.58, 32, 32]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#60a5fa' : '#b83249'} />
        </mesh>
        <mesh position={[-0.04, 0.54, -0.05]} rotation={[0, 0.2, 0.05]}>
          <boxGeometry args={[0.14, 0.72, 0.78]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#38bdf8' : '#882035'} />
        </mesh>
        <mesh position={[-0.68, 1.32, -0.05]} rotation={[0.05, 0, 0.1]}>
          <cylinderGeometry args={[0.19, 0.21, 0.92, 20]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#3b82f6' : '#355c96'} />
        </mesh>
        <mesh position={[-0.66, -0.35, -0.38]} rotation={[0.25, 0, -0.08]}>
          <cylinderGeometry args={[0.2, 0.2, 0.75, 20]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#3b82f6' : '#355c96'} />
        </mesh>
      </group>

      <group ref={ventriclesGroupRef}>
        <mesh position={[-0.34, -0.48, 0.18]} rotation={[0.1, 0.12, -0.22]} scale={[0.85, 1.18, 0.82]}>
          <sphereGeometry args={[0.78, 36, 36]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#38bdf8' : '#a8293e'} />
        </mesh>
        <mesh
          ref={lvWallRef}
          position={[0.36, -0.56, -0.02]}
          rotation={[0.08, -0.1, 0.24]}
          scale={[1.0, 1.32, 0.92]}
        >
          <sphereGeometry args={[0.82, 40, 40]} />
          <meshStandardMaterial
            {...myocardiumMatProps}
            color={isXray ? '#f43f5e' : pathology === 'aortic_stenosis' ? '#b51d37' : '#bf2e45'}
          />
        </mesh>
        <mesh position={[0.01, -0.54, 0.06]} rotation={[0.06, 0.1, 0.16]}>
          <boxGeometry args={[pathology === 'aortic_stenosis' ? 0.26 : 0.18, 1.48, 0.98]} />
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#fb7185' : '#962238'} />
        </mesh>
        <mesh geometry={ladGeo}>
          <meshStandardMaterial
            color={pathology === 'ischemia' ? '#475569' : '#e11d48'}
            clippingPlanes={clipPlanes}
          />
        </mesh>
        {pathology === 'ischemia' && (
          <mesh ref={ischemicPatchRef} position={[0.52, -0.78, 0.54]}>
            <sphereGeometry args={[0.42, 24, 24]} />
            <meshStandardMaterial
              color="#3b264f"
              emissive="#7c3aed"
              emissiveIntensity={0.55}
              transparent
              opacity={0.78}
              clippingPlanes={clipPlanes}
            />
          </mesh>
        )}
      </group>

      <group>
        <mesh geometry={aortaGeo}>
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#f87171' : '#c83446'} />
        </mesh>
        <mesh geometry={pulmMainGeo}>
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#60a5fa' : '#4a6fa8'} />
        </mesh>
        <mesh geometry={pulmLeftGeo}>
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#60a5fa' : '#4a6fa8'} />
        </mesh>
        <mesh geometry={pulmRightGeo}>
          <meshStandardMaterial {...myocardiumMatProps} color={isXray ? '#60a5fa' : '#4a6fa8'} />
        </mesh>
      </group>
    </group>
  );
};

export const HeartMesh: React.FC<HeartMeshProps> = (props) => {
  const { modelSource = 'glb' } = props;

  if (modelSource === 'procedural') {
    return <ProceduralHeartMesh {...props} />;
  }

  return (
    <GLBErrorBoundary fallback={<ProceduralHeartMesh {...props} />}>
      <Suspense fallback={<ProceduralHeartMesh {...props} />}>
        <NIHGLBHeart {...props} />
      </Suspense>
    </GLBErrorBoundary>
  );
};

useGLTF.preload(NIH_GLB_MODEL_URL);
