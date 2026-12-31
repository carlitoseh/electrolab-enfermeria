import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ECGParams, CaliperMeasurement } from '../../types/ecg';
import { sampleECG, sampleCalibrationPulse } from '../../engine/ecgEngine';
import { Ruler, RotateCcw } from 'lucide-react';

export interface ECGHighlightBand {
  startSec: number;
  endSec: number;
  label: string;
  color: string; // rgba or hex
}

export interface ECGCanvasProps {
  params: ECGParams;
  displayMode: 'monitor' | 'paper';
  speedMmPerSec?: 25 | 50;
  gainMmPerMv?: 5 | 10 | 20;
  isPaused?: boolean;
  leadLabel?: string;
  height?: number;
  showCaliper?: boolean;
  highlightBands?: ECGHighlightBand[];
  /** Optional external clock (seconds) for strict sync with 3D heart */
  externalTimeSec?: number;
  /** Optional static window start time for paper mode */
  staticStartSec?: number;
  onCaliperChange?: (m: CaliperMeasurement) => void;
  traceColor?: string;
  compact?: boolean;
}

const DEFAULT_PX_PER_MM = 5; // 1 mm = 5 CSS px => 5 mm big box = 25 px, 25 mm/s = 125 px/s

export const ECGCanvas: React.FC<ECGCanvasProps> = ({
  params,
  displayMode,
  speedMmPerSec = 25,
  gainMmPerMv = 10,
  isPaused = false,
  leadLabel = 'DII',
  height = 240,
  showCaliper = false,
  highlightBands = [],
  externalTimeSec,
  staticStartSec = 0,
  onCaliperChange,
  traceColor,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasWidth, setCanvasWidth] = useState(800);

  // Caliper coordinates in CSS pixels relative to canvas
  const [caliper, setCaliper] = useState({
    x1: 180,
    x2: 280,
    y1: Math.round(height * 0.52),
    y2: Math.round(height * 0.28),
  });
  const dragRef = useRef<'x1' | 'x2' | 'y1' | 'y2' | 'move' | null>(null);
  const dragStartRef = useRef({ mouseX: 0, mouseY: 0, x1: 0, x2: 0, y1: 0, y2: 0 });

  // Live sweep state stored in refs to avoid React re-renders at 60 FPS
  const sweepStateRef = useRef({
    simTime: 0,
    lastFrameMs: 0,
    buffer: new Float32Array(2048),
    bufferValid: new Uint8Array(2048),
    headPx: 0,
    lastParamsKey: '',
    lastWidth: 0,
  });

  const pxPerMm = compact ? 4 : DEFAULT_PX_PER_MM;
  const pxPerSec = speedMmPerSec * pxPerMm;
  const pxPerMv = gainMmPerMv * pxPerMm;

  // Responsive ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        setCanvasWidth(w);
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Compute caliper clinical values
  const getMeasurement = useCallback((): CaliperMeasurement => {
    const dxPx = Math.abs(caliper.x2 - caliper.x1);
    const dyPx = Math.abs(caliper.y2 - caliper.y1);
    const dtSec = dxPx / pxPerSec;
    const dtMs = Math.round(dtSec * 1000);
    const equivalentBpm = dtMs > 40 ? Math.round(60000 / dtMs) : 0;
    const dvMv = Number((dyPx / pxPerMv).toFixed(2));
    const smallBoxesX = Number((dxPx / pxPerMm).toFixed(1));
    const largeBoxesX = Number((smallBoxesX / 5).toFixed(2));
    return { dtMs, equivalentBpm, dvMv, smallBoxesX, largeBoxesX };
  }, [caliper, pxPerSec, pxPerMv, pxPerMm]);

  useEffect(() => {
    if (showCaliper && onCaliperChange) {
      onCaliperChange(getMeasurement());
    }
  }, [showCaliper, getMeasurement, onCaliperChange]);

  const resetCaliper = () => {
    const base = Math.min(canvasWidth * 0.25, 200);
    setCaliper({
      x1: Math.round(base),
      x2: Math.round(base + 0.8 * pxPerSec), // 800 ms = 75 bpm
      y1: Math.round(height * 0.54),
      y2: Math.round(height * 0.54 - pxPerMv), // 1.0 mV
    });
  };

  // Pointer handlers for interactive caliper
  const getRelativePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: Math.max(8, Math.min(canvasWidth - 8, e.clientX - rect.left)),
      y: Math.max(8, Math.min(height - 8, e.clientY - rect.top)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!showCaliper) return;
    const { x, y } = getRelativePointer(e);
    const distX1 = Math.abs(x - caliper.x1);
    const distX2 = Math.abs(x - caliper.x2);
    const distY1 = Math.abs(y - caliper.y1);
    const distY2 = Math.abs(y - caliper.y2);

    const hitRadius = 14;
    if (distX1 <= hitRadius && distX1 <= distX2) {
      dragRef.current = 'x1';
    } else if (distX2 <= hitRadius) {
      dragRef.current = 'x2';
    } else if (distY2 <= hitRadius && x >= Math.min(caliper.x1, caliper.x2) - 12 && x <= Math.max(caliper.x1, caliper.x2) + 12) {
      dragRef.current = 'y2';
    } else if (distY1 <= hitRadius && x >= Math.min(caliper.x1, caliper.x2) - 12 && x <= Math.max(caliper.x1, caliper.x2) + 12) {
      dragRef.current = 'y1';
    } else if (x > Math.min(caliper.x1, caliper.x2) && x < Math.max(caliper.x1, caliper.x2)) {
      dragRef.current = 'move';
    } else {
      return;
    }

    dragStartRef.current = {
      mouseX: x,
      mouseY: y,
      x1: caliper.x1,
      x2: caliper.x2,
      y1: caliper.y1,
      y2: caliper.y2,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!showCaliper || !dragRef.current) return;
    const { x, y } = getRelativePointer(e);
    const start = dragStartRef.current;

    if (dragRef.current === 'x1') {
      setCaliper((c) => ({ ...c, x1: x }));
    } else if (dragRef.current === 'x2') {
      setCaliper((c) => ({ ...c, x2: x }));
    } else if (dragRef.current === 'y1') {
      setCaliper((c) => ({ ...c, y1: y }));
    } else if (dragRef.current === 'y2') {
      setCaliper((c) => ({ ...c, y2: y }));
    } else if (dragRef.current === 'move') {
      const dx = x - start.mouseX;
      const minX = Math.min(start.x1, start.x2);
      const maxX = Math.max(start.x1, start.x2);
      const clampedDx = Math.max(8 - minX, Math.min(canvasWidth - 8 - maxX, dx));
      setCaliper((c) => ({
        ...c,
        x1: start.x1 + clampedDx,
        x2: start.x2 + clampedDx,
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  // Main Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(height * dpr);

    const state = sweepStateRef.current;
    const paramsKey = JSON.stringify(params) + `|${speedMmPerSec}|${displayMode}`;
    if (state.lastParamsKey !== paramsKey || state.lastWidth !== canvasWidth) {
      state.buffer = new Float32Array(canvasWidth);
      state.bufferValid = new Uint8Array(canvasWidth);
      state.headPx = 0;
      state.lastParamsKey = paramsKey;
      state.lastWidth = canvasWidth;
      if (externalTimeSec === undefined) {
        // Pre-fill 65% of monitor sweep so the student immediately sees a waveform instead of waiting
        const prefillPx = Math.floor(canvasWidth * 0.65);
        for (let x = 0; x < prefillPx; x++) {
          const t = x / pxPerSec;
          state.buffer[x] = sampleECG(t, params);
          state.bufferValid[x] = 1;
        }
        state.headPx = prefillPx;
        state.simTime = prefillPx / pxPerSec;
      }
    }

    let animId = 0;
    const baselineY = height * 0.56;

    const drawGrid = () => {
      if (displayMode === 'paper') {
        // Authentic warm clinical ECG graph paper
        ctx.fillStyle = '#fff5f5';
        ctx.fillRect(0, 0, canvasWidth, height);

        // 1 mm minor grid (soft rose-red)
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(225, 92, 108, 0.23)';
        ctx.lineWidth = 0.75;
        for (let x = 0; x <= canvasWidth; x += pxPerMm) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
        for (let y = 0; y <= height; y += pxPerMm) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(canvasWidth, y + 0.5);
        }
        ctx.stroke();

        // 5 mm major grid (bold clinical red/pink)
        const bigBox = pxPerMm * 5;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(210, 56, 76, 0.52)';
        ctx.lineWidth = 1.1;
        for (let x = 0; x <= canvasWidth; x += bigBox) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
        for (let y = 0; y <= height; y += bigBox) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(canvasWidth, y + 0.5);
        }
        ctx.stroke();
      } else {
        // Clinical ICU dark oscilloscope monitor
        ctx.fillStyle = '#060c14';
        ctx.fillRect(0, 0, canvasWidth, height);

        const bigBox = pxPerMm * 5;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.09)';
        ctx.lineWidth = 0.8;
        for (let x = 0; x <= canvasWidth; x += bigBox) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
        for (let y = 0; y <= height; y += bigBox) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(canvasWidth, y + 0.5);
        }
        ctx.stroke();

        // Subtle baseline guide
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.setLineDash([4, 6]);
        ctx.moveTo(0, baselineY);
        ctx.lineTo(canvasWidth, baselineY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    const drawHighlights = (tOriginSec: number, calibOffsetPx: number) => {
      if (!highlightBands.length) return;
      for (const band of highlightBands) {
        const xStart = calibOffsetPx + (band.startSec - tOriginSec) * pxPerSec;
        const xEnd = calibOffsetPx + (band.endSec - tOriginSec) * pxPerSec;
        if (xEnd < 0 || xStart > canvasWidth) continue;
        ctx.save();
        ctx.fillStyle = band.color;
        ctx.fillRect(xStart, 8, Math.max(4, xEnd - xStart), height - 16);
        ctx.fillStyle = displayMode === 'paper' ? '#1e293b' : '#f8fafc';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.fillText(band.label, Math.max(6, xStart + 4), 22);
        ctx.restore();
      }
    };

    const drawCaliperOverlay = () => {
      if (!showCaliper) return;
      const { x1, x2, y1, y2 } = caliper;
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2);
      const isPaper = displayMode === 'paper';
      const accent = isPaper ? '#0f766e' : '#38bdf8';
      const fillBg = isPaper ? 'rgba(13, 148, 136, 0.10)' : 'rgba(56, 189, 248, 0.12)';

      ctx.save();
      // Shaded measurement zone
      ctx.fillStyle = fillBg;
      ctx.fillRect(left, 0, right - left, height);

      // Vertical caliper arms
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, height);
      ctx.moveTo(x2, 0);
      ctx.lineTo(x2, height);
      ctx.stroke();

      // Horizontal voltage caliper lines
      ctx.strokeStyle = isPaper ? '#7c3aed' : '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(left, y1);
      ctx.lineTo(right, y1);
      ctx.moveTo(left, y2);
      ctx.lineTo(right, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Drag handles on vertical legs
      const drawHandle = (hx: number, hy: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(hx, hy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };

      drawHandle(x1, height - 18, accent);
      drawHandle(x2, height - 18, accent);
      const midX = (left + right) / 2;
      drawHandle(midX, y1, isPaper ? '#7c3aed' : '#f59e0b');
      drawHandle(midX, y2, isPaper ? '#7c3aed' : '#f59e0b');

      // Floating measurement pill inside canvas
      const m = getMeasurement();
      const label = `Δt: ${m.dtMs} ms (${m.smallBoxesX} mm) · ${m.equivalentBpm > 0 ? `${m.equivalentBpm} lpm` : '--'} · ΔV: ${m.dvMv.toFixed(2)} mV`;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      const tw = ctx.measureText(label).width;
      const pillW = tw + 16;
      const pillX = Math.max(8, Math.min(canvasWidth - pillW - 8, midX - pillW / 2));
      const pillY = 10;

      ctx.fillStyle = isPaper ? 'rgba(15, 23, 42, 0.90)' : 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 24, 6);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, pillX + 8, pillY + 16);
      ctx.restore();
    };

    const drawHudBadge = () => {
      ctx.save();
      const text = `${leadLabel}  ·  ${speedMmPerSec} mm/s  ·  ${gainMmPerMv} mm/mV`;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = displayMode === 'paper' ? 'rgba(30, 41, 59, 0.85)' : 'rgba(52, 211, 153, 0.9)';
      ctx.fillText(text, 10, height - 10);
      ctx.restore();
    };

    const renderFrame = (nowMs: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      drawGrid();

      if (displayMode === 'paper') {
        // Static clinical ECG paper strip with 1 mV / 200 ms calibration pulse
        const calibSec = 0.4;
        const calibPx = calibSec * pxPerSec;
        drawHighlights(staticStartSec, calibPx);

        ctx.beginPath();
        ctx.strokeStyle = traceColor ?? '#111827';
        ctx.lineWidth = 1.65;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        for (let x = 0; x < canvasWidth; x++) {
          let mv = 0;
          if (x < calibPx) {
            mv = sampleCalibrationPulse(x / pxPerSec);
          } else {
            const tSec = staticStartSec + (x - calibPx) / pxPerSec;
            mv = sampleECG(tSec, params);
          }
          const y = baselineY - mv * pxPerMv;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        // Real-time continuous sweep hospital monitor (60 FPS)
        if (externalTimeSec !== undefined) {
          // Strict external sync (used in Module 4 with 3D heart)
          const windowSec = canvasWidth / pxPerSec;
          const headX = Math.floor(((externalTimeSec % windowSec) / windowSec) * canvasWidth);
          const eraseGap = 24;

          ctx.beginPath();
          ctx.strokeStyle = traceColor ?? '#22c55e';
          ctx.lineWidth = 2.0;
          ctx.shadowColor = traceColor ?? 'rgba(34, 197, 94, 0.65)';
          ctx.shadowBlur = 6;
          ctx.lineJoin = 'round';

          let drawing = false;
          for (let x = 0; x < canvasWidth; x++) {
            const distAhead = (x - headX + canvasWidth) % canvasWidth;
            if (distAhead > 0 && distAhead < eraseGap) {
              drawing = false;
              continue;
            }
            // Compute exact historical time for pixel x
            const agePx = (headX - x + canvasWidth) % canvasWidth;
            const sampleT = externalTimeSec - agePx / pxPerSec;
            if (sampleT < 0) {
              drawing = false;
              continue;
            }
            const mv = sampleECG(sampleT, params);
            const y = baselineY - mv * pxPerMv;
            if (!drawing) {
              ctx.moveTo(x, y);
              drawing = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Bright phosphor head dot
          const headMv = sampleECG(externalTimeSec, params);
          const headY = baselineY - headMv * pxPerMv;
          ctx.fillStyle = '#dcfce7';
          ctx.beginPath();
          ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Autonomous 60 FPS sweep buffer
          if (state.lastFrameMs === 0) state.lastFrameMs = nowMs;
          const dtSec = Math.min(0.05, Math.max(0, (nowMs - state.lastFrameMs) / 1000));
          state.lastFrameMs = nowMs;

          if (!isPaused && dtSec > 0) {
            const prevHead = state.headPx;
            const advancePx = dtSec * pxPerSec;
            const steps = Math.max(1, Math.ceil(advancePx));
            for (let s = 1; s <= steps; s++) {
              const frac = s / steps;
              const tSample = state.simTime + dtSec * frac;
              const px = Math.floor((prevHead + advancePx * frac) % canvasWidth);
              state.buffer[px] = sampleECG(tSample, params);
              state.bufferValid[px] = 1;
            }
            state.simTime += dtSec;
            state.headPx = (prevHead + advancePx) % canvasWidth;
          }

          const eraseGap = 26;
          const headInt = Math.floor(state.headPx);

          ctx.beginPath();
          ctx.strokeStyle = traceColor ?? '#22c55e';
          ctx.lineWidth = 2.0;
          ctx.shadowColor = traceColor ?? 'rgba(34, 197, 94, 0.55)';
          ctx.shadowBlur = 5;
          ctx.lineJoin = 'round';

          let drawing = false;
          for (let x = 0; x < canvasWidth; x++) {
            const distAhead = (x - headInt + canvasWidth) % canvasWidth;
            if (!state.bufferValid[x] || (distAhead > 0 && distAhead < eraseGap)) {
              drawing = false;
              continue;
            }
            const y = baselineY - state.buffer[x] * pxPerMv;
            if (!drawing) {
              ctx.moveTo(x, y);
              drawing = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Leading phosphor beam dot
          if (state.bufferValid[headInt]) {
            const hy = baselineY - state.buffer[headInt] * pxPerMv;
            ctx.fillStyle = '#ecfdf5';
            ctx.beginPath();
            ctx.arc(headInt, hy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      drawCaliperOverlay();
      drawHudBadge();
      ctx.restore();

      if (displayMode === 'monitor' && externalTimeSec === undefined) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    if (displayMode === 'monitor' && externalTimeSec === undefined) {
      state.lastFrameMs = 0;
      animId = requestAnimationFrame(renderFrame);
    } else {
      renderFrame(performance.now());
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [
    params,
    displayMode,
    speedMmPerSec,
    gainMmPerMv,
    isPaused,
    leadLabel,
    height,
    canvasWidth,
    showCaliper,
    caliper,
    highlightBands,
    externalTimeSec,
    staticStartSec,
    traceColor,
    pxPerSec,
    pxPerMv,
    pxPerMm,
    getMeasurement,
  ]);

  return (
    <div ref={containerRef} className="relative w-full select-none">
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: `${height}px`, touchAction: showCaliper ? 'none' : 'auto' }}
        className={`block rounded-xl border ${
          displayMode === 'paper'
            ? 'border-rose-300 dark:border-rose-900/60 shadow-inner'
            : 'border-slate-800 shadow-lg shadow-emerald-950/20'
        } ${showCaliper ? 'cursor-ew-resize' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
      {showCaliper && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-900 dark:text-sky-200">
          <div className="flex items-center gap-2">
            <Ruler className="h-3.5 w-3.5 text-sky-500" />
            <span>
              <strong>Compás digital activo:</strong> arrastra las barras verticales para medir intervalos (ms / lpm) o las líneas horizontales para voltaje (mV).
            </span>
          </div>
          <button
            type="button"
            onClick={resetCaliper}
            className="inline-flex items-center gap-1 rounded-md bg-sky-600/20 px-2 py-0.5 font-medium text-sky-700 hover:bg-sky-600/30 dark:text-sky-200"
          >
            <RotateCcw className="h-3 w-3" />
            Centrar
          </button>
        </div>
      )}
    </div>
  );
};
