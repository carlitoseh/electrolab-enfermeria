import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

export interface AnchorItem {
  id: string;
  /** Texto completo y versión corta para pantallas estrechas. */
  label: string;
  short: string;
  color: string;
  position: THREE.Vector3;
}

export interface LabelElements {
  text: Map<string, HTMLButtonElement>;
  line: Map<string, SVGPolylineElement>;
  dot: Map<string, SVGCircleElement>;
}

export const createLabelElements = (): LabelElements => ({ text: new Map(), line: new Map(), dot: new Map() });

/**
 * Coloca las etiquetas en columnas a ambos lados, como en una lámina de atlas, unidas a la
 * estructura con una línea fina. Escribe directamente en el DOM para no re-renderizar React.
 */
export const LabelProjector: React.FC<{
  items: AnchorItem[];
  elements: LabelElements;
  /** Oculta la etiqueta cuando su punto no se ve (cortado o en la cara opuesta). */
  isVisible?: (item: AnchorItem, camera: THREE.Camera) => boolean;
}> = ({ items, elements, isVisible }) => {
  const { camera, size } = useThree();
  const sideRef = useRef(new Map<string, number>());
  const v = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const narrow = size.width < 640;
    const margin = narrow ? 8 : 16;
    const gap = narrow ? 17 : 21;
    const cx = size.width / 2;
    const placed: { id: string; x: number; y: number; side: number; ly: number }[] = [];

    for (const s of items) {
      const p = s.position;
      const visible = !isVisible || isVisible(s, camera);
      const btn = elements.text.get(s.id);
      const line = elements.line.get(s.id);
      const dot = elements.dot.get(s.id);
      if (!btn || !line || !dot) continue;
      const d = visible ? '' : 'none';
      btn.style.display = d;
      line.style.display = d;
      dot.style.display = d;
      if (!visible) continue;
      v.copy(p).project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      // Histéresis: evita que una etiqueta salte de lado al girar cerca del centro
      let side = sideRef.current.get(s.id) ?? (x < cx ? -1 : 1);
      if (side < 0 && x > cx + 24) side = 1;
      else if (side > 0 && x < cx - 24) side = -1;
      sideRef.current.set(s.id, side);
      placed.push({ id: s.id, x, y, side, ly: y });
    }

    for (const side of [-1, 1]) {
      const col = placed.filter((p) => p.side === side).sort((a, b) => a.y - b.y);
      const top = 20;
      const bottom = size.height - (narrow ? 26 : 30);
      col.forEach((p, i) => {
        p.ly = Math.max(p.y, i ? col[i - 1].ly + gap : top);
      });
      for (let i = col.length - 1; i >= 0; i--) {
        const max = i === col.length - 1 ? bottom : col[i + 1].ly - gap;
        col[i].ly = Math.min(col[i].ly, max);
      }
      for (const p of col) {
        const btn = elements.text.get(p.id)!;
        const w = btn.offsetWidth;
        const left = side < 0 ? margin : size.width - margin - w;
        btn.style.transform = `translate(${left.toFixed(1)}px, ${(p.ly - btn.offsetHeight / 2).toFixed(1)}px)`;
        const edge = side < 0 ? left + w + 4 : left - 4;
        const elbow = edge - side * (narrow ? 6 : 16);
        elements.line.get(p.id)!.setAttribute(
          'points',
          `${edge.toFixed(1)},${p.ly.toFixed(1)} ${elbow.toFixed(1)},${p.ly.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`
        );
        const dot = elements.dot.get(p.id)!;
        dot.setAttribute('cx', p.x.toFixed(1));
        dot.setAttribute('cy', p.y.toFixed(1));
      }
    }
  });

  return null;
};

function keep<T>(map: Map<string, T>, id: string) {
  return (el: T | null) => {
    if (el) map.set(id, el);
    else map.delete(id);
  };
}

export const LabelOverlay: React.FC<{
  items: AnchorItem[];
  elements: LabelElements;
  activeId: string | null;
  onSelect?: (id: string) => void;
}> = ({ items, elements, activeId, onSelect }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
      {items.map((s) => {
        const on = s.id === activeId;
        return (
          <g key={s.id} stroke={s.color}>
            <polyline ref={keep(elements.line, s.id)} fill="none" strokeWidth={on ? 1.4 : 0.8} opacity={on ? 1 : 0.5} />
            <circle ref={keep(elements.dot, s.id)} r={on ? 3 : 1.8} fill={s.color} strokeWidth={0} />
          </g>
        );
      })}
    </svg>
    {items.map((s) => (
      <button
        key={s.id}
        ref={keep(elements.text, s.id)}
        type="button"
        onClick={() => onSelect?.(s.id)}
        tabIndex={onSelect ? undefined : -1}
        aria-pressed={onSelect ? s.id === activeId : undefined}
        aria-label={s.label}
        className={`${onSelect ? 'pointer-events-auto' : 'bg-slate-950/65'} absolute left-0 top-0 whitespace-nowrap rounded px-1 py-0.5 text-[11px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400 ${
          s.id === activeId ? 'bg-slate-800 font-semibold text-white' : 'font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white'
        }`}
      >
        <span className="hidden sm:inline">{s.label}</span>
        <span className="sm:hidden">{s.short}</span>
      </button>
    ))}
  </div>
);
