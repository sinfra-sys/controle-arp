'use strict';
/* =====================================================================
   Utilitários
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nfQ = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfM = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const nfP = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const r2 = x => { x = +x || 0; return Math.round(x * 100 + Math.sign(x) * 1e-6) / 100; };
const q = v => +v || 0;
const fq = x => nfQ.format(r2(x));
const fm = x => nfM.format(r2(x));
const fp = x => nfP.format(isFinite(x) ? x : 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '');
const sum = (arr, f) => arr.reduce((a, x) => a + (typeof f === 'function' ? f(x) : q(x[f])), 0);
function todayISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const fmtDate = iso => iso ? iso.split('-').reverse().join('/') : '—';
function daysUntil(iso) { if (!iso) return null; const [y, m, d] = iso.split('-').map(Number); const t = new Date(y, m - 1, d); const n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((t - n) / 864e5); }
/** Converte texto digitado (aceita vírgula decimal) em número. Retorna NaN se inválido. */
function parseNum(s) {
  s = String(s ?? '').trim().replace(/\s/g, '').replace(/^R\$/, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return +s;
}
const fmtIn = x => (q(x) ? String(r2(x)).replace('.', ',') : '');

const ICONS = {
  painel: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
  atas: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  itens: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  empenhos: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  ordens: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  historico: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  config: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
  open: '<path d="M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  clip: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.9 17.9A10 10 0 0 1 12 20C5 20 1 12 1 12a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h1.5a1.5 1.5 0 0 0 0-3H9v6M15 12v6"/>',
  archive: '<path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  demandas: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  gantt: '<path d="M3 3v18h18"/><path d="M7 7h8M9 11h10M7 15h6"/>',
  tv: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  cloud: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  play: '<path d="M5 3l14 9-14 9z"/>',
  pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  max: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  modelo: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
};
const ic = (n, s = 18) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;

/* =====================================================================
   Modelo de dados de uma ata
   ===================================================================== */
/* ---- Setores (atas e demandas podem pertencer a um ou mais setores) ---- */
const SEM_SETOR = 'Sem setor';
/** Caixas de seleção de setores para formulários. Lê de volta com lerSetores(). */
function setorPicker(id, sel = []) {
  const todos = [...new Set([...Store.setores(), ...sel])];
  return `<div class="setor-pick" id="${id}">${todos.map(s => `<label class="chk-pill"><input type="checkbox" value="${esc(s)}" ${sel.includes(s) ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>`;
}
const lerSetores = (id, root = document) => [...root.querySelectorAll(`#${id} input:checked`)].map(i => i.value);
const setorChips = arr => (arr || []).map(s => `<span class="chip setor">${ic('users', 11)} ${esc(s)}</span>`).join('');
/** Filtro de setor (select) usado nas telas de atas e demandas. */
function setorFiltro(id, val) {
  return `<select class="pill" id="${id}"><option value="">Todos os setores</option>${Store.setores().map(s => `<option value="${esc(s)}" ${val === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}<option value="-" ${val === '-' ? 'selected' : ''}>${SEM_SETOR}</option></select>`;
}
const passaSetor = (arr, f) => !f || (f === '-' ? !(arr || []).length : (arr || []).includes(f));

const DEFAULT_ATA = { nome: '', setores: [], numero: '', objeto: '', orgao: '', fornecedor: '', cnpj: '', endereco: '', representante: '', telefone: '', email: '', processo: '', pregao: '', dataAssinatura: '', prazoEntrega: '', vigenciaInicio: '', vigenciaFim: '', alertaPct: 20, alertaDias: 60, arquivada: false };
/** Título da ata: ARP + nome + número (ex.: ARP Persianas 08/2026). */
const arpTitulo = a => 'ARP ' + (a && a.nome ? a.nome.trim() + ' ' : '') + (a ? a.numero : '');
const STATUS = { emitida: 'Emitida', entregue: 'Entregue', paga: 'Paga / liquidada' };
const UNIDADES = ['un', 'm', 'm²', 'm³', 'kg', 'g', 'L', 'mL', 'cx', 'pç', 'par', 'rolo', 'pct', 'conjunto', 'kit', 'h', 'diária', 'mês', 'serviço', 'unidade'];
/** Antecedência PADRÃO dos alertas, em dias. Cada ARP, NE, OF e demanda pode ter a sua. */
const ALERTA_PADRAO = { ata: 60, ne: 60, of: 14, demanda: 7 };

/* =====================================================================
   Estado da tela, desfazer/refazer e gravação
   ---------------------------------------------------------------------
   Os dados ficam no Store (nuvem ou navegador). "state" é a ata ABERTA
   — o mesmo objeto guardado no Store. Toda alteração passa por commit(),
   que guarda um retrato para desfazer, registra no histórico e grava.
   ===================================================================== */
let state = null;
let undoStack = [], redoStack = [];
const SETTINGS_KEY = 'arp-web-settings';
let settings = { currentAta: null, tvSegundos: 12, mostrarArquivadas: false };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { /* sem localStorage */ }
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignora */ } };
const ui = { ofSearch: '', ofEmp: '', ofStatus: '', empSearch: '', demSearch: '', demResp: '', demStatus: '', demSetor: '', demVista: 'quadro', ataSearch: '', ataSetor: '' };

function normalizeState(s) {
  s = s || {};
  s.version = 2;
  s.ataId = s.ataId || uid();
  s.ata = { ...DEFAULT_ATA, ...(s.ata || {}) };
  if (!Array.isArray(s.ata.setores)) s.ata.setores = [];
  s.itens = (s.itens || []).map(i => ({ id: +i.id, nome: i.nome || shortName(i.descricao) || ('Item ' + i.id), descricao: i.descricao || '', unidade: i.unidade || 'un', quantidade: r2(i.quantidade), preco: r2(i.preco), campos: normCampos(i.campos) }));
  // versão anterior: campos eram da ata inteira → passam para cada item (mesmos ids, preserva as OFs)
  if (s.ata.campos && s.ata.campos.length) { const cs = normCampos(s.ata.campos); s.itens.forEach(i => { if (!i.campos.length) i.campos = JSON.parse(JSON.stringify(cs)); }); }
  delete s.ata.campos;
  s.empenhos = (s.empenhos || []).map(e => ({ id: e.id || uid(), numero: String(e.numero || ''), data: e.data || '', validade: e.validade || '', alertaDias: e.alertaDias ?? '', processo: e.processo || '', obs: e.obs || '', arquivada: !!e.arquivada, contrato: e.contrato || '', epContrato: e.epContrato || '', epNE: e.epNE || '', quantidades: cleanQ(e.quantidades) }));
  s.ordens = (s.ordens || []).map(o => ({ id: o.id || uid(), numero: String(o.numero || ''), empenhoId: o.empenhoId, data: o.data || '', prazo: o.prazo || o.validade || '', validade: o.prazo || o.validade || '', alertaDias: o.alertaDias ?? '', status: STATUS[o.status] ? o.status : 'emitida', local: o.local || '', obs: o.obs || '', arquivada: !!o.arquivada, quantidades: cleanQ(o.quantidades), subitens: normSubitens(o.subitens), ...(o.sei ? { sei: o.sei } : {}) }));
  s.log = Array.isArray(s.log) ? s.log.slice(-500) : [];
  return s;
}
function cleanQ(m) { const o = {}; for (const k in (m || {})) { const v = r2(m[k]); if (v) o[k] = v; } return o; }
function shortName(desc) {
  if (!desc) return '';
  let t = String(desc).replace(/^fornecimento\s+de\s+/i, '').split(/[,;]/)[0].trim();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return t.length > 42 ? t.slice(0, 40) + '…' : t;
}
/** Todas as atas (id → estado). */
const atasMap = () => Store.all('atas');
function atasList(incluirArquivadas = settings.mostrarArquivadas) {
  return Object.values(atasMap()).filter(s => incluirArquivadas || !s.ata.arquivada)
    .sort((a, b) => (a.ata.arquivada - b.ata.arquivada) || b.ata.numero.localeCompare(a.ata.numero, 'pt-BR', { numeric: true }));
}
/** Abre uma ata e vai para a página indicada. */
function openAta(id, goTo = 'painel') {
  const s = Store.get('atas', id); if (!s) return;
  state = s; undoStack = []; redoStack = [];
  settings.currentAta = id; saveSettings();
  ui.ofSearch = ui.ofEmp = ui.ofStatus = ui.empSearch = '';
  if (location.hash.slice(1) !== goTo) location.hash = goTo; else render();
}
const switchAta = openAta;
function closeAta() { state = null; undoStack = []; redoStack = []; settings.currentAta = null; saveSettings(); }
function withState(s, fn) { const prev = state; state = s; try { return fn(); } finally { state = prev; } }
function addLog(msg, s = state) { s.log.push({ ts: Date.now(), msg, by: Store.userName() }); if (s.log.length > 500) s.log.shift(); }

/** Grava a ata (padrão: a aberta). Trata conflito de edição simultânea. */
async function saveAta(s = state) {
  try { await Store.put('atas', s.ataId, s); }
  catch (e) {
    if (e.code === 'conflict') {
      toast('Outra pessoa alterou esta ata ao mesmo tempo. Sua última alteração NÃO foi gravada; os dados foram atualizados — refaça a alteração.', 'bad');
      if (state && state.ataId === s.ataId) { state = Store.get('atas', s.ataId); undoStack = []; redoStack = []; }
    } else { console.error(e); toast('Não foi possível gravar: ' + (e.message || e), 'bad'); }
    render();
  }
}
function commit(msg, fn) {
  if (!Store.canWrite()) { toast('Sem conexão com a nuvem: alterações bloqueadas até a internet voltar.', 'bad'); return; }
  undoStack.push(JSON.stringify(state)); if (undoStack.length > 100) undoStack.shift();
  redoStack = [];
  fn(state);
  addLog(msg);
  render(); saveAta();
}
function restoreSnap(json) { const rev = state.rev; const s = normalizeState(JSON.parse(json)); s.rev = rev; state = s; render(); saveAta(); }
function undo() { if (!state || !undoStack.length) return; redoStack.push(JSON.stringify(state)); restoreSnap(undoStack.pop()); toast('Ação desfeita', 'info'); }
function redo() { if (!state || !redoStack.length) return; undoStack.push(JSON.stringify(state)); restoreSnap(redoStack.pop()); toast('Ação refeita', 'info'); }
/** Cria/substitui uma ata e a abre. */
async function installAta(ns, { logMsg } = {}) {
  ns.ataId = ns.ataId || uid();
  if (logMsg) addLog(logMsg, ns);
  await saveAta(ns);
  if (Store.get('atas', ns.ataId)) openAta(ns.ataId);
}
async function arquivarAta(id, v = true) {
  const s = Store.get('atas', id); if (!s) return;
  if (v && !await confirmDialog(`Arquivar a <b>${esc(arpTitulo(s.ata))}</b>? Ela sai da lista principal, dos alertas e do modo TV, mas os dados continuam guardados. Você pode desarquivar quando quiser.`, { title: 'Arquivar ata', ok: 'Arquivar' })) return;
  s.ata.arquivada = v; addLog(v ? 'Ata arquivada' : 'Ata desarquivada', s);
  await saveAta(s);
  if (v && state && state.ataId === id) { closeAta(); location.hash = 'atas'; }
  render(); toast(`${arpTitulo(s.ata)} ${v ? 'arquivada' : 'desarquivada'}.`, 'good');
}
async function excluirAta(id) {
  const s = Store.get('atas', id); if (!s) return;
  if (!Store.isAdmin()) { toast('Somente administradores podem excluir atas. Use “Arquivar”.', 'bad'); return; }
  if (!await confirmDialog(`Excluir <b>definitivamente</b> a ${esc(arpTitulo(s.ata))} (${s.empenhos.length} NE, ${s.ordens.length} OF)?<br><br><b>Não é possível desfazer.</b> Se tiver dúvida, exporte a planilha antes.`, { title: 'Excluir ata', ok: 'Excluir definitivamente', danger: true })) return;
  try { await Store.del('atas', id); } catch (e) { toast('Não foi possível excluir: ' + e.message, 'bad'); return; }
  if (state && state.ataId === id) closeAta();
  location.hash = 'atas'; render(); toast(`${arpTitulo(s.ata)} excluída.`);
}

/* =====================================================================
   Cálculos de saldo
   ===================================================================== */
const itemById = id => state.itens.find(i => i.id === +id);
const empById = id => state.empenhos.find(e => e.id === id);
function ofValue(o) { return r2(sum(state.itens, it => r2(q(o.quantidades[it.id]) * it.preco))); }
/** Arquivada: os prazos param de contar (sem alertas/atrasos), mas os valores continuam no saldo. */
const ofArq = o => !!(o && (o.arquivada || state.empenhos.find(e => e.id === o.empenhoId)?.arquivada));
function isLate(o) { return !ofArq(o) && o.status === 'emitida' && o.prazo && daysUntil(o.prazo) < 0; }
/** Dias de antecedência do alerta de cada documento (campo vazio = padrão). */
const dflt = (v, d) => (v === '' || v == null || isNaN(+v)) ? d : +v;
const alAta = a => dflt(a?.alertaDias, ALERTA_PADRAO.ata);
const alNE = e => dflt(e?.alertaDias, ALERTA_PADRAO.ne);
const alOF = o => dflt(o?.alertaDias, ALERTA_PADRAO.of);
const daysLabel = d => d < 0 ? `vencida há ${-d} dia${d < -1 ? 's' : ''}` : d === 0 ? 'vence hoje' : `${d} dia${d > 1 ? 's' : ''}`;
/** Situação de uma data de validade. Dentro da janela de alerta fica amarelo, ou vermelho se red=true. */
function validInfo(iso, warnDays = 30, red = false) {
  const d = daysUntil(iso); if (d == null) return null;
  const inWin = d >= 0 && d <= warnDays;
  return {
    d, cls: d < 0 ? 'bad' : inWin ? (red ? 'bad' : 'warn') : 'good',
    txt: d < 0 ? `vencida em ${fmtDate(iso)}` : d === 0 ? `vence hoje (${fmtDate(iso)})` : inWin ? `vence em ${d} dia${d > 1 ? 's' : ''} — ${fmtDate(iso)}` : `válida até ${fmtDate(iso)} (${d} dias)`
  };
}
const validChip = (iso, warnDays, red) => { const v = validInfo(iso, warnDays, red); return v ? `<span class="chip ${v.cls}">${ic('cal', 12)} ${v.txt}</span>` : ''; };
const neEncerrada = ce => ce.vs <= 0.005 && ce.ofs.every(o => o.status !== 'emitida');
/**
 * Lista de alertas URGENTES (vermelhos) da ata aberta: usada nos badges,
 * na página inicial e no modo TV. Cada item: { tipo, titulo, det, dias }.
 */
function urgentList(c) {
  const out = [], a = state.ata;
  consistency(c).forEach(x => out.push({ tipo: 'inconsistencia', titulo: 'Inconsistência', det: x }));
  const dv = daysUntil(a.vigenciaFim);
  // só avisa ANTES do vencimento; depois de vencida a ata não gera alerta (novos empenhos ficam bloqueados)
  if (!a.arquivada && dv != null && dv >= 0 && dv <= alAta(a)) out.push({ tipo: 'arp', titulo: `${arpTitulo(a)} vence em ${daysLabel(dv)}`, det: `Validade ${fmtDate(a.vigenciaFim)} · saldo livre ${fm(c.T.vl)}`, dias: dv });
  c.emps.forEach(ce => {
    const d = daysUntil(ce.e.validade); if (ce.e.arquivada || d == null || neEncerrada(ce) || d > alNE(ce.e)) return;
    out.push({ tipo: 'ne', titulo: d < 0 ? `Contrato da NE ${ce.e.numero} vencido` : `Contrato da NE ${ce.e.numero} vence em ${daysLabel(d)}`, det: `${arpTitulo(a)} · validade ${fmtDate(ce.e.validade)} · a executar ${fm(ce.vs)}`, dias: d });
  });
  state.ordens.filter(o => o.status === 'emitida' && !ofArq(o)).forEach(o => {
    // prazo de entrega = validade da OF
    const d = daysUntil(o.prazo);
    if (d != null && d < 0) out.push({ tipo: 'atraso', titulo: `OF ${o.numero} com entrega atrasada`, det: `${arpTitulo(a)} · NE ${empById(o.empenhoId)?.numero || '?'} · prazo ${fmtDate(o.prazo)} · ${fm(ofValue(o))}`, dias: d });
    else if (d != null && d <= alOF(o)) out.push({ tipo: 'of', titulo: `OF ${o.numero}: entrega em ${daysLabel(d)}`, det: `${arpTitulo(a)} · NE ${empById(o.empenhoId)?.numero || '?'} · prazo ${fmtDate(o.prazo)} · ${fm(ofValue(o))}`, dias: d });
  });
  return out;
}
const urgentCount = c => urgentList(c).length;
const empExpired = e => !e.arquivada && e.validade && daysUntil(e.validade) < 0;

function calc() {
  const empMap = {};
  const emps = state.empenhos.map(e => {
    const ofs = state.ordens.filter(o => o.empenhoId === e.id);
    const linhas = state.itens.map(it => {
      const qe = r2(q(e.quantidades[it.id]));
      const qx = r2(sum(ofs, o => q(o.quantidades[it.id])));
      return { it, qe, qx, saldo: r2(qe - qx), ve: r2(qe * it.preco), vx: r2(qx * it.preco) };
    });
    const ve = r2(sum(linhas, 've')), vx = r2(sum(linhas, 'vx'));
    const r = { e, ofs, linhas, ve, vx, vs: r2(ve - vx), pct: ve ? vx / ve : 0 };
    empMap[e.id] = r; return r;
  });
  const itens = state.itens.map((it, i) => {
    const emp = r2(sum(emps, ce => ce.linhas[i].qe));
    const exe = r2(sum(emps, ce => ce.linhas[i].qx));
    const vc = r2(it.quantidade * it.preco), ve = r2(emp * it.preco), vx = r2(exe * it.preco);
    return { it, contr: it.quantidade, emp, exe, livre: r2(it.quantidade - emp), aexe: r2(emp - exe), vc, ve, vx, vl: r2(vc - ve), va: r2(ve - vx) };
  });
  const T = { vc: r2(sum(itens, 'vc')), ve: r2(sum(itens, 've')), vx: r2(sum(itens, 'vx')) };
  T.vl = r2(T.vc - T.ve); T.va = r2(T.ve - T.vx);
  return { emps, empMap, itens, T };
}

/** Verifica inconsistências gerais (úteis após importar uma planilha editada manualmente). */
function consistency(c) {
  const out = [];
  c.itens.forEach(ci => { if (ci.emp > ci.contr + 1e-9) out.push(`Item ${ci.it.id} (${ci.it.nome}): empenhado ${fq(ci.emp)} ${ci.it.unidade} ultrapassa a ata (${fq(ci.contr)}).`); });
  c.emps.forEach(ce => ce.linhas.forEach(l => { if (l.qx > l.qe + 1e-9) out.push(`NE ${ce.e.numero}, item ${l.it.id}: OFs somam ${fq(l.qx)} ${l.it.unidade}, acima do empenhado (${fq(l.qe)}).`); }));
  state.ordens.forEach(o => { if (!empById(o.empenhoId)) out.push(`OF ${o.numero} sem nota de empenho válida.`); });
  return out;
}

/* ---------- validações dos formulários ---------- */
function checkEmpenho(d, editId) {
  const errs = [], rows = {};
  if (!d.numero.trim()) errs.push('Informe o número da nota de empenho.');
  else if (state.empenhos.some(e => e.id !== editId && norm(e.numero) === norm(d.numero))) errs.push(`Já existe a nota de empenho ${d.numero}.`);
  // regras de datas
  const a = state.ata;
  if (d.validade && d.data && d.validade < d.data) errs.push('A validade da NE não pode ser anterior à data de emissão.');
  if (d.data && a.vigenciaFim && d.data > a.vigenciaFim) errs.push(`A NE não pode ser emitida após a validade da ARP (${fmtDate(a.vigenciaFim)}).`);
  if (d.data && a.vigenciaInicio && d.data < a.vigenciaInicio) errs.push(`A NE não pode ser emitida antes do início da vigência da ARP (${fmtDate(a.vigenciaInicio)}).`);
  let total = 0;
  state.itens.forEach(it => {
    const v = d.quantidades[it.id];
    const outros = r2(sum(state.empenhos.filter(e => e.id !== editId), e => q(e.quantidades[it.id])));
    const disp = r2(it.quantidade - outros);
    const exec = editId ? r2(sum(state.ordens.filter(o => o.empenhoId === editId), o => q(o.quantidades[it.id]))) : 0;
    const row = { disp, exec, err: null };
    if (isNaN(v)) row.err = 'Valor inválido';
    else if (v < 0) row.err = 'Não pode ser negativo';
    else if (v > disp + 1e-9) row.err = `Ultrapassa o saldo da ata em ${fq(v - disp)} ${it.unidade}`;
    else if (v < exec - 1e-9) row.err = `Abaixo do já executado em OFs (${fq(exec)})`;
    if (row.err) errs.push(`Item ${it.id} — ${it.nome}: ${row.err.toLowerCase()}.`);
    if (!isNaN(v)) total += v;
    rows[it.id] = row;
  });
  return { errs, rows, empty: total <= 0 };
}
function checkOF(d, editId) {
  const errs = [], rows = {};
  const e = empById(d.empenhoId);
  if (!e) errs.push('Selecione a nota de empenho.');
  if (!d.numero.trim()) errs.push('Informe o número da ordem de fornecimento.');
  else if (state.ordens.some(o => o.id !== editId && norm(o.numero) === norm(d.numero))) errs.push(`Já existe a OF ${d.numero}.`);
  // regras de datas
  if (e && d.data && e.validade && d.data > e.validade) errs.push(`A OF não pode ser emitida após a validade da NE ${e.numero} (${fmtDate(e.validade)}).`);
  if (e && d.data && e.data && d.data < e.data) errs.push(`A OF não pode ser emitida antes da NE ${e.numero} (${fmtDate(e.data)}).`);
  if (d.prazo && d.data && d.prazo < d.data) errs.push('O prazo de entrega não pode ser anterior à data de emissão.');
  let total = 0;
  state.itens.forEach(it => {
    const v = d.quantidades[it.id];
    const qe = e ? r2(q(e.quantidades[it.id])) : 0;
    const outras = e ? r2(sum(state.ordens.filter(o => o.empenhoId === e.id && o.id !== editId), o => q(o.quantidades[it.id]))) : 0;
    const disp = r2(qe - outras);
    const row = { qe, outras, disp, err: null };
    if (isNaN(v)) row.err = 'Valor inválido';
    else if (v < 0) row.err = 'Não pode ser negativo';
    else if (v > disp + 1e-9) row.err = qe ? `Ultrapassa o saldo do empenho em ${fq(v - disp)} ${it.unidade}` : 'Item não empenhado nesta NE';
    if (row.err) errs.push(`Item ${it.id} — ${it.nome}: ${row.err.toLowerCase()}.`);
    if (!isNaN(v)) total += v;
    rows[it.id] = row;
  });
  return { errs, rows, empty: total <= 0 };
}
function nextOFNumber() {
  const y = new Date().getFullYear();
  let max = 0;
  state.ordens.forEach(o => { const m = /^(\d+)\s*\/\s*(\d{4})$/.exec(o.numero.trim()); if (m && +m[2] === y) max = Math.max(max, +m[1]); });
  return String(max + 1).padStart(2, '0') + '/' + y;
}

/* =====================================================================
   UI genérica: toast, tooltip, modal, confirmação
   ===================================================================== */
function toast(msg, kind = '', action) {
  const t = document.createElement('div');
  t.className = 'toast ' + (kind || '');
  t.innerHTML = `${ic(kind === 'bad' ? 'alert' : kind === 'good' ? 'check' : 'info', 16)}<span style="flex:1">${esc(msg)}</span>`;
  if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { action.fn(); t.remove(); }; t.appendChild(b); }
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 7000 : 4000);
}
const tip = $('#tip');
document.addEventListener('mouseover', e => {
  const t = e.target.closest('[data-tip]');
  if (!t) { tip.classList.remove('show'); return; }
  tip.innerHTML = t.dataset.tip; tip.classList.add('show');
});
document.addEventListener('mousemove', e => {
  if (!tip.classList.contains('show')) return;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let x = e.clientX + 14, y = e.clientY + 14;
  if (x + w > innerWidth - 8) x = e.clientX - w - 14;
  if (y + h > innerHeight - 8) y = e.clientY - h - 14;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
const tipRow = (color, label, value) => `<div class="tr"><span>${color ? `<i style="background:${color}"></i>` : ''}${label}</span><b>${value}</b></div>`;

let modalOnClose = null;
function openModal({ title, sub = '', body, foot = '', wide = false, onMount, dismissable = false }) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="overlay"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
    <div class="modal-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="icon-btn plain" data-close title="Fechar (Esc)">${ic('x')}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
  $$('[data-close]', root).forEach(b => b.onclick = closeModal);
  if (dismissable) $('.overlay', root).addEventListener('mousedown', e => { if (e.target.classList.contains('overlay')) closeModal(); });
  const m = $('.modal', root);
  onMount && onMount(m);
  // no celular não foca sozinho (evita abrir o teclado por cima do formulário)
  if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => { const f = $('input:not([type=hidden]):not(:disabled),select,textarea', m); f && f.focus(); }, 40);
  return m;
}
function closeModal() { $('#modalRoot').innerHTML = ''; const f = modalOnClose; modalOnClose = null; f && f(); }
const modalOpen = () => !!$('#modalRoot .overlay');
function confirmDialog(msg, { title = 'Confirmar', ok = 'Confirmar', danger = false } = {}) {
  return new Promise(res => {
    modalOnClose = () => res(false);
    openModal({
      title, body: `<p style="margin:4px 0 6px;line-height:1.55">${msg}</p>`, dismissable: true,
      foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" id="cOk">${ok}</button>`,
      onMount: m => { const b = $('#cOk', m); b.onclick = () => { modalOnClose = null; closeModal(); res(true); }; setTimeout(() => b.focus(), 50); }
    });
  });
}

/** Texto sem acentos e em minúsculas (para buscas). */
const norm2 = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const searchKey = it => norm2(`${it.id} item ${it.id} ${it.nome} ${it.descricao}`);
/** Barra de busca de itens usada nos formulários de NE e OF. */
const itemSearchBar = () => `<div class="toolbar" style="margin-bottom:10px"><label class="search" style="min-width:300px">${ic('search', 16)}<input class="iBusca" placeholder="Buscar item por número, nome ou descrição…" autocomplete="off"></label><label class="chk"><input type="checkbox" class="iSo"> Só itens com quantidade</label><span class="muted iCount" style="font-size:12px"></span></div>`;
function wireItemSearch(m) {
  const b = $('.iBusca', m), so = $('.iSo', m);
  const apply = () => {
    const t = norm2(b.value.trim()), only = so.checked; let vis = 0, tot = 0;
    $$('tbody tr[data-id]', m).forEach(tr => {
      tot++;
      const inp = $('.qin', tr), has = inp && parseNum(inp.value) > 0;
      const ok = (!t || t.split(/\s+/).every(w => tr.dataset.s.includes(w))) && (!only || has);
      tr.style.display = ok ? '' : 'none'; if (ok) vis++;
      const sr = tr.nextElementSibling; if (sr && sr.classList.contains('sub-row')) sr.style.display = ok ? '' : 'none';
    });
    $('.iCount', m).textContent = vis < tot ? `${vis} de ${tot} itens` : `${tot} itens`;
  };
  b.oninput = apply; so.onchange = apply;
  // Enter na busca pula para a quantidade do primeiro item encontrado
  b.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return; ev.preventDefault(); ev.stopPropagation();
    const first = $$('tbody tr[data-id]', m).find(tr => tr.style.display !== 'none');
    const i = first && $('.qin:not(:disabled)', first); if (i) { i.focus(); i.select(); }
  });
  apply(); return apply;
}
const avisosHtml = av => av && av.length ? `<div class="alert warn" style="margin-bottom:14px">${ic('info', 18)}<div><b>Confira os dados lidos do PDF</b>${av.map(esc).join('<br>')}</div></div>` : '';

/* =====================================================================
   Formulário: Nota de Empenho  (pre = dados lidos de um PDF)
   ===================================================================== */
/** ARP com vigência encerrada: não aceita novos empenhos. */
const ataVencida = (a = state.ata) => !!a?.vigenciaFim && daysUntil(a.vigenciaFim) < 0;
function bloqueioVencida(doc = 'nota de empenho') {
  if (!ataVencida()) return false;
  toast(`Vigência da ${arpTitulo(state.ata)} encerrada em ${fmtDate(state.ata.vigenciaFim)}: não é possível emitir nova ${doc}.`, 'bad');
  return true;
}
/** Situação da vigência da ARP: vencida vira chip neutro (sem alerta). */
function ataVi(a) {
  const v = validInfo(a.vigenciaFim, alAta(a), true); if (!v) return null;
  return v.d < 0 ? { ...v, cls: '', txt: `vigência encerrada em ${fmtDate(a.vigenciaFim)}` } : v;
}
function empenhoForm(editId, pre = null) {
  if (!editId && bloqueioVencida()) return;
  const e = editId ? empById(editId) : null;
  const base = e || pre || {};
  const ofsCount = e ? state.ordens.filter(o => o.empenhoId === e.id).length : 0;
  const rows = state.itens.map(it => `<tr data-id="${it.id}" data-s="${esc(searchKey(it))}">
      <td><b>${it.id}. ${esc(it.nome)}</b><small>${esc(it.unidade)} · ${fm(it.preco)} / ${esc(it.unidade)}</small></td>
      <td class="num disp"></td>
      <td class="num exec"></td>
      <td class="num"><div class="qty-in"><input class="qin" data-id="${it.id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${fmtIn(base.quantidades?.[it.id])}"><button type="button" class="mini" data-max="${it.id}" title="Usar todo o saldo disponível">máx</button></div><div class="row-err"></div></td>
      <td class="num val"></td>
      <td class="num after"></td></tr>`).join('');
  openModal({
    wide: true,
    title: e ? `Editar nota de empenho ${esc(e.numero)}` : pre ? 'Nova nota de empenho (lida do PDF)' : 'Nova nota de empenho',
    sub: `Informe as quantidades empenhadas de cada item. O sistema impede ultrapassar o saldo da ${esc(arpTitulo(state.ata))}.`,
    body: `${avisosHtml(pre?.avisos)}<div class="form-grid">
        <label class="field"><span>Número da NE *</span><input id="fNum" value="${esc(base.numero || '')}" placeholder="ex.: 1234/${new Date().getFullYear()}"></label>
        <label class="field"><span>Data de emissão</span><input id="fData" type="date" value="${base.data || todayISO()}"></label>
        <label class="field"><span>Validade do contrato</span><input id="fVal" type="date" value="${base.validade || ''}"><span class="hint">Contrato vinculado a esta NE</span></label>
        <label class="field"><span>Alertar quantos dias antes</span><input id="fAl" type="number" min="0" value="${esc(base.alertaDias ?? '')}" placeholder="${ALERTA_PADRAO.ne} (padrão)"></label>
        <label class="field span2"><span>Processo (SEI)</span><input id="fProc" value="${esc(base.processo || '')}"></label>
        <label class="field span2"><span>Observações</span><input id="fObs" value="${esc(base.obs || '')}" placeholder="Setor, finalidade, etc."></label>
      </div>
      ${itemSearchBar()}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Item</th><th class="num">Disponível na ata</th><th class="num">${e ? 'Já executado (OFs)' : ''}</th><th class="num">Quantidade empenhada</th><th class="num">Valor</th><th class="num">Saldo da ata após</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="form-summary"><ul class="err-list" id="fErrs"></ul><div class="total-box">Total da nota de empenho<b id="fTotal">R$ 0,00</b>${pre?.valorPdf ? `<small>No PDF: ${fm(pre.valorPdf)}</small>` : ''}</div></div>`,
    foot: `<span class="grow">${e && ofsCount ? `${ofsCount} OF(s) vinculada(s) — quantidades não podem ficar abaixo do executado.` : 'Dica: <kbd>Ctrl</kbd>+<kbd>Enter</kbd> salva.'}</span><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="fSave">${ic('save', 16)} Salvar empenho</button>`,
    onMount: m => {
      let tried = false;
      const read = () => {
        const quantidades = {};
        $$('.qin', m).forEach(i => { const v = parseNum(i.value); quantidades[i.dataset.id] = isNaN(v) ? NaN : r2(v); });
        const al = $('#fAl', m).value.trim();
        return { numero: $('#fNum', m).value.trim(), data: $('#fData', m).value, validade: $('#fVal', m).value, alertaDias: al === '' ? '' : Math.max(0, Math.round(+al)), processo: $('#fProc', m).value.trim(), obs: $('#fObs', m).value.trim(), quantidades };
      };
      const update = () => {
        const d = read(), chk = checkEmpenho(d, editId);
        let total = 0;
        state.itens.forEach(it => {
          const tr = $(`tr[data-id="${it.id}"]`, m), row = chk.rows[it.id], v = d.quantidades[it.id];
          const val = isNaN(v) ? 0 : r2(v * it.preco); total += val;
          $('.disp', tr).textContent = `${fq(row.disp)} ${it.unidade}`;
          $('.exec', tr).textContent = e ? `${fq(row.exec)} ${it.unidade}` : '';
          $('.val', tr).textContent = fm(val);
          const after = r2(row.disp - (isNaN(v) ? 0 : v));
          const a = $('.after', tr); a.textContent = `${fq(after)} ${it.unidade}`; a.classList.toggle('neg', after < 0);
          $('.qin', tr).classList.toggle('err', !!row.err);
          $('.row-err', tr).textContent = row.err || '';
          tr.classList.toggle('row-err', !!row.err);
        });
        $('#fTotal', m).textContent = fm(total);
        const errs = [...chk.errs]; if (chk.empty && tried) errs.push('Informe a quantidade de pelo menos um item.');
        $('#fErrs', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        $('#fSave', m).disabled = chk.errs.length > 0;
        return { d, chk };
      };
      m.addEventListener('input', ev => {
        const t = ev.target; if (!t.classList.contains('sub-in')) return;
        const s = subs[t.dataset.it]?.[+t.dataset.i]; if (!s) return;
        const k = t.dataset.k;
        if (k === 'desc') s.desc = t.value; else if (k === 'qtd') s.qtd = campoNum(t.value) ?? 0; else s.v[k.slice(2)] = t.value;
        recalcSubs();
      });
      m.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return;
        const add = b.dataset.subadd, rm = b.dataset.subrm, dup = b.dataset.subdup;
        if (add) { const l = (subs[add] ||= []); l.push(novoSub(add, l[l.length - 1])); drawBox(add); update(); $$(`[data-box="${add}"] .sub-in[data-k="desc"]`, m).pop()?.focus(); }
        if (rm) { const [id, i] = rm.split(':'); subs[id].splice(+i, 1); drawBox(id); update(); }
        if (dup) { const [id, i] = dup.split(':'); const c = JSON.parse(JSON.stringify(subs[id][+i])); c.id = uid(); subs[id].splice(+i + 1, 0, c); drawBox(id); update(); }
      });
      m.addEventListener('input', update);
      $$('[data-max]', m).forEach(b => b.onclick = () => {
        const id = b.dataset.max, inp = $(`.qin[data-id="${id}"]`, m);
        const row = checkEmpenho(read(), editId).rows[id];
        inp.value = fmtIn(Math.max(0, row.disp)); update(); inp.focus();
      });
      const save = () => {
        tried = true;
        const { d, chk } = update();
        if (chk.errs.length || chk.empty) { toast('Corrija os erros antes de salvar.', 'bad'); return; }
        const quantidades = cleanQ(d.quantidades);
        const rec = { numero: d.numero, data: d.data, validade: d.validade, alertaDias: d.alertaDias, processo: d.processo, obs: d.obs, quantidades };
        if (e) commit(`Nota de empenho ${d.numero} alterada`, s => Object.assign(s.empenhos.find(x => x.id === editId), rec));
        else commit(`Nota de empenho ${d.numero} criada${pre ? ' a partir de PDF' : ''} (${fm(sum(state.itens, it => q(quantidades[it.id]) * it.preco))})`, s => s.empenhos.push({ id: uid(), ...rec }));
        closeModal(); toast(`Nota de empenho ${d.numero} salva.`, 'good');
      };
      $('#fSave', m).onclick = save;
      m.addEventListener('keydown', ev => {
        // Enter num subitem cria o próximo (copiando anotação, cor etc.)
        if (ev.key === 'Enter' && !ev.ctrlKey && ev.target.classList.contains('sub-in')) {
          ev.preventDefault(); const id = ev.target.dataset.it, l = subs[id]; l.splice(+ev.target.dataset.i + 1, 0, novoSub(id, l[+ev.target.dataset.i])); drawBox(id); update();
          const nx = $(`[data-box="${id}"] tr[data-si="${+ev.target.dataset.i + 1}"] .sub-in.num`, m); nx && nx.focus(); return;
        }
        if (ev.key === 'Enter' && (ev.ctrlKey || (ev.target.tagName === 'INPUT' && ev.target.type !== 'date'))) { ev.preventDefault(); save(); } });
      const filt = wireItemSearch(m);
      m.addEventListener('input', ev => { if (ev.target.classList.contains('qin')) { /* mantém filtro "só com quantidade" atualizado */ } });
      if (pre) { $('.iSo', m).checked = true; filt(); }
      update();
    }
  });
}

/* =====================================================================
   Formulário: Ordem de Fornecimento
   ===================================================================== */
function ofForm(editId, opts = {}) {
  if (!state.empenhos.length) { toast('Cadastre uma nota de empenho antes de emitir ordens de fornecimento.', 'bad'); return; }
  const o = editId ? state.ordens.find(x => x.id === editId) : null;
  const base = o || opts.copyFrom || opts.pre || null;
  const c = calc();
  let empId = o?.empenhoId || opts.empenhoId || base?.empenhoId || [...c.emps].sort((a, b) => (empExpired(a.e) - empExpired(b.e)) || (b.vs - a.vs))[0].e.id;
  const empOpts = c.emps.map(ce => `<option value="${ce.e.id}">NE ${esc(ce.e.numero)} — saldo ${fm(ce.vs)}${ce.e.validade ? (empExpired(ce.e) ? ' — VENCIDA em ' : ' — válida até ') + fmtDate(ce.e.validade) : ''}</option>`).join('');
  openModal({
    wide: true,
    title: o ? `Editar ordem de fornecimento ${esc(o.numero)}` : (opts.copyFrom ? `Duplicar OF ${esc(opts.copyFrom.numero)}` : 'Nova ordem de fornecimento'),
    sub: 'Só aparecem os itens empenhados na NE escolhida. As quantidades não podem ultrapassar o saldo dela.',
    body: `${avisosHtml(opts.pre?.avisos)}<div class="form-grid">
        <label class="field span2"><span>Nota de empenho *</span><select id="fEmp">${empOpts}</select></label>
        <label class="field"><span>Número da OF *</span><input id="fNum" value="${esc(o?.numero || opts.pre?.numero || nextOFNumber())}"></label>
        <label class="field"><span>Situação</span><select id="fStatus">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${(o?.status || 'emitida') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>Data de emissão</span><input id="fData" type="date" value="${o?.data || opts.pre?.data || todayISO()}"></label>
        <label class="field"><span>Prazo de entrega (validade da OF)</span><input id="fPrazo" type="date" value="${o?.prazo || opts.pre?.prazo || opts.pre?.validade || ''}"></label>
        <label class="field"><span>Alertar quantos dias antes</span><input id="fAl" type="number" min="0" value="${esc(o?.alertaDias ?? '')}" placeholder="${ALERTA_PADRAO.of} (padrão)"></label>
        <label class="field span2"><span>Local / setor de entrega</span><input id="fLocal" value="${esc(base?.local || '')}" placeholder="ex.: Bloco B — 2º andar"></label>
        <label class="field span2"><span>Observações</span><input id="fObs" value="${esc(o?.obs || '')}"></label>
      </div>
      ${itemSearchBar()}
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Item</th><th class="num">Empenhado</th><th class="num">Outras OFs</th><th class="num">Saldo no empenho</th><th class="num">Quantidade da OF</th><th class="num">Valor</th></tr></thead><tbody id="fRows"></tbody></table></div>
      <div class="form-summary"><ul class="err-list" id="fErrs"></ul><div class="total-box">Total da OF<b id="fTotal">R$ 0,00</b></div></div>`,
    foot: `<span class="grow">Dica: busque o item, tecle <kbd>Enter</kbd> e digite a quantidade · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> salva.</span><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="fSave">${ic('save', 16)} Salvar OF</button>`,
    onMount: m => {
      let tried = false, filt = null;
      const sel = $('#fEmp', m); sel.value = empId;
      // subitens (1.1, 1.2…) com os campos definidos no item; a quantidade do item é a soma deles
      const cmp = id => itemOf(id)?.campos || [];
      const subs = JSON.parse(JSON.stringify(normSubitens(base?.subitens)));
      const itemOf = id => state.itens.find(i => i.id === +id);
      const novoSub = (id, de) => ({ id: uid(), desc: de ? de.desc : '', v: de ? Object.fromEntries(cmp(id).filter(c => c.tipo === 'lista' || c.tipo === 'texto').map(c => [c.id, de.v[c.id] ?? ''])) : {}, qtd: 1 });
      const recalcSubs = () => {
        Object.keys(subs).forEach(id => {
          const it = itemOf(id), box = $(`[data-box="${id}"]`, m), inp = $(`.qin[data-id="${id}"]`, m); if (!it || !box) return;
          let tot = 0, cus = 0; const campos = cmp(id);
          subs[id].forEach((s, i) => {
            const tr = $(`tr[data-si="${i}"]`, box); if (!tr) return;
            const st = subTotal(s, campos), c = r2(st * it.preco); tot += st; cus += c;
            $$('.sub-calc', tr).forEach(sp => { const cp = campos.find(x => x.id === sp.dataset.c); sp.textContent = cp ? (campoTexto(cp, s, campos) || '—') : ''; });
            $('.sub-tot', tr).textContent = `${fq(st)} ${it.unidade}`; $('.sub-cus', tr).textContent = fm(c);
          });
          $('.sub-sum', box) && ($('.sub-sum', box).innerHTML = `<b>${fq(tot)} ${esc(it.unidade)}</b>`); $('.sub-sumc', box) && ($('.sub-sumc', box).innerHTML = `<b>${fm(cus)}</b>`);
          if (inp) { if (subs[id].length) { inp.value = fmtIn(r2(tot)); inp.readOnly = true; inp.title = 'Soma dos subitens'; } else { inp.readOnly = false; inp.title = ''; } }
        });
      };
      const drawBox = id => {
        const it = itemOf(id), row = $(`[data-subrow="${id}"]`, m); if (!it || !row) return;
        if (subs[id] && !subs[id].length) delete subs[id];
        const e = empById(sel.value), temCampos = (it.campos || []).length && q(e?.quantidades[id]) > 0;
        row.hidden = !subs[id] && !temCampos; $(`[data-box="${id}"]`, m).innerHTML = subs[id] || temCampos ? subBoxHtml(it, subs[id] || [], it.campos || []) : '';
        if (!subs[id]) { const inp = $(`.qin[data-id="${id}"]`, m); if (inp) { inp.readOnly = false; inp.value = ''; } }
        recalcSubs();
      };
      const drawRows = () => {
        const prev = {}; $$('.qin', m).forEach(i => prev[i.dataset.id] = i.value);
        const e = empById(sel.value);
        // itens empenhados nesta NE primeiro; os demais aparecem desabilitados no fim
        const its = [...state.itens].sort((a, b) => (q(e?.quantidades[b.id]) > 0) - (q(e?.quantidades[a.id]) > 0) || a.id - b.id);
        $('#fRows', m).innerHTML = its.map(it => {
          const has = q(e?.quantidades[it.id]) > 0;
          const init = prev[it.id] ?? fmtIn(base?.quantidades?.[it.id]);
          return `<tr data-id="${it.id}" data-s="${esc(searchKey(it))}" class="${has ? '' : 'disabled'}"><td><b>${it.id}. ${esc(it.nome)}</b><small>${esc(it.unidade)} · ${fm(it.preco)} / ${esc(it.unidade)}</small></td>
            <td class="num qe"></td><td class="num outras"></td><td class="num disp"></td>
            <td class="num"><div class="qty-in"><input class="qin" data-id="${it.id}" inputmode="decimal" autocomplete="off" placeholder="${has ? '0,00' : 'não empenhado'}" value="${has ? init : (init || '')}" ${has || init ? '' : 'disabled'}><button type="button" class="mini" data-max="${it.id}" ${has ? '' : 'disabled'} title="Usar todo o saldo do empenho">máx</button><button type="button" class="mini" data-subadd="${it.id}" ${has ? '' : 'disabled'} title="Dividir em subitens (anotação/local e campos do item, ex.: cor e medidas)">+ sub</button></div><div class="row-err"></div></td>
            <td class="num val"></td></tr>
            <tr class="sub-row" data-subrow="${it.id}" ${subs[it.id] || (has && (it.campos || []).length) ? '' : 'hidden'}><td colspan="6"><div class="sub-box" data-box="${it.id}">${subs[it.id] || (has && (it.campos || []).length) ? subBoxHtml(it, subs[it.id] || [], it.campos || []) : ''}</div></td></tr>`;
        }).join('');
        $$('[data-max]', m).forEach(b => b.onclick = () => {
          const id = b.dataset.max, inp = $(`.qin[data-id="${id}"]`, m);
          inp.value = fmtIn(Math.max(0, checkOF(read(), editId).rows[id].disp)); update(); inp.focus();
        });
        recalcSubs();
        filt && filt();
      };
      const read = () => {
        const quantidades = {};
        $$('.qin', m).forEach(i => { const v = parseNum(i.value); quantidades[i.dataset.id] = isNaN(v) ? NaN : r2(v); });
        const al = $('#fAl', m).value.trim();
        return { empenhoId: sel.value, numero: $('#fNum', m).value.trim(), status: $('#fStatus', m).value, data: $('#fData', m).value, prazo: $('#fPrazo', m).value, validade: $('#fPrazo', m).value, alertaDias: al === '' ? '' : Math.max(0, Math.round(+al)), local: $('#fLocal', m).value.trim(), obs: $('#fObs', m).value.trim(), quantidades };
      };
      const update = () => {
        const d = read(), chk = checkOF(d, editId);
        let total = 0;
        state.itens.forEach(it => {
          const tr = $(`tr[data-id="${it.id}"]`, m), row = chk.rows[it.id], v = d.quantidades[it.id];
          const val = isNaN(v) ? 0 : r2(v * it.preco); total += val;
          $('.qe', tr).textContent = `${fq(row.qe)} ${it.unidade}`;
          $('.outras', tr).textContent = `${fq(row.outras)} ${it.unidade}`;
          const after = r2(row.disp - (isNaN(v) ? 0 : v));
          $('.disp', tr).innerHTML = `${fq(row.disp)} ${esc(it.unidade)}${v ? `<small>após: ${fq(after)}</small>` : ''}`;
          $('.val', tr).textContent = fm(val);
          $('.qin', tr).classList.toggle('err', !!row.err);
          $('.row-err', tr).textContent = row.err || '';
          tr.classList.toggle('row-err', !!row.err);
        });
        $('#fTotal', m).textContent = fm(total);
        const errs = [...chk.errs]; if (chk.empty && tried) errs.push('Informe a quantidade de pelo menos um item.');
        $('#fErrs', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        $('#fSave', m).disabled = chk.errs.length > 0;
        return { d, chk };
      };
      sel.onchange = () => { drawRows(); update(); };
      m.addEventListener('input', ev => {
        const t = ev.target; if (!t.classList.contains('sub-in')) return;
        const s = subs[t.dataset.it]?.[+t.dataset.i]; if (!s) return;
        const k = t.dataset.k;
        if (k === 'desc') s.desc = t.value; else if (k === 'qtd') s.qtd = campoNum(t.value) ?? 0; else s.v[k.slice(2)] = t.value;
        recalcSubs();
      });
      m.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return;
        const add = b.dataset.subadd, rm = b.dataset.subrm, dup = b.dataset.subdup;
        if (add) { const l = (subs[add] ||= []); l.push(novoSub(add, l[l.length - 1])); drawBox(add); update(); $$(`[data-box="${add}"] .sub-in[data-k="desc"]`, m).pop()?.focus(); }
        if (rm) { const [id, i] = rm.split(':'); subs[id].splice(+i, 1); drawBox(id); update(); }
        if (dup) { const [id, i] = dup.split(':'); const c = JSON.parse(JSON.stringify(subs[id][+i])); c.id = uid(); subs[id].splice(+i + 1, 0, c); drawBox(id); update(); }
      });
      m.addEventListener('input', update);
      const save = () => {
        tried = true;
        const { d, chk } = update();
        if (chk.errs.length || chk.empty) { toast('Corrija os erros antes de salvar.', 'bad'); return; }
        const rec = { ...d, quantidades: cleanQ(d.quantidades) };
        rec.subitens = normSubitens(Object.fromEntries(Object.entries(subs).filter(([id]) => q(rec.quantidades[id]) > 0)));
        const ne = empById(d.empenhoId).numero;
        if (o) commit(`OF ${d.numero} (NE ${ne}) alterada`, s => Object.assign(s.ordens.find(x => x.id === editId), rec));
        else commit(`OF ${d.numero} emitida na NE ${ne} (${fm(sum(state.itens, it => q(rec.quantidades[it.id]) * it.preco))})`, s => s.ordens.push({ id: uid(), ...rec }));
        closeModal();
        const salvo = o ? editId : state.ordens[state.ordens.length - 1]?.id;
        toast(`Ordem de fornecimento ${d.numero} salva.`, 'good', { label: 'Exportar p/ SEI', fn: () => exportarSEI(salvo) });
      };
      $('#fSave', m).onclick = save;
      m.addEventListener('keydown', ev => {
        // Enter num subitem cria o próximo (copiando anotação, cor etc.)
        if (ev.key === 'Enter' && !ev.ctrlKey && ev.target.classList.contains('sub-in')) {
          ev.preventDefault(); const id = ev.target.dataset.it, l = subs[id]; l.splice(+ev.target.dataset.i + 1, 0, novoSub(id, l[+ev.target.dataset.i])); drawBox(id); update();
          const nx = $(`[data-box="${id}"] tr[data-si="${+ev.target.dataset.i + 1}"] .sub-in.num`, m); nx && nx.focus(); return;
        }
        if (ev.key === 'Enter' && (ev.ctrlKey || (ev.target.tagName === 'INPUT' && ev.target.type !== 'date' && !ev.target.classList.contains('iBusca')))) { ev.preventDefault(); save(); } });
      drawRows(); filt = wireItemSearch(m);
      if (o || opts.copyFrom || opts.pre) { $('.iSo', m).checked = true; filt(); }
      update();
      setTimeout(() => $('.iBusca', m).focus(), 60);
    }
  });
}

/* =====================================================================
   Formulário: item da ata
   ===================================================================== */
function itemForm(id) {
  const it = id ? itemById(id) : null;
  const ci = it ? calc().itens.find(x => x.it.id === it.id) : null;
  const campos = JSON.parse(JSON.stringify(it?.campos || []));
  openModal({
    wide: true,
    title: it ? `Editar item ${it.id}` : 'Adicionar item à ata',
    sub: it ? `Empenhado até agora: ${fq(ci.emp)} ${esc(it.unidade)}` : 'Normalmente os itens só mudam por aditivo/apostilamento.',
    body: `<div class="form-grid two">
      <label class="field span4"><span>Nome curto (usado nos gráficos) *</span><input id="iNome" value="${esc(it?.nome || '')}"></label>
      <label class="field span4"><span>Descrição completa</span><textarea id="iDesc">${esc(it?.descricao || '')}</textarea></label>
      <label class="field"><span>Unidade *</span><input id="iUn" list="unidades" value="${esc(it?.unidade || 'un')}"></label>
      <label class="field"><span>Quantidade registrada *</span><input id="iQt" inputmode="decimal" value="${fmtIn(it?.quantidade)}"></label>
      <label class="field"><span>Preço unitário (R$) *</span><input id="iPr" inputmode="decimal" value="${fmtIn(it?.preco)}"></label>
      <div class="field"><span>Valor total</span><div id="iTot" style="padding:10px 0;font-weight:700"></div></div>
    </div><ul class="err-list" id="iErr"></ul>${camposEditorHtml(it)}`,
    foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="iSave">Salvar item</button>`,
    onMount: m => {
      const upd = () => {
        const qt = parseNum($('#iQt', m).value), pr = parseNum($('#iPr', m).value), errs = [];
        if (!$('#iNome', m).value.trim()) errs.push('Informe o nome.');
        if (!$('#iUn', m).value.trim()) errs.push('Informe a unidade.');
        if (isNaN(qt) || qt <= 0) errs.push('Quantidade inválida.');
        else if (ci && qt < ci.emp - 1e-9) errs.push(`A quantidade não pode ser menor que o total já empenhado (${fq(ci.emp)}).`);
        if (isNaN(pr) || pr <= 0) errs.push('Preço inválido.');
        $('#iTot', m).textContent = isNaN(qt * pr) ? '—' : fm(qt * pr);
        $('#iErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        $('#iSave', m).disabled = !!errs.length;
        return { errs, qt: r2(qt), pr: r2(pr) };
      };
      m.addEventListener('input', upd); upd();
      wireCamposEditor(m, campos, it);
      $('#iSave', m).onclick = () => {
        const { errs, qt, pr } = upd(); if (errs.length) return;
        const rec = { nome: $('#iNome', m).value.trim(), descricao: $('#iDesc', m).value.trim(), unidade: $('#iUn', m).value.trim(), quantidade: qt, preco: pr, campos: normCampos(campos) };
        if (it) commit(`Item ${it.id} alterado`, s => Object.assign(s.itens.find(x => x.id === it.id), rec));
        else commit(`Item "${rec.nome}" adicionado à ata`, s => s.itens.push({ id: Math.max(0, ...s.itens.map(x => x.id)) + 1, ...rec }));
        closeModal(); toast('Item salvo.', 'good');
      };
    }
  });
}

/* =====================================================================
   Formulário rápido: vigência / validade da ARP
   ===================================================================== */
function ataValidadeForm() {
  const a = state.ata;
  const minNE = state.empenhos.map(e => e.data).filter(Boolean).sort()[0] || '';
  const maxNE = state.empenhos.map(e => e.data).filter(Boolean).sort().pop() || '';
  openModal({
    title: `Validade da ${esc(arpTitulo(a))}`, dismissable: true,
    sub: 'Notas de empenho só podem ser emitidas dentro da vigência da ata.',
    body: `<div class="form-grid two">
      <label class="field"><span>Início da vigência</span><input id="vIni" type="date" value="${a.vigenciaInicio}"></label>
      <label class="field"><span>Data de validade (fim da vigência)</span><input id="vFim" type="date" value="${a.vigenciaFim}"></label>
    </div><ul class="err-list" id="vErr"></ul>`,
    foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="vSave">Salvar</button>`,
    onMount: m => {
      const upd = () => {
        const ini = $('#vIni', m).value, fim = $('#vFim', m).value, errs = [];
        if (ini && fim && fim < ini) errs.push('A validade não pode ser anterior ao início da vigência.');
        if (fim && maxNE && maxNE > fim) errs.push(`Há nota de empenho emitida em ${fmtDate(maxNE)}, depois dessa validade.`);
        if (ini && minNE && minNE < ini) errs.push(`Há nota de empenho emitida em ${fmtDate(minNE)}, antes desse início.`);
        $('#vErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join(''); $('#vSave', m).disabled = !!errs.length;
        return { ini, fim, errs };
      };
      m.addEventListener('input', upd); upd();
      $('#vSave', m).onclick = () => {
        const { ini, fim, errs } = upd(); if (errs.length) return;
        commit(`Vigência da ARP alterada (${fmtDate(ini)} a ${fmtDate(fim)})`, s => Object.assign(s.ata, { vigenciaInicio: ini, vigenciaFim: fim }));
        closeModal(); toast('Validade da ARP salva.', 'good');
      };
    }
  });
}

/* =====================================================================
   Assistente: nova Ata de Registro de Preços
   ===================================================================== */
/** Lê linhas copiadas do Excel (separadas por TAB ou ;) → itens. */
function parsePastedItems(txt) {
  const out = [];
  txt.split(/\r?\n/).forEach(line => {
    let c = line.split(line.includes('\t') ? '\t' : ';').map(x => x.trim());
    if (!c.some(Boolean)) return;
    if (c.length > 4 && /^\d+$/.test(c[0])) c = c.slice(1);           // descarta coluna "Item" numerada
    let nome = '', desc = '', un = '', qt = '', pr = '';
    if (c.length >= 5) [nome, desc, un, qt, pr] = c;
    else if (c.length === 4) [desc, un, qt, pr] = c;
    else if (c.length === 3) [desc, qt, pr] = c;
    else desc = c.join(' ');
    const q1 = parseNum(qt), p1 = parseNum(pr);
    if ((qt && isNaN(q1)) && !out.length) return;                        // linha de cabeçalho
    out.push({ nome: nome || shortName(desc), descricao: desc, unidade: un || 'un', quantidade: isNaN(q1) ? qt : fmtIn(q1), preco: isNaN(p1) ? pr : fmtIn(p1) });
  });
  return out;
}
/** pre = { ata:{...}, itens:[{nome,descricao,unidade,quantidade,preco}], avisos:[] } lido de PDF */
function novaAtaForm(pre = null) {
  const blank = () => ({ nome: '', descricao: '', unidade: 'un', quantidade: '', preco: '' });
  let rows = pre?.itens?.length ? pre.itens.map(it => ({ nome: it.nome || shortName(it.descricao), descricao: it.descricao || '', unidade: it.unidade || 'un', quantidade: fmtIn(it.quantidade), preco: fmtIn(it.preco) })) : [blank()];
  const pa = pre?.ata || {};
  const outra = state && state.itens.length ? state : null;
  const f = (id, lbl, v = '', extra = '', cls = '') => `<label class="field ${cls}"><span>${lbl}</span><input id="${id}" value="${esc(v)}" ${extra}></label>`;
  openModal({
    wide: true,
    title: pre ? 'Nova ARP (lida do PDF)' : 'Nova Ata de Registro de Preços',
    sub: 'Cadastre os dados da ata e os itens registrados.',
    body: `${avisosHtml(pre?.avisos)}<div class="section-title" style="margin-top:0">Dados da ata</div>
      <div class="form-grid">
        <label class="field span4"><span>Setor(es)</span>${setorPicker('nSet', pa.setores || [])}</label>
        ${f('nNome', 'Nome da ata', pa.nome, 'placeholder="ex.: Persianas"')}
        ${f('nNum', 'Número da ARP *', pa.numero, `placeholder="ex.: 12/${new Date().getFullYear()}"`)}
        ${f('nAss', 'Data da ata', pa.dataAssinatura, 'type="date"')}
        ${f('nProc', 'Processo (SEI)', pa.processo)}
        ${f('nPreg', 'Pregão', pa.pregao)}
        ${f('nObj', 'Objeto', pa.objeto, 'placeholder="ex.: Fornecimento de cadeiras"', 'span4')}
        ${f('nForn', 'Fornecedor', pa.fornecedor, '', 'span2')}
        ${f('nCnpj', 'CNPJ', pa.cnpj)}
        ${f('nOrg', 'Órgão gerenciador', pa.orgao || state?.ata.orgao || atasList(true)[0]?.ata.orgao || '')}
        ${f('nEnd', 'Endereço do fornecedor', pa.endereco, '', 'span2')}
        ${f('nRep', 'Representante', pa.representante)}
        ${f('nTel', 'Telefone', pa.telefone)}
        ${f('nMail', 'E-mail do fornecedor', pa.email, 'type="email"', 'span2')}
        ${f('nPrazo', 'Prazo de entrega', pa.prazoEntrega, 'placeholder="ex.: 60 dias corridos após a NE"', 'span2')}
        ${f('nIni', 'Início da vigência', pa.vigenciaInicio, 'type="date"')}
        ${f('nFim', 'Data de validade da ARP', pa.vigenciaFim, 'type="date"')}
        ${f('nAl', 'Alertar quantos dias antes', pa.alertaDias ?? '', `type="number" min="0" placeholder="${ALERTA_PADRAO.ata} (padrão)"`)}
      </div>
      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">Itens registrados
        <span style="display:flex;gap:8px;text-transform:none;letter-spacing:0;font-weight:600">
          ${outra ? `<button type="button" class="btn sm" id="nCopy">${ic('copy', 14)} Copiar itens da ${esc(arpTitulo(outra.ata))}</button>` : ''}
          <button type="button" class="btn sm" id="nPasteBtn">${ic('clip', 14)} Colar do Excel</button></span></div>
      <div id="nPasteBox" class="hidden" style="margin-bottom:14px">
        <textarea id="nPaste" placeholder="Copie as linhas no Excel e cole aqui. Ordem das colunas: Descrição | Unidade | Quantidade | Preço unitário  (opcional: Nome curto antes da descrição)" style="width:100%;min-height:100px;border:1px solid var(--line-2);border-radius:12px;padding:10px 12px;outline:0"></textarea>
        <div style="display:flex;gap:10px;margin-top:8px;align-items:center"><button type="button" class="btn sm primary" id="nPasteOk">Importar linhas</button><span class="muted" style="font-size:12px">Uma coluna “Item” numerada no início é ignorada automaticamente.</span></div></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th style="width:36px">#</th><th style="min-width:170px">Nome curto *</th><th style="min-width:200px">Descrição completa</th><th style="width:105px">Unidade *</th><th class="num" style="width:125px">Quantidade *</th><th class="num" style="width:125px">Preço unit. *</th><th class="num">Total</th><th></th></tr></thead><tbody id="nRows"></tbody></table></div>
      <button type="button" class="btn sm" id="nAdd" style="margin-top:10px">${ic('plus', 14)} Adicionar item</button>
      <div class="form-summary"><ul class="err-list" id="nErr"></ul><div class="total-box">Valor total da ata<b id="nTot">R$ 0,00</b>${pre?.valorPdf ? `<small>No PDF: ${fm(pre.valorPdf)}</small>` : ''}</div></div>`,
    foot: `<span class="grow">Os itens podem ser editados depois em “Itens da ata”.</span><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="nSave">${ic('check', 16)} Criar ata</button>`,
    onMount: m => {
      let tried = false;
      const inp = (cls, i, v, extra = '') => `<input class="${cls}" data-i="${i}" value="${esc(v)}" ${extra} style="width:100%;border:1px solid var(--line-2);border-radius:10px;padding:8px 10px;outline:0">`;
      const draw = () => {
        $('#nRows', m).innerHTML = rows.map((r, i) => `<tr data-i="${i}"><td class="muted">${i + 1}</td>
          <td>${inp('n-nome', i, r.nome, 'placeholder="ex.: Cadeira giratória"')}</td>
          <td>${inp('n-desc', i, r.descricao, 'placeholder="Especificação do edital"')}</td>
          <td>${inp('n-un', i, r.unidade, 'list="unidades"')}</td>
          <td>${inp('n-qt', i, r.quantidade, 'inputmode="decimal" placeholder="0,00" style="text-align:right"')}</td>
          <td>${inp('n-pr', i, r.preco, 'inputmode="decimal" placeholder="0,00" style="text-align:right"')}</td>
          <td class="num n-tot"></td>
          <td><button type="button" class="icon-btn plain del" data-del="${i}" title="Remover item">${ic('trash', 15)}</button></td></tr>`).join('');
        $$('[data-del]', m).forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); if (!rows.length) rows.push(blank()); draw(); upd(); });
      };
      const isEmpty = r => !r.nome.trim() && !r.descricao.trim() && !String(r.quantidade).trim() && !String(r.preco).trim();
      const upd = () => {
        const errs = [], num = $('#nNum', m).value.trim();
        if (!num) { if (tried) errs.push('Informe o número da ARP.'); }
        else if (atasList(true).some(s => norm(s.ata.numero) === norm(num))) errs.push(`A ARP ${num} já está cadastrada no sistema.`);
        const ini = $('#nIni', m).value, fim = $('#nFim', m).value;
        if (ini && fim && fim < ini) errs.push('A validade da ARP não pode ser anterior ao início da vigência.');
        let total = 0, validos = 0;
        rows.forEach((r, i) => {
          const tr = $(`tr[data-i="${i}"]`, m); if (!tr) return;
          const q1 = parseNum(r.quantidade), p1 = parseNum(r.preco);
          const t = isNaN(q1 * p1) ? 0 : r2(q1 * p1); total += t;
          $('.n-tot', tr).textContent = t ? fm(t) : '—';
          if (isEmpty(r)) return;
          const e = [];
          if (!r.nome.trim() && !r.descricao.trim()) e.push('nome');
          if (!r.unidade.trim()) e.push('unidade');
          if (isNaN(q1) || q1 <= 0) e.push('quantidade');
          if (isNaN(p1) || p1 <= 0) e.push('preço');
          if (e.length) errs.push(`Item ${i + 1}: informe ${e.join(', ')}.`); else validos++;
        });
        if (!validos && tried) errs.push('Cadastre pelo menos um item.');
        $('#nTot', m).textContent = fm(total);
        $('#nErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        return { errs, validos };
      };
      m.addEventListener('input', ev => {
        const t = ev.target, i = t.dataset.i;
        if (i != null) { const key = { 'n-nome': 'nome', 'n-desc': 'descricao', 'n-un': 'unidade', 'n-qt': 'quantidade', 'n-pr': 'preco' }[t.className]; if (key) rows[+i][key] = t.value; }
        upd();
      });
      m.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && ev.target.classList.contains('n-pr')) { ev.preventDefault(); if (+ev.target.dataset.i === rows.length - 1) { rows.push(blank()); draw(); upd(); } $(`tr[data-i="${rows.length - 1}"] .n-nome`, m)?.focus(); }
      });
      $('#nAdd', m).onclick = () => { rows.push(blank()); draw(); upd(); $(`tr[data-i="${rows.length - 1}"] .n-nome`, m).focus(); };
      $('#nPasteBtn', m).onclick = () => { $('#nPasteBox', m).classList.toggle('hidden'); $('#nPaste', m).focus(); };
      $('#nPasteOk', m).onclick = () => {
        const novos = parsePastedItems($('#nPaste', m).value);
        if (!novos.length) { toast('Nenhuma linha reconhecida.', 'bad'); return; }
        rows = rows.filter(r => !isEmpty(r)).concat(novos);
        $('#nPaste', m).value = ''; $('#nPasteBox', m).classList.add('hidden'); draw(); upd();
        toast(`${novos.length} item(ns) importado(s).`, 'good');
      };
      if (outra) $('#nCopy', m).onclick = () => {
        rows = rows.filter(r => !isEmpty(r)).concat(outra.itens.map(it => ({ nome: it.nome, descricao: it.descricao, unidade: it.unidade, quantidade: fmtIn(it.quantidade), preco: fmtIn(it.preco) })));
        draw(); upd(); toast(`${outra.itens.length} item(ns) copiado(s) — ajuste quantidades e preços se necessário.`, 'good');
      };
      $('#nSave', m).onclick = async () => {
        tried = true;
        const { errs, validos } = upd();
        if (errs.length || !validos) { toast('Corrija os erros antes de criar a ata.', 'bad'); return; }
        if (!Store.canWrite()) { toast('Sem conexão com a nuvem.', 'bad'); return; }
        const v = id => $('#' + id, m).value.trim();
        const itens = rows.filter(r => !isEmpty(r)).map((r, i) => ({ id: i + 1, nome: r.nome.trim() || shortName(r.descricao), descricao: r.descricao.trim(), unidade: r.unidade.trim(), quantidade: r2(parseNum(r.quantidade)), preco: r2(parseNum(r.preco)) }));
        const al = v('nAl');
        const ns = normalizeState({ ata: { ...DEFAULT_ATA, nome: v('nNome'), setores: lerSetores('nSet', m), numero: v('nNum'), dataAssinatura: v('nAss'), processo: v('nProc'), pregao: v('nPreg'), objeto: v('nObj'), fornecedor: v('nForn'), cnpj: v('nCnpj'), orgao: v('nOrg'), endereco: v('nEnd'), representante: v('nRep'), telefone: v('nTel'), email: v('nMail'), prazoEntrega: v('nPrazo'), vigenciaInicio: v('nIni'), vigenciaFim: v('nFim'), alertaDias: al === '' ? '' : Math.max(0, Math.round(+al)) }, itens, empenhos: [], ordens: [], log: [] });
        closeModal();
        await installAta(ns, { logMsg: `${arpTitulo(ns.ata)} criada${pre ? ' a partir de PDF' : ''} com ${itens.length} item(ns) (${fm(sum(itens, it => it.quantidade * it.preco))})` });
        toast(`${arpTitulo(ns.ata)} criada.`, 'good');
      };
      draw(); upd();
    }
  });
}

/* ---------- Tela "Atas de Registro de Preços" ---------- */
function renderAtas() {
  const lista = atasList();
  const nArq = Object.values(atasMap()).filter(s => s.ata.arquivada).length;
  const acts = `<button class="btn primary" onclick="novaAtaForm()">${ic('plus', 16)} Nova ata</button><button class="btn" onclick="novaAtaServicosForm()" title="Ata com tabela de serviços (ex.: engenharia): cada OS compõe serviços da tabela">${ic('plus', 16)} Nova ata de serviços</button><button class="btn" onclick="importarPdf('arp')">${ic('pdf', 16)} Cadastrar ARP pelo PDF</button><button class="btn" onclick="pickFile('.xlsx,.json')">${ic('open', 16)} Importar planilha/backup</button>`;
  if (!lista.length && !nArq) {
    $('#view').innerHTML = `<div class="card empty" style="padding:64px 32px"><div class="logo img" style="margin:0 auto 16px;width:60px;height:60px"><img src="icons/icon-192.png" alt="TJRR"></div>
      <b style="font-size:20px">Nenhuma ata cadastrada ainda</b>
      <p style="max-width:560px;margin:8px auto 22px;line-height:1.6">Crie uma ata do zero, cadastre a partir do PDF da ARP, ou importe a planilha de controle que você já usa no Excel (ex.: <i>Controle.xlsx</i>).</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${acts}</div>
      <p class="muted" style="font-size:12px;margin-top:18px">Dica: você também pode arrastar um PDF ou uma planilha para esta janela. Atalho para nova ata: <kbd>Alt</kbd>+<kbd>N</kbd></p></div>`;
    return;
  }
  const card = s => {
    const id = s.ataId, a = s.ata, cur = state && id === state.ataId;
    const c = withState(s, calc), T = c.T, pct = T.vc ? T.ve / T.vc : 0;
    const alertas = withState(s, () => urgentCount(c));
    const vi = ataVi(a);
    return `<div class="card emp-card" style="${cur ? 'outline:2px solid var(--primary);outline-offset:-2px' : ''}${a.arquivada ? ';opacity:.65' : ''}">
      <div class="hd"><div><h3>${esc(arpTitulo(a))}</h3><small>${esc(a.objeto || 'Objeto não informado')}${a.fornecedor ? ' · ' + esc(a.fornecedor) : ''}</small></div>
        <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">${a.arquivada ? '<span class="chip">Arquivada</span>' : ''}${cur ? `<span class="chip info">${ic('check', 12)} Aberta</span>` : ''}${vi ? `<span class="chip ${vi.cls}">${ic('cal', 12)} ${vi.txt}</span>` : '<span class="chip warn">sem validade</span>'}</div></div>
      <div class="vals"><div><small>${isServ(s) ? 'Valor global' : 'Valor registrado'}</small><b>${fm(T.vc)}</b></div><div><small>${isServ(s) ? 'Autorizado em OS' : 'Empenhado'}</small><b>${fm(T.ve)}</b></div><div><small>${isServ(s) ? 'Saldo p/ contratação' : 'Saldo livre'}</small><b>${fm(T.vl)}</b></div></div>
      <div class="progress" data-tip="${esc(`${fp(pct)} da ata empenhado`)}"><i style="width:${Math.min(100, pct * 100)}%;background:var(--c-emp)"></i></div>
      <div class="meta" style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);margin-top:8px"><span>${isServ(s) ? `Serviços por composição · ${s.servicos.length} OS` : `${s.itens.length} itens · ${s.empenhos.length} NE · ${s.ordens.length} OF`}</span><span>${fp(pct)} ${isServ(s) ? 'autorizado' : 'empenhado'}</span></div>
      <div class="of-chips">${alertas ? `<span class="chip bad">${ic('alert', 12)} ${alertas} alerta(s) urgente(s)</span>` : '<span class="chip good">' + ic('check', 12) + ' sem alertas urgentes</span>'}${s.updatedBy ? `<span class="chip" title="Última alteração">${ic('historico', 12)} ${esc(Store.nomeDe(s.updatedBy))} · ${new Date(s.updatedAt).toLocaleDateString('pt-BR')}</span>` : ''}</div>
      <div class="acts"><button class="btn sm primary" onclick="openAta('${id}')">${ic('open', 14)} ${cur ? 'Ir para o painel' : 'Abrir'}</button>
        ${a.arquivada ? `<button class="btn sm" onclick="arquivarAta('${id}',false)">Desarquivar</button>${Store.isAdmin() ? `<button class="btn sm danger" onclick="excluirAta('${id}')">${ic('trash', 14)} Excluir</button>` : ''}` : `<button class="btn sm ghost" style="margin-left:auto" onclick="arquivarAta('${id}')">${ic('archive', 14)} Arquivar</button>`}</div>
    </div>`;
  };
  // filtro por texto e setor; agrupamento por setor (ata com vários setores aparece em cada um)
  const q = norm2(ui.ataSearch.trim());
  const filtradas = lista.filter(s => passaSetor(s.ata.setores, ui.ataSetor) && (!q || norm2(`${arpTitulo(s.ata)} ${s.ata.objeto} ${s.ata.fornecedor} ${s.ata.processo} ${s.ata.pregao} ${(s.ata.setores || []).join(' ')} ${s.itens.map(i => i.nome).join(' ')}`).includes(q)));
  const grupos = ataGrupos(filtradas, ui.ataSetor);
  const cards = grupos.map(([g, ss]) => `<div class="setor-grupo"><div class="section-title">${ic('users', 14)} ${esc(g)} <span class="badge">${ss.length}</span></div><div class="emp-cards">${ss.map(card).join('')}</div></div>`).join('')
    || `<div class="card empty"><b>${lista.length ? 'Nenhuma ata encontrada' : 'Todas as atas estão arquivadas'}</b>${lista.length ? 'Ajuste a busca ou o filtro de setor.' : ''}</div>`;
  $('#view').innerHTML = `<div class="toolbar"><label class="search">${ic('search', 16)}<input id="ataSearch" placeholder="Buscar ata, objeto, fornecedor, item…" value="${esc(ui.ataSearch)}"></label>${setorFiltro('ataSetor', ui.ataSetor)}<div class="grow muted">${filtradas.length} de ${lista.length} ata(s)${nArq ? ` · <label class="chk" style="display:inline-flex"><input type="checkbox" ${settings.mostrarArquivadas ? 'checked' : ''} onchange="settings.mostrarArquivadas=this.checked;saveSettings();render()"> mostrar ${nArq} arquivada(s)</label>` : ''}</div>${acts}<button class="btn" onclick="exportAllJSON()">${ic('download', 16)} Backup de todas</button></div>${cards}`;
  const inp = $('#ataSearch');
  inp.oninput = () => { ui.ataSearch = inp.value; const p = inp.selectionStart; render(); const n = $('#ataSearch'); n.focus(); n.setSelectionRange(p, p); };
  $('#ataSetor').onchange = e => { ui.ataSetor = e.target.value; render(); };
}
/** Agrupa atas por setor, na ordem dos setores cadastrados; "Sem setor" por último. */
function ataGrupos(lista, so = '') {
  const ordem = [...Store.setores()], mapa = new Map();
  lista.forEach(s => { const ss = (s.ata.setores || []).length ? s.ata.setores : [SEM_SETOR]; ss.forEach(g => { if (so && so !== '-' && g !== so) return; if (!ordem.includes(g)) ordem.push(g); (mapa.get(g) || mapa.set(g, []).get(g)).push(s); }); });
  if (!ordem.includes(SEM_SETOR)) ordem.push(SEM_SETOR);
  return ordem.filter(g => mapa.has(g)).map(g => [g, mapa.get(g)]);
}

/* =====================================================================
   Ações de exclusão / atalhos
   ===================================================================== */
const soAdmin = () => { if (Store.isAdmin()) return true; toast('Somente administradores podem excluir.', 'bad'); return false; };
async function deleteEmpenho(id) {
  if (!soAdmin()) return;
  const e = empById(id), n = state.ordens.filter(o => o.empenhoId === id).length;
  const ok = await confirmDialog(`Excluir a nota de empenho <b>${esc(e.numero)}</b>${n ? ` e suas <b>${n} ordem(ns) de fornecimento</b>` : ''}? O saldo volta para a ata. Você pode desfazer com Ctrl+Z.`, { title: 'Excluir nota de empenho', ok: 'Excluir', danger: true });
  if (!ok) return;
  commit(`Nota de empenho ${e.numero} excluída${n ? ` (com ${n} OF)` : ''}`, s => { s.empenhos = s.empenhos.filter(x => x.id !== id); s.ordens = s.ordens.filter(o => o.empenhoId !== id); });
  toast(`NE ${e.numero} excluída.`, '', { label: 'Desfazer', fn: undo });
}
async function deleteOF(id) {
  if (!soAdmin()) return;
  const o = state.ordens.find(x => x.id === id);
  if (!await confirmDialog(`Excluir a ordem de fornecimento <b>${esc(o.numero)}</b>? O saldo volta para a nota de empenho.`, { title: 'Excluir OF', ok: 'Excluir', danger: true })) return;
  commit(`OF ${o.numero} excluída`, s => { s.ordens = s.ordens.filter(x => x.id !== id); });
  toast(`OF ${o.numero} excluída.`, '', { label: 'Desfazer', fn: undo });
}
async function deleteItem(id) {
  if (!soAdmin()) return;
  const it = itemById(id);
  const used = state.empenhos.some(e => q(e.quantidades[id]));
  if (used) { toast('Este item já foi empenhado e não pode ser excluído.', 'bad'); return; }
  if (!await confirmDialog(`Excluir o item <b>${esc(it.nome)}</b> da ata?`, { title: 'Excluir item', ok: 'Excluir', danger: true })) return;
  commit(`Item ${it.id} excluído`, s => { s.itens = s.itens.filter(x => x.id !== +id); });
}
/** Arquiva/desarquiva NE: prazos (validade do contrato e das OFs dela) param de contar; valores seguem no saldo. */
function arquivarNE(id, v = true) {
  const e = empById(id); if (!e) return;
  commit(`Nota de empenho ${e.numero} ${v ? 'arquivada' : 'desarquivada'}`, s => { s.empenhos.find(x => x.id === id).arquivada = v; });
  toast(`NE ${e.numero} ${v ? 'arquivada — prazos não contam mais' : 'desarquivada'}.`, 'good', { label: 'Desfazer', fn: undo });
}
/** Arquiva/desarquiva OF: validade e prazo de entrega param de contar; o valor segue executado. */
function arquivarOF(id, v = true) {
  const o = state.ordens.find(x => x.id === id); if (!o) return;
  commit(`OF ${o.numero} ${v ? 'arquivada' : 'desarquivada'}`, s => { s.ordens.find(x => x.id === id).arquivada = v; });
  toast(`OF ${o.numero} ${v ? 'arquivada — prazos não contam mais' : 'desarquivada'}.`, 'good', { label: 'Desfazer', fn: undo });
}
function setOFStatus(id, st) {
  const o = state.ordens.find(x => x.id === id);
  if (!o || o.status === st) return;
  commit(`OF ${o.numero}: situação alterada para ${STATUS[st]}`, s => { s.ordens.find(x => x.id === id).status = st; });
}

/* =====================================================================
   Impressão da OF
   ===================================================================== */
function printOF(id) {
  const o = state.ordens.find(x => x.id === id), e = empById(o.empenhoId), a = state.ata;
  const linhas = state.itens.filter(it => q(o.quantidades[it.id]));
  const w = window.open('', '_blank');
  if (!w) { toast('O navegador bloqueou a janela de impressão. Permita pop-ups para este arquivo.', 'bad'); return; }
  w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>OF ${esc(o.numero)}</title><style>
    body{font-family:system-ui,"Segoe UI",sans-serif;color:#1b2333;margin:40px;font-size:13px}h1{font-size:20px;margin:0 0 4px}
    .muted{color:#5f6b7d}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #cfd6e0;padding:8px 10px;text-align:left;vertical-align:top}
    th{background:#eef3fa;font-size:12px}.n{text-align:right;white-space:nowrap}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 30px;margin-top:16px}
    .sig{margin-top:70px;display:grid;grid-template-columns:1fr 1fr;gap:60px;text-align:center}.sig div{border-top:1px solid #1b2333;padding-top:6px}
    .bar{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #257de0;padding-bottom:12px}
    @media print{button{display:none}body{margin:16mm}}</style></head><body>
    <button onclick="print()" style="float:right;padding:8px 16px;border-radius:99px;border:0;background:#257de0;color:#fff;font-weight:600;cursor:pointer">Imprimir</button>
    <div class="bar"><div><div class="muted">${esc(a.orgao || '')}</div><h1>ORDEM DE FORNECIMENTO Nº ${esc(o.numero)}</h1><div class="muted">Ata de Registro de Preços nº ${esc(a.numero)} — ${esc(a.objeto)}</div></div><div class="muted">Emissão: ${fmtDate(o.data)}</div></div>
    <div class="grid"><div><b>Fornecedor:</b> ${esc(a.fornecedor || '—')}${a.cnpj ? ` — CNPJ ${esc(a.cnpj)}` : ''}</div><div><b>Nota de empenho:</b> ${esc(e?.numero || '—')}</div>
    <div><b>Processo:</b> ${esc(a.processo || '—')}</div><div><b>Prazo de entrega (validade):</b> ${fmtDate(o.prazo)}</div><div><b>Local de entrega:</b> ${esc(o.local || '—')}</div>
    <div><b>Validade da NE:</b> ${fmtDate(e?.validade)}</div><div><b>Validade da ARP:</b> ${fmtDate(a.vigenciaFim)}</div></div>
    <table><thead><tr><th>Item</th><th>Descrição</th><th>Und.</th><th class="n">Quantidade</th><th class="n">Valor unit.</th><th class="n">Valor total</th></tr></thead><tbody>
    ${linhas.map(it => `<tr><td>${it.id}</td><td>${esc(it.descricao || it.nome)}</td><td>${esc(it.unidade)}</td><td class="n">${fq(o.quantidades[it.id])}</td><td class="n">${fm(it.preco)}</td><td class="n">${fm(q(o.quantidades[it.id]) * it.preco)}</td></tr>`).join('')}
    </tbody><tfoot><tr><th colspan="5" class="n">TOTAL</th><th class="n">${fm(ofValue(o))}</th></tr></tfoot></table>
    ${o.obs ? `<p><b>Observações:</b> ${esc(o.obs)}</p>` : ''}
    <div class="sig"><div>Responsável pela emissão</div><div>Recebido pelo fornecedor<br><span class="muted">Data: ___/___/______</span></div></div>
    </body></html>`);
  w.document.close();
}

function renderPainel(c) {
  const T = c.T, a = state.ata;
  if (!state.itens.length) {
    $('#view').innerHTML = `<div class="card empty" style="padding:56px"><div class="logo" style="margin:0 auto 14px;width:52px;height:52px">${ic('itens', 22)}</div><b>A ${esc(arpTitulo(a))} ainda não tem itens</b>Cadastre os itens registrados (unidade, quantidade e preço) para começar a lançar empenhos.<div style="margin-top:18px"><button class="btn primary" onclick="itemForm()">${ic('plus', 16)} Adicionar item</button></div></div>`;
    return;
  }
  const kpi = (lbl, val, foot, color, pct) => `<div class="card kpi"><div class="lbl">${color ? `<span class="sw" style="background:${color}"></span>` : ''}${lbl}</div><div class="val">${val}</div><div class="foot">${foot}</div>${pct != null ? `<div class="mini"><i style="width:${Math.min(100, pct * 100)}%;background:${color || 'var(--primary)'}"></i></div>` : ''}</div>`;

  // Rosca: composição do valor da ata
  const segs = [
    { k: 'Executado em OFs', v: T.vx, c: 'var(--c-exe)' },
    { k: 'Empenhado a executar', v: T.va, c: 'var(--c-emp)' },
    { k: 'Saldo livre da ata', v: Math.max(0, T.vl), c: 'var(--c-free)' },
  ];
  const R = 70, C = 2 * Math.PI * R, tot = segs.reduce((x, s) => x + s.v, 0) || 1;
  let off = 0;
  const arcs = segs.map(s => {
    const len = s.v / tot * C, gap = s.v > 0 && len > 3 ? 2 : 0;
    const el = `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${s.c}" stroke-width="24" stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}" data-tip="${esc(`<b class="t">${s.k}</b>${tipRow('', 'Valor', fm(s.v))}${tipRow('', 'Da ata', fp(s.v / T.vc))}`)}" style="cursor:pointer"/>`;
    off += len; return el;
  }).join('');

  // Barras empilhadas por item
  const bars = c.itens.map(ci => {
    const base = Math.max(ci.contr, ci.emp) || 1, it = ci.it;
    const t = `<b class="t">${it.id}. ${esc(it.nome)}</b>${tipRow('var(--c-exe)', 'Executado (OFs)', `${fq(ci.exe)} ${it.unidade} · ${fm(ci.vx)}`)}${tipRow('var(--c-emp)', 'Empenhado a executar', `${fq(ci.aexe)} ${it.unidade} · ${fm(ci.va)}`)}${tipRow('var(--c-free)', 'Saldo livre', `${fq(ci.livre)} ${it.unidade} · ${fm(ci.vl)}`)}${tipRow('', 'Registrado', `${fq(ci.contr)} ${it.unidade} · ${fm(ci.vc)}`)}`;
    return `<div class="bar-row" data-tip="${esc(t)}"><div class="top"><b>${it.id}. ${esc(it.nome)}</b><span>${fq(ci.emp)} de ${fq(ci.contr)} ${esc(it.unidade)} empenhados · <b style="color:var(--ink)">${fp(ci.emp / (ci.contr || 1))}</b></span></div>
      <div class="stack"><i class="c-exe" style="width:${ci.exe / base * 100}%"></i><i class="c-emp" style="width:${ci.aexe / base * 100}%"></i></div></div>`;
  }).join('');

  // Empenhos
  const empsHtml = c.emps.length ? c.emps.map(ce => `<div class="emp-mini" onclick="location.hash='empenhos'" data-tip="${esc(`<b class="t">NE ${esc(ce.e.numero)}</b>${tipRow('', 'Empenhado', fm(ce.ve))}${tipRow('var(--c-exe)', 'Executado', fm(ce.vx))}${tipRow('', 'Saldo', fm(ce.vs))}${tipRow('', 'OFs', ce.ofs.length)}`)}">
      <div class="top"><b>NE ${esc(ce.e.numero)}</b>${empStatusChip(ce)}</div>
      <div class="progress"><i style="width:${Math.min(100, ce.pct * 100)}%"></i></div>
      <div class="meta"><span>${fm(ce.vx)} de ${fm(ce.ve)}</span><span>${fp(ce.pct)} executado</span></div>${ce.e.validade && !ce.e.arquivada && !neEncerrada(ce) ? `<div style="margin-top:8px">${validChip(ce.e.validade, alNE(ce.e), true)}</div>` : ''}</div>`).join('')
    : `<div class="empty"><b>Nenhuma nota de empenho</b>Cadastre a primeira para começar.</div>`;

  // Evolução mensal
  const byMonth = {};
  state.ordens.forEach(o => { if (o.data) { const k = o.data.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + ofValue(o); } });
  const months = Object.keys(byMonth).sort().slice(-12);
  const semData = state.ordens.filter(o => !o.data).length;
  const maxM = Math.max(...months.map(k => byMonth[k]), 1);
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mLbl = k => `${MES[+k.slice(5) - 1]}/${k.slice(2, 4)}`;
  const monthly = months.length ? `<div class="cols">${months.map(k => `<div class="col" data-tip="${esc(`<b class="t">${mLbl(k)}</b>${tipRow('var(--c-exe)', 'Valor em OFs', fm(byMonth[k]))}`)}"><em>${nfM.format(Math.round(byMonth[k])).replace(/,00$/, '')}</em><i style="height:${byMonth[k] / maxM * 100}%"></i></div>`).join('')}</div><div class="cols-x">${months.map(k => `<span>${mLbl(k)}</span>`).join('')}</div>`
    : `<div class="empty"><b>Sem OFs com data</b>Informe a data de emissão nas ordens de fornecimento para acompanhar a execução mês a mês.</div>`;

  $('#view').innerHTML = `
    
    <div class="grid kpis">
      ${kpi('Valor registrado na ata', fm(T.vc), `${state.itens.length} itens registrados`)}
      ${kpi('Empenhado', fm(T.ve), `${fp(T.ve / T.vc)} da ata · ${state.empenhos.length} NE`, 'var(--c-emp)', T.ve / T.vc)}
      ${kpi('Executado em OFs', fm(T.vx), `${fp(T.vx / (T.ve || 1))} do empenhado · ${state.ordens.length} OF`, 'var(--c-exe)', T.vx / (T.ve || 1))}
      ${kpi('A executar nos empenhos', fm(T.va), 'saldo das notas de empenho')}
      ${kpi('Saldo livre da ata', fm(T.vl), `${fp(T.vl / T.vc)} disponível para novos empenhos`, 'var(--good)', T.vl / T.vc)}
    </div>
    <div class="grid dash">
      <div class="card s5"><div class="card-head"><div><h3>Composição do valor da ata</h3><p>Quanto do valor registrado já foi empenhado e executado</p></div></div>
        <div class="donut-wrap"><div class="donut"><svg viewBox="0 0 180 180">${arcs}</svg><div class="center"><b>${fp(T.ve / T.vc)}</b><span>empenhado</span></div></div>
        <div class="legend">${segs.map(s => `<div class="li"><span class="sw" style="background:${s.c};${s.c.includes('free') ? 'border:1px solid #cfd8e3' : ''}"></span><div>${s.k}<b>${fm(s.v)}</b></div></div>`).join('')}</div></div></div>
      <div class="card s7"><div class="card-head"><div><h3>Consumo por item</h3><p>Quantidade em relação ao registrado na ata — passe o mouse para detalhes</p></div>
        <div class="legend-row"><span><i class="c-exe"></i>Executado</span><span><i class="c-emp"></i>Empenhado a executar</span><span><i class="c-free" style="border:1px solid #cfd8e3"></i>Saldo livre</span></div></div>
        <div class="bars">${bars}</div></div>
      <div class="card s4"><div class="card-head"><div><h3>Notas de empenho</h3><p>Execução de cada NE pelas OFs</p></div><button class="btn sm" onclick="empenhoForm()">${ic('plus', 14)} Nova</button></div><div class="emp-list">${empsHtml}</div></div>
      <div class="card s4"><div class="card-head"><div><h3>Alertas</h3><p>Pontos que merecem atenção</p></div></div><div class="alerts">${alertsHtml(c)}</div></div>
      <div class="card s4"><div class="card-head"><div><h3>Execução mensal</h3><p>Valor das OFs por mês de emissão${semData ? ` · ${semData} OF sem data` : ''}</p></div></div>${monthly}</div>
      <div class="card s12"><div class="card-head"><div><h3>Resumo de saldos por item</h3><p>Mesma visão da aba da ARP na planilha</p></div>
        <div style="display:flex;gap:8px" class="no-print"><button class="btn sm" onclick="copySummary()">${ic('clip', 14)} Copiar resumo</button><button class="btn sm" onclick="print()">${ic('print', 14)} Imprimir relatório</button></div></div>
        ${itemsTable(c, false)}</div>
    </div>`;
}
function empStatusChip(ce) {
  if (ce.e.arquivada) return `<span class="chip">${ic('archive', 12)} Arquivada</span>`;
  if (ce.ve > 0 && ce.vs <= 0.005) return `<span class="chip good">${ic('check', 12)} Concluído</span>`;
  if (!ce.ofs.length) return `<span class="chip">Sem OF</span>`;
  return `<span class="chip info">Em execução</span>`;
}
function alertsHtml(c) {
  const a = state.ata, out = [];
  const al = (k, ico, t, d, days) => out.push(`<div class="alert ${k}">${ic(ico, 18)}<div style="flex:1"><b>${t}</b>${d || ''}</div>${days != null ? `<span class="days">${daysLabel(days)}</span>` : ''}</div>`);
  const icoOf = { inconsistencia: 'alert', arp: 'cal', ne: 'empenhos', of: 'ordens', atraso: 'ordens' };
  urgentList(c).forEach(u => al('bad', icoOf[u.tipo], esc(u.titulo), esc(u.det), u.tipo === 'inconsistencia' ? null : u.dias));
  if (!a.vigenciaFim) al('info', 'info', 'Validade da ARP não informada', `Cadastre em <a href="#config">Dados da ata</a> para receber avisos.`);
  const pct = (a.alertaPct || 0) / 100;
  if (!ataVencida()) c.itens.forEach(ci => { if (ci.contr && ci.livre / ci.contr < pct) al('warn', 'alert', `Item ${ci.it.id} com saldo baixo`, `${esc(ci.it.nome)}: restam ${fq(ci.livre)} ${esc(ci.it.unidade)} (${fp(ci.livre / ci.contr)}).`); });
  const pend = state.ordens.filter(o => o.status === 'emitida' && !ofArq(o) && !isLate(o)).length;
  if (pend) al('info', 'ordens', `${pend} OF(s) aguardando entrega`, '');
  if (!out.length || out.every(x => x.includes('alert info'))) out.unshift(`<div class="alert good">${ic('check', 18)}<div><b>Tudo em ordem</b>Nenhum saldo excedido ou prazo vencendo.</div></div>`);
  return out.join('');
}
function itemsTable(c, actions) {
  return `<div class="table-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Und.</th><th class="num">Preço unit.</th><th class="num">Registrado</th><th class="num">Empenhado</th><th class="num">Executado (OFs)</th><th class="num">Saldo livre da ata</th><th style="min-width:110px">Consumo</th>${actions ? '<th></th>' : ''}</tr></thead><tbody>
    ${c.itens.map(ci => `<tr><td><b>${ci.it.id}. ${esc(ci.it.nome)}</b>${ci.it.descricao ? `<small title="${esc(ci.it.descricao)}">${esc(ci.it.descricao.slice(0, 90))}${ci.it.descricao.length > 90 ? '…' : ''}</small>` : ''}</td><td>${esc(ci.it.unidade)}</td>
      <td class="num">${fm(ci.it.preco)}</td>
      <td class="num">${fq(ci.contr)}<small>${fm(ci.vc)}</small></td>
      <td class="num">${fq(ci.emp)}<small>${fm(ci.ve)}</small></td>
      <td class="num">${fq(ci.exe)}<small>${fm(ci.vx)}</small></td>
      <td class="num"><b style="color:${ci.livre < 0 ? 'var(--bad-ink)' : 'inherit'}">${fq(ci.livre)}</b><small>${fm(ci.vl)}</small></td>
      <td><div class="cell-bar"><i class="c-exe" style="width:${ci.exe / (ci.contr || 1) * 100}%"></i><i class="c-emp" style="width:${ci.aexe / (ci.contr || 1) * 100}%"></i></div><small>${fp(ci.emp / (ci.contr || 1))} empenhado</small></td>
      ${actions ? `<td class="actions"><button class="icon-btn plain" title="Editar" onclick="itemForm(${ci.it.id})">${ic('edit', 16)}</button><button class="icon-btn plain del adm-only" title="Excluir" onclick="deleteItem(${ci.it.id})">${ic('trash', 16)}</button></td>` : ''}</tr>`).join('')}
    </tbody><tfoot><tr><td colspan="3">TOTAL</td><td class="num">${fm(c.T.vc)}</td><td class="num">${fm(c.T.ve)}</td><td class="num">${fm(c.T.vx)}</td><td class="num">${fm(c.T.vl)}</td><td>${fp(c.T.ve / (c.T.vc || 1))}</td>${actions ? '<td></td>' : ''}</tr></tfoot></table></div>`;
}

/* ---------- Itens ---------- */
function renderItens(c) {
  const head = c.emps.map(ce => `<th class="num">NE ${esc(ce.e.numero)}</th>`).join('');
  const matrix = state.itens.length && c.emps.length ? `<div class="table-wrap"><table class="tbl matrix"><thead><tr><th>Item</th>${head}<th class="num">Total empenhado</th></tr></thead><tbody>
    ${c.itens.map((ci, i) => `<tr><td><b>${ci.it.id}. ${esc(ci.it.nome)}</b><small>${esc(ci.it.unidade)}</small></td>${c.emps.map(ce => { const l = ce.linhas[i]; return `<td class="num">${l.qe ? `<b>${fq(l.qe)}</b><small>executado ${fq(l.qx)} · saldo ${fq(l.saldo)}</small>` : '<span class="muted">—</span>'}</td>`; }).join('')}<td class="num"><b>${fq(ci.emp)}</b><small>${fm(ci.ve)}</small></td></tr>`).join('')}
    </tbody><tfoot><tr><td>TOTAL</td>${c.emps.map(ce => `<td class="num">${fm(ce.ve)}</td>`).join('')}<td class="num">${fm(c.T.ve)}</td></tr></tfoot></table></div>` : `<div class="card empty"><b>Sem empenhos</b></div>`;
  $('#view').innerHTML = `
    <div class="toolbar"><div class="grow muted">Quantidades e preços registrados na ${esc(arpTitulo(state.ata))}. Valores entre parênteses nos detalhes estão em R$.</div><button class="btn" onclick="itemForm()">${ic('plus', 16)} Adicionar item</button></div>
    <div class="card">${itemsTable(c, true)}</div>
    <div class="section-title">Distribuição por nota de empenho</div>
    <div class="card">${matrix}</div>`;
}

/* ---------- Empenhos ---------- */
function renderEmpenhos(c) {
  const s = ui.empSearch.trim().toLowerCase();
  const list = c.emps.filter(ce => !s || ce.e.numero.toLowerCase().includes(s) || (ce.e.obs || '').toLowerCase().includes(s) || ce.ofs.some(o => o.numero.toLowerCase().includes(s)));
  $('#view').innerHTML = `
    <div class="toolbar"><label class="search">${ic('search', 16)}<input id="empSearch" placeholder="Buscar NE, observação ou OF…  ( / )" value="${esc(ui.empSearch)}"></label><div class="grow"></div>
      <span class="muted">Saldo livre da ata: <b style="color:var(--ink)">${fm(c.T.vl)}</b></span>${ataVencida() ? `<span class="chip">${ic('lock', 12)} Vigência encerrada — sem novos empenhos</span>` : `<button class="btn primary" onclick="empenhoForm()">${ic('plus', 16)} Nova nota de empenho</button>`}</div>
    ${list.length ? `<div class="emp-cards">${list.map(ce => `<div class="card emp-card ${ce.e.arquivada ? 'arq' : ''}">
      <div class="hd"><div><h3>NE ${esc(ce.e.numero)}</h3><small>${ce.e.data ? 'Emitida em ' + fmtDate(ce.e.data) : 'Data não informada'}${ce.e.obs ? ' · ' + esc(ce.e.obs) : ''}</small></div><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">${empStatusChip(ce)}${!ce.e.arquivada && !neEncerrada(ce) ? (ce.e.validade ? validChip(ce.e.validade, alNE(ce.e), true).replace('</svg>', '</svg> Contrato:') : '<span class="chip click" onclick="empenhoForm(\'' + ce.e.id + '\')">' + ic('cal', 12) + ' informar validade do contrato</span>') : ''}</div></div>
      <div class="vals"><div><small>Empenhado</small><b>${fm(ce.ve)}</b></div><div><small>Executado</small><b>${fm(ce.vx)}</b></div><div><small>Saldo</small><b style="color:${ce.vs > 0 ? 'var(--primary-d)' : 'inherit'}">${fm(ce.vs)}</b></div></div>
      <div class="progress" data-tip="${esc(`${fp(ce.pct)} executado`)}"><i style="width:${Math.min(100, ce.pct * 100)}%"></i></div>
      <div class="table-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Item</th><th class="num">Empenhado</th><th class="num">Executado</th><th class="num">Saldo</th></tr></thead><tbody>
        ${ce.linhas.filter(l => l.qe || l.qx).map(l => `<tr><td>${l.it.id}. ${esc(l.it.nome)}</td><td class="num">${fq(l.qe)} ${esc(l.it.unidade)}</td><td class="num">${fq(l.qx)}</td><td class="num"><b>${fq(l.saldo)}</b></td></tr>`).join('')}
      </tbody></table></div>
      <div class="section-title" style="margin:16px 0 6px">Ordens de fornecimento (${ce.ofs.length})</div>
      <div class="of-list">${ce.ofs.length ? [...ce.ofs].sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true })).map(o => { const late = isLate(o); return `<div class="of-row" onclick="ofForm('${o.id}')" title="Abrir OF ${esc(o.numero)}">
          <b>OF ${esc(o.numero)}</b><span class="muted">${o.data ? fmtDate(o.data) : 'sem data'}${o.prazo ? ' · entrega ' + fmtDate(o.prazo) : ''}</span>
          <span class="chip ${ofArq(o) ? '' : late ? 'bad' : o.status === 'emitida' ? 'info' : 'good'}">${ofArq(o) ? ic('archive', 11) + ' Arquivada' : late ? 'Atrasada' : STATUS[o.status]}</span><b class="num">${fm(ofValue(o))}</b></div>`; }).join('') : '<span class="muted" style="font-size:12.5px">Nenhuma ordem de fornecimento emitida.</span>'}</div>
      <div class="acts"><button class="btn sm primary" onclick="ofForm(null,{empenhoId:'${ce.e.id}'})" ${ce.vs > 0 && !empExpired(ce.e) && !ce.e.arquivada ? '' : 'disabled'} title="${ce.e.arquivada ? 'NE arquivada' : empExpired(ce.e) ? 'NE vencida' : ''}">${ic('plus', 14)} Nova OF</button><button class="btn sm" onclick="empenhoForm('${ce.e.id}')">${ic('edit', 14)} Editar</button><button class="btn sm" onclick="arquivarNE('${ce.e.id}',${!ce.e.arquivada})" title="${ce.e.arquivada ? 'Voltar a contar os prazos desta NE e das OFs dela' : 'Parar de contar os prazos desta NE e das OFs dela (o saldo continua contando)'}">${ic('archive', 14)} ${ce.e.arquivada ? 'Desarquivar' : 'Arquivar'}</button><button class="btn sm ghost adm-only" style="margin-left:auto" onclick="deleteEmpenho('${ce.e.id}')">${ic('trash', 14)} Excluir</button></div>
    </div>`).join('')}</div>` : `<div class="card empty"><b>${s ? 'Nenhum resultado' : 'Nenhuma nota de empenho'}</b>${s ? 'Tente outro termo.' : 'Clique em “Nova nota de empenho”.'}</div>`}`;
  const inp = $('#empSearch');
  inp.oninput = () => { ui.empSearch = inp.value; const pos = inp.selectionStart; render(); const n = $('#empSearch'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- Ordens ---------- */
function renderOrdens(c) {
  $('#view').innerHTML = `
    <div class="toolbar">
      <label class="search">${ic('search', 16)}<input id="ofSearch" placeholder="Buscar nº, local, observação…  ( / )" value="${esc(ui.ofSearch)}"></label>
      <select class="pill" id="ofEmp"><option value="">Todas as NE</option>${state.empenhos.map(e => `<option value="${e.id}" ${ui.ofEmp === e.id ? 'selected' : ''}>NE ${esc(e.numero)}</option>`).join('')}</select>
      <select class="pill" id="ofStatus"><option value="">Todas as situações</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${ui.ofStatus === k ? 'selected' : ''}>${v}</option>`).join('')}<option value="atrasada" ${ui.ofStatus === 'atrasada' ? 'selected' : ''}>Atrasadas</option></select>
      <div class="grow"></div><button class="btn primary" onclick="ofForm()">${ic('plus', 16)} Nova ordem de fornecimento</button></div>
    <div class="card" style="padding:0"><div id="ofTable"></div></div>`;
  const draw = () => {
    const s = ui.ofSearch.trim().toLowerCase();
    const list = state.ordens.filter(o => (!ui.ofEmp || o.empenhoId === ui.ofEmp) && (!ui.ofStatus || (ui.ofStatus === 'atrasada' ? isLate(o) : o.status === ui.ofStatus))
      && (!s || [o.numero, o.local, o.obs, empById(o.empenhoId)?.numero].some(x => (x || '').toLowerCase().includes(s))))
      .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true }));
    const total = sum(list, ofValue);
    $('#ofTable').innerHTML = list.length ? `<div class="table-wrap" style="border:0"><table class="tbl"><thead><tr><th>OF</th><th>Nota de empenho</th><th>Emissão</th><th>Prazo de entrega</th><th>Validade</th><th>Situação</th><th>Itens</th><th class="num">Valor</th><th></th></tr></thead><tbody>
      ${list.map(o => {
        const late = isLate(o), its = state.itens.filter(it => q(o.quantidades[it.id]));
        return `<tr class="${ofArq(o) ? 'arq' : ''}"><td><b>${esc(o.numero)}</b>${ofArq(o) ? ' <span class="chip" style="padding:1px 7px">arquivada</span>' : ''}${o.local ? `<small>${esc(o.local)}</small>` : ''}</td><td>NE ${esc(empById(o.empenhoId)?.numero || '?')}</td><td>${fmtDate(o.data)}</td>
        <td>${o.prazo ? `${fmtDate(o.prazo)}${late ? `<small style="color:var(--bad-ink);font-weight:600">${-daysUntil(o.prazo)} dia(s) de atraso</small>` : ''}` : '—'}</td>
        <td>${o.validade && ofArq(o) ? `${fmtDate(o.validade)}<small><span class="chip" style="padding:1px 8px;margin-top:4px">${ic('archive', 11)} arquivada — prazo não conta</span></small>` : o.validade ? `${fmtDate(o.validade)}${o.status === 'emitida' && daysUntil(o.validade) <= alOF(o) ? `<small><span class="chip bad" style="padding:1px 8px;margin-top:4px">${ic('alert', 11)} ${daysUntil(o.validade) < 0 ? daysLabel(daysUntil(o.validade)) : daysUntil(o.validade) === 0 ? 'vence hoje' : 'faltam ' + daysLabel(daysUntil(o.validade))}</span></small>` : o.status === 'emitida' ? `<small>faltam ${daysLabel(daysUntil(o.validade))}</small>` : ''}` : '—'}</td>
        <td><select class="inline st-${late ? 'atrasada' : o.status}" data-st="${o.id}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${k === 'emitida' && late ? 'Atrasada' : v}</option>`).join('')}</select></td>
        <td>${its.map(it => `<span class="chip" style="margin:2px 4px 2px 0" data-tip="${esc(`<b class="t">${esc(it.nome)}</b>${tipRow('', 'Quantidade', `${fq(o.quantidades[it.id])} ${esc(it.unidade)}`)}${tipRow('', 'Valor', fm(q(o.quantidades[it.id]) * it.preco))}`)}">Item ${it.id}: ${fq(o.quantidades[it.id])} ${esc(it.unidade)}${o.subitens?.[it.id]?.length ? ` · ${o.subitens[it.id].length} subitens` : ''}</span>`).join('')}${o.obs ? `<small>${esc(o.obs)}</small>` : ''}</td>
        <td class="num"><b>${fm(ofValue(o))}</b></td>
        <td class="actions"><button class="icon-btn plain" title="Editar" onclick="ofForm('${o.id}')">${ic('edit', 16)}</button><button class="icon-btn plain" title="Duplicar" onclick="ofForm(null,{copyFrom:state.ordens.find(x=>x.id==='${o.id}')})">${ic('copy', 16)}</button><button class="icon-btn plain sei-btn" title="Exportar para o SEI (Ordem de Fornecimento formatada)" onclick="exportarSEI('${o.id}')">SEI</button><button class="icon-btn plain" title="Imprimir OF" onclick="printOF('${o.id}')">${ic('print', 16)}</button><button class="icon-btn plain ${o.arquivada ? 'on' : ''}" title="${o.arquivada ? 'Desarquivar OF (prazos voltam a contar)' : empById(o.empenhoId)?.arquivada ? 'A NE desta OF está arquivada' : 'Arquivar OF (prazos param de contar; o valor segue executado)'}" onclick="arquivarOF('${o.id}',${!o.arquivada})">${ic('archive', 16)}</button><button class="icon-btn plain del adm-only" title="Excluir" onclick="deleteOF('${o.id}')">${ic('trash', 16)}</button></td></tr>`;
      }).join('')}</tbody><tfoot><tr><td colspan="7">${list.length} ordem(ns) de fornecimento</td><td class="num">${fm(total)}</td><td></td></tr></tfoot></table></div>`
      : `<div class="empty"><b>Nenhuma ordem de fornecimento encontrada</b>${state.ordens.length ? 'Ajuste os filtros.' : 'Clique em “Nova ordem de fornecimento”.'}</div>`;
    $$('[data-st]').forEach(sel => sel.onchange = () => setOFStatus(sel.dataset.st, sel.value));
  };
  $('#ofSearch').oninput = e => { ui.ofSearch = e.target.value; draw(); };
  $('#ofEmp').onchange = e => { ui.ofEmp = e.target.value; draw(); };
  $('#ofStatus').onchange = e => { ui.ofStatus = e.target.value; draw(); };
  draw();
}

/* ---------- Histórico ---------- */
function renderHistorico() {
  const items = [...state.log].reverse();
  $('#view').innerHTML = `<div class="card">${items.length ? items.map(l => `<div class="log-item"><time>${new Date(l.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div style="flex:1">${esc(l.msg)}</div>${l.by ? `<span class="muted" style="font-size:12px">${esc(Store.nomeDe(l.by))}</span>` : ''}</div>`).join('') : '<div class="empty"><b>Sem registros</b></div>'}</div>`;
}

/* ---------- Dados da ata ---------- */
function renderConfig() {
  const a = state.ata;
  const f = (id, lbl, v, type = 'text', cls = '', extra = '') => `<label class="field ${cls}"><span>${lbl}</span><input id="${id}" type="${type}" value="${esc(v ?? '')}" ${extra}></label>`;
  $('#view').innerHTML = `
    <div class="grid dash" style="margin-top:0">
      <div class="card s8"><div class="card-head"><div><h3>Dados da ata</h3><p>Usados no cabeçalho, nos alertas e na impressão das OFs</p></div></div>
        <div class="form-grid">
          <label class="field span4"><span>Setor(es)</span>${setorPicker('aSet', a.setores || [])}</label>
          ${f('aNome', 'Nome da ata', a.nome, 'text', '', 'placeholder="ex.: Persianas"')}${f('aNum', 'Número da ARP', a.numero)}${f('aAss', 'Data da ata', a.dataAssinatura, 'date')}${f('aProc', 'Processo (SEI)', a.processo)}${f('aPreg', 'Pregão', a.pregao)}
          ${f('aObj', 'Objeto', a.objeto, 'text', 'span4')}
          ${f('aOrg', 'Órgão gerenciador', a.orgao, 'text', 'span2')}${f('aForn', 'Fornecedor', a.fornecedor)}${f('aCnpj', 'CNPJ', a.cnpj)}
          ${f('aEnd', 'Endereço do fornecedor', a.endereco, 'text', 'span2')}${f('aRep', 'Representante', a.representante)}${f('aTel', 'Telefone', a.telefone)}
          ${f('aMail', 'E-mail do fornecedor', a.email, 'email', 'span2')}${f('aPrazo', 'Prazo de entrega', a.prazoEntrega, 'text', 'span2')}
        </div>
        <div class="section-title">Vigência e alertas</div>
        <div class="form-grid">
          ${f('aIni', 'Início da vigência', a.vigenciaInicio, 'date')}${f('aFim', 'Data de validade da ARP', a.vigenciaFim, 'date')}
          ${f('aAl', 'Alertar validade quantos dias antes', a.alertaDias, 'number', '', `min="0" placeholder="${ALERTA_PADRAO.ata} (padrão)"`)}
          ${f('aPct', 'Alertar quando saldo do item < (%)', a.alertaPct, 'number')}
        </div>
        <button class="btn primary" id="aSave">${ic('save', 16)} Salvar dados da ata</button></div>
      <div class="card s4"><div class="card-head"><div><h3>Exportar e importar</h3><p>Os dados ficam ${Store.mode === 'cloud' ? 'na nuvem, compartilhados com a equipe' : '<b>somente neste navegador</b>'}.</p></div></div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <button class="btn" onclick="exportXlsx()">${ic('download', 16)} Baixar planilha Excel (.xlsx)</button>
          <button class="btn" onclick="exportJSON()">${ic('download', 16)} Baixar backup (.json)</button>
          <button class="btn" onclick="pickFile('.xlsx,.json')">${ic('open', 16)} Importar planilha/backup</button>
          <p class="muted" style="font-size:12.5px;line-height:1.6;margin:6px 0 0">A planilha baixada tem a aba “Lançamentos” (fonte dos dados) e resumos com fórmulas, para conferência. Se você editar a planilha e importar de volta, a ata com o mesmo número é atualizada.</p>
        </div>
        <div class="section-title" style="margin-top:22px">Ata</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" onclick="arquivarAta(state.ataId)">${ic('archive', 14)} Arquivar esta ata</button>${Store.isAdmin() ? `<button class="btn sm danger" onclick="excluirAta(state.ataId)">${ic('trash', 14)} Excluir</button>` : ''}</div>
      </div>
    </div>`;
  $('#aSave').onclick = () => {
    const v = id => $('#' + id).value.trim();
    const pct = parseNum(v('aPct')), al = v('aAl');
    if (!v('aNum')) { toast('Informe o número da ARP.', 'bad'); return; }
    if (atasList(true).some(s => s.ataId !== state.ataId && norm(s.ata.numero) === norm(v('aNum')))) { toast(`Já existe a ARP ${v('aNum')}.`, 'bad'); return; }
    if (v('aIni') && v('aFim') && v('aFim') < v('aIni')) { toast('O fim da vigência é anterior ao início.', 'bad'); return; }
    commit('Dados da ata atualizados', s => Object.assign(s.ata, { nome: v('aNome'), setores: lerSetores('aSet'), numero: v('aNum'), dataAssinatura: v('aAss'), processo: v('aProc'), pregao: v('aPreg'), objeto: v('aObj'), orgao: v('aOrg'), fornecedor: v('aForn'), cnpj: v('aCnpj'), endereco: v('aEnd'), representante: v('aRep'), telefone: v('aTel'), email: v('aMail'), prazoEntrega: v('aPrazo'), vigenciaInicio: v('aIni'), vigenciaFim: v('aFim'), alertaDias: al === '' ? '' : Math.max(0, Math.round(+al)), alertaPct: isNaN(pct) ? 20 : pct }));
    toast('Dados da ata salvos.', 'good');
  };
}

/* ---------- Resumo para a área de transferência ---------- */
async function copySummary() {
  const c = calc(), T = c.T;
  const txt = [`${arpTitulo(state.ata)} — ${state.ata.objeto}`, `Posição em ${new Date().toLocaleDateString('pt-BR')}`, '',
    `Valor registrado: ${fm(T.vc)}`, `Empenhado: ${fm(T.ve)} (${fp(T.ve / T.vc)})`, `Executado em OFs: ${fm(T.vx)} (${fp(T.vx / (T.ve || 1))} do empenhado)`,
    `A executar nos empenhos: ${fm(T.va)}`, `Saldo livre da ata: ${fm(T.vl)}`, '', 'Saldo por item:',
    ...c.itens.map(ci => `  ${ci.it.id}. ${ci.it.nome}: ${fq(ci.livre)} de ${fq(ci.contr)} ${ci.it.unidade} (${fm(ci.vl)})`), '', 'Notas de empenho:',
    ...c.emps.map(ce => `  NE ${ce.e.numero}: empenhado ${fm(ce.ve)}, executado ${fm(ce.vx)}, saldo ${fm(ce.vs)}`)].join('\n');
  try { await navigator.clipboard.writeText(txt); }
  catch { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast('Resumo copiado — cole no e-mail ou no chat.', 'good');
}

/* =====================================================================
   XLSX — leitura (unzip + XML) e escrita (XML + zip)
   ===================================================================== */
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLSX_TYPES = [{ description: 'Planilha Excel', accept: { [XLSX_MIME]: ['.xlsx'] } }];
const colL = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const xesc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

async function unzip(buf) {
  const u = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
  let eo = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('O arquivo não é uma planilha .xlsx válida.');
  const cnt = dv.getUint16(eo + 10, true); let p = dv.getUint32(eo + 16, true); const files = {};
  for (let k = 0; k < cnt; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    files[name] = { method, raw: u.slice(start, start + csize) };
  }
  return async name => {
    const f = files[name]; if (!f) return null;
    let data = f.raw;
    if (f.method === 8) data = new Uint8Array(await new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return dec.decode(data);
  };
}
async function readXlsx(buf) {
  const get = await unzip(buf), P = new DOMParser(), X = t => P.parseFromString(t, 'application/xml');
  const wb = X(await get('xl/workbook.xml')), rels = X(await get('xl/_rels/workbook.xml.rels'));
  const relMap = {};
  for (const r of rels.getElementsByTagName('Relationship')) { const t = r.getAttribute('Target'); relMap[r.getAttribute('Id')] = t.startsWith('/') ? t.slice(1) : 'xl/' + t; }
  const ss = [], ssT = await get('xl/sharedStrings.xml');
  if (ssT) for (const si of X(ssT).getElementsByTagName('si')) { let s = ''; for (const t of si.getElementsByTagName('t')) if (t.parentNode.nodeName !== 'rPh') s += t.textContent; ss.push(s); }
  const sheets = [];
  for (const sh of wb.getElementsByTagName('sheet')) {
    const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const txt = await get(relMap[rid]); if (!txt) continue;
    const cells = {};
    for (const c of X(txt).getElementsByTagName('c')) {
      const t = c.getAttribute('t'), vEl = c.getElementsByTagName('v')[0]; let v = null;
      if (t === 's') v = vEl ? ss[+vEl.textContent] : null;
      else if (t === 'inlineStr') v = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (t === 'str' || t === 'e') v = vEl ? vEl.textContent : null;
      else if (vEl) v = +vEl.textContent;
      cells[c.getAttribute('r')] = v;
    }
    sheets.push({ name: sh.getAttribute('name'), cells });
  }
  return sheets;
}
/**
 * Leitura do layout NOVO (v2): a aba "Lançamentos" é a fonte das quantidades
 * (uma linha por documento × item); "Notas de Empenho" e "Ordens de Fornecimento"
 * trazem datas/situação; a aba da ARP traz os itens.
 */
function sheetsToStateV2(sheets, lanc, meta, { G, N, idOf, rowsOf }) {
  const txt = v => v == null ? '' : String(v).trim();
  const toISO = v => {
    if (v == null || v === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return d.toISOString().slice(0, 10); }
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(txt(v)); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(txt(v)) ? txt(v) : '';
  };
  const stOf = v => /pag|liquid/i.test(v) ? 'paga' : /entreg/i.test(v) ? 'entregue' : 'emitida';
  // colunas pelo nome do cabeçalho (linha 1) — tolera colunas reordenadas
  const hdrMap = sh => { const m = {}; for (let c = 0; c < 40; c++) { const h = norm(G(sh, colL(c) + '1')); if (h) m[h] = colL(c); } return m; };
  const col = (m, ...names) => { for (const n of names) { const k = Object.keys(m).find(h => h.startsWith(norm(n))); if (k) return m[k]; } return null; };
  const dataRows = (sh, cA) => { const out = []; for (let r = 2; r < 5000; r++) { const v = txt(G(sh, cA + r)); if (!v || /^total/i.test(v)) break; out.push(r); } return out; };

  // itens (aba ARP: A Item | B Descrição | C Und. | D Qtd registrada | E Preço unit.)
  const arp = sheets.find(s => /^ARP\b/i.test(s.name.trim()));
  if (!arp) throw new Error('Não encontrei a aba “ARP …” na planilha.');
  const itens = rowsOf(arp).map(([r, a]) => {
    const mi = meta?.itens?.find(i => +i.id === a);
    return { id: a, nome: mi?.nome || shortName(G(arp, 'B' + r)), descricao: txt(G(arp, 'B' + r)), unidade: txt(G(arp, 'C' + r)), quantidade: r2(N(G(arp, 'D' + r))), preco: r2(N(G(arp, 'E' + r))) };
  });
  if (!itens.length) throw new Error(`Não encontrei itens na aba “${arp.name}”.`);

  // notas de empenho
  const empenhos = [], empByNum = {};
  const addEmp = (numero, extra = {}) => {
    const k = norm(numero); if (empByNum[k]) return empByNum[k];
    const me = meta?.empenhos?.find(e => norm(e.numero) === k);
    const e = { id: me?.id || uid(), numero, data: extra.data ?? me?.data ?? '', validade: extra.validade ?? me?.validade ?? '', obs: extra.obs ?? me?.obs ?? '', quantidades: {} };
    empenhos.push(e); empByNum[k] = e; return e;
  };
  const shNE = sheets.find(s => /^notas de empenho$/i.test(s.name.trim()));
  if (shNE) { const m = hdrMap(shNE), cN = col(m, 'nºne', 'ne', 'nota') || 'A', cE = col(m, 'emiss'), cV = col(m, 'validade'), cO = col(m, 'observ');
    dataRows(shNE, cN).forEach(r => addEmp(txt(G(shNE, cN + r)), { data: cE ? toISO(G(shNE, cE + r)) : undefined, validade: cV ? toISO(G(shNE, cV + r)) : undefined, obs: cO ? txt(G(shNE, cO + r)) : undefined })); }

  // ordens de fornecimento
  const ordens = [], ofKey = (n, ne) => norm(n) + '|' + norm(ne), ofByKey = {};
  const addOF = (numero, neNum, extra = {}) => {
    const k = ofKey(numero, neNum); if (ofByKey[k]) return ofByKey[k];
    const e = addEmp(neNum), mo = meta?.ordens?.find(o => norm(o.numero) === norm(numero) && o.empenhoId === e.id);
    const o = { id: mo?.id || uid(), numero, empenhoId: e.id, data: extra.data ?? mo?.data ?? '', prazo: extra.prazo ?? mo?.prazo ?? '', validade: extra.validade ?? mo?.validade ?? '', status: extra.status ?? mo?.status ?? 'emitida', local: extra.local ?? mo?.local ?? '', obs: extra.obs ?? mo?.obs ?? '', quantidades: {} };
    ordens.push(o); ofByKey[k] = o; return o;
  };
  const shOF = sheets.find(s => /^ordens de fornecimento$/i.test(s.name.trim()));
  if (shOF) { const m = hdrMap(shOF), cN = col(m, 'nºof', 'of', 'ordem') || 'A', cNE = col(m, 'notadeempenho', 'ne') || 'B', cE = col(m, 'emiss'), cP = col(m, 'prazo'), cV = col(m, 'validade'), cS = col(m, 'situa'), cL = col(m, 'local'), cO = col(m, 'observ');
    dataRows(shOF, cN).forEach(r => addOF(txt(G(shOF, cN + r)), txt(G(shOF, cNE + r)), { data: cE ? toISO(G(shOF, cE + r)) : undefined, prazo: cP ? toISO(G(shOF, cP + r)) : undefined, validade: cV ? toISO(G(shOF, cV + r)) : undefined, status: cS ? stOf(txt(G(shOF, cS + r))) : undefined, local: cL ? txt(G(shOF, cL + r)) : undefined, obs: cO ? txt(G(shOF, cO + r)) : undefined })); }

  // quantidades: aba Lançamentos
  const m = hdrMap(lanc), cT = col(m, 'tipo') || 'A', cD = col(m, 'documento') || 'B', cNE = col(m, 'notadeempenho') || 'C', cI = col(m, 'item') || 'D', cQ = col(m, 'quantidade', 'qtd') || 'G';
  const erros = [];
  dataRows(lanc, cT).forEach(r => {
    const tipo = txt(G(lanc, cT + r)).toUpperCase(), doc = txt(G(lanc, cD + r)), ne = txt(G(lanc, cNE + r)) || doc, it = idOf(G(lanc, cI + r)), qv = r2(N(G(lanc, cQ + r)));
    if (!qv) return;
    if (!it || !itens.some(i => i.id === it)) { erros.push(`linha ${r}: item “${txt(G(lanc, cI + r))}” não existe na ARP`); return; }
    if (tipo === 'NE') { const e = addEmp(doc); e.quantidades[it] = r2((e.quantidades[it] || 0) + qv); }
    else if (tipo === 'OF') { const o = addOF(doc, ne); o.quantidades[it] = r2((o.quantidades[it] || 0) + qv); }
    else erros.push(`linha ${r}: tipo “${tipo}” deve ser NE ou OF`);
  });
  if (erros.length) throw new Error('Aba Lançamentos — ' + erros.slice(0, 3).join('; ') + (erros.length > 3 ? ` (+${erros.length - 3})` : ''));
  const numArp = (/^ARP\s+(.+)$/i.exec(arp.name.trim())?.[1] || '').replace(/\./g, '/');
  return normalizeState({ ata: { ...(meta?.ata || {}), numero: meta?.ata?.numero || numArp, objeto: meta?.ata?.objeto || '' }, itens, empenhos, ordens, log: meta?.log || [] });
}
/** Converte as abas (formato antigo: uma aba por empenho) no modelo do sistema. */
function sheetsToState(sheets) {
  const G = (sh, ref) => sh.cells[ref];
  // Aceita números gravados como texto no Excel ("1", "650", "1.234,56", "R$ 163,00")
  const N = v => typeof v === 'number' ? v : (v == null || String(v).trim() === '') ? 0 : (isNaN(parseNum(v)) ? 0 : parseNum(v));
  const idOf = v => { if (v == null || String(v).trim() === '') return null; const n = typeof v === 'number' ? v : parseNum(String(v).replace(/^item\s*/i, '')); return Number.isFinite(n) && n > 0 ? n : null; };
  // primeira linha (entre 2 e 15) cuja coluna A tem número de item
  const firstRow = sh => { for (let r = 2; r <= 15; r++) if (idOf(G(sh, 'A' + r)) != null) return r; return null; };
  const rowsOf = sh => { const out = [], r0 = firstRow(sh); if (r0 == null) return out; for (let r = r0; ; r++) { const id = idOf(G(sh, 'A' + r)); if (id == null) break; out.push([r, id]); } return out; };
  const sys = sheets.find(s => /^sistema$/i.test(s.name) && G(s, 'A1') === 'ARP_APP_DATA_V1');
  let meta = null;
  if (sys) { let j = ''; for (let r = 2; G(sys, 'A' + r) != null; r++) j += G(sys, 'A' + r); try { meta = JSON.parse(j); } catch (e) { console.warn('JSON da aba Sistema inválido', e); } }
  const lanc = sheets.find(s => /^lan[çc]amentos$/i.test(s.name.trim()));
  if (lanc) return sheetsToStateV2(sheets, lanc, meta, { G, N, idOf, rowsOf });
  const arp = sheets.find(s => /^ARP\b/i.test(s.name.trim()));
  if (!arp) { if (meta) return normalizeState(meta); throw new Error('Não encontrei a aba “ARP …” na planilha.'); }
  const itens = [];
  for (const [r, a] of rowsOf(arp)) {
    const mi = meta?.itens?.find(i => +i.id === a);
    itens.push({ id: a, nome: mi?.nome || shortName(G(arp, 'B' + r)), descricao: String(G(arp, 'B' + r) ?? ''), unidade: String(G(arp, 'D' + r) ?? ''), quantidade: r2(N(G(arp, 'E' + r))), preco: r2(N(G(arp, 'F' + r))) });
  }
  if (!itens.length) throw new Error(`Não encontrei itens na aba “${arp.name}”: a coluna A deve ter o número do item (1, 2, 3…), a partir da linha 3.`);
  const empenhos = [], ordens = [];
  for (const sh of sheets) {
    const m = /^EMPENHO\s+(.+)$/i.exec(sh.name.trim()); if (!m) continue;
    const me = meta?.empenhos?.find(e => e._sheet === sh.name);
    const e = { id: me?.id || uid(), numero: me?.numero || m[1].trim().replace(/\./g, '/'), data: me?.data || '', validade: me?.validade || '', obs: me?.obs || '', quantidades: {} };
    const linhas = rowsOf(sh);
    for (const [r, a] of linhas) { const v = r2(N(G(sh, 'E' + r))); if (v) e.quantidades[a] = v; }
    let blanks = 0;
    for (let c = 11; c < 400 && blanks < 3; c += 2) {
      const h = G(sh, colL(c) + '1'); if (h == null || h === '') { blanks++; continue; } blanks = 0;
      const mm = /ordem\s+de\s+fornecimento\s*(?:n[º°o.]*\s*)?(.+)$/i.exec(String(h)); if (!mm) continue;
      const quant = {}; let tot = 0;
      for (const [r, a] of linhas) { const v = r2(N(G(sh, colL(c) + r))); if (v) { quant[a] = v; tot += v; } }
      if (!tot) continue;
      const num = mm[1].trim(), mo = meta?.ordens?.find(o => o._sheet === sh.name && o.numero === num);
      ordens.push({ id: mo?.id || uid(), numero: num, empenhoId: e.id, data: mo?.data || '', prazo: mo?.prazo || '', validade: mo?.validade || '', status: mo?.status || 'emitida', local: mo?.local || '', obs: mo?.obs || '', quantidades: quant });
    }
    empenhos.push(e);
  }
  const numArp = (/^ARP\s+(.+)$/i.exec(arp.name.trim())?.[1] || '').replace(/\./g, '/');
  return normalizeState({ ata: { ...(meta?.ata || {}), numero: meta?.ata?.numero || numArp, objeto: meta?.ata?.objeto || '' }, itens, empenhos, ordens, log: meta?.log || [] });
}

/* ---------- escrita ---------- */
class WS {
  constructor(name) { this.name = name; this.cells = {}; this.merges = []; this.heights = {}; this.widths = {}; this.freeze = 1; this.hidden = false; this.filter = null; this.tab = null; }
  set(c, r, v, s = 0, f = null) { (this.cells[r] ??= {})[c] = { v, s, f }; }
  merge(c1, r1, c2, r2) { this.merges.push(`${colL(c1)}${r1}:${colL(c2)}${r2}`); }
  xml(selected) {
    const rows = Object.keys(this.cells).map(Number).sort((a, b) => a - b).map(r => {
      const cs = this.cells[r];
      return `<row r="${r}"${this.heights[r] ? ` ht="${this.heights[r]}" customHeight="1"` : ''}>` + Object.keys(cs).map(Number).sort((a, b) => a - b).map(c => {
        const { v, s, f } = cs[c], ref = colL(c) + r, sa = s ? ` s="${s}"` : '';
        if (f != null) return typeof v === 'number' ? `<c r="${ref}"${sa}><f>${xesc(f)}</f><v>${v}</v></c>` : `<c r="${ref}"${sa} t="str"><f>${xesc(f)}</f><v>${xesc(v)}</v></c>`;
        if (v == null || v === '') return `<c r="${ref}"${sa}/>`;
        if (typeof v === 'number') return `<c r="${ref}"${sa}><v>${v}</v></c>`;
        return `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
      }).join('') + '</row>';
    }).join('');
    const cols = Object.keys(this.widths).map(Number).sort((a, b) => a - b).map(c => `<col min="${c + 1}" max="${c + 1}" width="${this.widths[c]}" customWidth="1"/>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
      + (this.tab ? `<sheetPr><tabColor rgb="${this.tab}"/></sheetPr>` : '')
      + `<sheetViews><sheetView workbookViewId="0"${selected ? ' tabSelected="1"' : ''}>${this.freeze ? `<pane ySplit="${this.freeze}" topLeftCell="A${this.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews>`
      + `<sheetFormatPr defaultRowHeight="15"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${rows}</sheetData>`
      + (this.filter ? `<autoFilter ref="${this.filter}"/>` : '')
      + (this.merges.length ? `<mergeCells count="${this.merges.length}">${this.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') + '</worksheet>';
  }
}
// índices de estilo (ver STYLES_XML)
const S = { hdr: 1, sub: 2, txt: 3, qty: 4, brl: 5, ctr: 6, totL: 7, totV: 8, totB: 9, pct: 10, title: 11, note: 12, totQ: 13, txtN: 14 };
const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><color rgb="FF1F3B5C"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="10"/><color rgb="FF5B6B7F"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF257DE0"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE8F1FD"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF2F4F8"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9D3E0"/></left><right style="thin"><color rgb="FFC9D3E0"/></right><top style="thin"><color rgb="FFC9D3E0"/></top><bottom style="thin"><color rgb="FFC9D3E0"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="15">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="165" fontId="1" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1"/>
<xf numFmtId="10" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="164" fontId="1" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function sheetName(base, used) {
  let n = base.replace(/[\[\]:*?\/\\]/g, '.').replace(/^'+|'+$/g, '').slice(0, 31).trim() || 'Aba';
  let k = 2, b = n; while (used.has(n.toLowerCase())) n = (b.slice(0, 27) + ' (' + k++ + ')');
  used.add(n.toLowerCase()); return n;
}
const qref = n => `'${n.replace(/'/g, "''")}'`;

/**
 * Planilha gerada pelo sistema (layout v2 — lançamentos + resumos)
 * ------------------------------------------------------------------
 *  ARP …                 → itens registrados e saldo (fórmulas)
 *  Notas de Empenho      → uma linha por NE (valores por fórmula)
 *  Ordens de Fornecimento→ uma linha por OF (valor por fórmula)
 *  Saldo por NE          → uma linha por NE × item (fórmulas)
 *  Lançamentos           → FONTE DOS DADOS: uma linha por documento × item
 *  Sistema (oculta)      → dados completos do sistema (JSON)
 * Todos os totais são SOMASES sobre "Lançamentos", então qualquer número
 * pode ser conferido filtrando aquela aba.
 */
function buildXlsx() {
  const c = calc(), used = new Set(), a = state.ata;
  const arp = new WS(sheetName('ARP ' + a.numero.replace(/\//g, '.'), used));
  const nel = new WS(sheetName('Notas de Empenho', used));
  const lst = new WS(sheetName('Ordens de Fornecimento', used));
  const sne = new WS(sheetName('Saldo por NE', used));
  const lan = new WS(sheetName('Lançamentos', used));
  const L = qref(lan.name), A = qref(arp.name), O = qref(lst.name);
  const dt = iso => fmtDate(iso).replace('—', '');
  const hdr = (ws, row, cols) => { cols.forEach(([t, w], i) => { ws.set(i, row, t, S.hdr); ws.widths[i] = w; }); ws.heights[row] = 32; };
  const ofsOrd = ce => [...ce.ofs].sort((x, y) => x.numero.localeCompare(y.numero, 'pt-BR', { numeric: true }));
  arp.tab = 'FF257DE0'; lan.tab = 'FFF2A93B';

  // ---------- Lançamentos (fonte) ----------
  hdr(lan, 1, [['Tipo', 7], ['Documento', 13], ['Nota de empenho', 15], ['Item', 6], ['Descrição do item', 40], ['Und.', 7], ['Quantidade', 12], ['Preço unit.', 13], ['Valor', 15]]);
  let r = 2;
  const lanRow = (tipo, doc, ne, it, qv) => {
    lan.set(0, r, tipo, S.ctr); lan.set(1, r, doc, S.ctr); lan.set(2, r, ne, S.ctr); lan.set(3, r, it.id, S.ctr);
    lan.set(4, r, it.nome, S.txtN); lan.set(5, r, it.unidade, S.ctr); lan.set(6, r, qv, S.qty); lan.set(7, r, it.preco, S.brl);
    lan.set(8, r, r2(qv * it.preco), S.brl, `G${r}*H${r}`); r++;
  };
  c.emps.forEach(ce => {
    state.itens.forEach(it => { const qv = r2(q(ce.e.quantidades[it.id])); if (qv) lanRow('NE', ce.e.numero, ce.e.numero, it, qv); });
    ofsOrd(ce).forEach(o => state.itens.forEach(it => { const qv = r2(q(o.quantidades[it.id])); if (qv) lanRow('OF', o.numero, ce.e.numero, it, qv); }));
  });
  lan.filter = `A1:I${Math.max(2, r - 1)}`;

  // ---------- ARP: itens e saldo ----------
  arp.set(0, 1, `${arpTitulo(a)}${a.objeto ? ' — ' + a.objeto : ''}`, S.title); arp.merge(0, 1, 9, 1); arp.heights[1] = 24;
  const info = [a.fornecedor && `Fornecedor: ${a.fornecedor}${a.cnpj ? ' (' + a.cnpj + ')' : ''}`, a.processo && `Processo: ${a.processo}`, a.vigenciaFim && `Validade da ARP: ${dt(a.vigenciaFim)}`, `Gerado em ${new Date().toLocaleDateString('pt-BR')} · quantidades somadas da aba “Lançamentos”`].filter(Boolean).join('  ·  ');
  arp.set(0, 2, info, S.note); arp.merge(0, 2, 9, 2);
  hdr(arp, 3, [['Item', 6], ['Descrição', 60], ['Und.', 7], ['Qtd registrada', 13], ['Preço unit.', 13], ['Valor registrado', 16], ['Empenhado', 12], ['Executado (OFs)', 13], ['Saldo da ARP', 12], ['Empenhado a executar', 14]]);
  arp.freeze = 3;
  const r0 = 4;
  state.itens.forEach((it, i) => {
    const rr = r0 + i, ci = c.itens[i];
    arp.set(0, rr, it.id, S.ctr); arp.set(1, rr, it.descricao || it.nome, S.txt); arp.set(2, rr, it.unidade, S.ctr);
    arp.set(3, rr, it.quantidade, S.qty); arp.set(4, rr, it.preco, S.brl); arp.set(5, rr, ci.vc, S.brl, `D${rr}*E${rr}`);
    arp.set(6, rr, ci.emp, S.qty, `SUMIFS(${L}!$G:$G,${L}!$A:$A,"NE",${L}!$D:$D,$A${rr})`);
    arp.set(7, rr, ci.exe, S.qty, `SUMIFS(${L}!$G:$G,${L}!$A:$A,"OF",${L}!$D:$D,$A${rr})`);
    arp.set(8, rr, ci.livre, S.qty, `D${rr}-G${rr}`);
    arp.set(9, rr, ci.aexe, S.qty, `G${rr}-H${rr}`);
    arp.heights[rr] = Math.max(15, Math.ceil(String(it.descricao || it.nome).length / 68) * 15);
  });
  const rt = r0 + state.itens.length;
  arp.set(0, rt, 'TOTAL', S.totL); for (let k = 1; k <= 4; k++) arp.set(k, rt, '', S.totL); arp.merge(0, rt, 4, rt);
  arp.set(5, rt, c.T.vc, S.totV, `SUM(F${r0}:F${rt - 1})`); for (let k = 6; k <= 9; k++) arp.set(k, rt, '', S.totB);

  // ---------- Notas de Empenho ----------
  hdr(nel, 1, [['Nº NE', 13], ['Emissão', 12], ['Validade do contrato', 14], ['Valor empenhado', 16], ['Valor executado', 16], ['Saldo', 16], ['% executado', 11], ['Nº de OFs', 9], ['Observações', 40]]);
  c.emps.forEach((ce, j) => {
    const rr = 2 + j;
    nel.set(0, rr, ce.e.numero, S.ctr); nel.set(1, rr, dt(ce.e.data), S.ctr); nel.set(2, rr, dt(ce.e.validade), S.ctr);
    nel.set(3, rr, ce.ve, S.brl, `SUMIFS(${L}!$I:$I,${L}!$A:$A,"NE",${L}!$B:$B,$A${rr})`);
    nel.set(4, rr, ce.vx, S.brl, `SUMIFS(${L}!$I:$I,${L}!$A:$A,"OF",${L}!$C:$C,$A${rr})`);
    nel.set(5, rr, ce.vs, S.brl, `D${rr}-E${rr}`);
    nel.set(6, rr, ce.ve ? ce.vx / ce.ve : 0, S.pct, `IF(D${rr}>0,E${rr}/D${rr},0)`);
    nel.set(7, rr, ce.ofs.length, S.ctr, `COUNTIF(${O}!$B:$B,$A${rr})`);
    nel.set(8, rr, ce.e.obs, S.txt);
  });
  { const rr = 2 + c.emps.length; nel.set(0, rr, 'TOTAL', S.totL); nel.set(1, rr, '', S.totL); nel.set(2, rr, '', S.totL);
    if (c.emps.length) { ['D', 'E', 'F'].forEach((L2, k) => nel.set(3 + k, rr, [c.T.ve, c.T.vx, c.T.va][k], S.totV, `SUM(${L2}2:${L2}${rr - 1})`)); }
    [6, 7, 8].forEach(k => nel.set(k, rr, '', S.totB)); }
  if (c.emps.length) nel.filter = `A1:I${1 + c.emps.length}`;

  // ---------- Ordens de Fornecimento ----------
  hdr(lst, 1, [['Nº OF', 11], ['Nota de empenho', 15], ['Emissão', 12], ['Prazo de entrega', 13], ['Validade', 12], ['Situação', 15], ['Local de entrega', 26], ['Valor', 16], ['Observações', 40]]);
  const allOfs = c.emps.flatMap(ofsOrd);
  allOfs.forEach((o, j) => {
    const rr = 2 + j, ne = empById(o.empenhoId)?.numero || '';
    [o.numero, ne, dt(o.data), dt(o.prazo), dt(o.validade), STATUS[o.status], o.local].forEach((v, k) => lst.set(k, rr, v, k === 6 ? S.txt : S.ctr));
    lst.set(7, rr, ofValue(o), S.brl, `SUMIFS(${L}!$I:$I,${L}!$A:$A,"OF",${L}!$B:$B,$A${rr},${L}!$C:$C,$B${rr})`);
    lst.set(8, rr, o.obs, S.txt);
  });
  { const rr = 2 + allOfs.length; for (let k = 0; k <= 6; k++) lst.set(k, rr, k ? '' : 'TOTAL', S.totL);
    if (allOfs.length) lst.set(7, rr, c.T.vx, S.totV, `SUM(H2:H${rr - 1})`); lst.set(8, rr, '', S.totB); }
  if (allOfs.length) lst.filter = `A1:I${1 + allOfs.length}`;

  // ---------- Saldo por NE (NE × item) ----------
  hdr(sne, 1, [['Nota de empenho', 15], ['Item', 6], ['Descrição do item', 40], ['Und.', 7], ['Empenhado', 12], ['Executado (OFs)', 13], ['Saldo', 12], ['Saldo (R$)', 15]]);
  let rs = 2;
  c.emps.forEach(ce => state.itens.forEach((it, i) => {
    const l = ce.linhas[i]; if (!l.qe && !l.qx) return;
    sne.set(0, rs, ce.e.numero, S.ctr); sne.set(1, rs, it.id, S.ctr); sne.set(2, rs, it.nome, S.txtN); sne.set(3, rs, it.unidade, S.ctr);
    sne.set(4, rs, l.qe, S.qty, `SUMIFS(${L}!$G:$G,${L}!$A:$A,"NE",${L}!$B:$B,$A${rs},${L}!$D:$D,$B${rs})`);
    sne.set(5, rs, l.qx, S.qty, `SUMIFS(${L}!$G:$G,${L}!$A:$A,"OF",${L}!$C:$C,$A${rs},${L}!$D:$D,$B${rs})`);
    sne.set(6, rs, r2(l.qe - l.qx), S.qty, `E${rs}-F${rs}`);
    sne.set(7, rs, r2((l.qe - l.qx) * it.preco), S.brl, `G${rs}*INDEX(${A}!$E:$E,MATCH($B${rs},${A}!$A:$A,0))`);
    rs++;
  }));
  if (rs > 2) sne.filter = `A1:H${rs - 1}`;

  // ---------- aba oculta com os dados completos do sistema ----------
  const sys = new WS('Sistema'); sys.freeze = 0; sys.hidden = true;
  const json = JSON.stringify({ ...state, layout: 2 });
  sys.set(0, 1, 'ARP_APP_DATA_V1');
  for (let i = 0, k = 2; i < json.length; i += 30000, k++) sys.set(0, k, json.slice(i, i + 30000));
  sys.widths[0] = 60;
  const sheets = [arp, nel, lst, sne, lan, sys];
  // --- pacote
  const enc = new TextEncoder(), files = [];
  const add = (name, txt) => files.push({ name, data: enc.encode(txt) });
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  add('[Content_Types].xml', X + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  add('_rels/.rels', X + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  add('xl/workbook.xml', X + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xesc(s.name)}" sheetId="${i + 1}"${s.hidden ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  add('xl/_rels/workbook.xml.rels', X + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  add('xl/styles.xml', STYLES_XML);
  sheets.forEach((s, i) => add(`xl/worksheets/sheet${i + 1}.xml`, s.xml(i === 0)));
  return zipFiles(files);
}
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipFiles(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const nm = enc.encode(f.name), data = f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + data.length;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: XLSX_MIME });
}

/* =====================================================================
   Arquivos: importar (planilha, backup, PDF) e exportar
   ===================================================================== */
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const fileSafe = s => String(s).replace(/[\/\\:*?"<>|]/g, '-');
/**
 * Coloca no sistema uma ata lida de planilha/backup. Se já existir uma ata
 * com o mesmo número, ela é substituída (após confirmação); senão entra como nova.
 */
async function loadParsed(ns, source) {
  if (!Store.canWrite()) { toast('Sem conexão com a nuvem.', 'bad'); return false; }
  const ex = atasList(true).find(s => norm(s.ata.numero) === norm(ns.ata.numero));
  delete ns.rev; delete ns.updatedAt; delete ns.updatedBy;
  if (ex) {
    if (!await confirmDialog(`A <b>${esc(arpTitulo(ns.ata))}</b> já está cadastrada (${ex.empenhos.length} NE, ${ex.ordens.length} OF). Substituir os dados dela pelos de <b>${esc(source)}</b>?`, { title: 'Ata já cadastrada', ok: 'Substituir', danger: true })) return false;
    ns.ataId = ex.ataId; ns.log = [...ex.log];
  } else if (atasMap()[ns.ataId]) ns.ataId = uid();
  await installAta(ns, { logMsg: `Dados importados de ${source}` });
  if (!state || state.ataId !== ns.ataId) return false;
  const inc = consistency(calc());
  if (inc.length) toast(`Importado com ${inc.length} inconsistência(s) — veja os alertas no painel.`, 'bad');
  else toast(ex ? `${arpTitulo(ns.ata)} atualizada a partir de ${source}.` : `${arpTitulo(ns.ata)} importada.`, 'good');
  return true;
}
function pickFile(accept, onFile = loadFileObject) {
  const inp = $('#fileInput'); inp.accept = accept; inp.value = '';
  inp.onchange = async () => { const f = inp.files[0]; if (f) await onFile(f); };
  inp.click();
}
async function loadFileObject(f) {
  try {
    if (/\.pdf$/i.test(f.name)) { await importarPdfArquivo(f); return; }
    if (/\.json$/i.test(f.name)) {
      const o = JSON.parse(await f.text());
      const lista = Array.isArray(o.atas) ? o.atas : [o.state || o];   // backup de uma ou de todas as atas
      for (const s of lista) await loadParsed(normalizeState(s), f.name);
      if (Array.isArray(o.demandas) && o.demandas.length && await confirmDialog(`O backup também tem <b>${o.demandas.length} demanda(s)</b>. Importar?`, { title: 'Demandas', ok: 'Importar' })) {
        for (const d of o.demandas) await Store.put('demandas', d.id, normDemanda(d));
        toast(`${o.demandas.length} demanda(s) importada(s).`, 'good');
      }
    } else if (/\.xlsx$/i.test(f.name)) {
      await loadParsed(sheetsToState(await readXlsx(await f.arrayBuffer())), f.name);
    } else toast('Formato não reconhecido. Use .xlsx, .json ou .pdf.', 'bad');
  } catch (e) { console.error(e); toast('Não foi possível ler o arquivo: ' + e.message, 'bad'); }
}
function exportXlsx() { if (!state) return; download(buildXlsx(), `Controle ARP ${fileSafe(state.ata.numero)} - ${todayISO()}.xlsx`); toast('Planilha baixada.', 'good'); }
function exportJSON() { download(new Blob([JSON.stringify({ state }, null, 2)], { type: 'application/json' }), `backup-ARP-${fileSafe(state.ata.numero)}-${todayISO()}.json`); }
function exportAllJSON() { download(new Blob([JSON.stringify({ atas: Object.values(atasMap()), demandas: Object.values(Store.all('demandas')) }, null, 2)], { type: 'application/json' }), `backup-controle-${todayISO()}.json`); }

/* =====================================================================
   Atalhos de teclado e arrastar-e-soltar
   ===================================================================== */
document.addEventListener('keydown', e => {
  const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const k = e.key.toLowerCase();
  if (e.key === 'Escape' && modalOpen()) { closeModal(); return; }
  if (modalOpen() || !Store.ready || route() === 'tv') return;
  if (e.altKey && k === 'n') { e.preventDefault(); novaAtaForm(); return; }
  if (e.altKey && k === 'd') { e.preventDefault(); demandaForm(); return; }
  if (!state) return;
  if ((e.ctrlKey || e.metaKey) && !inField && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if ((e.ctrlKey || e.metaKey) && !inField && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (e.altKey && k === 'e') { e.preventDefault(); empenhoForm(); return; }
  if (e.altKey && k === 'o') { e.preventDefault(); ofForm(); return; }
  if (e.key === '/' && !inField) { const s = $('#ofSearch') || $('#empSearch') || $('#demSearch'); if (s) { e.preventDefault(); s.focus(); } }
});
// arrastar e soltar planilha, backup ou PDF em qualquer lugar da página
document.addEventListener('dragover', e => { if (!Store.ready) return; e.preventDefault(); document.body.classList.add('drop'); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
document.addEventListener('drop', e => { if (!Store.ready) return; e.preventDefault(); document.body.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) loadFileObject(f); });
