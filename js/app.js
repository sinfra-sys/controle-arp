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
  gantt: { t: 'Gantt semanal', i: 'gantt', r: renderGantt },
  tv: { t: 'Modo TV', i: 'tv', r: renderTV },
  usuarios: { t: 'Usuários e acesso', nav: 'Usuários', i: 'users', r: renderUsuarios },
};
const route = () => { const h = location.hash.slice(1); return ROUTES[h] ? h : 'home'; };
window.addEventListener('hashchange', () => { render(); if (route() !== 'tv') window.scrollTo(0, 0); });

function navHtml(r) {
  const link = (k, badge) => { const v = ROUTES[k]; return `<a href="#${k}" class="${k === r ? 'active' : ''}">${ic(v.i)}${v.nav || v.t}${badge != null ? `<span class="badge ${badge && typeof badge === 'string' ? 'bad' : ''}">${badge}</span>` : ''}</a>`; };
  const lbl = t => `<div class="nav-lbl">${t}</div>`;
  const al = Store.ready ? todosAlertas() : [];
  const alA = al.filter(u => u.tipo !== 'demanda').length, alD = al.length - alA;
  let h = link('home', al.length ? String(al.length) : null);
  h += lbl('Atas de Registro de Preços') + link('atas', alA ? String(alA) : atasList().length);
  if (state) {
    h += `<div class="nav-sub"><div class="nav-lbl" style="padding-top:6px">ARP ${esc(state.ata.numero)} <a href="#atas" title="Trocar de ata" style="float:right;text-transform:none;letter-spacing:0">trocar</a></div>`;
    h += ['painel', 'itens', 'empenhos', 'ordens', 'historico', 'config'].map(k => link(k, k === 'empenhos' ? state.empenhos.length : k === 'ordens' ? state.ordens.length : k === 'itens' ? state.itens.length : null)).join('') + '</div>';
  }
  h += lbl('Demandas') + link('demandas', alD ? String(alD) : demList().filter(demAberta).length) + link('gantt');
  h += lbl('Geral') + link('tv') + link('usuarios');
  return h;
}
function syncChip() {
  const ch = $('#syncChip');
  if (Store.mode === 'local') { ch.className = 'chip warn'; ch.innerHTML = `${ic('info', 13)} Dados só neste navegador`; ch.title = 'Configure o Firebase para compartilhar com a equipe (veja o README)'; }
  else if (!navigator.onLine) { ch.className = 'chip bad'; ch.innerHTML = `${ic('alert', 13)} Sem conexão — somente leitura`; ch.title = ''; }
  else { ch.className = 'chip good'; ch.innerHTML = `${ic('cloud', 13)} Nuvem · sincronizado`; ch.title = 'Alterações são gravadas na hora e aparecem para toda a equipe'; }
}
function render() {
  if (!Store.ready) return;
  let r = route();
  if (ROUTES[r].ata && !state) r = 'atas';
  if (r !== 'tv') stopTV();
  document.body.classList.toggle('tv-mode', r === 'tv');
  if (r === 'tv') { renderTV(); return; }
  $('#nav').innerHTML = navHtml(r);
  $('#pageTitle').textContent = ROUTES[r].t;
  const ata = !!ROUTES[r].ata;
  $('#btnUndo').style.display = $('#btnRedo').style.display = $('#btnExport').style.display = ata ? '' : 'none';
  $('#userBox').innerHTML = Store.mode === 'cloud' ? `${ic('user', 15)} <span>${esc(Store.nomeDe(Store.userEmail()))}</span><button class="icon-btn plain" title="Sair" onclick="Store.signOut()">${ic('logout', 15)}</button>` : `${ic('info', 15)} <span>Modo local</span>`;
  syncChip();
  let c = null;
  if (ata) {
    c = calc();
    const a = state.ata, vi = validInfo(a.vigenciaFim, alAta(a), true);
    $('#pageTitle').textContent = `${ROUTES[r].t} · ARP ${a.numero}`;
    $('#pageSub').innerHTML = `${esc(a.objeto)}${a.fornecedor ? ` · ${esc(a.fornecedor)}` : ''} · <span class="chip click ${vi ? vi.cls : 'warn'}" style="padding:1px 9px" onclick="ataValidadeForm()" title="Clique para alterar a vigência/validade da ARP">${ic('cal', 12)} ${vi ? 'ARP ' + vi.txt : 'informar validade da ARP'}</span>`;
    document.title = `ARP ${a.numero} · Controle`;
    $('#btnUndo').disabled = !undoStack.length; $('#btnRedo').disabled = !redoStack.length;
  } else {
    $('#pageSub').textContent = { home: 'Resumo das atas, demandas e prazos', atas: 'Escolha uma ata para ver o painel, empenhos e ordens de fornecimento', demandas: 'Responsáveis, prazos, checklist e andamento', gantt: 'Cronograma semanal das demandas', usuarios: '' }[r] || '';
    document.title = 'Controle de ARPs e Demandas';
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
  Store.normalizer('atas', (d, id) => normalizeState({ ...d, ataId: id }));
  Store.normalizer('demandas', (d, id) => normDemanda({ ...d, id }));
  Store.on((col, ids) => {
    if (col === 'atas' && state) {
      const s = Store.get('atas', state.ataId);
      if (!s) { closeAta(); toast('A ata que estava aberta foi excluída por outro usuário.', 'bad'); }
      else if (s !== state) { state = s; undoStack = []; redoStack = []; if (ids.includes(s.ataId) && s.updatedBy && s.updatedBy !== Store.userEmail()) toast(`ARP ${s.ata.numero} atualizada por ${Store.nomeDe(s.updatedBy)}.`, 'info'); }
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
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; const b = $('#btnInstall'); b.classList.remove('hidden'); b.onclick = async () => { deferred.prompt(); await deferred.userChoice; deferred = null; b.classList.add('hidden'); }; });
})();
