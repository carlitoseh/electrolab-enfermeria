import { ECGParams } from '../types/ecg';

interface ScheduledBeat {
  t: number; // QRS onset reference time (seconds)
  type: 'normal' | 'pvc' | 'pac' | 'paced_v' | 'paced_a' | 'paced_dual' | 'p_only' | 'spike_only' | 'escape';
  prMs: number;
  pAmp: number;
  pInverted?: boolean;
  pAbsent?: boolean;
  pWidthScale?: number;
  qrsScale?: number;
  tScale?: number;
  spikeAtP?: boolean;
  spikeAtQrs?: boolean;
  customSpikeOffsetSec?: number;
}

interface ScheduleCache {
  key: string;
  beats: ScheduledBeat[];
  atrialP: { t: number; amp: number; inverted?: boolean }[];
  maxTime: number;
}

// Fast deterministic PRNG (Mulberry32) so static strips and live monitors match cleanly
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / Math.max(sigma, 1e-4);
  if (Math.abs(z) > 4.8) return 0;
  return Math.exp(-0.5 * z * z);
}

// Asymmetric Gaussian for realistic P and T waves
function asymGaussian(x: number, mu: number, sigmaLeft: number, sigmaRight: number): number {
  const sigma = x < mu ? sigmaLeft : sigmaRight;
  return gaussian(x, mu, sigma);
}

function buildParamsKey(p: ECGParams): string {
  return JSON.stringify(p);
}

const scheduleCacheMap = new Map<string, ScheduleCache>();

function getOrBuildSchedule(params: ECGParams, neededTimeSec: number): ScheduleCache {
  const key = buildParamsKey(params);
  const existing = scheduleCacheMap.get(key);
  const targetMax = Math.max(neededTimeSec + 12, 30);

  if (existing && existing.maxTime >= neededTimeSec + 2) {
    return existing;
  }

  const beats: ScheduledBeat[] = [];
  const atrialP: { t: number; amp: number; inverted?: boolean }[] = [];
  const rand = mulberry32(params.seed ?? 1337);

  const baseHr = Math.max(18, Math.min(300, params.heartRate || 72));
  const baseRR = 60 / baseHr;
  const basePR = params.prMs ?? 160;
  const basePAmp = params.pAmp ?? 0.14;

  // For AVB3, generate independent atrial P waves first
  if (params.mode === 'avb3') {
    const aRate = params.atrialRate ?? 82;
    const aRR = 60 / aRate;
    let ta = 0.2;
    while (ta < targetMax) {
      atrialP.push({ t: ta, amp: basePAmp });
      ta += aRR;
    }
  }

  // Main ventricular / sinus beat scheduling
  let t = 0.45;
  let beatIdx = 0;

  if (
    params.mode === 'vf_coarse' ||
    params.mode === 'vf_fine' ||
    params.mode === 'asystole' ||
    params.mode === 'vt_poly' ||
    params.mode === 'sine_wave'
  ) {
    const cache: ScheduleCache = { key, beats, atrialP, maxTime: targetMax };
    scheduleCacheMap.set(key, cache);
    return cache;
  }

  while (t < targetMax) {
    let rr = baseRR;

    // Mode-specific rhythm scheduling
    if (params.mode === 'sinus_arrhythmia') {
      // Smooth respiratory modulation (~14 breaths/min = 0.23 Hz)
      const resp = Math.sin(2 * Math.PI * 0.23 * t);
      rr = baseRR * (1 + 0.19 * resp);
      beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
    } else if (params.mode === 'sinus_pause') {
      const pauseEvery = params.pauseEveryBeats ?? 4;
      beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
      if (beatIdx > 0 && beatIdx % pauseEvery === 0) {
        rr = (params.pauseDurationMs ?? 2300) / 1000;
      }
    } else if (params.mode === 'sick_sinus') {
      // Alternating bursts of tachy-brady + sinus pauses
      const cyclePos = beatIdx % 11;
      if (cyclePos < 5) {
        rr = 0.46; // Tachycardia burst ~130 bpm
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp * 0.9 });
      } else if (cyclePos === 5) {
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
        rr = 2.25; // Post-tachycardia sinus pause
      } else {
        rr = 1.25; // Sinus bradycardia ~48 bpm
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
      }
    } else if (params.mode === 'afib') {
      // Irregularly irregular RR intervals around mean baseRR
      const jitter = 0.58 + rand() * 0.88;
      rr = Math.max(0.28, baseRR * jitter);
      beats.push({ t, type: 'normal', prMs: 0, pAmp: 0, pAbsent: true });
    } else if (params.mode === 'aflutter') {
      // Flutter wave period = 60 / atrialRate (typically 300 bpm => 0.20s)
      const fRate = params.atrialRate ?? 300;
      const fPeriod = 60 / fRate;
      let ratio = 2;
      if (params.flutterRatio === 'variable') {
        const choices = [2, 3, 4, 2, 3];
        ratio = choices[Math.floor(rand() * choices.length)];
      } else {
        ratio = params.flutterRatio ?? 2;
      }
      rr = fPeriod * ratio;
      beats.push({ t, type: 'normal', prMs: 0, pAmp: 0, pAbsent: true });
    } else if (params.mode === 'mat') {
      // Multifocal atrial tachycardia: >= 3 distinct P morphologies and irregular PP/PR
      const morph = beatIdx % 3;
      const pAmps = [0.16, 0.24, -0.1];
      const prs = [130, 175, 110];
      rr = baseRR * (0.78 + rand() * 0.44);
      beats.push({
        t,
        type: 'normal',
        prMs: prs[morph],
        pAmp: Math.abs(pAmps[morph]),
        pInverted: pAmps[morph] < 0,
        pWidthScale: morph === 1 ? 1.3 : 0.85,
      });
    } else if (params.mode === 'atrial_tachy') {
      beats.push({
        t,
        type: 'normal',
        prMs: basePR,
        pAmp: basePAmp,
        pInverted: params.pInverted ?? false,
        pWidthScale: 0.85,
      });
    } else if (params.mode === 'svt') {
      beats.push({ t, type: 'normal', prMs: 0, pAmp: 0, pAbsent: true });
    } else if (params.mode === 'avb2_mobitz1') {
      // Wenckebach: progressive PR lengthening until a dropped QRS
      const cycle = params.wenckebachCycle ?? 4;
      const pos = beatIdx % cycle;
      const pp = 60 / (params.atrialRate ?? Math.max(baseHr * 1.25, 75));
      if (pos < cycle - 1) {
        const pr = basePR + pos * 58;
        beats.push({ t: t + (pr - basePR) / 1000, type: 'normal', prMs: pr, pAmp: basePAmp });
      } else {
        // Non-conducted P wave only
        beats.push({ t, type: 'p_only', prMs: basePR, pAmp: basePAmp });
      }
      rr = pp;
    } else if (params.mode === 'avb2_mobitz2') {
      // Fixed PR, abrupt dropped QRS every Nth P wave
      const dropEvery = params.mobitz2DropEvery ?? 4;
      const pos = beatIdx % dropEvery;
      const pp = 60 / (params.atrialRate ?? 78);
      if (pos < dropEvery - 1) {
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
      } else {
        beats.push({ t, type: 'p_only', prMs: basePR, pAmp: basePAmp });
      }
      rr = pp;
    } else if (params.mode === 'avb2_2to1') {
      const pp = 60 / (params.atrialRate ?? 84);
      if (beatIdx % 2 === 0) {
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
      } else {
        beats.push({ t, type: 'p_only', prMs: basePR, pAmp: basePAmp });
      }
      rr = pp;
    } else if (params.mode === 'avb3') {
      // Ventricular escape rhythm (P waves rendered independently from atrialP)
      beats.push({ t, type: 'escape', prMs: 0, pAmp: 0, pAbsent: true });
    } else if (params.mode === 'vt_mono') {
      beats.push({ t, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
    } else if (params.mode === 'paced_atrial') {
      beats.push({ t, type: 'paced_a', prMs: basePR, pAmp: basePAmp, spikeAtP: true });
    } else if (params.mode === 'paced_ventricular') {
      beats.push({ t, type: 'paced_v', prMs: 0, pAmp: 0, pAbsent: true, spikeAtQrs: true });
    } else if (params.mode === 'paced_dual') {
      beats.push({
        t,
        type: 'paced_dual',
        prMs: basePR,
        pAmp: basePAmp,
        spikeAtP: true,
        spikeAtQrs: true,
      });
    } else if (params.mode === 'paced_fail_capture') {
      // Every 3rd pacing spike fails to depolarize the ventricle
      if (beatIdx % 3 === 2) {
        beats.push({ t, type: 'spike_only', prMs: 0, pAmp: 0, pAbsent: true, spikeAtQrs: true });
      } else {
        beats.push({ t, type: 'paced_v', prMs: 0, pAmp: 0, pAbsent: true, spikeAtQrs: true });
      }
    } else if (params.mode === 'paced_fail_sensing') {
      // Intrinsic beats + asynchronous pacing spike firing inappropriately (even near T wave!)
      const asyncSpikeOffset = beatIdx % 2 === 1 ? 0.27 : -0.14;
      beats.push({
        t,
        type: 'normal',
        prMs: basePR,
        pAmp: basePAmp,
        customSpikeOffsetSec: asyncSpikeOffset,
      });
    } else {
      // Sinus / AVB1 / STEMI / Electrolyte / Ectopy patterns
      const pvcPat = params.pvcPattern ?? 'none';

      if (params.pacEveryBeats && beatIdx > 0 && beatIdx % params.pacEveryBeats === 0) {
        // Premature Atrial Contraction
        beats.push({
          t: t - baseRR * 0.34,
          type: 'pac',
          prMs: Math.max(115, basePR - 20),
          pAmp: basePAmp * 0.85,
          pInverted: true,
        });
        rr = baseRR * 0.84; // Non-compensatory slight pause
      } else if (pvcPat === 'isolated' && beatIdx > 0 && beatIdx % 4 === 3) {
        beats.push({ t: t - baseRR * 0.32, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
        rr = baseRR * 1.32; // Full compensatory pause
      } else if (pvcPat === 'bigeminy') {
        if (beatIdx % 2 === 1) {
          beats.push({ t: t - baseRR * 0.3, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
          rr = baseRR * 1.3;
        } else {
          beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
        }
      } else if (pvcPat === 'trigeminy') {
        if (beatIdx % 3 === 2) {
          beats.push({ t: t - baseRR * 0.3, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
          rr = baseRR * 1.3;
        } else {
          beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
        }
      } else if (pvcPat === 'couplet' && beatIdx > 0 && beatIdx % 5 === 3) {
        const t1 = t - baseRR * 0.32;
        beats.push({ t: t1, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
        beats.push({ t: t1 + 0.36, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true });
        rr = baseRR * 1.55;
      } else if (pvcPat === 'r_on_t' && beatIdx > 0 && beatIdx % 4 === 2) {
        // Normal beat followed immediately by PVC landing directly on apex of T wave (~265 ms after QRS)
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
        beats.push({ t: t + 0.275, type: 'pvc', prMs: 0, pAmp: 0, pAbsent: true, qrsScale: 1.15 });
        rr = baseRR * 1.45;
      } else {
        beats.push({ t, type: 'normal', prMs: basePR, pAmp: basePAmp });
      }
    }

    t += rr;
    beatIdx++;
  }

  // Keep cache bounded
  if (scheduleCacheMap.size > 80) {
    const firstKey = scheduleCacheMap.keys().next().value;
    if (firstKey) scheduleCacheMap.delete(firstKey);
  }

  const cache: ScheduleCache = { key, beats, atrialP, maxTime: targetMax };
  scheduleCacheMap.set(key, cache);
  return cache;
}

function evalPWave(dtSec: number, prMs: number, amp: number, widthMs: number, inverted?: boolean): number {
  const prSec = prMs / 1000;
  // P wave peaks roughly at -(prSec - 0.045) before QRS onset
  const pCenter = -(prSec - 0.045);
  const sigma = (widthMs / 1000) * 0.26;
  const sign = inverted ? -1 : 1;
  return sign * amp * asymGaussian(dtSec, pCenter, sigma * 1.1, sigma * 0.9);
}

function evalSpike(dtSec: number, centerSec: number, amp = 1.45): number {
  const d = dtSec - centerSec;
  if (Math.abs(d) > 0.012) return 0;
  // Crisp pacing spike + tiny capacitive discharge tail
  const spike = amp * gaussian(d, 0, 0.0022);
  const undershoot = -0.22 * amp * gaussian(d, 0.0048, 0.0032);
  return spike + undershoot;
}

function evalNormalBeat(dtSec: number, beat: ScheduledBeat, params: ECGParams): number {
  if (dtSec < -0.55 || dtSec > 0.72) return 0;
  let v = 0;

  // 1) P wave
  if (!beat.pAbsent && !params.pAbsent && beat.pAmp !== 0) {
    const pWidth = (params.pWidthMs ?? 90) * (beat.pWidthScale ?? 1);
    v += evalPWave(dtSec, beat.prMs, beat.pAmp, pWidth, beat.pInverted ?? params.pInverted);
  }

  // Atrial pacing spike right before P wave
  if (beat.spikeAtP) {
    const pStart = -(beat.prMs / 1000) - 0.008;
    v += evalSpike(dtSec, pStart, 1.15);
  }

  if (beat.type === 'p_only') {
    return v;
  }

  // Ventricular pacing spike right before QRS
  if (beat.spikeAtQrs) {
    v += evalSpike(dtSec, -0.014, 1.4);
  }

  if (beat.type === 'spike_only') {
    return v;
  }

  // Undersensing asynchronous spike
  if (beat.customSpikeOffsetSec !== undefined) {
    v += evalSpike(dtSec, beat.customSpikeOffsetSec, 1.35);
  }

  // 2) QRS complex
  const qrsMs = params.qrsMs ?? 88;
  const widthFactor = qrsMs / 88;
  const qAmp = params.qAmp ?? -0.1;
  const rAmp = (params.rAmp ?? 1.15) * (beat.qrsScale ?? 1);
  const sAmp = params.sAmp ?? -0.24;

  // Delta wave (WPW): slurred positive upstroke merging PR into R wave
  if (params.deltaWave) {
    v += 0.34 * asymGaussian(dtSec, -0.012, 0.022, 0.012);
  }

  // Q wave
  const qCenter = 0.014 * widthFactor;
  const qSigma = ((params.qWidthMs ?? 14) / 1000) * 0.45 * widthFactor;
  v += qAmp * gaussian(dtSec, qCenter, qSigma);

  // R wave
  const rCenter = 0.038 * widthFactor;
  const rSigma = ((params.rWidthMs ?? 24) / 1000) * 0.42 * widthFactor;
  v += rAmp * gaussian(dtSec, rCenter, rSigma);

  // Optional R' or notched wide R (RBBB / LBBB)
  if (params.rPrimeAmp) {
    const rpCenter = ((params.rPrimeOffsetMs ?? 78) / 1000);
    v += params.rPrimeAmp * gaussian(dtSec, rpCenter, 0.016 * Math.max(1, widthFactor * 0.8));
  }

  // S wave
  const sCenter = 0.064 * widthFactor;
  const sSigma = ((params.sWidthMs ?? 20) / 1000) * 0.46 * widthFactor;
  v += sAmp * gaussian(dtSec, sCenter, sSigma);

  // 3) ST segment (elevated or depressed)
  const jPoint = 0.078 * widthFactor;
  const tCenter = (params.tOffsetMs ?? 275) / 1000;
  const stElev = params.stElevationMv ?? 0;

  if (Math.abs(stElev) > 0.005) {
    const stMid = (jPoint + tCenter) * 0.52;
    const stSpan = Math.max(0.055, (tCenter - jPoint) * 0.62);
    const slope = params.stSlope ?? 'flat';
    if (slope === 'convex') {
      // Classic STEMI tombstone / Pardee dome
      v += stElev * asymGaussian(dtSec, stMid + 0.015, stSpan * 0.65, stSpan * 0.85);
    } else if (slope === 'concave') {
      // Early repolarization / pericarditis concave ST
      v += stElev * gaussian(dtSec, stMid + 0.025, stSpan * 0.72);
    } else if (slope === 'downsloping') {
      v += stElev * asymGaussian(dtSec, jPoint + 0.035, 0.025, stSpan * 0.9);
    } else {
      // Horizontal ST shift (NSTEMI / subendocardial ischemia)
      const plateau =
        0.5 * (Math.tanh((dtSec - jPoint) / 0.015) - Math.tanh((dtSec - (tCenter - 0.035)) / 0.028));
      v += stElev * plateau;
    }
  }

  // 4) T wave
  const tAmp = (params.tAmp ?? 0.3) * (beat.tScale ?? 1);
  const tWidth = (params.tWidthMs ?? 150) / 1000;
  if (params.tPeaked) {
    // Hyperkalemia narrow symmetric tented T wave
    v += tAmp * gaussian(dtSec, tCenter, tWidth * 0.22);
  } else {
    // Normal physiological T wave: slower upstroke, steeper downstroke
    v += tAmp * asymGaussian(dtSec, tCenter, tWidth * 0.36, tWidth * 0.24);
  }

  // 5) Optional U wave (Hypokalemia)
  if (params.uAmp) {
    const uCenter = tCenter + 0.145;
    v += params.uAmp * gaussian(dtSec, uCenter, 0.045);
  }

  return v;
}

function evalVentricularComplex(dtSec: number, beat: ScheduledBeat, params: ECGParams): number {
  if (dtSec < -0.08 || dtSec > 0.56) return 0;
  let v = 0;

  if (beat.spikeAtQrs) {
    v += evalSpike(dtSec, -0.012, 1.55);
  }

  const scale = beat.qrsScale ?? 1;
  const isPacedV = beat.type === 'paced_v' || beat.type === 'paced_dual';
  const isVT = params.mode === 'vt_mono';

  if (isPacedV) {
    // Right ventricular apical pacing: broad negative LBBB-like QRS + discordant positive T
    v += 0.22 * gaussian(dtSec, 0.018, 0.014);
    v += -1.35 * scale * asymGaussian(dtSec, 0.075, 0.028, 0.038);
    v += 0.42 * asymGaussian(dtSec, 0.27, 0.068, 0.048);
  } else if (isVT) {
    // Monomorphic VT: wide, smooth, rapid monomorphic broad complex + discordant T
    const qrsW = (params.qrsMs ?? 160) / 160;
    v += 1.38 * scale * asymGaussian(dtSec, 0.065 * qrsW, 0.032 * qrsW, 0.038 * qrsW);
    v += -0.45 * scale * gaussian(dtSec, 0.135 * qrsW, 0.025 * qrsW);
    v += -0.52 * scale * asymGaussian(dtSec, 0.23 * qrsW, 0.048 * qrsW, 0.036 * qrsW);
  } else {
    // Classic wide bizarre PVC or ventricular escape beat: broad positive/notched R + deep discordant T
    const rMain = params.rAmp && params.mode === 'avb3' ? params.rAmp : 1.25;
    v += -0.18 * gaussian(dtSec, 0.012, 0.01);
    v += rMain * scale * asymGaussian(dtSec, 0.056, 0.024, 0.032);
    v += 0.48 * scale * gaussian(dtSec, 0.102, 0.024);
    v += -0.55 * scale * gaussian(dtSec, 0.145, 0.022);
    // Discordant inverted T wave
    v += -0.58 * scale * asymGaussian(dtSec, 0.295, 0.065, 0.048);
  }

  return v;
}

/**
 * Evaluates realistic ECG voltage (in mV) at time `tSec` for any configured rhythm.
 * Deterministic and fast enough for 60 FPS continuous sweep + static 12s strips.
 */
export function sampleECG(tSec: number, params: ECGParams): number {
  const t = Math.max(0, tSec);
  let mv = 0;

  // 1) Continuous non-beat rhythms (VF, Torsades, Asystole, Hyperkalemia Sine-Wave)
  if (params.mode === 'asystole') {
    // Subtle realistic baseline drift + tiny micro-noise (essentially flatline < 0.03 mV)
    mv = 0.012 * Math.sin(t * 0.9) + 0.008 * Math.sin(t * 3.7 + 1.2);
    return mv;
  }

  if (params.mode === 'vf_coarse' || params.mode === 'vf_fine') {
    const isCoarse = params.mode === 'vf_coarse';
    const gain = isCoarse ? 0.62 : 0.16;
    const warp = t + 0.14 * Math.sin(2.1 * t) + 0.08 * Math.cos(3.7 * t);
    const env = 0.65 + 0.35 * Math.sin(1.45 * t + 0.4) * Math.cos(0.62 * t);
    mv =
      gain *
      env *
      (0.55 * Math.sin(2 * Math.PI * 4.4 * warp) +
        0.42 * Math.sin(2 * Math.PI * 6.3 * warp + 1.7) +
        0.31 * Math.cos(2 * Math.PI * 8.1 * warp + 0.8) +
        0.22 * Math.sin(2 * Math.PI * 2.9 * t + 2.4));
    return mv * (params.amplitudeScale ?? 1);
  }

  if (params.mode === 'vt_poly') {
    // Torsades de Pointes: twisting spindle-shaped polymorphic QRS amplitude & axis around baseline
    const baseFreq = (params.heartRate || 220) / 60; // ~3.67 Hz
    const twistEnv = Math.sin(2 * Math.PI * 0.34 * t + 0.3);
    const phaseMod = 0.35 * Math.sin(2 * Math.PI * 0.68 * t);
    const carrier =
      Math.sin(2 * Math.PI * baseFreq * t + phaseMod) +
      0.34 * Math.sin(4 * Math.PI * baseFreq * t + 0.8);
    // Add slight baseline rotation characteristic of TdP
    mv = 0.92 * twistEnv * carrier + 0.18 * Math.cos(2 * Math.PI * 0.34 * t);
    return mv * (params.amplitudeScale ?? 1);
  }

  if (params.mode === 'sine_wave') {
    // Severe hyperkalemia pre-arrest sine wave pattern
    const freq = (params.heartRate || 62) / 60;
    mv =
      0.95 * Math.sin(2 * Math.PI * freq * t) +
      0.24 * Math.sin(4 * Math.PI * freq * t - 0.6);
    return mv * (params.amplitudeScale ?? 1);
  }

  // 2) Continuous atrial activity overlays (AFib f-waves, AFlutter sawtooth F-waves)
  if (params.mode === 'afib') {
    mv +=
      0.048 * Math.sin(2 * Math.PI * 6.1 * t) +
      0.036 * Math.sin(2 * Math.PI * 7.8 * t + 1.3) +
      0.028 * Math.cos(2 * Math.PI * 9.4 * t + 2.1) +
      0.022 * Math.sin(2 * Math.PI * 5.2 * t + 0.5);
  } else if (params.mode === 'aflutter') {
    // Classic sawtooth flutter waves (~300/min => 5 Hz)
    const fRate = params.atrialRate ?? 300;
    const fPeriod = 60 / fRate;
    const phase = ((t % fPeriod) + fPeriod) % fPeriod;
    const u = phase / fPeriod; // 0..1
    // Sharp descent then gradual rise (negative sawtooth in Lead II)
    const saw = u < 0.22 ? 1 - (u / 0.22) * 2 : -1 + ((u - 0.22) / 0.78) * 2;
    mv += 0.17 * saw - 0.04 * Math.sin(2 * Math.PI * u);
  }

  // 3) Scheduled beats lookup (binary search for performance)
  const schedule = getOrBuildSchedule(params, t + 1.5);
  const { beats, atrialP } = schedule;

  // Binary search first beat with beat.t >= t - 0.85
  let lo = 0;
  let hi = beats.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beats[mid].t < t - 0.85) lo = mid + 1;
    else hi = mid;
  }

  for (let i = Math.max(0, lo - 1); i < beats.length; i++) {
    const b = beats[i];
    if (b.t > t + 0.7) break;
    const dt = t - b.t;

    if (
      b.type === 'pvc' ||
      b.type === 'paced_v' ||
      (b.type === 'paced_dual' && (params.qrsMs ?? 150) >= 120) ||
      (b.type === 'escape' && (params.qrsMs ?? 100) >= 120)
    ) {
      if (b.type === 'paced_dual') {
        // Dual chamber: atrial spike + P wave + ventricular spike + paced wide QRS
        if (b.spikeAtP) mv += evalSpike(dt, -(b.prMs / 1000) - 0.008, 1.15);
        mv += evalPWave(dt, b.prMs, b.pAmp, params.pWidthMs ?? 90);
      }
      mv += evalVentricularComplex(dt, b, params);
    } else {
      mv += evalNormalBeat(dt, b, params);
    }
  }

  // Independent P waves for Complete AV Block (3rd degree)
  if (atrialP.length > 0) {
    for (let i = 0; i < atrialP.length; i++) {
      const ap = atrialP[i];
      if (ap.t < t - 0.25) continue;
      if (ap.t > t + 0.25) break;
      mv += ap.amp * asymGaussian(t, ap.t, 0.026, 0.022);
    }
  }

  // Subtle physiological baseline wander & tiny micro-noise
  if (params.baselineWander) {
    mv += params.baselineWander * Math.sin(2 * Math.PI * 0.22 * t);
  }
  if (params.noiseLevel) {
    mv +=
      params.noiseLevel *
      (Math.sin(t * 173.1) * 0.5 + Math.cos(t * 311.7) * 0.5);
  }

  if (params.invertLead) {
    mv = -mv;
  }

  return mv * (params.amplitudeScale ?? 1);
}

/**
 * Generates a standard 1 mV / 200 ms calibration square pulse at the left edge of static paper strips.
 */
export function sampleCalibrationPulse(tSec: number): number {
  if (tSec >= 0.08 && tSec <= 0.28) {
    return 1.0;
  }
  return 0;
}

/**
 * Returns normalized cardiac cycle phase [0..1) and anatomical electrical stage
 * for strict synchronization between 3D Conduction Lab and live ECG.
 */
export interface CardiacCyclePhase {
  phase: number; // 0..1 within one cycle
  stage: 'sa_atria' | 'av_delay' | 'his_purkinje' | 'repolarization' | 'diastole';
  stageProgress: number; // 0..1 within current stage
  ventricularContraction: number; // 0..1 mechanical systole factor
  atrialContraction: number; // 0..1 atrial kick factor
}

export function getCardiacCyclePhase(tSec: number, bpm: number): CardiacCyclePhase {
  const period = 60 / Math.max(25, bpm);
  const phase = ((tSec % period) + period) % period / period;

  // Map physiological timings normalized to cycle:
  // 0.00 - 0.14: SA node -> Atrial depolarization (P wave)
  // 0.14 - 0.24: AV node physiological delay (PR segment)
  // 0.24 - 0.36: His bundle -> Bundle branches -> Purkinje (QRS complex)
  // 0.36 - 0.62: Ventricular plateau & repolarization (ST segment + T wave)
  // 0.62 - 1.00: Electrical & mechanical diastole
  let stage: CardiacCyclePhase['stage'] = 'diastole';
  let stageProgress = 0;

  if (phase < 0.14) {
    stage = 'sa_atria';
    stageProgress = phase / 0.14;
  } else if (phase < 0.24) {
    stage = 'av_delay';
    stageProgress = (phase - 0.14) / 0.1;
  } else if (phase < 0.36) {
    stage = 'his_purkinje';
    stageProgress = (phase - 0.24) / 0.12;
  } else if (phase < 0.62) {
    stage = 'repolarization';
    stageProgress = (phase - 0.36) / 0.26;
  } else {
    stage = 'diastole';
    stageProgress = (phase - 0.62) / 0.38;
  }

  // Mechanical atrial contraction peaks right after P wave (~0.10 - 0.24)
  const atrialContraction = Math.exp(-Math.pow((phase - 0.16) / 0.065, 2));
  // Mechanical ventricular systole starts at QRS peak (~0.29) and peaks during ST (~0.42), relaxing by 0.60
  const ventricularContraction = Math.exp(-Math.pow((phase - 0.42) / 0.11, 2));

  return {
    phase,
    stage,
    stageProgress,
    ventricularContraction,
    atrialContraction,
  };
}

/**
 * Estado eléctrico y mecánico del corazón en el instante `tSec`, derivado de los MISMOS latidos
 * que dibuja `sampleECG`. Así el modelo 3D y el trazado no pueden desincronizarse, tampoco con
 * R-R irregular (FA) ni con aurículas y ventrículos disociados (BAV 3.º).
 */
export interface HeartState {
  /** Segundos desde el inicio de la última onda P (Infinity si no hay). */
  atrialAge: number;
  /** Segundos desde el inicio del último QRS (Infinity si no hay). */
  ventAge: number;
  qrsSec: number;
  /** El QRS nace en un foco ventricular y no baja por el sistema His-Purkinje. */
  ventricularOrigin: boolean;
  /** El impulso está retenido en el nodo AV (segmento PR). */
  avHold: boolean;
  atrialFibrillation: boolean;
  ventricularFibrillation: boolean;
  atrialContraction: number;
  ventricularContraction: number;
  stage: 'p' | 'pr' | 'qrs' | 'st_t' | 'diastole';
}

export const P_WAVE_SEC = 0.1;

export function getHeartState(tSec: number, params: ECGParams): HeartState {
  const t = Math.max(0, tSec);
  const qrsSec = (params.qrsMs ?? 88) / 1000;
  const state: HeartState = {
    atrialAge: Infinity,
    ventAge: Infinity,
    qrsSec,
    ventricularOrigin: false,
    avHold: false,
    atrialFibrillation: params.mode === 'afib',
    ventricularFibrillation: params.mode === 'vf_coarse' || params.mode === 'vf_fine',
    atrialContraction: 0,
    ventricularContraction: 0,
    stage: 'diastole',
  };
  if (state.ventricularFibrillation) return state;

  const bump = (age: number, mu: number, sigma: number) => Math.exp(-(((age - mu) / sigma) ** 2));
  const { beats, atrialP } = getOrBuildSchedule(params, t + 1.5);

  for (const b of beats) {
    const vAge = t - b.t;
    if (vAge > 2.5) continue;
    if (vAge < -0.6) break;
    if (!b.pAbsent && b.pAmp !== 0) {
      const aAge = vAge + b.prMs / 1000;
      if (aAge >= 0) {
        state.atrialAge = aAge;
        state.avHold = aAge >= P_WAVE_SEC && vAge < 0;
      }
      state.atrialContraction = Math.max(state.atrialContraction, bump(aAge, 0.13, 0.055));
    }
    if (vAge >= 0) {
      state.ventAge = vAge;
      state.ventricularOrigin = b.type === 'escape' || b.type === 'pvc';
    }
    state.ventricularContraction = Math.max(state.ventricularContraction, bump(vAge, 0.2, 0.09));
  }

  for (const p of atrialP) {
    const aAge = t - (p.t - 0.045);
    if (aAge < -0.3) break;
    if (aAge >= 0) state.atrialAge = aAge;
    state.atrialContraction = Math.max(state.atrialContraction, bump(aAge, 0.13, 0.055));
  }

  if (state.ventAge < qrsSec) state.stage = 'qrs';
  else if (state.atrialAge < P_WAVE_SEC) state.stage = 'p';
  else if (state.avHold) state.stage = 'pr';
  else if (state.ventAge < 0.36) state.stage = 'st_t';
  return state;
}
