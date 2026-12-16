'use strict';
/* =====================================================================
   Caixa de entrada do Gmail (somente leitura) na página inicial e no modo TV
   ---------------------------------------------------------------------
   Usa o login do Google (Google Identity Services) com a permissão
   gmail.readonly. O acesso fica só neste navegador: o sistema NÃO grava
   e-mails na nuvem. Requer GMAIL_CLIENT_ID em firebase-config.js
   (veja o README, passo "Gmail").
   ===================================================================== */
const Gmail = (() => {
  const GIS = 'https://accounts.google.com/gsi/client';
  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
  const KEY = 'arp-gmail';
  let token = null, exp = 0, client = null, cache = null, cacheTs = 0, loading = null;
  const cfg = () => (typeof GMAIL_CLIENT_ID === 'string' && GMAIL_CLIENT_ID && !/COLE/i.test(GMAIL_CLIENT_ID)) ? GMAIL_CLIENT_ID : null;
  const pref = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const setPref = p => { try { localStorage.setItem(KEY, JSON.stringify({ ...pref(), ...p })); } catch { } };

  function getClient() {
    return loadScript(GIS).then(() => client ??= google.accounts.oauth2.initTokenClient({ client_id: cfg(), scope: SCOPE, callback: () => { } }));
  }
  /** Pede um token. interactive=false tenta renovar sem mostrar janela (precisa de consentimento anterior). */
  function auth(interactive) {
    return getClient().then(c => new Promise((res, rej) => {
      c.callback = r => { if (r.error) return rej(new Error(r.error)); token = r.access_token; exp = Date.now() + (r.expires_in - 60) * 1000; setPref({ on: true }); res(); };
      c.error_callback = e => rej(new Error(e.type || 'erro'));
      c.requestAccessToken({ prompt: interactive ? 'consent' : '', hint: pref().email || undefined });
    }));
  }
  async function api(path) {
    const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, { headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401) { token = null; throw new Error('expirado'); }
    if (!r.ok) throw new Error('Gmail ' + r.status);
    return r.json();
  }
  async function fetchInbox(max = 8) {
    const prof = await api('profile');
    setPref({ email: prof.emailAddress });
    const lab = await api('labels/INBOX');
    const list = await api(`messages?labelIds=INBOX&maxResults=${max}`);
    const msgs = await Promise.all((list.messages || []).map(m => api(`messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`)));
    const h = (m, n) => (m.payload.headers.find(x => x.name === n) || {}).value || '';
    return {
      email: prof.emailAddress, unread: lab.messagesUnread || 0,
      msgs: msgs.map(m => ({ id: m.id, de: h(m, 'From').replace(/<.*>/, '').replace(/"/g, '').trim() || h(m, 'From'), assunto: h(m, 'Subject') || '(sem assunto)', data: +m.internalDate, nao: (m.labelIds || []).includes('UNREAD'), trecho: m.snippet }))
    };
  }
  /** Retorna dados (com cache de 2 min). Renova o token em silêncio quando possível. */
  async function load(force = false) {
    if (!cfg() || !pref().on) return null;
    if (!force && cache && Date.now() - cacheTs < 120000) return cache;
    if (loading) return loading;
    loading = (async () => {
      try {
        if (!token || Date.now() > exp) await auth(false);
        cache = await fetchInbox(); cacheTs = Date.now(); return cache;
      } catch (e) { console.warn('Gmail', e); cache = { erro: true }; cacheTs = Date.now(); return cache; }
      finally { loading = null; }
    })();
    return loading;
  }
  return {
    configurado: () => !!cfg(),
    ligado: () => !!pref().on,
    ocultar: () => !!pref().ocultar,
    setOcultar: v => setPref({ ocultar: v }),
    conectar: async () => { try { await auth(true); cache = null; toast('Gmail conectado.', 'good'); render(); } catch (e) { toast('Gmail não conectado: ' + e.message, 'bad'); } },
    desconectar: () => { if (token && window.google) google.accounts.oauth2.revoke(token, () => { }); token = null; cache = null; setPref({ on: false, email: '' }); render(); },
    load,
  };
})();

/** Bloco HTML do Gmail; preenche de forma assíncrona o elemento #gmailBox. */
function gmailCard(tv = false) {
  if (!Gmail.configurado()) return tv ? '' : `<div class="card s4"><div class="card-head"><div><h3>${ic('mail')} Gmail</h3><p>Caixa de entrada na tela inicial e no modo TV</p></div></div><p class="muted" style="font-size:13px;line-height:1.6">Para ativar, cadastre o <b>GMAIL_CLIENT_ID</b> no arquivo <code>firebase-config.js</code> (veja o passo “Gmail” no README).</p></div>`;
  if (!Gmail.ligado()) return tv ? '' : `<div class="card s4"><div class="card-head"><div><h3>${ic('mail')} Gmail</h3><p>Mostra os e-mails mais recentes da caixa de entrada</p></div></div><button class="btn primary" onclick="Gmail.conectar()">${ic('mail', 16)} Conectar Gmail</button><p class="muted" style="font-size:12px;margin-top:10px">Somente leitura. Fica salvo só neste navegador.</p></div>`;
  setTimeout(async () => {
    const d = await Gmail.load(), box = $('#gmailBox'); if (!box) return;
    if (!d) return;
    if (d.erro) { box.innerHTML = `<div class="alert warn">${ic('alert', 18)}<div><b>Não foi possível ler o Gmail</b>${tv ? 'Reconecte na página inicial.' : `<button class="btn sm" style="margin-top:6px" onclick="Gmail.conectar()">Reconectar</button>`}</div></div>`; return; }
    const oc = Gmail.ocultar();
    $('#gmailUnread') && ($('#gmailUnread').textContent = d.unread ? `${d.unread} não lido(s)` : 'nenhum não lido');
    box.innerHTML = d.msgs.length ? d.msgs.map(m => `<a class="mail ${m.nao ? 'unread' : ''}" ${tv ? '' : `href="https://mail.google.com/mail/u/?authuser=${encodeURIComponent(d.email)}#inbox/${m.id}" target="_blank" rel="noopener"`}>
        <div class="mail-top"><b>${esc(m.de)}</b><time>${new Date(m.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time></div>
        <div class="mail-subj">${oc ? '••••••' : esc(m.assunto)}</div></a>`).join('') : '<div class="empty"><b>Caixa de entrada vazia</b></div>';
  }, 0);
  return `<div class="card ${tv ? 'tv-card' : 's4'}"><div class="card-head"><div><h3>${ic('mail')} Caixa de entrada</h3><p id="gmailUnread">carregando…</p></div>
    ${tv ? '' : `<div style="display:flex;gap:4px"><button class="icon-btn plain" title="${Gmail.ocultar() ? 'Mostrar' : 'Ocultar'} assuntos (inclusive no modo TV)" onclick="Gmail.setOcultar(!Gmail.ocultar());render()">${ic(Gmail.ocultar() ? 'eyeoff' : 'eye', 16)}</button><button class="icon-btn plain" title="Atualizar" onclick="Gmail.load(true).then(render)">${ic('refresh', 16)}</button><button class="icon-btn plain" title="Desconectar Gmail" onclick="Gmail.desconectar()">${ic('logout', 16)}</button></div>`}</div>
    <div id="gmailBox" class="mail-list"><div class="muted" style="font-size:13px">Carregando e-mails…</div></div></div>`;
}
