import * as THREE from 'three';
import { ATRIAL_CENTER, AV_CENTER, ELECTRIC, LONG_AXIS, LV_CENTER } from './heartAtlas';
import { HeartState, P_WAVE_SEC } from '../../../engine/ecgEngine';

/** Uniformes compartidos por todos los tejidos: un único latido mueve e ilumina todo el modelo. */
export const heartUniforms = {
  uTime: { value: 0 },
  uA: { value: 99 }, // edad de la P en unidades de duración de P
  uV: { value: 99 }, // edad del QRS en unidades de duración del QRS
  uVSec: { value: 99 },
  uEsc: { value: 0 },
  uAF: { value: 0 },
  uVF: { value: 0 },
  uAC: { value: 0 },
  uVC: { value: 0 },
  uIsch: { value: 0 },
  uAvHold: { value: 0 },
  uWave: { value: 1 },
  uUp: { value: LONG_AXIS },
  uAvc: { value: AV_CENTER },
  uLvc: { value: LV_CENTER },
  uAtc: { value: ATRIAL_CENTER },
  uColA: { value: new THREE.Color(ELECTRIC.sa) },
  uColV: { value: new THREE.Color('#ffd43b') },
  uColT: { value: new THREE.Color(ELECTRIC.repol) },
};

export function applyHeartState(t: number, s: HeartState, ischemia: boolean, showWave: boolean) {
  const u = heartUniforms;
  u.uTime.value = t;
  u.uA.value = Math.min(99, s.atrialAge / P_WAVE_SEC);
  u.uV.value = Math.min(99, s.ventAge / s.qrsSec);
  u.uVSec.value = Math.min(99, s.ventAge);
  u.uEsc.value = s.ventricularOrigin ? 1 : 0;
  u.uAF.value = s.atrialFibrillation ? 1 : 0;
  u.uVF.value = s.ventricularFibrillation ? 1 : 0;
  u.uAC.value = s.atrialContraction;
  u.uVC.value = s.ventricularContraction;
  u.uIsch.value = ischemia ? 1 : 0;
  u.uAvHold.value = s.avHold ? 1 : 0;
  u.uWave.value = showWave ? 1 : 0;
}

const COMMON = /* glsl */ `
uniform float uTime,uA,uV,uVSec,uEsc,uAF,uVF,uAC,uVC,uIsch,uAvHold,uWave;
uniform vec3 uUp,uAvc,uLvc,uAtc,uColA,uColV,uColT;
`;

/** Contracción: acortamiento radial hacia el eje del VI y descenso del plano AV hacia el ápex. */
export const BEAT_GLSL = /* glsl */ `
vec3 heartBeat(vec3 p, float atrial, float ischemic){
  float h = dot(p-uAvc,uUp);
  float wv = smoothstep(.16,-.4,h);
  vec3 ax = uLvc + uUp*dot(p-uLvc,uUp);
  float k = uVC*(1.-.75*ischemic*uIsch);
  p += (ax-p)*.115*k*wv;
  p -= uUp*.075*uVC*exp(-(h*h)/.35);
  p += (uAtc-p)*.075*uAC*atrial;
  float q = sin(uTime*41.+p.x*11.)*sin(uTime*33.+p.y*13.+p.z*7.);
  p += (p-ax)*.022*q*uVF*wv;
  p += (p-uAtc)*.016*q*uAF*atrial;
  return p;
}
`;

export interface TissueOptions {
  color: string;
  kind: 'ventricle' | 'atrium' | 'vessel' | 'coronary' | 'valve';
  cutColor?: string;
  roughness?: number;
  vertexColors?: boolean;
  xray?: boolean;
  /** Apertura valvular 0..1; se actualiza desde fuera. */
  open?: { value: number };
  selected?: boolean;
  clip?: THREE.Plane[];
}

export function makeTissue(o: TissueOptions): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: o.vertexColors && !o.xray ? '#ffffff' : o.color,
    vertexColors: !!o.vertexColors && !o.xray,
    roughness: o.roughness ?? 0.52,
    metalness: 0,
    clearcoat: o.xray ? 0 : 0.22,
    clearcoatRoughness: 0.38,
    side: THREE.DoubleSide,
    transparent: !!o.xray,
    depthWrite: !o.xray,
    clippingPlanes: o.clip ?? [],
    envMapIntensity: 0.32,
  });
  if (o.selected) {
    mat.emissive.set('#a855f7');
    mat.emissiveIntensity = 0.55;
  }
  const active = o.kind === 'ventricle' || o.kind === 'atrium';
  const open = o.open ?? { value: 0 };
  const cut = { value: new THREE.Color(o.cutColor ?? o.color) };

  mat.defines = {
    ...mat.defines,
    ...(active ? { HAS_ACT: '' } : {}),
    ...(o.kind === 'atrium' ? { IS_ATRIUM: '' } : {}),
    ...(o.kind === 'coronary' ? { ON_WALL: '' } : {}),
    ...(o.kind === 'valve' ? { IS_VALVE: '' } : {}),
    ...(o.xray ? { IS_XRAY: '' } : {}),
  };
  mat.customProgramCacheKey = () => JSON.stringify([o.kind, !!o.xray]);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, heartUniforms, { uOpen: open, uCut: cut });
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        ${COMMON}
        uniform float uOpen;
        attribute vec4 aAct; attribute vec3 aDisp;
        varying vec4 vAct; varying vec3 vRest;
        ${BEAT_GLSL}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRest = position;
        float atr = 0.; float isc = 0.;
        #ifdef HAS_ACT
          vAct = aAct;
          #ifdef IS_ATRIUM
            atr = 1.;
          #else
            isc = aAct.z;
          #endif
        #else
          vAct = vec4(0.);
          #ifdef ON_WALL
            isc = aAct.z;
          #endif
        #endif
        #ifdef IS_VALVE
          transformed += aDisp*uOpen;
        #endif
        transformed = heartBeat(transformed, atr, isc);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        ${COMMON}
        uniform vec3 uCut;
        varying vec4 vAct; varying vec3 vRest;
        // Frente de despolarización + repolarización sobre el miocardio
        vec3 electricGlow(){
          vec3 g = vec3(0.);
          #ifdef HAS_ACT
            float chaos = pow(max(0., sin(dot(vRest,vec3(5.1,7.3,-4.2))+uTime*19.)*sin(dot(vRest,vec3(-6.4,3.7,5.9))-uTime*14.3)
                        + .5*sin(dot(vRest,vec3(9.,-8.,3.))+uTime*27.)), 2.2);
            #ifdef IS_ATRIUM
              float d = uA - vAct.x;
              float front = exp(-d*d/.028);
              float tail = step(0.,d)*exp(-d*1.1);
              g = uColA*(front*.75 + tail*.2)*(1.-uAF) + uColA*chaos*.8*uAF;
            #else
              float act = mix(vAct.x, vAct.y, uEsc);
              float d = uV - act;
              float front = exp(-d*d/.022);
              float tail = step(0.,d)*exp(-d*.9);
              float tw = exp(-pow((uVSec-.27-.05*(1.-act))/.055,2.));
              g = (uColV*(front*.62 + tail*.13) + uColT*tw*.2)*(1.-uVF) + vec3(1.,.36,.3)*chaos*.85*uVF;
              g *= 1.-.65*vAct.z*uIsch;
            #endif
          #endif
          return g*uWave;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        #ifdef HAS_ACT
        #ifndef IS_ATRIUM
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13,.07,.2), .82*vAct.z*uIsch);
        #endif
        #endif`
      )
      .replace(
        '#include <opaque_fragment>',
        `
        vec3 glow = electricGlow();
        #ifdef IS_XRAY
          float rim = pow(1.-abs(dot(normalize(vViewPosition), normal)), 2.2);
          diffuseColor.a = .035 + .34*rim + 0.2*max(glow.r,max(glow.g,glow.b));
          outgoingLight = diffuseColor.rgb*(.35+.9*rim) + glow*.8;
        #else
          outgoingLight += glow*.8;
          // Cara interna de una malla cerrada = superficie de corte: se pinta plana, como un corte macizo.
          if(!gl_FrontFacing){
            vec3 c = uCut;
            #ifdef HAS_ACT
            #ifndef IS_ATRIUM
              c = mix(c, vec3(.16,.09,.24), .8*vAct.z*uIsch);
            #endif
            #endif
            outgoingLight = c + glow*.75;
          }
        #endif
        #include <opaque_fragment>`
      );
  };
  return mat;
}

/** Material de las fibras de conducción: brillo base + pulso que viaja según su tiempo de activación. */
export function makeFiberMaterial(opts: { atrial: boolean; hisBundle: boolean; ghost: boolean; escape: THREE.Vector3; clip: { value: THREE.Vector4 } }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...heartUniforms,
      uBase: { value: new THREE.Color(opts.atrial ? ELECTRIC.sa : '#e9b931') },
      uAlpha: { value: opts.ghost ? 0.13 : 1 },
      uEscP: { value: opts.escape },
      uClip: opts.clip,
    },
    transparent: opts.ghost,
    depthTest: !opts.ghost,
    depthWrite: !opts.ghost,
    vertexShader: /* glsl */ `
      ${COMMON}
      ${BEAT_GLSL}
      attribute float aU;
      varying float vU; varying vec3 vP; varying float vN;
      void main(){
        vU = aU; vP = position;
        vec4 mv = modelViewMatrix*vec4(heartBeat(position,0.,0.),1.);
        vN = abs(normalize(normalMatrix*normal).z);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uBase,uEscP; uniform float uAlpha; uniform vec4 uClip;
      varying float vU; varying vec3 vP; varying float vN;
      void main(){
        if(dot(vP,uClip.xyz)+uClip.w < 0.) discard;
        float d;
        float on = 1.;
        ${
          opts.atrial
            ? 'd = uA - vU; on = 1.-uAF;'
            : `float act = mix(vU, distance(vP,uEscP)/1.9, uEsc);
               d = uV - act; on = 1.-uVF; ${opts.hisBundle ? 'on *= 1.-uEsc;' : ''}`
        }
        float pulse = on*exp(-d*d/${opts.atrial ? '.012' : '.010'});
        float tail = on*step(0.,d)*exp(-d*2.2);
        vec3 c = uBase*(.5+.4*vN)*mix(.5,1.,on) + uBase*tail*.5 + vec3(1.,.98,.88)*pulse*1.1;
        gl_FragColor = vec4(c, uAlpha + (1.-uAlpha)*.8*pulse);
        #include <colorspace_fragment>
      }`,
  });
}
