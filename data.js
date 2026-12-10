// Camada de dados: Firebase (família, sincroniza e funciona sem internet) ou modo demonstração (localStorage).
import { firebaseConfig } from './config.js';

const V = '10.12.2';
const B = `https://www.gstatic.com/firebasejs/${V}/`;

export const COLS = ['animais', 'reproducao', 'sanidade', 'leite', 'entregas', 'qualidade',
  'plantios', 'aplicacoes', 'pragas', 'vendas', 'insumos', 'maquinas', 'maqreg', 'financeiro'];
export const S = {};
COLS.forEach(c => S[c] = []);

export const state = { mode: '', ready: false, user: null, familia: null, needFamilia: false, notMember: false, pending: false, error: '' };
const subs = new Set();
export const onChange = f => subs.add(f);
let emitT = 0;
const emit = () => { clearTimeout(emitT); emitT = setTimeout(() => subs.forEach(f => f()), 15); };

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let fb = null;
let unsubs = [];
const pend = {};

/* ---------- start ---------- */
export async function start() {
  if (!firebaseConfig) {
    state.mode = 'demo';
    state.user = { uid: 'demo', email: '', nome: 'Demonstração' };
    state.familia = { nome: 'Caderno da Fazenda', emails: [], membros: [] };
    try { Object.assign(state.familia, JSON.parse(localStorage.getItem('cf:familia') || '{}')); } catch (e) {}
    COLS.forEach(c => { try { S[c] = JSON.parse(localStorage.getItem('cf:' + c) || '[]'); } catch (e) { S[c] = []; } });
    state.ready = true; emit(); return;
  }
  state.mode = 'firebase';
  try {
    const [appM, fs, au] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-firestore.js'), import(B + 'firebase-auth.js')]);
    const app = appM.initializeApp(firebaseConfig);
    let db;
    try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { db = fs.getFirestore(app); }
    const auth = au.getAuth(app);
    fb = { db, auth, fs, au };
    au.onAuthStateChanged(auth, u => {
      stopSubs();
      state.user = u ? { uid: u.uid, email: (u.email || '').toLowerCase(), nome: u.displayName || (u.email || '').split('@')[0] } : null;
      state.familia = null; state.needFamilia = false; state.notMember = false;
      if (u) watchFamilia(); else { state.ready = true; emit(); }
    });
  } catch (e) {
    state.error = 'Não foi possível carregar. Verifique a internet na primeira abertura.';
    state.ready = true; emit();
  }
}

function watchFamilia() {
  const { fs, db } = fb;
  const un = fs.onSnapshot(fs.doc(db, 'config', 'familia'), snap => {
    if (!snap.exists()) {
      if (snap.metadata.fromCache) return; // espera resposta do servidor
      state.needFamilia = true; state.familia = null;
    } else {
      state.familia = snap.data(); state.needFamilia = false;
      state.notMember = !(state.familia.emails || []).includes(state.user.email);
      if (!state.notMember && unsubs.length === 1) subscribeAll();
    }
    state.ready = true; emit();
  }, err => {
    state.notMember = true; state.ready = true; emit();
  });
  unsubs.push(un);
}

function subscribeAll() {
  const { fs, db } = fb;
  COLS.forEach(c => {
    unsubs.push(fs.onSnapshot(fs.collection(db, c), { includeMetadataChanges: true }, snap => {
      S[c] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      pend[c] = snap.metadata.hasPendingWrites;
      state.pending = Object.values(pend).some(Boolean);
      emit();
    }, err => { state.error = 'Sem permissão para ler os dados.'; emit(); }));
  });
}
function stopSubs() { unsubs.forEach(u => { try { u(); } catch (e) {} }); unsubs = []; COLS.forEach(c => S[c] = []); }

/* ---------- auth ---------- */
const msg = e => ({
  'auth/invalid-email': 'E-mail inválido.', 'auth/missing-password': 'Digite a senha.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'Não existe conta com esse e-mail.', 'auth/email-already-in-use': 'Já existe conta com esse e-mail. Use "Entrar".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.', 'auth/network-request-failed': 'Sem internet. Para entrar a primeira vez é preciso conexão.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.'
}[e.code] || 'Não deu certo: ' + (e.code || e.message));
export async function entrar(email, senha) { try { await fb.au.signInWithEmailAndPassword(fb.auth, email.trim(), senha); } catch (e) { throw new Error(msg(e)); } }
export async function criarConta(nome, email, senha) {
  try { const r = await fb.au.createUserWithEmailAndPassword(fb.auth, email.trim(), senha); await fb.au.updateProfile(r.user, { displayName: nome.trim() }); state.user.nome = nome.trim(); emit(); }
  catch (e) { throw new Error(msg(e)); }
}
export async function esqueciSenha(email) { try { await fb.au.sendPasswordResetEmail(fb.auth, email.trim()); } catch (e) { throw new Error(msg(e)); } }
export async function sair() { if (fb) await fb.au.signOut(fb.auth); }

/* ---------- família ---------- */
export async function criarFamilia(nomeFamilia) {
  const { fs, db } = fb;
  await fs.setDoc(fs.doc(db, 'config', 'familia'), { nome: nomeFamilia || 'Nossa família', emails: [state.user.email], membros: [{ email: state.user.email, nome: state.user.nome }] });
}
export async function salvarFamilia(f) {
  if (state.mode === 'demo') { state.familia = f; try { localStorage.setItem('cf:familia', JSON.stringify(f)); } catch (e) {} emit(); return; }
  const { fs, db } = fb;
  await fs.setDoc(fs.doc(db, 'config', 'familia'), f);
}

/* ---------- gravação ---------- */
const clean = o => { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) r[k] = v; return r; };
let onErr = () => {};
export const setOnError = f => onErr = f;
function saveLocal(c) { try { localStorage.setItem('cf:' + c, JSON.stringify(S[c])); } catch (e) { onErr('Memória do aparelho cheia'); } }

export function save(c, obj) {
  const id = obj.id || newId();
  const data = clean({ ...obj, atualizado: Date.now(), por: state.user ? state.user.nome : '' });
  delete data.id;
  if (state.mode === 'demo') {
    const i = S[c].findIndex(x => x.id === id); const r = { id, ...data };
    if (i >= 0) S[c][i] = r; else S[c].push(r);
    saveLocal(c); emit();
  } else {
    fb.fs.setDoc(fb.fs.doc(fb.db, c, id), data).catch(e => onErr('Não foi possível salvar: sem permissão'));
  }
  return id;
}
// grava só alguns campos (ex.: uma ordenha dentro do dia do leite)
export function saveFields(c, id, data, fields) {
  data = clean({ ...data, atualizado: Date.now(), por: state.user ? state.user.nome : '' });
  fields = [...fields, 'atualizado', 'por'];
  if (state.mode === 'demo') {
    const i = S[c].findIndex(x => x.id === id);
    const cur = i >= 0 ? JSON.parse(JSON.stringify(S[c][i])) : { id };
    for (const f of fields) { const p = f.split('.'); let t = cur, s = data; for (let j = 0; j < p.length - 1; j++) { t = t[p[j]] = t[p[j]] || {}; s = s ? s[p[j]] : undefined; } t[p.at(-1)] = s ? s[p.at(-1)] : undefined; }
    if (i >= 0) S[c][i] = cur; else S[c].push(cur);
    saveLocal(c); emit();
  } else {
    fb.fs.setDoc(fb.fs.doc(fb.db, c, id), data, { mergeFields: fields }).catch(e => onErr('Não foi possível salvar: sem permissão'));
  }
}
export function del(c, id) {
  if (state.mode === 'demo') { S[c] = S[c].filter(x => x.id !== id); saveLocal(c); emit(); }
  else fb.fs.deleteDoc(fb.fs.doc(fb.db, c, id)).catch(e => onErr('Não foi possível excluir'));
}

/* ---------- fotos (guardadas comprimidas no próprio banco) ---------- */
const fotoCache = new Map();
export async function salvarFoto(file) {
  const url = await comprimir(file);
  const id = newId();
  fotoCache.set(id, url);
  if (state.mode === 'demo') { try { localStorage.setItem('cf:foto:' + id, url); } catch (e) { onErr('Memória cheia para fotos no modo demonstração'); } }
  else fb.fs.setDoc(fb.fs.doc(fb.db, 'fotos', id), { d: url, criado: Date.now(), por: state.user.nome }).catch(e => onErr('Não foi possível salvar a foto'));
  return id;
}
export async function lerFoto(id) {
  if (fotoCache.has(id)) return fotoCache.get(id);
  let url = '';
  if (state.mode === 'demo') url = localStorage.getItem('cf:foto:' + id) || '';
  else { try { const s = await fb.fs.getDoc(fb.fs.doc(fb.db, 'fotos', id)); url = s.exists() ? s.data().d : ''; } catch (e) { url = ''; } }
  if (url) fotoCache.set(id, url);
  return url;
}
export function apagarFoto(id) {
  fotoCache.delete(id);
  if (state.mode === 'demo') localStorage.removeItem('cf:foto:' + id);
  else fb.fs.deleteDoc(fb.fs.doc(fb.db, 'fotos', id)).catch(() => {});
}
function comprimir(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const u = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1100, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let q = 0.7, d = c.toDataURL('image/jpeg', q);
      while (d.length > 700000 && q > 0.3) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      res(d);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Imagem inválida')); };
    img.src = u;
  });
}
