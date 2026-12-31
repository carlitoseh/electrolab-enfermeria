import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import * as Labels from '../../components/three/AnchorLabels';
import { ANCHORS } from './atlas/heartAtlas';
import { GROUP_COLOR, Structure } from './atlas/structures';

export { createLabelElements } from '../../components/three/AnchorLabels';
export type { LabelElements } from '../../components/three/AnchorLabels';

const toItems = (list: Structure[]): Labels.AnchorItem[] =>
  list.map((s) => ({ id: s.id, label: s.label, short: s.short, color: GROUP_COLOR[s.group], position: ANCHORS[s.id] }));

export const LabelProjector: React.FC<{
  items: Structure[];
  elements: Labels.LabelElements;
  clipPlane: THREE.Plane | null;
}> = ({ items, elements, clipPlane }) => {
  const list = useMemo(() => toItems(items), [items]);
  // Lo que el corte ha retirado no se etiqueta
  const isVisible = useCallback((s: Labels.AnchorItem) => !clipPlane || clipPlane.distanceToPoint(s.position) > -0.22, [clipPlane]);
  return <Labels.LabelProjector items={list} elements={elements} isVisible={isVisible} />;
};

export const LabelOverlay: React.FC<{
  items: Structure[];
  elements: Labels.LabelElements;
  activeId: string | null;
  onSelect: (s: Structure) => void;
}> = ({ items, elements, activeId, onSelect }) => {
  const list = useMemo(() => toItems(items), [items]);
  return (
    <Labels.LabelOverlay
      items={list}
      elements={elements}
      activeId={activeId}
      onSelect={(id) => {
        const s = items.find((i) => i.id === id);
        if (s) onSelect(s);
      }}
    />
  );
};
