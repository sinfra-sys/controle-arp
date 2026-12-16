'use strict';
/* =====================================================================
   Página inicial, modo TV (slides), usuários e tela de login
   ===================================================================== */

/** Alertas urgentes de TODAS as atas (não arquivadas) e demandas. */
function todosAlertas() {
  const out = [];
  atasList().forEach(s => withState(s, () => urgentList(calc()).forEach(u => out.push({ ...u, ataId: s.ataId }))));
  demUrgentes().forEach(u => out.push(u));
  return out.sort((a, b) => (a.dias ?? -9999) - (b.dias ?? -9999));
}
function resumoAtas() {
  const lin = atasList().map(s => ({ s, c: withState(s, calc) }));
  const T = { vc: 0, ve: 0, vx: 0, vl: 0, va: 0 };
  lin.forEach(({ c }) => Object.keys(T).forEach(k => T[k] += c.T[k]));
  return { lin, T };
}
const ICO_AL = { inconsistencia: 'alert', arp: 'atas', ne: 'empenhos', of: 'ordens', atraso: 'ordens', demanda: 'demandas' };
function alertaItem(u, tv = false) {
  const go = u.tipo === 'demanda' ? `demandaForm('${u.id}')` : `openAta('${u.ataId}','${u.tipo === 'ne' ? 'empenhos' : u.tipo === 'of' || u.tipo === 'atraso' ? 'ordens' : 'painel'}')`;
  return `<div class="alert bad" ${tv ? '' : `style="cursor:pointer" onclick="${go}"`}>${ic(ICO_AL[u.tipo] || 'alert', tv ? 26 : 18)}<div style="flex:1"><b>${esc(u.titulo)}</b>${esc(u.det || '')}</div>${u.dias != null ? `<span class="days">${daysLabel(u.dias)}</span>` : ''}</div>`;
}
function barrasAtas(lin) {
  return lin.length ? lin.map(({ s, c }) => {
    const T = c.T, base = T.vc || 1, a = s.ata;
    const tip = `<b class="t">${esc(arpTitulo(a))}</b>${tipRow('var(--c-exe)', 'Executado', fm(T.vx))}${tipRow('var(--c-emp)', 'Empenhado a executar', fm(T.va))}${tipRow('var(--c-free)', 'Saldo livre', fm(T.vl))}${tipRow('', 'Registrado', fm(T.vc))}`;
    return `<div class="bar-row" data-tip="${esc(tip)}" style="cursor:pointer" onclick="openAta('${s.ataId}')"><div class="top"><b>${esc(arpTitulo(a))} <span class="muted" style="font-weight:400">${esc(a.objeto || a.fornecedor || '')}</span></b><span>saldo ${fm(T.vl)} · <b style="color:var(--ink)">${fp(T.ve / base)}</b> empenhado</span></div>
      <div class="stack"><i class="c-exe" style="width:${T.vx / base * 100}%"></i><i class="c-emp" style="width:${T.va / base * 100}%"></i></div></div>`;
  }).join('') : '<div class="empty"><b>Nenhuma ata cadastrada</b></div>';
}
const legendaAtas = `<div class="legend-row"><span><i class="c-exe"></i>Executado</span><span><i class="c-emp"></i>Empenhado a executar</span><span><i class="c-free" style="border:1px solid #cfd8e3"></i>Saldo livre</span></div>`;

/* ---------------- Página inicial ---------------- */
function renderHome() {
  const { lin, T } = resumoAtas(), al = todosAlertas(), R = demResumo(), ch = demChartsHtml(R);
  const h = new Date().getHours(), saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const nome = Store.mode === 'cloud' ? Store.nomeDe(Store.userEmail()).split(' ')[0] : '';
  const alAtas = al.filter(u => u.tipo !== 'demanda').length, alDem = al.length - alAtas;
  const abertasGantt = demList().filter(demAberta);
  $('#view').innerHTML = `
    <div class="hero"><div><h2>${saud}${nome ? ', ' + esc(nome) : ''}!</h2><p>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${al.length ? `<b style="color:var(--bad-ink)">${al.length} alerta(s) urgente(s)</b>` : 'nenhum alerta urgente'}</p></div>
      <div class="hero-acts"><button class="btn" onclick="demandaForm()">${ic('plus', 16)} Nova demanda</button><button class="btn" onclick="importarPdf()">${ic('pdf', 16)} Cadastrar por PDF</button><button class="btn primary" onclick="location.hash='tv'">${ic('tv', 16)} Modo TV</button></div></div>
    <div class="grid modules">
      <a class="card module" href="#atas"><div class="mod-ic" style="background:linear-gradient(135deg,#4a9af0,#1b64be)">${ic('atas', 24)}</div><div class="mod-t"><b>Atas de Registro de Preços</b><span>${lin.length} ata(s) ativas · ${fm(T.vc)} registrados · ${fp(T.ve / (T.vc || 1))} empenhado</span></div>${alAtas ? `<span class="chip bad">${alAtas} alerta(s)</span>` : '<span class="chip good">em dia</span>'}${ic('right', 20)}</a>
      <a class="card module" href="#demandas"><div class="mod-ic" style="background:linear-gradient(135deg,#34c759,#0a8a20)">${ic('demandas', 24)}</div><div class="mod-t"><b>Demandas</b><span>${R.ab.length} aberta(s) · ${R.atr.length} atrasada(s) · ${fp(R.media)} concluído em média</span></div>${alDem ? `<span class="chip bad">${alDem} alerta(s)</span>` : '<span class="chip good">em dia</span>'}${ic('right', 20)}</a>
    </div>
    <div class="grid dash">
      <div class="card s8"><div class="card-head"><div><h3>Alertas</h3><p>Prazos de validade conforme a configuração de cada ARP, NE, OF e demanda</p></div></div>
        <div class="alerts">${al.length ? al.slice(0, 12).map(u => alertaItem(u)).join('') + (al.length > 12 ? `<div class="muted" style="font-size:12.5px">+${al.length - 12} alerta(s)</div>` : '') : `<div class="alert good">${ic('check', 18)}<div><b>Tudo em ordem</b>Nenhum prazo vencendo nem saldo excedido.</div></div>`}</div></div>
      ${gmailCard()}
      <div class="card s6"><div class="card-head"><div><h3>Saldo das atas</h3><p>Valor registrado: ${fm(T.vc)} · executado ${fm(T.vx)} · saldo livre ${fm(T.vl)}</p></div>${legendaAtas}</div><div class="bars">${barrasAtas(lin)}</div></div>
      <div class="card s6"><div class="card-head"><div><h3>Demandas</h3><p>${R.ab.length} aberta(s) · ${R.concMes} concluída(s) no mês</p></div></div>${ch.stack}<div class="section-title" style="margin:20px 0 10px">% concluído por responsável</div><div class="bars">${ch.resp}</div></div>
      <div class="card s12"><div class="card-head"><div><h3>Cronograma das demandas abertas</h3><p>Gantt semanal — clique em uma demanda para abrir</p></div><a class="btn sm" href="#gantt">Ver completo</a></div>${ganttHtml(abertasGantt, { maxSemanas: 16 })}</div>
    </div>`;
}

/* ---------------- Modo TV (slides) ---------------- */
let tvIdx = 0, tvTimer = null, tvPaused = false, tvClock = null;
function stopTV() { clearInterval(tvTimer); clearInterval(tvClock); tvTimer = tvClock = null; }
function tvSlides() {
  const { lin, T } = resumoAtas(), al = todosAlertas(), R = demResumo(), ch = demChartsHtml(R);
  const big = (lbl, val, foot, cls = '') => `<div class="tv-kpi ${cls}"><span>${lbl}</span><b>${val}</b><small>${foot}</small></div>`;
  const slides = [];
  slides.push({ t: 'Visão geral', h: `<div class="tv-grid4">
      ${big('Valor registrado nas atas', fm(T.vc), `${lin.length} ata(s) ativas`)}${big('Empenhado', fm(T.ve), fp(T.ve / (T.vc || 1)) + ' do registrado')}
      ${big('Executado em OFs', fm(T.vx), fp(T.vx / (T.ve || 1)) + ' do empenhado')}${big('Saldo livre', fm(T.vl), 'disponível para empenhar')}
      ${big('Demandas abertas', R.ab.length, `${R.concMes} concluída(s) no mês`)}${big('Demandas atrasadas', R.atr.length, R.atr.length ? 'precisam de atenção' : 'nenhuma', R.atr.length ? 'bad' : 'good')}
      ${big('Alertas urgentes', al.length, al.length ? 'veja o próximo slide' : 'tudo em ordem', al.length ? 'bad' : 'good')}${big('% médio concluído', fp(R.media), 'demandas abertas')}</div>` });
  if (al.length) for (let i = 0; i < al.length; i += 6) slides.push({ t: `Alertas urgentes${al.length > 6 ? ` (${i / 6 + 1}/${Math.ceil(al.length / 6)})` : ''}`, h: `<div class="alerts tv-alerts">${al.slice(i, i + 6).map(u => alertaItem(u, true)).join('')}</div>` });
  if (lin.length) slides.push({ t: 'Saldo das atas', h: `<div class="tv-card">${legendaAtas}<div class="bars" style="margin-top:18px">${barrasAtas(lin)}</div></div>` });
  lin.slice(0, 8).forEach(({ s, c }) => {
    const a = s.ata, vi = validInfo(a.vigenciaFim, alAta(a), true);
    slides.push({ t: `${arpTitulo(a)}`, sub: `${a.objeto || ''}${a.fornecedor ? ' · ' + a.fornecedor : ''}`, h: `<div class="tv-grid4">${big('Registrado', fm(c.T.vc), `${s.itens.length} itens`)}${big('Empenhado', fm(c.T.ve), `${s.empenhos.length} NE`)}${big('Executado', fm(c.T.vx), `${s.ordens.length} OF`)}${big('Saldo livre', fm(c.T.vl), vi ? vi.txt : 'validade não informada', vi && vi.cls === 'bad' ? 'bad' : '')}</div>
      <div class="tv-card" style="margin-top:22px"><div class="bars">${c.itens.slice(0, 7).map(ci => { const base = Math.max(ci.contr, ci.emp) || 1; return `<div class="bar-row"><div class="top"><b>${ci.it.id}. ${esc(ci.it.nome)}</b><span>${fq(ci.livre)} ${esc(ci.it.unidade)} livres · <b style="color:var(--ink)">${fp(ci.emp / (ci.contr || 1))}</b></span></div><div class="stack"><i class="c-exe" style="width:${ci.exe / base * 100}%"></i><i class="c-emp" style="width:${ci.aexe / base * 100}%"></i></div></div>`; }).join('')}${c.itens.length > 7 ? `<div class="muted">+${c.itens.length - 7} item(ns)</div>` : ''}</div></div>` });
  });
  if (demList().length) {
    slides.push({ t: 'Demandas', h: `<div class="tv-card">${ch.stack}</div><div class="tv-card" style="margin-top:22px"><h3 style="margin:0 0 14px">% concluído por responsável</h3><div class="bars">${ch.resp}</div></div>` });
    const ab = demList().filter(demAberta);
    if (ab.length) slides.push({ t: 'Cronograma semanal das demandas', h: `<div class="tv-card">${ganttHtml(ab, { maxSemanas: 12, compacto: true })}</div>` });
  }
  if (Gmail.configurado() && Gmail.ligado()) slides.push({ t: 'Caixa de entrada', h: gmailCard(true) });
  return slides;
}
function renderTV() {
  const slides = tvSlides();
  if (tvIdx >= slides.length) tvIdx = 0;
  const sl = slides[tvIdx], seg = settings.tvSegundos || 12;
  $('#view').innerHTML = `<div class="tv">
    <header class="tv-head"><div class="tv-brand"><div class="logo img"><img src="icons/icon-192.png" alt="TJRR"></div><div><b>${esc(sl.t)}</b>${sl.sub ? `<small>${esc(sl.sub)}</small>` : ''}</div></div>
      <div class="tv-clock" id="tvClock"></div></header>
    <div class="tv-body" key="${tvIdx}">${sl.h}</div>
    <footer class="tv-foot"><div class="tv-dots">${slides.map((s, i) => `<i class="${i === tvIdx ? 'on' : ''}" onclick="tvGo(${i})" title="${esc(s.t)}"></i>`).join('')}</div>
      <div class="tv-ctrl"><button onclick="tvGo(tvIdx-1)" title="Anterior (←)">${ic('left', 18)}</button><button onclick="tvPaused=!tvPaused;render()" title="Pausar (espaço)">${ic(tvPaused ? 'play' : 'pause', 18)}</button><button onclick="tvGo(tvIdx+1)" title="Próximo (→)">${ic('right', 18)}</button>
        <select onchange="settings.tvSegundos=+this.value;saveSettings();stopTV();render()" title="Tempo de cada slide">${[8, 12, 20, 30, 60].map(x => `<option value="${x}" ${x === seg ? 'selected' : ''}>${x}s</option>`).join('')}</select>
        <button onclick="document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()" title="Tela cheia (F)">${ic('max', 18)}</button><button onclick="location.hash='home'" title="Sair (Esc)">${ic('x', 18)}</button></div>
      <div class="tv-prog"><i style="animation-duration:${seg}s;animation-play-state:${tvPaused ? 'paused' : 'running'}"></i></div></footer></div>`;
  const tick = () => { const e = $('#tvClock'); if (e) e.innerHTML = `<b>${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b><small>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</small>`; };
  tick(); clearInterval(tvClock); tvClock = setInterval(tick, 10000);
  clearInterval(tvTimer);
  if (!tvPaused) tvTimer = setInterval(() => { if (!modalOpen()) tvGo(tvIdx + 1); }, seg * 1000);
}
function tvGo(i) { const n = tvSlides().length; tvIdx = (i + n) % n; render(); }
document.addEventListener('keydown', e => {
  if (route() !== 'tv' || modalOpen()) return;
  if (e.key === 'ArrowRight') tvGo(tvIdx + 1);
  else if (e.key === 'ArrowLeft') tvGo(tvIdx - 1);
  else if (e.key === ' ') { e.preventDefault(); tvPaused = !tvPaused; render(); }
  else if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  else if (e.key === 'Escape' && !document.fullscreenElement) location.hash = 'home';
});

/* ---------------- Usuários / pessoas ---------------- */
function renderUsuarios() {
  const cloud = Store.mode === 'cloud', adm = Store.isAdmin(), a = Store.acesso();
  const users = Store.users();
  $('#view').innerHTML = `<div class="grid dash" style="margin-top:0">
    <div class="card s8"><div class="card-head"><div><h3>${cloud ? 'Quem tem acesso ao sistema' : 'Pessoas (responsáveis pelas demandas)'}</h3><p>${cloud ? 'Somente os e-mails desta lista conseguem entrar. Administradores podem alterar a lista e excluir atas.' : 'No modo local não há login; esta lista só alimenta o campo “Responsável”.'}</p></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Nome</th><th>E-mail</th>${cloud ? '<th>Administrador</th>' : ''}<th></th></tr></thead><tbody>
      ${users.map(u => `<tr><td><input class="u-nome" data-em="${esc(u.email)}" value="${esc(u.nome)}" ${adm ? '' : 'disabled'} style="border:1px solid var(--line-2);border-radius:10px;padding:7px 10px;width:100%"></td><td>${esc(u.email)}${u.email === Store.userEmail() ? ' <span class="chip info">você</span>' : ''}</td>
        ${cloud ? `<td><input type="checkbox" class="u-adm" data-em="${esc(u.email)}" ${u.admin ? 'checked' : ''} ${adm && u.email !== Store.userEmail() ? '' : 'disabled'}></td>` : ''}
        <td class="actions">${adm && u.email !== Store.userEmail() ? `<button class="icon-btn plain del" data-rm="${esc(u.email)}" title="Remover acesso">${ic('trash', 15)}</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Ninguém cadastrado.</td></tr>'}
      </tbody></table></div>
      ${adm ? `<div class="form-grid" style="margin-top:16px;align-items:end"><label class="field"><span>Nome</span><input id="uNome"></label><label class="field span2"><span>${cloud ? 'E-mail (conta Google)' : 'E-mail (opcional)'}</span><input id="uMail" type="email"></label><button class="btn primary" id="uAdd">${ic('plus', 16)} Adicionar</button></div>
        <button class="btn" id="uSave">${ic('save', 16)} Salvar alterações</button>` : '<p class="muted">Somente administradores alteram esta lista.</p>'}
    </div>
    <div class="card s4"><div class="card-head"><div><h3>Sua conta</h3><p>${cloud ? 'Dados na nuvem (Google Firestore)' : 'Modo local — dados só neste navegador'}</p></div></div>
      ${cloud ? `<p><b>${esc(Store.nomeDe(Store.userEmail()))}</b><br><span class="muted">${esc(Store.userEmail())}</span></p><button class="btn" onclick="Store.signOut()">${ic('logout', 16)} Sair</button>` : `<p class="muted" style="line-height:1.6">Para usar com a equipe, configure o Firebase (arquivo <code>firebase-config.js</code>, veja o README). Antes, baixe um backup para importar depois.</p><button class="btn" onclick="exportAllJSON()">${ic('download', 16)} Backup de tudo</button>`}
      <div class="section-title" style="margin-top:22px">Setores</div>
      <p class="muted" style="font-size:12.5px;margin:0 0 8px">Usados para classificar atas e demandas. Um setor por linha.</p>
      <textarea id="uSetores" rows="6" ${adm ? '' : 'disabled'} style="width:100%;border:1px solid var(--line-2);border-radius:12px;padding:9px 12px;font:inherit">${esc(Store.setores().join('\n'))}</textarea>
      ${adm ? `<button class="btn sm" id="uSetSave" style="margin-top:8px">${ic('save', 14)} Salvar setores</button>` : ''}
    </div></div>`;
  if (!adm) return;
  $('#uSetSave').onclick = async () => {
    const setores = $('#uSetores').value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!setores.length) { toast('Informe ao menos um setor.', 'bad'); return; }
    try { await Store.saveAcesso({ ...Store.acesso(), setores }); toast('Setores salvos.', 'good'); render(); } catch (e) { toast('Não foi possível salvar: ' + e.message, 'bad'); }
  };
  const nomes = { ...(a.nomes || {}) }; let emails = [...(a.emails || [])], admins = [...(a.admins || [])];
  $$('.u-nome').forEach(i => i.oninput = () => { nomes[i.dataset.em] = i.value; });
  $$('.u-adm').forEach(i => i.onchange = () => { admins = i.checked ? [...admins, i.dataset.em] : admins.filter(x => x !== i.dataset.em); });
  $$('[data-rm]').forEach(b => b.onclick = async () => { const em = b.dataset.rm; if (!await confirmDialog(`Remover <b>${esc(em)}</b>?`, { title: 'Remover acesso', ok: 'Remover', danger: true })) return; emails = emails.filter(x => x !== em); admins = admins.filter(x => x !== em); delete nomes[em]; await salvar(); });
  const salvar = async () => { try { await Store.saveAcesso({ emails, admins, nomes }); toast('Lista salva.', 'good'); render(); } catch (e) { toast('Não foi possível salvar: ' + e.message, 'bad'); } };
  $('#uAdd').onclick = async () => {
    const nome = $('#uNome').value.trim(), em = $('#uMail').value.trim().toLowerCase();
    if (cloud && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Informe um e-mail válido.', 'bad'); return; }
    if (!nome && !em) return;
    const key = em || nome.toLowerCase();
    if (!emails.includes(key)) emails.push(key);
    nomes[key] = nome || key.split('@')[0];
    await salvar();
  };
  $('#uSave').onclick = salvar;
}

/* ---------------- Instalação do aplicativo (PWA) ---------------- */
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** Passo a passo de instalação conforme o sistema/navegador do dispositivo. */
function instrucoesInstalar() {
  if (instalado()) return '';
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua), edge = /Edg\//.test(ua), chrome = /Chrome\//.test(ua) && !edge, firefox = /Firefox\//.test(ua);
  const safariMac = /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Edg/.test(ua) && !ios;
  const P = {
    ios: ['iPhone / iPad', ['Abra este endereço no <b>Safari</b>.', 'Toque em <b>Compartilhar</b> (quadrado com seta para cima).', 'Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.']],
    android: ['Android', ['Abra no <b>Chrome</b>.', 'Toque no menu <b>⋮</b> (canto superior direito).', 'Escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>) e confirme.']],
    edge: ['Windows / Mac — Edge', ['Clique no ícone <b>Instalar</b> na barra de endereço (ou menu <b>⋯</b> → <b>Aplicativos</b> → <b>Instalar este site como aplicativo</b>).', 'Confirme em <b>Instalar</b>. O app aparece no menu Iniciar / área de trabalho.']],
    chrome: ['Windows / Mac — Chrome', ['Clique no ícone <b>Instalar</b> (monitor com seta) na barra de endereço.', 'Ou menu <b>⋮</b> → <b>Transmitir, salvar e compartilhar</b> → <b>Instalar página como app</b>.', 'Confirme em <b>Instalar</b>.']],
    safariMac: ['Mac — Safari', ['Menu <b>Arquivo</b> → <b>Adicionar ao Dock</b> (macOS Sonoma ou mais novo).', 'Confirme em <b>Adicionar</b>.']],
    firefox: ['Firefox', ['O Firefox não instala aplicativos web.', 'Abra este endereço no <b>Chrome</b> ou no <b>Edge</b> e siga as instruções.']],
  };
  const atual = ios ? 'ios' : android ? 'android' : edge ? 'edge' : chrome ? 'chrome' : safariMac ? 'safariMac' : firefox ? 'firefox' : 'chrome';
  const lista = ([t, ps]) => `<b>${t}</b><ol>${ps.map(p => `<li>${p}</li>`).join('')}</ol>`;
  return `<div class="install-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b>${ic('download', 15)} Instale como aplicativo</b><button class="btn sm primary hidden" id="gInstall">Instalar agora</button></div>
    <p style="margin:4px 0 8px">Abre em janela própria, com ícone na tela inicial ou na área de trabalho.</p>
    ${lista(P[atual])}
    <details><summary>Outros dispositivos</summary>${Object.keys(P).filter(k => k !== atual).map(k => `<div style="margin-top:8px">${lista(P[k])}</div>`).join('')}</details></div>`;
}
let pwaPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwaPrompt = e; mostrarBotaoInstalar(); });
function mostrarBotaoInstalar() {
  ['#gInstall', '#btnInstall'].forEach(sel => {
    const b = $(sel); if (!b || !pwaPrompt) return;
    b.classList.remove('hidden');
    b.onclick = async () => { pwaPrompt.prompt(); await pwaPrompt.userChoice; pwaPrompt = null; $$('#gInstall,#btnInstall').forEach(x => x.classList.add('hidden')); };
  });
}

/* ---------------- Tela de login (modo nuvem) ---------------- */
function showGate(ev) {
  const g = $('#gate'); g.classList.remove('hidden');
  const box = (t, p, btns) => `<div class="gate-box"><div class="logo img" style="width:72px;height:72px;margin:0 auto 18px"><img src="icons/icon-192.png" alt="TJRR"></div><h1>${t}</h1><p>${p}</p><div class="gate-acts">${btns}</div>${ev.state === 'signedOut' || ev.state === 'denied' ? instrucoesInstalar() : ''}</div>`;
  if (ev.state === 'loading') g.innerHTML = box('Painel SUBINF/TJRR', 'Conectando…', '<div class="spinner"></div>');
  else if (ev.state === 'signedOut') g.innerHTML = box('Painel SUBINF/TJRR', 'Entre com a sua conta Google autorizada.', `<button class="btn primary" id="gIn">${ic('user', 16)} Entrar com Google</button>`);
  else if (ev.state === 'denied') g.innerHTML = box('Acesso não autorizado', `A conta <b>${esc(ev.email)}</b> não está na lista de acesso. Peça a um administrador para incluí-la.<br><br><small class="muted">Primeira instalação? Se ninguém configurou o sistema ainda, você pode se tornar o administrador.</small>`, `<button class="btn" id="gBoot">Sou o primeiro administrador</button><button class="btn primary" id="gOut">${ic('logout', 16)} Usar outra conta</button>`);
  else if (ev.state === 'offline') g.innerHTML = box('Sem conexão', 'Não foi possível carregar o sistema. Verifique a internet e tente de novo.', `<button class="btn primary" onclick="location.reload()">${ic('refresh', 16)} Tentar de novo</button>`);
  else g.innerHTML = box('Erro ao conectar', esc(ev.error?.message || 'Erro desconhecido'), `<button class="btn primary" onclick="location.reload()">${ic('refresh', 16)} Tentar de novo</button><button class="btn" onclick="Store.signOut()">Sair</button>`);
  $('#gIn', g) && ($('#gIn', g).onclick = () => Store.signIn().catch(e => toast('Falha no login: ' + e.message, 'bad')));
  $('#gOut', g) && ($('#gOut', g).onclick = () => Store.signOut());
  $('#gBoot', g) && ($('#gBoot', g).onclick = async () => { try { await Store.bootstrap(); location.reload(); } catch (e) { toast('O sistema já tem administrador. Peça acesso a ele.', 'bad'); } });
}
const hideGate = () => $('#gate').classList.add('hidden');
