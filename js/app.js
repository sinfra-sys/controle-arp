'use strict';
/* =====================================================================
   Navegação, cabeçalho e inicialização
   ===================================================================== */
const ROUTES = {
  home: { t: 'Início', i: 'home', r: renderHome },
  atas: { t: 'Atas de Registro de Preços', nav: 'Atas (ARP)', i: 'atas', r: renderAtas },
  painel: { t: 'Painel da ata', nav: 'Painel', i: 'painel', r: renderPainel, ata: true },
  itens: { t: 'Itens da ata', nav: 'Itens', i: 'itens', r: renderItens, ata: true },
  empenhos: { t: 'Notas de empenho', i: 'empenhos', r: renderEmpenhos, ata: true },
  ordens: { t: 'Ordens de fornecimento', i: 'ordens', r: renderOrdens, ata: true },
  historico: { t: 'Histórico', i: 'historico', r: renderHistorico, ata: true },
  config: { t: 'Dados da ata', i: 'config', r: renderConfig, ata: true },
  demandas: { t: 'Demandas', i: 'demandas', r: renderDemandas },
  cronograma: { t: 'Cronograma', i: 'gantt', r: renderGantt },
  tv: { t: 'Modo TV', i: 'tv', r: renderTV },
  usuarios: { t: 'Usuários e acesso', nav: 'Usuários', i: 'users', r: renderUsuarios },
};
const route = () => { let h = location.hash.slice(1); if (h === 'gantt') h = 'cronograma'; return ROUTES[h] ? h : 'home'; };
window.addEventListener('hashchange', () => { render(); if (route() !== 'tv') window.scrollTo(0, 0); });

function navHtml(r) {
  const link = (k, badge, rot) => { const v = ROUTES[k]; return `<a href="#${k}" class="${k === r || (k === 'empenhos' && r === 'ordens' && rot) ? 'active' : ''}">${ic(v.i)}${rot || v.nav || v.t}${badge != null ? `<span class="badge ${badge && typeof badge === 'string' ? 'bad' : ''}">${badge}</span>` : ''}</a>`; };
  const lbl = t => `<div class="nav-lbl">${t}</div>`;
  const al = Store.ready ? todosAlertas() : [];
  const alA = al.filter(u => u.tipo !== 'demanda').length, alD = al.length - alA;
  let h = link('home', al.length ? String(al.length) : null);
  h += lbl('Atas de Registro de Preços');
  // árvore: setor → ata → páginas da ata aberta (logo abaixo do nome dela)
  h += `<a href="#atas" class="${r === 'atas' ? 'active' : ''}">${ic('atas')}Todas as atas<span class="badge ${alA ? 'bad' : ''}">${alA || atasList().length}</span></a>`;
  h += `<label class="nav-search">${ic('search', 14)}<input id="navAtaSearch" placeholder="Pesquisar ata…" value="${esc(ui.ataSearch)}"></label>`;
  const qn = norm2(ui.ataSearch.trim());
  const filt = atasList().filter(s => !qn || norm2(`${arpTitulo(s.ata)} ${s.ata.objeto} ${s.ata.fornecedor} ${(s.ata.setores || []).join(' ')}`).includes(qn));
  const alPorAta = {}; al.forEach(u => { if (u.ataId) alPorAta[u.ataId] = (alPorAta[u.ataId] || 0) + 1; });
  let aberta = false;
  const ataHtml = s => {
    const cur = state && s.ataId === state.ataId, nA = alPorAta[s.ataId];
    let x = `<a href="#painel" class="nav-ata ${cur ? 'cur' : ''}" onclick="event.preventDefault();openAta('${s.ataId}')" title="${esc(arpTitulo(s.ata) + (s.ata.objeto ? ' — ' + s.ata.objeto : ''))}"><span class="nav-car">${cur ? '▾' : '▸'}</span><span class="nav-nome">${esc(['ARP', s.ata.numero, (s.ata.nome || '').trim()].filter(Boolean).join(' '))}</span>${nA ? `<span class="badge bad">${nA}</span>` : ''}</a>`;
    if (cur && !aberta) {
      aberta = true;
      const sv = isServ();
      const pags = sv ? ['painel', 'itens', 'empenhos', 'historico', 'config'] : ['painel', 'itens', 'empenhos', 'ordens', 'historico', 'config'];
      const rot = { itens: sv ? 'Tabela de serviços' : 'Itens', empenhos: sv ? 'Ordens de serviço' : 'Notas de empenho', ordens: 'Ordens de fornecimento' };
      const bdg = { itens: sv ? state.ata.catalogo?.n : state.itens.length, empenhos: sv ? state.servicos.length : state.empenhos.length, ordens: state.ordens.length };
      x += `<div class="nav-sub">${pags.map(k => link(k, bdg[k] ?? null, rot[k] || null)).join('')}</div>`;
    }
    return x;
  };
  const grupos = ataGrupos(filt);
  const soSemSetor = grupos.length === 1 && grupos[0][0] === SEM_SETOR;
  h += `<div class="nav-atas">${soSemSetor ? grupos[0][1].map(ataHtml).join('') : grupos.map(([g, ss]) => `<details ${qn || ss.some(s => state && s.ataId === state.ataId) || r === 'atas' ? 'open' : ''}><summary>${esc(g)} <span class="badge">${ss.length}</span></summary>${ss.map(ataHtml).join('')}</details>`).join('')}${!filt.length ? `<div class="muted" style="font-size:12px;padding:4px 12px">${qn ? 'Nenhuma ata encontrada.' : 'Nenhuma ata cadastrada.'}</div>` : ''}</div>`;  // Demandas: Quadro, Lista e Cronograma
  const demLink = (vista, nome, icone, badge) => `<a href="#demandas" class="${r === 'demandas' && (ui.demVista === 'lista' ? 'lista' : 'quadro') === vista ? 'active' : ''}" onclick="ui.demVista='${vista}';if(location.hash==='#demandas'){event.preventDefault();render();}">${ic(icone)}${nome}${badge != null ? `<span class="badge ${typeof badge === 'string' ? 'bad' : ''}">${badge}</span>` : ''}</a>`;
  h += lbl('Demandas') + demLink('quadro', 'Quadro', 'demandas', alD ? String(alD) : demList().filter(demAberta).length) + demLink('lista', 'Lista', 'itens') + link('cronograma');
  h += lbl('Geral') + link('tv') + link('usuarios');
  return h;
}
/** Busca de atas no menu lateral: filtra o menu (e a tela de atas, se aberta) sem perder o foco. */
function wireNavSearch(r) {
  const i = $('#navAtaSearch'); if (!i) return;
  i.oninput = () => {
    ui.ataSearch = i.value; const p = i.selectionStart;
    if (r === 'atas') render(); else { $('#nav').innerHTML = navHtml(r); wireNavSearch(r); }
    const n = $('#navAtaSearch'); n.focus(); n.setSelectionRange(p, p);
  };
  i.onkeydown = e => { if (e.key === 'Enter' && route() !== 'atas') location.hash = 'atas'; };
}
/* ---------------- celular: gaveta, barra inferior e abas da ata ---------------- */
const abrirMenu = v => document.body.classList.toggle('nav-open', v ?? !document.body.classList.contains('nav-open'));
function mobileNav(r) {
  const ataR = !!ROUTES[r].ata, al = Store.ready ? todosAlertas() : [];
  const alD = al.filter(u => u.tipo === 'demanda').length;
  const tab = (href, icone, nome, on, badge, extra = '') => `<a href="${href}" class="${on ? 'on' : ''}" ${extra}><span class="ti">${ic(icone, 22)}${badge ? `<i>${badge}</i>` : ''}</span><span>${nome}</span></a>`;
  $('#tabbar').innerHTML =
    tab('#home', 'home', 'Início', r === 'home', al.length) +
    tab('#atas', 'atas', 'Atas', r === 'atas') +
    (state ? tab('#painel', 'painel', 'Ata aberta', ataR) : '') +
    tab('#demandas', 'demandas', 'Demandas', r === 'demandas' || r === 'cronograma', alD) +
    `<button type="button" onclick="abrirMenu(true)"><span class="ti">${ic('menu', 22)}</span><span>Menu</span></button>`;
  // abas horizontais com as páginas da ata aberta
  const at = $('#ataTabs');
  if (ataR && state) {
    const sv = isServ();
    const pags = sv ? ['painel', 'itens', 'empenhos', 'historico', 'config'] : ['painel', 'itens', 'empenhos', 'ordens', 'historico', 'config'];
    const rot = { painel: 'Painel', itens: sv ? 'Serviços' : 'Itens', empenhos: sv ? 'Ordens de serviço' : 'Empenhos', ordens: 'OFs', historico: 'Histórico', config: 'Dados' };
    at.innerHTML = pags.map(k => `<a href="#${k}" class="${k === r ? 'on' : ''}">${rot[k]}</a>`).join('');
    at.hidden = false;
    const on = $('a.on', at); on && on.scrollIntoView({ block: 'nearest', inline: 'center' });
  } else { at.innerHTML = ''; at.hidden = true; }
  $('#mbarTitle').textContent = ataR && state ? arpTitulo(state.ata) : ROUTES[r].nav || ROUTES[r].t;
}
function syncChip() {
  const ch = $('#syncChip');
  if (Store.mode === 'local') { ch.className = 'chip warn'; ch.innerHTML = `${ic('info', 13)} Dados só neste navegador`; ch.title = 'Configure o Firebase para compartilhar com a equipe (veja o README)'; }
  else if (!navigator.onLine) { ch.className = 'chip bad'; ch.innerHTML = `${ic('alert', 13)} Sem conexão — somente leitura`; ch.title = ''; }
  else { ch.className = 'chip good'; ch.innerHTML = `${ic('cloud', 13)} Nuvem · sincronizado`; ch.title = 'Alterações são gravadas na hora e aparecem para toda a equipe'; }
  const ms = $('#mSync'); if (ms) { ms.className = 'm-sync ' + ch.className.replace('chip ', ''); ms.title = ch.textContent.trim(); }
}
function render() {
  if (!Store.ready) return;
  document.body.classList.toggle('not-admin', !Store.isAdmin()); // esconde botões de exclusão
  let r = route();
  if (ROUTES[r].ata && !state) r = 'atas';
  if (r !== 'tv') stopTV();
  document.body.classList.toggle('tv-mode', r === 'tv');
  if (r === 'tv') { renderTV(); return; }
  $('#nav').innerHTML = navHtml(r);
  wireNavSearch(r);
  mobileNav(r);
  $('#pageTitle').textContent = ROUTES[r].t;
  const ata = !!ROUTES[r].ata;
  document.body.classList.toggle('r-ata', ata);
  $('#btnUndo').style.display = $('#btnRedo').style.display = $('#btnExport').style.display = ata ? '' : 'none';
  $('#userBox').innerHTML = Store.mode === 'cloud' ? `${ic('user', 15)} <span>${esc(Store.nomeDe(Store.userEmail()))}</span><button class="icon-btn plain" title="Sair" onclick="Store.signOut()">${ic('logout', 15)}</button>` : `${ic('info', 15)} <span>Modo local</span>`;
  syncChip();
  let c = null;
  if (ata) {
    c = calc();
    const a = state.ata, vi = ataVi(a);
    $('#pageTitle').innerHTML = `${esc((isServ() && ROTULO_SERV[r]) || ROUTES[r].t)}<span class="pt-ata"> · ${esc(arpTitulo(a))}</span>`;
    $('#pageSub').innerHTML = `${esc(a.objeto)}${a.fornecedor ? ` · ${esc(a.fornecedor)}` : ''} · <span class="chip click ${vi ? vi.cls : 'warn'}" style="padding:1px 9px" onclick="ataValidadeForm()" title="Clique para alterar a vigência/validade da ARP">${ic('cal', 12)} ${vi ? 'ARP ' + vi.txt : 'informar validade da ARP'}</span>`;
    document.title = `${arpTitulo(a)} · Painel SUBINF/TJRR`;
    $('#btnUndo').disabled = !undoStack.length; $('#btnRedo').disabled = !redoStack.length;
  } else {
    $('#pageSub').textContent = { home: 'Resumo das atas, demandas e prazos', atas: 'Escolha uma ata para ver o painel, empenhos e ordens de fornecimento', demandas: 'Responsáveis, prazos, checklist e andamento', cronograma: 'Cronograma semanal das demandas', usuarios: '' }[r] || '';
    document.title = 'Painel SUBINF/TJRR';
  }
  ROUTES[r].r(c);
}
/** Re-renderiza após mudança vinda da nuvem sem atrapalhar quem está digitando. */
let pendingRender = false;
function scheduleRender() {
  if (modalOpen()) { pendingRender = true; return; }
  const a = document.activeElement, id = a && a.id, pos = a && a.selectionStart;
  render();
  if (id && $('#' + id) && route() !== 'tv') { const n = $('#' + id); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* select etc */ } }
}
const _closeModal = closeModal;
closeModal = function () { _closeModal(); if (pendingRender) { pendingRender = false; setTimeout(scheduleRender, 0); } };

/* ---------------- inicialização ---------------- */
(function init() {
  $('#btnUndo').innerHTML = ic('undo'); $('#btnRedo').innerHTML = ic('redo');
  $('#btnExport').innerHTML = `${ic('download', 16)} Exportar Excel`;
  $('#btnUndo').onclick = undo; $('#btnRedo').onclick = redo; $('#btnExport').onclick = exportXlsx;
  // celular: abre/fecha a gaveta do menu
  $('#btnMenu').innerHTML = ic('menu', 22); $('#btnMenu').onclick = () => abrirMenu(true);
  $('#scrim').onclick = () => abrirMenu(false);
  $('#nav').addEventListener('click', e => { if (e.target.closest('a')) abrirMenu(false); });
  addEventListener('hashchange', () => abrirMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) abrirMenu(false); });
  Store.normalizer('atas', (d, id) => normalizeState({ ...d, ataId: id }));
  Store.normalizer('demandas', (d, id) => normDemanda({ ...d, id }));
  Store.on((col, ids) => {
    if (col === 'atas' && state) {
      const s = Store.get('atas', state.ataId);
      if (!s) { closeAta(); toast('A ata que estava aberta foi excluída por outro usuário.', 'bad'); }
      else if (s !== state) { state = s; undoStack = []; redoStack = []; if (ids.includes(s.ataId) && s.updatedBy && s.updatedBy !== Store.userEmail()) toast(`${arpTitulo(s.ata)} atualizada por ${Store.nomeDe(s.updatedBy)}.`, 'info'); }
    }
    scheduleRender();
  });
  Store.init(ev => {
    if (ev.state !== 'ready') { state = null; showGate(ev); return; }
    hideGate();
    if (settings.currentAta && Store.get('atas', settings.currentAta)) state = Store.get('atas', settings.currentAta);
    render();
  });
  addEventListener('online', () => Store.ready && render());
  addEventListener('offline', () => Store.ready && render());
  // atualiza contagens de dias à meia-noite / a cada 30 min
  setInterval(() => Store.ready && !modalOpen() && route() !== 'tv' && document.visibilityState === 'visible' && scheduleRender(), 30 * 60 * 1000);
  // PWA: funciona como aplicativo instalado
  if ('serviceWorker' in navigator && /^(https:|http:\/\/localhost|http:\/\/127\.)/.test(location.href)) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
  let deferred = null;
  mostrarBotaoInstalar(); // o evento de instalação é tratado em home.js
})();
