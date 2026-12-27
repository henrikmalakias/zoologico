// 1.8.7f: material dos animais e funcionários novos. Uma textura 3D de ruído gerada no jogo (64³) faz pelo, pele, listras e manchas com
// borda nítida, sem depender do tamanho do triângulo. O mesmo material mostra o tom de cada indivíduo, sujeira, lama, doente, idoso e molhado.
import * as THREE from 'three';
import { luzCeu, estiloShader, SAT } from '../ultra.js';

const N = 64;
let tex = null;
export function dadosRuido() { // R = nuvens suaves, G = fio fino, B = distância até a borda da mancha, A = tom de cada mancha
  const d = new Uint8Array(N * N * N * 4), h = (x, y, z, s) => { let v = (x * 374761393 + y * 668265263 + z * 1440662683 + s * 974634777) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const g = (P, s) => { const a = new Float32Array(P * P * P); for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) a[x + (y + z * P) * P] = h(x, y, z, s); return (x, y, z) => { const X = x * P / N, Y = y * P / N, Z = z * P / N, i = X | 0, j = Y | 0, k = Z | 0, u = X - i, v = Y - j, w = Z - k, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), W = w * w * (3 - 2 * w), i1 = (i + 1) % P, j1 = (j + 1) % P, k1 = (k + 1) % P, A = (p, q, r) => a[p + (q + r * P) * P], L = (p, q, t) => p + (q - p) * t; return L(L(L(A(i, j, k), A(i1, j, k), U), L(A(i, j1, k), A(i1, j1, k), U), V), L(L(A(i, j, k1), A(i1, j, k1), U), L(A(i, j1, k1), A(i1, j1, k1), U), V), W); }; };
  const n8 = g(8, 1), n16 = g(16, 2), n32 = g(32, 3), C = 6, S = N / C, pt = []; for (let z = 0; z < C; z++) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) pt.push([(x + 0.12 + 0.76 * h(x, y, z, 5)) * S, (y + 0.12 + 0.76 * h(x, y, z, 6)) * S, (z + 0.12 + 0.76 * h(x, y, z, 7)) * S, h(x, y, z, 8)]);
  let o = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) {
    d[o] = 255 * (n8(x, y, z) * 0.62 + n16(x, y, z) * 0.38); d[o + 1] = 255 * n32(x, y, z);
    const cx = (x / S) | 0, cy = (y / S) | 0, cz = (z / S) | 0; let f1 = 1e9, f2 = 1e9, id = 0;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = cx + i, Y = cy + j, Z = cz + k, p = pt[((X + C) % C) + (((Y + C) % C) + ((Z + C) % C) * C) * C], dx = p[0] + Math.floor(X / C) * N - x, dy = p[1] + Math.floor(Y / C) * N - y, dz = p[2] + Math.floor(Z / C) * N - z, q = dx * dx + dy * dy + dz * dz; if (q < f1) { f2 = f1; f1 = q; id = p[3]; } else if (q < f2) f2 = q; }
    d[o + 2] = Math.min(255, 255 * (Math.sqrt(f2) - Math.sqrt(f1)) / S); d[o + 3] = 255 * id;
  }
  return d;
}
export function ruido3D() { if (tex) return tex; tex = new THREE.Data3DTexture(dadosRuido(), N, N, N); tex.format = THREE.RGBAFormat; tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true; return tex; }

// estado de um animal que o desenho usa: ind = [semente, tom (-1..1), quente (-1..1), juba (-1..1)], est = [sujo, doente, idoso, molhado], extra = [corte da orelha, lama, pinta]
export const novoEstado = () => ({ ind: new THREE.Vector4(0, 0, 0, 0), est: new THREE.Vector4(0, 0, 0, 0), ext: new THREE.Vector4(0, 0, 0, 0), pinta: new THREE.Vector4(0, 0, 0, 0) });

// J = jeito da espécie: { padrao: 0 liso | 1 listras | 2 manchas | 3 pintas, corA, corB, larg, ond, cel, linha, fio (tamanho do pelo; 0 = pele), forca, pernaY, humano }
export const NOITE = { value: 0 }; // luz de lua só nos animais e na equipe: de noite dá para reconhecer cada um, de cima e de perto
export function material(J = {}, leve = false, E = novoEstado()) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), D = m.defines = { PADRAO: J.padrao || 0 }; if (leve) D.LEVE = ''; if (J.humano) D.HUMANO = ''; if (!J.fio) D.PELE = '';
  const c3 = h => { const c = new THREE.Color(h || '#000'); return new THREE.Vector3(c.r, c.g, c.b); };
  m.userData.E = E;
  m.onBeforeCompile = s => {
    if (!leve) luzCeu(s);
    Object.assign(s.uniforms, { uNoite: NOITE, tR: { value: ruido3D() }, uInd: { value: E.ind }, uEst: { value: E.est }, uExt: { value: E.ext }, uPinta: { value: E.pinta }, uCorA: { value: c3(J.corA) }, uCorB: { value: c3(J.corB || '#7a6148') }, uPad: { value: new THREE.Vector4(J.larg ?? 0.5, J.ond ?? 0.3, J.cel ?? 0.2, J.linha ?? 0.1) }, uFio: { value: new THREE.Vector4(J.fio || J.ruga || 1.6, J.forca ?? 0.3, J.pernaY ?? 0.4, J.alt ?? 1) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bx; attribute vec4 by; varying vec4 vBx; varying vec4 vBy; varying vec3 vOP; varying vec3 vFl; uniform vec4 uExt; uniform vec4 uFio;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; transformed.y -= by.y * uExt.x; vBx = bx; vBy = by; vOP = position; vFl = normalize(mix(vec3(0.0, -1.0, -0.12), vec3(0.0, -0.4, -1.0), smoothstep(uFio.z * 0.7, uFio.z * 1.25, position.y)));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler3D; uniform sampler3D tR; uniform float uNoite; uniform vec4 uInd, uEst, uExt, uPinta, uPad, uFio; uniform vec3 uCorA, uCorB; varying vec4 vBx; varying vec4 vBy; varying vec3 vOP; varying vec3 vFl; float hP; float brP;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 qP = vOP + uInd.x * vec3(1.7, 2.3, 3.1); vec4 nA = texture(tR, qP * 0.62); float detP = vBx.z, dvP = length(vViewPosition); hP = 0.0; brP = vBy.w;
        #if PADRAO == 1
          { float u = vBx.x + (nA.r - 0.5) * uPad.y * 2.2 + uInd.x * 0.37, t = abs(fract(u) - 0.5) * 2.0, aa = clamp(fwidth(u) * 1.6, 0.03, 0.3), w = uPad.x + (texture(tR, qP * 1.9).r - 0.5) * 0.34 + 0.16 * smoothstep(0.12, 0.6, fwidth(u)); float f = 1.0 - smoothstep(w - aa, w + aa, t); diffuseColor.rgb = mix(diffuseColor.rgb, uCorA * (vColor.r + 0.25), f * vBx.y); }
        #elif PADRAO == 2
          { vec4 v = texture(tR, (qP + (nA.rgb - 0.5) * uPad.y) / uPad.z); float aa = 0.045, f = smoothstep(uPad.w - aa, uPad.w + aa, v.b * (0.82 + 0.36 * vBx.y)); vec3 cM = uCorA * (0.72 + 0.5 * v.a) * mix(1.12, 0.86, smoothstep(0.1, 0.6, v.b)); diffuseColor.rgb = mix(diffuseColor.rgb, cM * (vColor.r * 0.4 + 0.72), f * smoothstep(0.04, 0.3, vBx.y)); }
        #elif PADRAO == 3
          { vec4 v = texture(tR, qP / uPad.z); float f = smoothstep(uPad.w, uPad.w + 0.12, v.b); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uCorA, f * vBx.y); }
        #endif
        #ifndef HUMANO
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0 + uInd.y * 0.14 + uInd.z * 0.05, 1.0 + uInd.y * 0.14, 1.0 + uInd.y * 0.14 - uInd.z * 0.07), step(0.02, detP)); // tom do indivíduo
          diffuseColor.rgb *= 1.0 + vBy.x * uInd.w * 0.38;
        #endif
        #ifndef LEVE
          if (dvP < 26.0 && detP > 0.02) { float pP = (1.0 - smoothstep(9.0, 26.0, dvP)) * detP;
            #ifdef PELE
              float a = texture(tR, qP * uFio.x).r, b = texture(tR, qP * uFio.x * 2.7 + 0.31).r; float v = min(abs(a - 0.5) * 7.0, 1.0), w = min(abs(b - 0.5) * 6.0, 1.0); hP = (v * 0.72 + w * 0.28 - 0.82) * pP * uFio.y; diffuseColor.rgb *= 1.0 + hP * 0.42;
            #else
              vec3 f = vFl; vec3 g = qP - f * dot(qP, f) * 0.86; float a = texture(tR, g / uFio.x).g, b = texture(tR, g / (uFio.x * 2.3) + 0.37).g; hP = (a * 0.55 + b * 0.45 - 0.5) * pP * uFio.y * 2.0; diffuseColor.rgb *= 1.0 + hP * 0.75;
            #endif
          }
        #endif
        #ifdef HUMANO
          diffuseColor.rgb *= 0.84;
        #else
          diffuseColor.rgb *= vec3(0.78, 0.77, 0.755);
        { float lm = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), pl = step(0.02, detP);
          if (uEst.z > 0.0) { float g = clamp(vBx.w * 1.25 + (nA.r - 0.5) * 0.8, 0.0, 1.0) * uEst.z; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.485, 0.46), g * 0.6 * pl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lm) * vec3(1.06, 1.02, 0.96), uEst.z * 0.22 * pl); } // idoso
          if (uEst.y > 0.0) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lm * 1.18 + 0.03) * vec3(1.0, 1.02, 0.97), uEst.y * 0.5 * pl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.33, 0.3), vBy.z * uEst.y * 0.75); } // doente: pálido e de nariz rosado
          if (uPinta.w > 0.0) { float d = length(vOP - uPinta.xyz) + (nA.r - 0.5) * uPinta.w; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.32, (1.0 - smoothstep(uPinta.w * 0.75, uPinta.w, d)) * 0.8); }
          float yP = vOP.y / uFio.w; if (uEst.x > 0.0) { float n2 = texture(tR, qP * 2.1 + 0.2).r, t = smoothstep(0.62 - uEst.x * 0.42, 0.8, n2 * 0.6 + nA.r * 0.45 + (0.55 - yP) * 0.5) * pl; diffuseColor.rgb = mix(diffuseColor.rgb, uCorB * (0.75 + 0.5 * n2), t * 0.8 * uEst.x + 0.12 * uEst.x * pl); } // poeira e barro
          if (uExt.y > 0.0) { float n2 = texture(tR, qP * 1.6 + 0.6).r, t = 1.0 - smoothstep(uExt.y * 0.75 - 0.1, uExt.y * 0.75 + 0.03, yP + (n2 - 0.5) * 0.5); t = max(t, smoothstep(0.6, 0.66, n2) * 0.8 * uExt.y) * pl; vec3 cL = mix(vec3(0.33, 0.235, 0.15), vec3(0.1, 0.045, 0.016), smoothstep(0.35, 1.0, uExt.y)); diffuseColor.rgb = mix(diffuseColor.rgb, cL * (0.75 + 0.5 * n2), t * 0.93); brP = max(brP, t * 0.35 * smoothstep(0.5, 1.0, uExt.y)); }
          diffuseColor.rgb *= 1.0 - 0.38 * uEst.w * pl; brP = max(brP, uEst.w * 0.45 * pl); }
        #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifndef LEVE
          if (hP != 0.0) { vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt = dot(sX, r1) * faceDirection; vec3 gr = sign(dt) * (dFdx(hP) * r1 + dFdy(hP) * r2); normal = normalize(abs(dt) * normal - gr * ${J.fio ? '0.0045' : '0.009'}); }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uNoite > 0.0) { float bN = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += uNoite * (diffuseColor.rgb * (0.115 + 0.08 * normal.y) + vec3(0.3, 0.4, 0.6) * (diffuseColor.rgb + 0.1) * bN * bN * 0.55 + vec3(0.003, 0.004, 0.007)); }
        #if NUM_DIR_LIGHTS > 0
          if (brP > 0.02) { vec3 hV = normalize(normalize(vViewPosition) + directionalLights[0].direction); totalEmissiveRadiance += directionalLights[0].color * (pow(max(dot(normal, hV), 0.0), 60.0) * 0.5 * brP); }
        #endif`);
    estiloShader(s, J.humano ? SAT.humano : SAT.animal);
  };
  m.customProgramCacheKey = () => 'bicho' + (J.humano ? 'H' : '') + (J.fio ? 'f' : 'p') + (leve ? 'l' : '');
  return m;
}
