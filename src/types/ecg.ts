export type ModuleId = 'systematic' | 'electrodes' | 'simulator' | 'anatomy3d' | 'lifesupport';

export type RhythmMode =
  | 'sinus'
  | 'sinus_arrhythmia'
  | 'sinus_pause'
  | 'sick_sinus'
  | 'afib'
  | 'aflutter'
  | 'svt'
  | 'mat'
  | 'atrial_tachy'
  | 'avb1'
  | 'avb2_mobitz1'
  | 'avb2_mobitz2'
  | 'avb2_2to1'
  | 'avb3'
  | 'vt_mono'
  | 'vt_poly'
  | 'vf_coarse'
  | 'vf_fine'
  | 'asystole'
  | 'sine_wave'
  | 'paced_atrial'
  | 'paced_ventricular'
  | 'paced_dual'
  | 'paced_fail_capture'
  | 'paced_fail_sensing';

export type PvcPattern =
  | 'none'
  | 'isolated'
  | 'bigeminy'
  | 'trigeminy'
  | 'couplet'
  | 'r_on_t';

export type StSlope = 'flat' | 'convex' | 'concave' | 'downsloping';

export interface ECGParams {
  mode: RhythmMode;
  heartRate: number; // Ventricular rate (bpm) or base sinus rate
  atrialRate?: number; // For AVB3, flutter, etc.
  // Wave amplitudes (mV)
  pAmp?: number;
  pWidthMs?: number;
  pInverted?: boolean;
  pAbsent?: boolean;
  prMs?: number; // PR interval in ms (normal 120-200)
  qAmp?: number;
  qWidthMs?: number;
  rAmp?: number;
  rWidthMs?: number;
  rPrimeAmp?: number; // Secondary R' (e.g. RBBB rsR' or notched LBBB)
  rPrimeOffsetMs?: number;
  sAmp?: number;
  sWidthMs?: number;
  qrsMs?: number; // Total QRS width in ms (normal 70-100, wide >= 120)
  deltaWave?: boolean; // WPW slurred upstroke
  stElevationMv?: number; // Positive = STEMI elevation, Negative = depression
  stSlope?: StSlope;
  tAmp?: number;
  tWidthMs?: number;
  tPeaked?: boolean;
  tOffsetMs?: number; // Center of T wave relative to QRS onset (controls QT)
  uAmp?: number; // Hypokalemia U wave
  // Conduction / Ectopy / Special modifiers
  flutterRatio?: number | 'variable';
  mobitz2DropEvery?: number; // e.g., 3 or 4 P waves
  wenckebachCycle?: number; // e.g., 4 P waves (3 conducted, 1 dropped)
  pauseEveryBeats?: number;
  pauseDurationMs?: number;
  pacEveryBeats?: number;
  pvcPattern?: PvcPattern;
  invertLead?: boolean; // e.g., aVR simulation
  baselineWander?: number;
  noiseLevel?: number;
  amplitudeScale?: number;
  seed?: number;
}

export type RhythmCategory =
  | 'desfibrilables'
  | 'no_desfibrilables'
  | 'sinusales_bradi'
  | 'taqui_supra'
  | 'bloqueos'
  | 'ventriculares_mcp'
  | 'isquemia_electrolitos';

export type ShockClassification =
  | 'desfibrilable'
  | 'no_desfibrilable'
  | 'cardioversion_o_farmacos'
  | 'vigilancia_o_marcapasos'
  | 'reperfusion_o_correccion';

export interface SimulatedVitals {
  hrDisplay: string; // e.g., "72" or "---"
  spo2: string; // e.g., "98%" or "--%"
  bp: string; // e.g., "122/76" or "0/0 (Sin pulso)"
  rr: string; // e.g., "16 rpm" or "0 (Apnea)"
  consciousness: string;
  pulsePresent: boolean;
}

export interface RhythmCase {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: RhythmCategory;
  shockClass: ShockClassification;
  isShockable: boolean;
  severity: 'normal' | 'precaucion' | 'urgente' | 'critico';
  leadLabel: string;
  ecgParams: ECGParams;
  vitals: SimulatedVitals;
  ecgCriteria: string[];
  ercAlgorithm: string[];
  nursingCare: string[];
  clinicalVignette: string;
  priorityIntervention: string;
  distractorInterventions: string[];
  feedbackRationale: string;
}

export interface CaliperMeasurement {
  dtMs: number;
  equivalentBpm: number;
  dvMv: number;
  smallBoxesX: number;
  largeBoxesX: number;
}
