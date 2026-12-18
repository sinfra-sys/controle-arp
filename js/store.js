'use strict';
/* =====================================================================
   Store — onde os dados ficam guardados
   ---------------------------------------------------------------------
   • Modo NUVEM (Firebase / Google Cloud Firestore): ativado quando o
     arquivo firebase-config.js está preenchido. Login com conta Google;
     só entra quem estiver na lista de e-mails (documento config/acesso).
     Todos da equipe veem as mesmas atas e demandas, em tempo real.
   • Modo LOCAL: sem configuração, os dados ficam só neste navegador
     (útil para testar). Faça backups pelo botão "Backup de todas".

   Coleções: atas/{ataId}  e  demandas/{id}. Cada documento tem "rev"
   (número da versão): se duas pessoas gravarem o mesmo documento ao
   mesmo tempo, a segunda é avisada em vez de apagar a alteração da primeira.
   ===================================================================== */
/** Setores iniciais (o administrador pode incluir/renomear na tela Usuários). */
const SETORES_PADRAO = ['Equipe de arquitetura', 'Equipe de engenharia elétrica', 'Equipe de engenharia civil', 'Setor de manutenção predial'];
const Store = (() => {
  const LKEY = 'arp-web-data-v1';
  const COLS = ['atas', 'demandas'];
  const cache = { atas: {}, demandas: {} };
  const serverRev = { atas: {}, demandas: {} };
  const normalizers = {};
  const subs = [];
  const queues = {};
  let db = null, auth = null, user = null, unsubs = [];
  let acesso = { emails: [], admins: [], nomes: {} };

  const S = { mode: 'local', ready: false, user: null };
  const configured = () => typeof FIREBASE_CONFIG === 'object' && FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && !/COLE/i.test(FIREBASE_CONFIG.apiKey);
  const emit = (col, ids) => subs.forEach(f => { try { f(col, ids || []); } catch (e) { console.error(e); } });
  const plain = o => JSON.parse(JSON.stringify(o));
  const N = (col, d, id) => normalizers[col] ? normalizers[col](d, id) : d;
  const lower = s => String(s || '').trim().toLowerCase();

  /* ---------------- modo local ---------------- */
  function loadLocal() {
    try {
      const o = JSON.parse(localStorage.getItem(LKEY) || 'null');
      if (o) {
        COLS.forEach(c => { for (const id in (o[c] || {})) cache[c][id] = N(c, o[c][id], id); });
        acesso = { ...acesso, ...(o.acesso || {}) };
      } else {
        // migra atas da versão antiga (ControleARP.html), se estiver no mesmo endereço
        const old = JSON.parse(localStorage.getItem('arp-controle-v2') || 'null');
        if (old?.ws?.atas) for (const id in old.ws.atas) { cache.atas[id] = N('atas', old.ws.atas[id].state, id); }
      }
    } catch (e) { console.warn(e); }
  }
  function saveLocal() {
    try { localStorage.setItem(LKEY, JSON.stringify({ atas: cache.atas, demandas: cache.demandas, acesso })); }
    catch (e) { console.error(e); throw new Error('Não há espaço no navegador para gravar os dados.'); }
  }

  /* ---------------- modo nuvem ---------------- */
  function subscribe() {
    const first = COLS.map(col => new Promise((res, rej) => {
      let done = false;
      unsubs.push(db.collection(col).onSnapshot(qs => {
        const changed = [];
        qs.docChanges().forEach(ch => {
          const id = ch.doc.id;
          if (ch.type === 'removed') { if (cache[col][id]) { delete cache[col][id]; delete serverRev[col][id]; changed.push(id); } return; }
          const d = ch.doc.data(), rv = d.rev || 0;
          if (rv < (serverRev[col][id] || 0)) return;           // versão antiga atrasada
          serverRev[col][id] = rv;
          if (!cache[col][id] || (cache[col][id].rev || 0) !== rv) { cache[col][id] = N(col, d, id); changed.push(id); }
        });
        if (!done) { done = true; res(); } else if (changed.length) emit(col, changed);
      }, err => { console.error(err); if (!done) { done = true; rej(err); } }));
    }));
    unsubs.push(db.doc('config/acesso').onSnapshot(s => { if (s.exists) { acesso = { emails: [], admins: [], nomes: {}, ...s.data() }; emit('acesso'); } }, () => { }));
    return Promise.all(first);
  }
  function initCloud(onAuth) {
    firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth(); db = firebase.firestore();
    auth.onAuthStateChanged(async u => {
      unsubs.forEach(f => f()); unsubs = [];
      COLS.forEach(c => { cache[c] = {}; serverRev[c] = {}; });
      S.user = user = u; S.ready = false;
      if (!u) { onAuth({ state: 'signedOut' }); return; }
      try {
        const snap = await db.doc('config/acesso').get();
        acesso = { emails: [], admins: [], nomes: {}, ...(snap.data() || {}) };
        await subscribe();
        S.ready = true; onAuth({ state: 'ready' });
      } catch (e) {
        console.error(e);
        onAuth({ state: e.code === 'permission-denied' ? 'denied' : 'error', email: u.email, error: e });
      }
    });
  }

  /* ---------------- API ---------------- */
  /** Inicia o armazenamento. onAuth({state}) é chamado quando o login muda. */
  S.init = onAuth => {
    if (configured() && typeof firebase === 'undefined') { S.mode = 'cloud'; onAuth({ state: 'offline' }); return; }
    if (configured()) { S.mode = 'cloud'; onAuth({ state: 'loading' }); initCloud(onAuth); }
    else { S.mode = 'local'; loadLocal(); S.ready = true; onAuth({ state: 'ready' }); }
  };
  S.normalizer = (col, fn) => { normalizers[col] = fn; };
  S.on = fn => subs.push(fn);
  S.all = col => cache[col];
  S.get = (col, id) => cache[col][id] || null;
  S.canWrite = () => S.mode === 'local' || (S.ready && navigator.onLine);

  /** Grava um documento. Rejeita com err.code='conflict' se outra pessoa gravou antes. */
  S.put = (col, id, data) => {
    const key = col + '/' + id;
    const run = async () => {
      cache[col][id] = data;
      if (S.mode === 'local') {
        data.rev = (data.rev || 0) + 1; data.updatedAt = Date.now(); data.updatedBy = 'local';
        saveLocal(); return;
      }
      const ref = db.collection(col).doc(id), prev = serverRev[col][id] || 0;
      const old = { rev: data.rev, updatedAt: data.updatedAt, updatedBy: data.updatedBy };
      Object.assign(data, { rev: prev + 1, updatedAt: Date.now(), updatedBy: user.email });
      try {
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          const cur = snap.exists ? (snap.data().rev || 0) : 0;
          if (cur !== prev) { const err = new Error('conflict'); err.code = 'conflict'; err.remote = snap.exists ? snap.data() : null; throw err; }
          tx.set(ref, plain(data));
        });
        serverRev[col][id] = data.rev;
      } catch (e) {
        Object.assign(data, old);
        if (e.code === 'conflict') {
          if (e.remote) { cache[col][id] = N(col, e.remote, id); serverRev[col][id] = e.remote.rev || 0; }
          else { delete cache[col][id]; delete serverRev[col][id]; }
          emit(col, [id]);
        }
        throw e;
      }
    };
    const p = (queues[key] || Promise.resolve()).catch(() => { }).then(run);
    queues[key] = p;
    return p;
  };
  S.del = async (col, id) => {
    if (S.mode === 'local') { delete cache[col][id]; saveLocal(); return; }
    await db.collection(col).doc(id).delete();
    delete cache[col][id]; delete serverRev[col][id];
  };

  /* ---------------- documentos avulsos (ex.: tabela de serviços) ----------------
     Ficam fora da coleção "atas" para não pesar a cada gravação. Coleção: catalogos/{id}. */
  const DKEY = 'arp-doc-';
  S.getDoc = async (col, id) => {
    if (S.mode === 'local') { try { return JSON.parse(localStorage.getItem(DKEY + col + '/' + id) || 'null'); } catch (e) { return null; } }
    const s = await db.collection(col).doc(id).get(); return s.exists ? s.data() : null;
  };
  S.setDoc = async (col, id, data) => {
    if (S.mode === 'local') { try { localStorage.setItem(DKEY + col + '/' + id, JSON.stringify(data)); } catch (e) { throw new Error('Não há espaço no navegador para gravar a tabela.'); } return; }
    await db.collection(col).doc(id).set(plain(data));
  };
  S.delDoc = async (col, id) => {
    if (S.mode === 'local') { localStorage.removeItem(DKEY + col + '/' + id); return; }
    await db.collection(col).doc(id).delete();
  };

  /* ---------------- usuários e acesso ---------------- */
  S.signIn = async () => {
    const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await auth.signInWithPopup(p); }
    catch (e) { if (/popup/i.test(e.code || '')) await auth.signInWithRedirect(p); else throw e; }
  };
  S.signOut = () => auth && auth.signOut();
  /** Primeiro acesso: quem configurar primeiro vira administrador (ver firestore.rules). */
  S.bootstrap = async () => {
    const em = lower(user.email);
    await db.doc('config/acesso').set({ emails: [em], admins: [em], nomes: { [em]: user.displayName || em } });
  };
  S.userEmail = () => user ? lower(user.email) : 'local';
  S.userName = () => S.userEmail();
  S.isAdmin = () => S.mode === 'local' || acesso.admins.map(lower).includes(S.userEmail());
  S.nomeDe = em => em === 'local' ? 'neste navegador' : (acesso.nomes?.[lower(em)] || String(em || '').split('@')[0]);
  /** Lista de pessoas (para responsáveis de demandas e tela de usuários). */
  S.users = () => {
    const set = new Set([...(acesso.emails || []).map(lower), ...Object.keys(acesso.nomes || {})]);
    return [...set].filter(Boolean).map(em => ({ email: em, nome: acesso.nomes?.[em] || em.split('@')[0], admin: (acesso.admins || []).map(lower).includes(em) }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  };
  S.acesso = () => plain(acesso);
  /** Setores da SUBINF (editáveis pelo administrador na tela Usuários). */
  S.setores = () => (acesso.setores && acesso.setores.length ? acesso.setores : SETORES_PADRAO).slice();
  S.saveAcesso = async a => {
    a = { emails: [...new Set((a.emails || []).map(lower).filter(Boolean))], admins: [...new Set((a.admins || []).map(lower).filter(Boolean))], nomes: a.nomes || {},
      setores: [...new Set((a.setores || acesso.setores || SETORES_PADRAO).map(x => String(x).trim()).filter(Boolean))] };
    if (S.mode === 'cloud') await db.doc('config/acesso').set(a);
    acesso = a; if (S.mode === 'local') saveLocal();
    emit('acesso');
  };
  return S;
})();
