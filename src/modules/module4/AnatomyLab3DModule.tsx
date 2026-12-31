import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Play,
  Pause,
  Scissors,
  Eye,
  Layers,
  Sparkles,
  Activity,
  Heart,
  Info,
  Stethoscope,
  SlidersHorizontal,
  Tag,
  RotateCcw,
  Box,
} from 'lucide-react';
import { HeartMesh } from './HeartMesh';
import { ConductionSystem3D } from './ConductionSystem3D';
import { Valves3D } from './Valves3D';
import {
  HeartModelSource,
  PATHOLOGY_3D_CONFIGS,
  VALVES_INFO,
  Pathology3DId,
  ViewPreset3D,
  ValveId,
} from './types3d';
import { ECGCanvas } from '../../components/ecg/ECGCanvas';
import { getCardiacCyclePhase } from '../../engine/ecgEngine';

interface CameraRigProps {
  viewPreset: ViewPreset3D;
  resetCounter: number;
}

const PRESET_CAMERA: Record<
  ViewPreset3D,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0.35, 0.28, 4.7], target: [0, 0, 0] },
  four_chambers: { pos: [0.05, 0.1, 4.45], target: [0, -0.05, 0] },
  valves: { pos: [0.05, 2.85, 2.85], target: [-0.15, 0.25, -0.1] },
  xray: { pos: [0.5, 0.25, 4.65], target: [0, -0.05, 0] },
};

const CameraRig: React.FC<CameraRigProps> = ({ viewPreset, resetCounter }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...PRESET_CAMERA.four_chambers.pos));
  const goalTarget = useRef(new THREE.Vector3(...PRESET_CAMERA.four_chambers.target));

  useEffect(() => {
    const cfg = PRESET_CAMERA[viewPreset];
    goalPos.current.set(...cfg.pos);
    goalTarget.current.set(...cfg.target);
    animatingRef.current = true;
  }, [viewPreset, resetCounter]);

  useFrame(() => {
    if (!animatingRef.current || !controlsRef.current) return;
    camera.position.lerp(goalPos.current, 0.1);
    controlsRef.current.target.lerp(goalTarget.current, 0.1);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.03
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.1}
      maxDistance={8.5}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
};

interface SceneContentProps {
  aligned3DTimeRef: React.MutableRefObject<number>;
  bpm: number;
  pathology: Pathology3DId;
  viewPreset: ViewPreset3D;
  clipPosition: number;
  clippingActive: boolean;
  selectedValve: ValveId | null;
  onSelectValve: (id: ValveId) => void;
  showLabels: boolean;
  modelSource: HeartModelSource;
  resetCounter: number;
}

const SceneContent: React.FC<SceneContentProps> = ({
  aligned3DTimeRef,
  bpm,
  pathology,
  viewPreset,
  clipPosition,
  clippingActive,
  selectedValve,
  onSelectValve,
  showLabels,
  modelSource,
  resetCounter,
}) => {
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.4), []);

  useEffect(() => {
    if (viewPreset === 'valves') {
      clipPlane.normal.set(0, -0.95, -0.31).normalize();
      clipPlane.constant = clipPosition;
    } else {
      clipPlane.normal.set(0, 0, -1);
      clipPlane.constant = clipPosition;
    }
  }, [clipPlane, clipPosition, viewPreset]);

  return (
    <>
      <color attach="background" args={['#050a14']} />
      <ambientLight intensity={0.72} />
      <directionalLight position={[4, 6, 5]} intensity={1.55} color="#fff7ed" />
      <directionalLight position={[-5, 2, -4]} intensity={0.85} color="#93c5fd" />
      <pointLight position={[0, -3, 3]} intensity={0.6} color="#fda4af" />
      <pointLight position={[0, 1.6, 2.8]} intensity={0.45} color="#fef08a" />

      <HeartMesh
        simTimeRef={aligned3DTimeRef}
        bpm={bpm}
        pathology={pathology}
        viewPreset={viewPreset}
        clipPlane={clipPlane}
        clippingActive={clippingActive}
        modelSource={modelSource}
        selectedValve={selectedValve}
        onSelectValve={onSelectValve}
      />

      <ConductionSystem3D
        simTimeRef={aligned3DTimeRef}
        bpm={bpm}
        pathology={pathology}
        showLabels={showLabels}
        modelSource={modelSource}
      />

      <Valves3D
        simTimeRef={aligned3DTimeRef}
        bpm={bpm}
        pathology={pathology}
        selectedValve={selectedValve}
        onSelectValve={onSelectValve}
        showLabels={showLabels}
        modelSource={modelSource}
      />

      {/* Visual indicator ring for active ClippingPlane depth */}
      {clippingActive && viewPreset !== 'xray' && (
        <mesh
          position={viewPreset === 'valves' ? [0, clipPosition, 0] : [0, 0, clipPosition]}
          rotation={viewPreset === 'valves' ? [Math.PI / 2 - 0.3, 0, 0] : [0, 0, 0]}
        >
          <ringGeometry args={[1.55, 1.59, 48]} />
          <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.42} />
        </mesh>
      )}

      <CameraRig viewPreset={viewPreset} resetCounter={resetCounter} />
    </>
  );
};

export const AnatomyLab3DModule: React.FC = () => {
  const [modelSource, setModelSource] = useState<HeartModelSource>('glb');
  const [pathologyId, setPathologyId] = useState<Pathology3DId>('normal');
  const [viewPreset, setViewPreset] = useState<ViewPreset3D>('four_chambers');
  const [clipPosition, setClipPosition] = useState<number>(0.26);
  const [clippingActive, setClippingActive] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(0.75);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [selectedValve, setSelectedValve] = useState<ValveId | null>('aortic');
  const [rightTab, setRightTab] = useState<'pathology' | 'valves'>('pathology');
  const [resetCounter, setResetCounter] = useState(0);

  const rawSimTimeRef = useRef<number>(0.45);
  const aligned3DTimeRef = useRef<number>(0);
  const [ecgTimeSec, setEcgTimeSec] = useState<number>(0.45);

  const activePathology = useMemo(
    () => PATHOLOGY_3D_CONFIGS.find((p) => p.id === pathologyId) ?? PATHOLOGY_3D_CONFIGS[0],
    [pathologyId]
  );

  const activeValveInfo = useMemo(
    () => VALVES_INFO.find((v) => v.id === selectedValve) ?? VALVES_INFO[3],
    [selectedValve]
  );

  const handlePreset = (preset: ViewPreset3D) => {
    setViewPreset(preset);
    if (preset === 'full') {
      setClippingActive(false);
      setClipPosition(1.3);
    } else if (preset === 'four_chambers') {
      setClippingActive(true);
      setClipPosition(modelSource === 'glb' ? 0.26 : 0.16);
    } else if (preset === 'valves') {
      setClippingActive(true);
      setClipPosition(modelSource === 'glb' ? 0.72 : 0.76);
      setRightTab('valves');
    } else if (preset === 'xray') {
      setClippingActive(false);
    }
  };

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();

    const tick = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      if (!isPaused) {
        rawSimTimeRef.current += dtSec * speed;
      }

      const period = 60 / Math.max(30, activePathology.bpm);
      const qrsPhaseOffset = 0.45 - 0.24 * period;
      aligned3DTimeRef.current = rawSimTimeRef.current - qrsPhaseOffset;

      setEcgTimeSec(rawSimTimeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, speed, activePathology.bpm]);

  const currentStage = useMemo(() => {
    if (pathologyId === 'vt_vf') {
      return {
        label: 'Reentrada Caótica Ventricular · Sin gasto cardíaco (FV)',
        color: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      };
    }
    if (pathologyId === 'avb3') {
      return {
        label: 'Disociación AV: Aurículas 82 lpm (P) ≠ Escape Ventricular 36 lpm (QRS ancho)',
        color: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
      };
    }
    const c = getCardiacCyclePhase(aligned3DTimeRef.current, activePathology.bpm);
    switch (c.stage) {
      case 'sa_atria':
        return {
          label:
            pathologyId === 'afib'
              ? 'Actividad Auricular Caótica (Ondas f · Sin P)'
              : 'Onda P · Despolarización Auricular (Nodo SA → Internodales)',
          color: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
        };
      case 'av_delay':
        return {
          label: 'Segmento PR · Retraso Fisiológico en el Nodo AV',
          color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        };
      case 'his_purkinje':
        return {
          label: 'Complejo QRS · Conducción Rápida Haz de His → Ramas → Purkinje',
          color: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/50',
        };
      case 'repolarization':
        return {
          label:
            pathologyId === 'ischemia'
              ? 'Segmento ST↑ + Onda T · Corriente de Lesión Isquémica (SCACEST)'
              : 'Segmento ST y Onda T · Sístole Mecánica y Repolarización Ventricular',
          color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        };
      default:
        return {
          label: 'Diástole · Llenado Ventricular Pasivo (Válvulas AV Abiertas)',
          color: 'bg-slate-800 text-slate-300 border-slate-700',
        };
    }
  }, [ecgTimeSec, pathologyId, activePathology.bpm]);

  const handleSelectValveFrom3D = (id: ValveId) => {
    setSelectedValve(id);
    setRightTab('valves');
  };

  return (
    <div className="space-y-4">
      {/* Top Clinical Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/85 p-4 text-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              Módulo 4 · WebGL 3D Interactivo 360°
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
              NIH Visible Human .GLB (CC BY 4.0)
            </span>
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-white">
            Laboratorio Anatómico 3D y Sistema de Conducción Eléctrica
          </h2>
        </div>

        {/* Playback Speed + Model Toggle + Labels + Camera Reset */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModelSource((m) => (m === 'glb' ? 'procedural' : 'glb'))}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              modelSource === 'glb'
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
            title="Alternar entre el modelo real NIH .glb y el esquema procedural"
          >
            <Box className="h-3.5 w-3.5" />
            {modelSource === 'glb' ? 'Malla Real (.GLB NIH)' : 'Esquema Procedural'}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              isPaused
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
            }`}
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isPaused ? 'Reanudar' : 'Pausar'}
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs">
            <span className="text-slate-400">Velocidad:</span>
            <input
              type="range"
              min={0.25}
              max={2.0}
              step={0.25}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-20 accent-emerald-500"
            />
            <span className="clinical-mono w-10 text-right font-bold text-emerald-400">
              {speed.toFixed(2)}x
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              showLabels
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-slate-700 bg-slate-950 text-slate-400'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            Etiquetas
          </button>

          <button
            type="button"
            onClick={() => setResetCounter((c) => c + 1)}
            title="Centrar cámara"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-8 flex flex-col gap-4">
          <div className="relative rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl">
            {/* Quick View Presets + Clipping Plane Slider */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['full', 'Corazón completo', Heart],
                    ['four_chambers', 'Corte frontal 4 cámaras', Scissors],
                    ['valves', 'Vista de válvulas', Layers],
                    ['xray', 'Transparente / Rayos X', Eye],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePreset(id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      viewPreset === id
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-sky-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={clippingActive}
                    onChange={(e) => setClippingActive(e.target.checked)}
                    className="accent-sky-500 rounded"
                  />
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Corte
                </label>
                <input
                  type="range"
                  min={-1.1}
                  max={1.35}
                  step={0.02}
                  disabled={!clippingActive}
                  value={clipPosition}
                  onChange={(e) => {
                    setClipPosition(Number(e.target.value));
                    if (viewPreset === 'full' || viewPreset === 'xray') {
                      setViewPreset('four_chambers');
                    }
                  }}
                  className="w-28 accent-sky-400 disabled:opacity-40"
                />
              </div>
            </div>

            {/* Three.js Canvas */}
            <div className="h-[420px] sm:h-[470px] w-full relative">
              <Canvas
                camera={{ position: [0.05, 0.1, 4.45], fov: 42 }}
                gl={{ antialias: true, localClippingEnabled: true }}
                dpr={[1, 2]}
              >
                <SceneContent
                  aligned3DTimeRef={aligned3DTimeRef}
                  bpm={activePathology.bpm}
                  pathology={pathologyId}
                  viewPreset={viewPreset}
                  clipPosition={clipPosition}
                  clippingActive={clippingActive}
                  selectedValve={selectedValve}
                  onSelectValve={handleSelectValveFrom3D}
                  showLabels={showLabels}
                  modelSource={modelSource}
                  resetCounter={resetCounter}
                />
              </Canvas>

              {/* Corner Legend + CC Attribution Overlay */}
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-sm">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                    Nodo SA
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Nodo AV
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
                    His-Purkinje
                  </span>
                  <span className="text-slate-500">· Arrastra 360° · Clic en válvulas</span>
                </div>
                {modelSource === 'glb' && (
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-sm">
                    Modelo 3D: NIH Human Reference Atlas (Visible Human) · CC BY 4.0
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Synchronized Live Mini-ECG Bar */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 shadow-lg space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  ECG Sincronizado en Tiempo Real · {activePathology.shortName}
                </span>
              </div>
              <span className={`rounded-full border px-3 py-0.5 text-[11px] font-bold ${currentStage.color}`}>
                {currentStage.label}
              </span>
            </div>

            <ECGCanvas
              params={activePathology.ecgParams}
              displayMode="monitor"
              speedMmPerSec={25}
              leadLabel={`DII · ${activePathology.bpm} lpm`}
              height={138}
              externalTimeSec={ecgTimeSec}
              compact
            />
          </div>
        </section>

        {/* Right Side Panel */}
        <aside className="xl:col-span-4 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/85 text-slate-100 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/70 p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setRightTab('pathology')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                rightTab === 'pathology'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Patologías 3D ↔ ECG
            </button>
            <button
              type="button"
              onClick={() => setRightTab('valves')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                rightTab === 'valves'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Válvulas (4)
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightTab === 'pathology' ? (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Selecciona Escenario Fisiopatológico (6)
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {PATHOLOGY_3D_CONFIGS.map((p) => {
                      const active = p.id === pathologyId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPathologyId(p.id)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-all flex items-center justify-between gap-2 ${
                            active
                              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 shadow-sm'
                              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/50'
                          }`}
                        >
                          <span className="text-xs font-bold">{p.name}</span>
                          <span className="clinical-mono shrink-0 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                            {p.bpm} lpm
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-3.5">
                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Conducción Eléctrica 3D
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activePathology.conductionBehavior}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Efecto Mecánico y Hemodinámico
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activePathology.mechanicalEffect}
                    </p>
                  </div>

                  <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Correlación en el ECG
                    </div>
                    <p className="text-xs text-sky-100 leading-relaxed">
                      {activePathology.ecgCorrelation}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Haz clic en una válvula en 3D o selecciónala aquí:
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {VALVES_INFO.map((v) => {
                    const active = activeValveInfo.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedValve(v.id)}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-sky-500 bg-sky-500/15 text-white ring-1 ring-sky-500/40'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: v.color }}
                          />
                          <span className="text-xs font-bold truncate">
                            {v.name.replace('Válvula ', '')}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-slate-400 truncate">{v.type}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/85 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-white">{activeValveInfo.name}</h4>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-slate-950"
                      style={{ backgroundColor: activeValveInfo.color }}
                    >
                      {activeValveInfo.type}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-400">Anatomía / Valvas: </span>
                      <span className="text-slate-200">{activeValveInfo.leaflets}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400">Localización: </span>
                      <span className="text-slate-200">{activeValveInfo.location}</span>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                        <Stethoscope className="h-3.5 w-3.5" />
                        Auscultación
                      </div>
                      <p className="text-slate-300">{activeValveInfo.auscultationFocus}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-rose-300">
                          En Sístole Ventricular
                        </div>
                        <div className="mt-0.5 text-slate-200">{activeValveInfo.systoleState}</div>
                      </div>
                      <div className="rounded-lg bg-sky-500/10 border border-sky-500/25 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-sky-300">
                          En Diástole Ventricular
                        </div>
                        <div className="mt-0.5 text-slate-200">{activeValveInfo.diastoleState}</div>
                      </div>
                    </div>
                    <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5">
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-300">
                        <Info className="h-3 w-3" />
                        Perla Clínica de Enfermería
                      </div>
                      <p className="mt-0.5 text-amber-100/90 leading-relaxed">
                        {activeValveInfo.nursingPearl}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
