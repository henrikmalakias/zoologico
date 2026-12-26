import { buildMesh } from './sdf.js';
import { gerar } from './bichos/index.js';
self.onmessage = e => {
  const { key, spec, variant, ultra, lod, novo, id, ossos, leve } = e.data;
  if (novo) { try { const m = gerar(id, variant, ossos, leve), T = []; for (const q of [m.perto, m.longe]) for (const v of Object.values(q)) if (ArrayBuffer.isView(v)) T.push(v.buffer); self.postMessage({ key, m }, T); } catch (err) { self.postMessage({ key, error: String(err) }); } return; }
  try { const m = buildMesh(spec, variant, { ultra, lod }); self.postMessage({ key, m }, [m.position.buffer, m.normal.buffer, m.color.buffer, m.skinIndex.buffer, m.skinWeight.buffer, m.index.buffer, ...(m.pelo ? [m.pelo.buffer] : [])]); }
  catch (err) { self.postMessage({ key, error: String(err) }); }
};
