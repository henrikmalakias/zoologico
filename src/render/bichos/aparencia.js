// 1.8.7f: 4 aparências por função (2 homens e 2 mulheres), iguais no mapa e no avatar das fichas. Nada vai para o save: sai do nome e do id.
const ELAS = new Set(['Ana', 'Carla', 'Elisa', 'Gabi', 'Iara', 'Karen', 'Marta', 'Olga', 'Rita', 'Tânia', 'Vera', 'Yara', 'Bia', 'Duda', 'Lia', 'Malu', 'Maria', 'Júlia', 'Laura', 'Sofia', 'Alice', 'Helena', 'Beatriz', 'Paula', 'Fernanda', 'Camila', 'Luana', 'Clara', 'Joana', 'Isabela', 'Lara', 'Lívia', 'Cecília', 'Rafaela', 'Abigail']);
const ELES = new Set(['Bruno', 'Diego', 'Fábio', 'Heitor', 'João', 'Lucas', 'Nilo', 'Paulo', 'Sérgio', 'Ulisses', 'Wagner', 'Zeca', 'Caio', 'Enzo', 'Rafa', 'Teo', 'José', 'Pedro', 'Carlos', 'Luiz', 'Marcos', 'Mateus', 'Gabriel', 'Henrique', 'Miguel', 'Natalino', 'Valter', 'Leandro', 'Ruan']);
export const mulher = p => { const n = String(p.name || '').trim().split(/\s+/)[0]; return ELAS.has(n) ? true : ELES.has(n) ? false : (p.id * 5 + 1) % 4 < 2; };
export const aparencia = p => (mulher(p) ? 2 : 0) + ((p.id * 7 + 3) % 2 ? 1 : 0); // 0 e 1 homens, 2 e 3 mulheres
// [pele, cabelo, corte, extra]
export const GENTE = {
  tratador: [['#c99673', '#2b1d14', 'curto', 'barba'], ['#7a5038', '#1a1410', 'curto', ''], ['#e3b48f', '#8a4a24', 'tranca', ''], ['#6b452f', '#1a1410', 'coque', '']],
  veterinario: [['#e0b394', '#5a3a22', 'curto', 'oculos'], ['#5c3b28', '#151010', 'curto', ''], ['#a8775a', '#1c1410', 'longo', ''], ['#5c3b28', '#151010', 'cacheado', 'oculos']],
  faxineiro: [['#e0b394', '#5a3a22', 'curto', ''], ['#6b452f', '#151010', 'curto', 'bigode'], ['#c48f6a', '#2b1d14', 'longo', ''], ['#7a5038', '#1a1410', 'cacheado', '']],
  seguranca: [['#8a5a3e', '#111111', 'curto', ''], ['#d9a984', '#3a2416', 'curto', 'barba'], ['#d9a984', '#3a2416', 'coque', ''], ['#6b452f', '#151010', 'coque', '']],
  subgerente: [['#c48f6a', '#3a2a1e', 'curto', 'oculos'], ['#6b452f', '#1d1612', 'curto', ''], ['#9b6a4c', '#1d1612', 'longo', ''], ['#e3b48f', '#6e3f22', 'coque', 'oculos']],
};
