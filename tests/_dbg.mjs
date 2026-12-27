import { mede } from './v187f_passo.mjs';
const [id,k,v,b]=process.argv.slice(2); const e={dbg:+k,log:[]}; const r=mede(id,'F',+v,+b||1.2,e,3); console.log(r.fundo,r.relativo); for(const l of e.log.sort((a,b)=>a[0]-b[0])) console.log(l.map(x=>x.toFixed(2)).join('  ')); const u=r.o.userData.sdf; console.log(u.A.gn,u.A.exF,u.A.exT,u.A.S,u.bones.raiz.position.y);
