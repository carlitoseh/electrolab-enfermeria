import { RhythmCase, RhythmCategory, ShockClassification } from '../types/ecg';
import { RHYTHMS_PART_1 } from './rhythms/part1';
import { RHYTHMS_PART_2 } from './rhythms/part2';

export const RHYTHMS_DATABASE: RhythmCase[] = [...RHYTHMS_PART_1, ...RHYTHMS_PART_2];

export const RHYTHM_CATEGORIES: {
  id: RhythmCategory;
  label: string;
  shortLabel: string;
  accent: string;
}[] = [
  {
    id: 'desfibrilables',
    label: 'Ritmos Desfibrilables (PCR)',
    shortLabel: 'Desfibrilables',
    accent: 'rose',
  },
  {
    id: 'no_desfibrilables',
    label: 'Ritmos No Desfibrilables (PCR)',
    shortLabel: 'No Desfibrilables',
    accent: 'red',
  },
  {
    id: 'sinusales_bradi',
    label: 'Sinusales y Bradiarritmias',
    shortLabel: 'Sinusales / Bradi',
    accent: 'emerald',
  },
  {
    id: 'taqui_supra',
    label: 'Taquiarritmias Supraventriculares',
    shortLabel: 'Taqui Supra',
    accent: 'amber',
  },
  {
    id: 'bloqueos',
    label: 'Bloqueos AV y de Rama',
    shortLabel: 'Bloqueos AV/Rama',
    accent: 'orange',
  },
  {
    id: 'ventriculares_mcp',
    label: 'Ventriculares y Marcapasos',
    shortLabel: 'Ventric. / MCP',
    accent: 'purple',
  },
  {
    id: 'isquemia_electrolitos',
    label: 'Isquemia y Alteraciones Electrolíticas',
    shortLabel: 'Isquemia / Iones',
    accent: 'sky',
  },
];

export const SHOCK_CLASS_OPTIONS: {
  id: ShockClassification;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    id: 'desfibrilable',
    label: 'Ritmo DESFIBRILABLE (Choque inmediato no sincronizado + RCP)',
    shortLabel: 'Desfibrilable (PCR)',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  {
    id: 'no_desfibrilable',
    label: 'Ritmo NO DESFIBRILABLE (RCP + Adrenalina precoz + 4H/4T)',
    shortLabel: 'No Desfibrilable (PCR)',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/40',
  },
  {
    id: 'cardioversion_o_farmacos',
    label: 'Taquiarritmia con pulso (Cardioversión sincronizada o fármacos/vagales)',
    shortLabel: 'Cardioversión / Fármacos',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  {
    id: 'vigilancia_o_marcapasos',
    label: 'Estable / Bradicardia / Bloqueo (Vigilancia, Atropina o Marcapasos)',
    shortLabel: 'Vigilancia / Atropina / MCP',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  {
    id: 'reperfusion_o_correccion',
    label: 'Isquemia / Alteración Iónica (Reperfusión / Corrección electrolítica)',
    shortLabel: 'Reperfusión / Electrolitos',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
];
