export type Population = 'adulto' | 'pediatrico' | 'neonatal';
export type Guideline = 'erc' | 'aha';

export type StepKind = 'start' | 'action' | 'decision' | 'shock' | 'drug' | 'alert' | 'ok';

export interface FlowStep {
  kind: StepKind;
  title: string;
  items?: string[];
  /** Explicación que se abre al pulsar "Por qué / cómo" */
  more?: string[];
}

export interface FlowBranch {
  label: string;
  tone: 'rose' | 'sky' | 'amber' | 'emerald' | 'slate';
  steps: FlowItem[];
}

export type FlowItem = FlowStep | { branches: FlowBranch[] };

export interface FlowVariant {
  /** Claves de REFERENCES de las que sale el contenido */
  refs: RefId[];
  steps: FlowItem[];
}

export interface DoseRow {
  name: string;
  erc: string;
  aha: string;
}

export interface Algorithm {
  id: string;
  population: Population;
  title: string;
  summary: string;
  variants: Partial<Record<Guideline, FlowVariant>>;
  doses?: DoseRow[];
  /** Lo que enfermería vigila o prepara */
  nursing: string[];
  pitfalls: string[];
}

export type RefId =
  | 'ercExec' | 'ercBls' | 'ercAls' | 'ercPls' | 'ercNls' | 'ercSpecial' | 'ercFirstAid'
  | 'ahaExec' | 'ahaNeo' | 'ahaPbls' | 'ahaBls' | 'ahaPals' | 'ahaAls' | 'ahaSpecial' | 'ahaPost'
  | 'ilcor2026' | 'ebook'
  | 'antidotosEs' | 'cima' | 'apap' | 'octreotido' | 'metanol' | 'acepCo';

export interface Reference {
  id: RefId;
  org: string;
  text: string;
  url: string;
  urlLabel: string;
}
