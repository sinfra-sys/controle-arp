'use strict';
/* =====================================================================
   Atas de SERVIÇOS por composição (ex.: ARP de serviços de engenharia)
   ---------------------------------------------------------------------
   • Não há itens com quantidade registrada: a ata tem uma TABELA DE
     SERVIÇOS (Anexo II — item, código, banco, descrição, unidade e valor
     unitário) e um valor global.
   • Cada ORDEM DE SERVIÇO (OS) é um único item: uma composição de
     serviços da tabela com quantidades → valor total. A nota de empenho
     (uma ou mais) é vinculada à OS e serve como ordem de fornecimento.
   • Controles da planilha "Controle ata": prazo de conclusão, faturas
     pagas, termos de recebimento provisório (+15 dias) e definitivo
     (+60 dias), saldo para contratação e saldo a pagar.
   • A tabela de serviços (milhares de linhas) fica na coleção
     "catalogos", em partes, para não pesar em cada gravação da ata.
   ===================================================================== */
const isServ = (s = state) => !!(s && s.ata && s.ata.tipo === 'servicos');
const OS_STATUS = { emitida: 'Emitida', andamento: 'Em andamento', concluida: 'Concluída', cancelada: 'Cancelada' };
const OS_ALERTA = { conclusao: 14, provisorio: 7, definitivo: 15 };
const TERMO_DIAS = { provisorio: 15, definitivo: 60 };
const addDias = (iso, n) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/* ---------------- normalização ---------------- */
function normOS(o) {
  o = o || {};
  const arr = (x, f) => (Array.isArray(x) ? x : []).map(f);
  return {
    id: o.id || uid(), numero: String(o.numero || ''), descricao: o.descricao || '', local: o.local || '', processo: o.processo || '',
    data: o.data || '', inicio: o.inicio || '', conclusao: o.conclusao || '', status: OS_STATUS[o.status] ? o.status : 'emitida',
    empenhos: arr(o.empenhos, e => ({ id: e.id || uid(), numero: String(e.numero || ''), data: e.data || '', valor: r2(e.valor) })).filter(e => e.numero || e.valor),
    itens: arr(o.itens, l => ({ id: l.id || uid(), i: String(l.i || ''), c: String(l.c || ''), b: String(l.b || ''), d: String(l.d || ''), u: String(l.u || ''), p: r2(l.p), qtd: r2(l.qtd), obs: l.obs || '' })),
    faturas: arr(o.faturas, f => ({ id: f.id || uid(), numero: String(f.numero || ''), data: f.data || '', valor: r2(f.valor) })).filter(f => f.numero || f.valor),
    tpLimite: o.tpLimite || '', tpData: o.tpData || '', tdLimite: o.tdLimite || '', tdData: o.tdData || '',
    alertaDias: o.alertaDias ?? '', obs: o.obs || '', arquivada: !!o.arquivada, ...(o.sei ? { sei: o.sei } : {}),
  };
}
const _normalizeStateItens = normalizeState;
normalizeState = function (s) {
  s = _normalizeStateItens(s);
  const a = s.ata;
  a.tipo = a.tipo === 'servicos' ? 'servicos' : 'itens';
  if (a.tipo === 'servicos') {
    a.valorGlobal = r2(a.valorGlobal); a.desconto = +a.desconto || 0;
    a.contrato = a.contrato || ''; a.contratoFim = a.contratoFim || ''; a.infoContrato = a.infoContrato || '';
    a.catalogo = a.catalogo || null;
  }
  s.servicos = (s.servicos || []).map(normOS);
  return s;
};

/* ---------------- valores ---------------- */
const fatorDesc = () => 1 - (+state.ata.desconto || 0) / 100;
const precoServ = p => r2(q(p) * fatorDesc());
const linhaTotal = l => r2(q(l.qtd) * precoServ(l.p));
const osComposicao = o => r2(sum(o.itens, linhaTotal));
const osEmpenhado = o => r2(sum(o.empenhos, 'valor'));
/** Valor da OS: soma da composição; sem composição, o valor empenhado. */
const osValor = o => o.itens.length ? osComposicao(o) : osEmpenhado(o);
const osPago = o => r2(sum(o.faturas, 'valor'));
const osConta = o => o.status !== 'cancelada';
const tpLim = o => o.tpLimite || addDias(o.conclusao, TERMO_DIAS.provisorio);
const tdLim = o => o.tdLimite || addDias(o.conclusao, TERMO_DIAS.definitivo);
const osNEs = o => o.empenhos.map(e => e.numero).filter(Boolean);
const osTitulo = o => `OS ${o.numero}`;

function calcServ() {
  const a = state.ata, os = state.servicos.filter(osConta);
  const T = { vc: r2(a.valorGlobal), ve: r2(sum(os, osValor)), vx: r2(sum(os, osPago)) };
  T.vl = r2(T.vc - T.ve); T.va = r2(T.ve - T.vx);
  return { emps: [], empMap: {}, itens: [], T, os };
}
const _calcItens = calc;
calc = function () { return isServ() ? calcServ() : _calcItens(); };

/* ---------------- alertas ---------------- */
function urgentServ(c) {
  const out = [], a = state.ata, tit = arpTitulo(a);
  if (a.valorGlobal && c.T.ve > c.T.vc + 0.005) out.push({ tipo: 'inconsistencia', titulo: 'Inconsistência', det: `${tit}: as OS somam ${fm(c.T.ve)}, acima do valor global (${fm(c.T.vc)}).` });
  const dv = daysUntil(a.vigenciaFim);
  if (!a.arquivada && dv != null && dv >= 0 && dv <= alAta(a)) out.push({ tipo: 'arp', titulo: `${tit} vence em ${daysLabel(dv)}`, det: `Validade ${fmtDate(a.vigenciaFim)} · saldo para contratação ${fm(c.T.vl)}`, dias: dv });
  const dc = daysUntil(a.contratoFim);
  if (!a.arquivada && dc != null && dc <= alAta(a)) out.push({ tipo: 'arp', titulo: dc < 0 ? `Contrato ${a.contrato || ''} de ${tit} vencido` : `Contrato ${a.contrato || ''} de ${tit} vence em ${daysLabel(dc)}`, det: `Vencimento ${fmtDate(a.contratoFim)}`, dias: dc });
  state.servicos.filter(o => !o.arquivada && osConta(o)).forEach(o => {
    const det = `${tit} · ${o.descricao.slice(0, 80)}`;
    if (o.status !== 'concluida' && o.conclusao) {
      const d = daysUntil(o.conclusao);
      if (d <= dflt(o.alertaDias, OS_ALERTA.conclusao)) out.push({ tipo: 'of', titulo: d < 0 ? `${osTitulo(o)} com prazo de conclusão vencido` : `${osTitulo(o)}: conclusão em ${daysLabel(d)}`, det: `${det} · prazo ${fmtDate(o.conclusao)}`, dias: d });
    }
    if (o.status === 'concluida' && !o.tpData && tpLim(o)) {
      const d = daysUntil(tpLim(o));
      if (d <= OS_ALERTA.provisorio) out.push({ tipo: 'of', titulo: `${osTitulo(o)}: termo de recebimento provisório ${d < 0 ? 'atrasado' : 'até ' + fmtDate(tpLim(o))}`, det: det, dias: d });
    }
    if (o.status === 'concluida' && o.tpData && !o.tdData && tdLim(o)) {
      const d = daysUntil(tdLim(o));
      if (d <= OS_ALERTA.definitivo) out.push({ tipo: 'of', titulo: `${osTitulo(o)}: termo de recebimento definitivo ${d < 0 ? 'atrasado' : 'até ' + fmtDate(tdLim(o))}`, det: det, dias: d });
    }
  });
  return out;
}
const _urgentItens = urgentList;
urgentList = function (c) { return isServ() ? urgentServ(c) : _urgentItens(c); };

/* ---------------- tabela de serviços (catálogo) ---------------- */
const CAT_COL = 'catalogos', CAT_PARTE = 800;
const Catalogo = {
  cache: {},
  /** Linhas: [item, código, banco, descrição, unidade, preço] */
  async get(ataId) {
    if (this.cache[ataId]) return this.cache[ataId];
    const meta = await Store.getDoc(CAT_COL, ataId);
    let rows = [];
    if (meta) for (let k = 0; k < meta.partes; k++) { const p = await Store.getDoc(CAT_COL, `${ataId}_${k}`); rows = rows.concat(JSON.parse(p?.rows || '[]')); }
    const cat = { rows, grupos: meta?.grupos || {}, meta: meta || null };
    cat.idx = rows.map(r => norm2(`${r[0]} ${r[1]} ${r[2]} ${r[3]}`));
    return (this.cache[ataId] = cat);
  },
  async put(ataId, rows, grupos, info) {
    const partes = Math.ceil(rows.length / CAT_PARTE);
    for (let k = 0; k < partes; k++) await Store.setDoc(CAT_COL, `${ataId}_${k}`, { rows: JSON.stringify(rows.slice(k * CAT_PARTE, (k + 1) * CAT_PARTE)) });
    await Store.setDoc(CAT_COL, ataId, { partes, n: rows.length, grupos, ...info, em: Date.now() });
    delete this.cache[ataId];
  },
  busca(cat, txt, grupo, max = 120) {
    const ws = norm2(txt.trim()).split(/\s+/).filter(Boolean), out = [];
    for (let i = 0; i < cat.rows.length && out.length < max; i++) {
      const r = cat.rows[i];
      if (grupo && r[0].split('.')[0] !== grupo) continue;
      if (ws.every(w => cat.idx[i].includes(w))) out.push(r);
    }
    return out;
  },
};
const BANCOS = 'Próprio|PRÓPRIO|Proprio|SINAPI|ORSE|SICRO\\d*|SEINFRA|CPOS|SBC|SIURB|FDE|EMOP|SUDECAP|AGETOP|IOPES|COTAÇÃO|Cotação|COMPOSIÇÃO|Composição';
/** Lê as linhas do PDF do Anexo II (Item | Código | Banco | Descrição | Und | Valor unit.). */
function parseTabelaServicos(linhas) {
  const rows = [], grupos = {}, ignorados = [];
  let g = 0, last = null;
  const reItem = new RegExp(`^(\\d+(?:\\.\\d+)+)\\s+(.+?)\\s+(${BANCOS})\\s+(.+)\\s+(\\S+)\\s+(\\d{1,3}(?:\\.\\d{3})*,\\d{2})$`);
  const reItem2 = /^(\d+(?:\.\d+)+)\s+(\S+)\s+(\S+)\s+(.+)\s+(\S+)\s+(\d{1,3}(?:\.\d{3})*,\d{2})$/;
  const cab = /^(TRIBUNAL DE JUSTI|SECRETARIA DE|SUBSECRETARIA|ANEXO|PLANILHA|Data base|Item\s+C[óo]digo|P[áa]gina\s+\d|\d+\s*\/\s*\d+$)/i;
  for (let l of linhas) {
    l = String(l).replace(/\s+/g, ' ').trim(); if (!l || cab.test(l)) continue;
    const m = l.match(reItem) || l.match(reItem2);
    if (m && m[1].split('.')[0] === String(g)) {
      last = [m[1], m[2].trim(), m[3], m[4].trim(), m[5], parseNum(m[6])]; rows.push(last); continue;
    }
    let h = l.match(/^(\d+) (\D.+)$/);
    if (h && +h[1] === g + 1 && !/,\d{2}$/.test(l)) { g++; grupos[g] = h[2]; last = null; continue; }
    h = l.match(/^(\d+(?:\.\d+)+) (\D.+)$/);
    if (h && h[1].split('.')[0] === String(g) && !/\d,\d{2}$/.test(l)) { grupos[h[1]] = h[2]; last = null; continue; }
    if (last) last[3] += ' ' + l;
    else if (g) { const k = Object.keys(grupos).pop(); if (k) grupos[k] += ' ' + l; }
    else ignorados.push(l);
  }
  return { rows, grupos, ignorados };
}
/** Colado do Excel: Item | Código | Banco | Descrição | Unidade | Valor unitário */
function parseTabelaColada(txt) {
  const rows = [];
  txt.split(/\r?\n/).forEach(l => {
    const c = l.split('\t').map(x => x.trim()); if (c.length < 6) return;
    const p = parseNum(c[5]); if (!c[3] || isNaN(p) || p <= 0) return;
    rows.push([c[0], c[1], c[2], c[3], c[4], r2(p)]);
  });
  return rows;
}

/* ---------------- telas ---------------- */
const _renderPainelItens = renderPainel, _renderItensItens = renderItens, _renderEmpenhosItens = renderEmpenhos, _renderOrdensItens = renderOrdens, _renderConfigItens = renderConfig;
renderPainel = c => isServ() ? renderPainelServ(c) : _renderPainelItens(c);
renderItens = c => isServ() ? renderCatalogo(c) : _renderItensItens(c);
renderEmpenhos = c => isServ() ? renderOS(c) : _renderEmpenhosItens(c);
renderOrdens = c => isServ() ? renderOS(c) : _renderOrdensItens(c);
renderConfig = c => { _renderConfigItens(c); configServ(); };
/** Títulos/rótulos do menu quando a ata é de serviços. */
const ROTULO_SERV = { painel: 'Painel da ata', itens: 'Tabela de serviços', empenhos: 'Ordens de serviço', ordens: 'Ordens de serviço' };

function osStatusChip(o) {
  if (o.arquivada) return `<span class="chip">${ic('archive', 12)} Arquivada</span>`;
  if (o.status === 'cancelada') return '<span class="chip">Cancelada</span>';
  if (o.status === 'concluida') return `<span class="chip good">${ic('check', 12)} Concluída</span>`;
  if (o.conclusao && daysUntil(o.conclusao) < 0) return `<span class="chip bad">${ic('alert', 12)} Prazo vencido</span>`;
  return `<span class="chip info">${OS_STATUS[o.status]}</span>`;
}
const termoTxt = (lim, data) => data ? `<span class="chip good" style="padding:1px 8px">${ic('check', 11)} ${fmtDate(data)}</span>` : lim ? `<span class="muted">até ${fmtDate(lim)}</span>` : '<span class="muted">—</span>';
function osTabela(lista, acoes) {
  return `<div class="table-wrap"><table class="tbl os-tbl"><thead><tr><th>OS</th><th>Serviço</th><th>NE</th><th class="num">Valor</th><th class="num">Pago</th><th class="num">A pagar</th><th>Início</th><th>Conclusão</th><th>Termo provisório</th><th>Termo definitivo</th><th>Situação</th>${acoes ? '<th></th>' : ''}</tr></thead><tbody>
    ${lista.map(o => {
      const v = osValor(o), pg = osPago(o), dc = o.conclusao && o.status !== 'concluida' && osConta(o) && !o.arquivada ? daysUntil(o.conclusao) : null;
      return `<tr class="${o.arquivada || !osConta(o) ? 'arq' : ''}" style="cursor:pointer" onclick="if(!event.target.closest('button'))osForm('${o.id}')"><td><b>${esc(o.numero)}</b>${o.data ? `<small>${fmtDate(o.data)}</small>` : ''}</td>
        <td style="min-width:220px">${esc(o.descricao || '—')}${o.local ? `<small>${esc(o.local)}</small>` : ''}${o.processo ? `<small>SEI ${esc(o.processo)}</small>` : ''}</td>
        <td>${osNEs(o).map(n => `<span class="chip" style="margin:1px 3px 1px 0;padding:1px 8px">NE ${esc(n)}</span>`).join('') || '<span class="muted">—</span>'}</td>
        <td class="num"><b>${fm(v)}</b>${o.itens.length ? `<small>${o.itens.length} serviço(s)</small>` : ''}${o.itens.length && o.empenhos.length && Math.abs(osEmpenhado(o) - v) > 0.01 ? `<small style="color:var(--warn-ink)">empenhado ${fm(osEmpenhado(o))}</small>` : ''}</td>
        <td class="num">${fm(pg)}${o.faturas.length ? `<small>${o.faturas.length} fatura(s)</small>` : ''}</td><td class="num"><b>${fm(r2(v - pg))}</b></td>
        <td>${fmtDate(o.inicio) || '—'}</td>
        <td>${o.conclusao ? fmtDate(o.conclusao) : '—'}${dc != null ? `<small style="${dc < 0 ? 'color:var(--bad-ink);font-weight:600' : ''}">${dc < 0 ? daysLabel(dc) : 'faltam ' + daysLabel(dc)}</small>` : ''}</td>
        <td>${termoTxt(tpLim(o), o.tpData)}</td><td>${termoTxt(tdLim(o), o.tdData)}</td><td>${osStatusChip(o)}</td>
        ${acoes ? `<td class="actions"><button class="icon-btn plain" title="Editar" onclick="osForm('${o.id}')">${ic('edit', 16)}</button><button class="icon-btn plain sei-btn" title="Exportar para o SEI" onclick="exportarSEIServ('${o.id}')">SEI</button><button class="icon-btn plain ${o.arquivada ? 'on' : ''}" title="${o.arquivada ? 'Desarquivar (prazos voltam a contar)' : 'Arquivar (prazos param de contar; valores seguem no saldo)'}" onclick="arquivarOS('${o.id}',${!o.arquivada})">${ic('archive', 16)}</button><button class="icon-btn plain del adm-only" title="Excluir" onclick="deleteOS('${o.id}')">${ic('trash', 16)}</button></td>` : ''}</tr>`;
    }).join('')}</tbody><tfoot><tr><td colspan="3">${lista.length} OS</td><td class="num">${fm(sum(lista.filter(osConta), osValor))}</td><td class="num">${fm(sum(lista.filter(osConta), osPago))}</td><td class="num">${fm(sum(lista.filter(osConta), o => osValor(o) - osPago(o)))}</td><td colspan="${acoes ? 6 : 5}"></td></tr></tfoot></table></div>`;
}

function renderPainelServ(c) {
  const T = c.T, a = state.ata;
  const kpi = (lbl, val, foot, color, pct) => `<div class="card kpi"><div class="lbl">${color ? `<span class="sw" style="background:${color}"></span>` : ''}${lbl}</div><div class="val">${val}</div><div class="foot">${foot}</div>${pct != null ? `<div class="mini"><i style="width:${Math.min(100, pct * 100)}%;background:${color || 'var(--primary)'}"></i></div>` : ''}</div>`;
  const lista = [...state.servicos].sort((x, y) => y.numero.localeCompare(x.numero, 'pt-BR', { numeric: true }));
  const vc = T.vc || 1;
  $('#view').innerHTML = `
    ${!a.valorGlobal ? `<div class="alert warn" style="margin-bottom:14px">${ic('info', 18)}<div><b>Informe o valor global da ata/contrato</b>Em <a href="#config">Dados da ata</a>, para calcular o saldo para contratação.</div></div>` : ''}
    <div class="grid kpis">
      ${kpi('Valor global (contrato)', fm(T.vc), `${a.contrato ? 'Contrato ' + esc(a.contrato) : 'ARP de serviços por composição'}`)}
      ${kpi('Autorizado em OS', fm(T.ve), `${fp(T.ve / vc)} do valor · ${c.os.length} OS`, 'var(--c-emp)', T.ve / vc)}
      ${kpi('Pagamentos efetuados', fm(T.vx), `${fp(T.vx / (T.ve || 1))} do autorizado`, 'var(--c-exe)', T.vx / (T.ve || 1))}
      ${kpi('Saldo a pagar', fm(T.va), 'autorizado − pago')}
      ${kpi('Saldo para contratação', fm(T.vl), `${fp(T.vl / vc)} disponível para novas OS`, 'var(--good)', T.vl / vc)}
    </div>
    <div class="grid dash">
      <div class="card s8"><div class="card-head"><div><h3>Ordens de serviço</h3><p>Mesma visão da planilha de controle — clique numa linha para abrir</p></div><button class="btn sm primary" onclick="osForm()">${ic('plus', 14)} Nova OS</button></div>
        ${lista.length ? osTabela(lista.filter(o => !o.arquivada).slice(0, 12), false) : `<div class="empty"><b>Nenhuma OS</b>Cadastre a primeira ordem de serviço.</div>`}</div>
      <div class="card s4"><div class="card-head"><div><h3>Alertas</h3><p>Prazos de conclusão e termos de recebimento</p></div></div><div class="alerts">${alertsHtml(c)}</div>
        <div class="section-title">Contrato</div>
        <div style="font-size:13px;line-height:1.7">${a.contrato ? `<b>Contrato ${esc(a.contrato)}</b>${a.contratoFim ? ` · vence ${fmtDate(a.contratoFim)}` : ''}<br>` : ''}${a.desconto ? `Desconto sobre a tabela: <b>${fp(a.desconto / 100)}</b><br>` : ''}${a.catalogo ? `Tabela de serviços: <b>${a.catalogo.n} serviços</b>${a.catalogo.fonte ? ` · ${esc(a.catalogo.fonte)}` : ''}<br>` : `<a href="#itens">Importar a tabela de serviços</a><br>`}${esc(a.infoContrato).replace(/\n/g, '<br>')}</div></div>
    </div>`;
}

let catUI = { q: '', g: '' };
async function renderCatalogo() {
  const a = state.ata, ataId = state.ataId;
  const acts = `<button class="btn primary" onclick="importarCatalogo()">${ic('pdf', 16)} Importar do PDF (Anexo II)</button><button class="btn" onclick="colarCatalogo()">${ic('clip', 16)} Colar do Excel</button>`;
  $('#view').innerHTML = `<div class="toolbar"><div class="grow muted">${a.catalogo ? `<b style="color:var(--ink)">${a.catalogo.n} serviços</b>${a.catalogo.fonte ? ` · ${esc(a.catalogo.fonte)}` : ''}${a.catalogo.dataBase ? ` · data base ${esc(a.catalogo.dataBase)}` : ''}${a.desconto ? ` · desconto de ${fp(a.desconto / 100)} aplicado nos valores` : ''}` : 'Tabela de serviços da ata (Anexo II).'}</div>${acts}</div><div id="catBox"><div class="card empty"><div class="spinner" style="margin:0 auto 10px"></div>Carregando a tabela…</div></div>`;
  if (!a.catalogo) { $('#catBox').innerHTML = `<div class="card empty" style="padding:48px"><b>Nenhuma tabela de serviços</b>Importe o PDF do Anexo II (Planilha de serviços) ou cole as colunas do Excel: Item | Código | Banco | Descrição | Unidade | Valor unitário.<div style="margin-top:16px;display:flex;gap:10px;justify-content:center">${acts}</div></div>`; return; }
  let cat;
  try { cat = await Catalogo.get(ataId); } catch (e) { console.error(e); $('#catBox').innerHTML = `<div class="card empty"><b>Não foi possível carregar a tabela</b>${esc(catErro(e))}</div>`; return; }
  if (!state || state.ataId !== ataId || route() !== 'itens') return;
  const gs = Object.entries(cat.grupos).filter(([k]) => !k.includes('.'));
  $('#catBox').innerHTML = `<div class="toolbar"><label class="search" style="min-width:340px">${ic('search', 16)}<input id="catQ" placeholder="Buscar por item, código ou descrição…" value="${esc(catUI.q)}"></label>
    <select class="pill" id="catG"><option value="">Todos os grupos</option>${gs.map(([k, v]) => `<option value="${k}" ${catUI.g === k ? 'selected' : ''}>${k}. ${esc(v.slice(0, 60))}</option>`).join('')}</select><span class="muted" id="catN"></span></div>
    <div class="card" style="padding:0"><div id="catT"></div></div>`;
  const draw = () => {
    const res = Catalogo.busca(cat, catUI.q, catUI.g, 300);
    let gAnt = '';
    $('#catT').innerHTML = res.length ? `<div class="table-wrap" style="border:0"><table class="tbl"><thead><tr><th>Item</th><th>Código</th><th>Banco</th><th>Descrição</th><th>Und.</th><th class="num">Valor unit.</th></tr></thead><tbody>${res.map(r => {
      const g = r[0].split('.')[0];
      let h = '';
      if (g !== gAnt) { gAnt = g; h += `<tr class="cat-g"><td colspan="6">${g}. ${esc(cat.grupos[g] || '')}</td></tr>`; }
      return h + `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td style="min-width:320px">${esc(r[3])}</td><td>${esc(r[4])}</td><td class="num"><b>${fm(precoServ(r[5]))}</b>${a.desconto ? `<small>tabela ${fm(r[5])}</small>` : ''}</td></tr>`;
    }).join('')}</tbody></table></div>` : `<div class="empty"><b>Nenhum serviço encontrado</b>Tente outras palavras.</div>`;
    $('#catN').textContent = res.length >= 300 ? 'mostrando os 300 primeiros — refine a busca' : `${res.length} serviço(s)`;
  };
  $('#catQ').oninput = e => { catUI.q = e.target.value; draw(); };
  $('#catG').onchange = e => { catUI.g = e.target.value; draw(); };
  draw();
}
const catErro = e => e && e.code === 'permission-denied' ? 'Sem permissão no banco de dados: o administrador precisa publicar as regras atualizadas do Firestore (arquivo firestore.rules, bloco "catalogos").' : (e.message || String(e));

function importarCatalogo() { pickFile('.pdf', f => importarCatalogoPdf(f)); }
async function importarCatalogoPdf(file) {
  if (!Store.canWrite()) { toast('Sem conexão com a nuvem.', 'bad'); return; }
  openModal({ title: 'Lendo a tabela de serviços…', sub: esc(file.name), body: `<div class="pdf-prog"><div class="spinner"></div><span id="pProg">Carregando leitor de PDF…</span></div><p class="muted" style="font-size:12.5px">Tabelas grandes (100+ páginas) levam cerca de 1 minuto. O arquivo é lido aqui no navegador.</p>` });
  const prog = t => { const e = $('#pProg'); if (e) e.textContent = t; };
  let lido;
  try { lido = await lerPdf(file, prog); } catch (e) { closeModal(); toast('Não foi possível ler o PDF: ' + e.message, 'bad'); return; }
  closeModal();
  const res = parseTabelaServicos(lido.linhas);
  const dataBase = (lido.texto.match(/Data base:\s*([^\n]+?)(?:\s{2,}|\n|$)/i) || [])[1] || '';
  confirmarCatalogo(res.rows, res.grupos, { fonte: file.name, dataBase: dataBase.trim() }, res.ignorados);
}
function colarCatalogo() {
  openModal({
    wide: true, title: 'Colar tabela de serviços do Excel', sub: 'Copie as colunas na ordem: Item | Código | Banco | Descrição | Unidade | Valor unitário',
    body: `<textarea id="cpTxt" style="width:100%;min-height:220px;border:1px solid var(--line-2);border-radius:12px;padding:10px 12px;font:12px ui-monospace,Consolas,monospace" placeholder="1.1	ARP.2026.0001	Próprio	REGISTRO DE ART/RRT…	UND	108,39"></textarea>`,
    foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="cpOk">Continuar</button>`,
    onMount: m => { $('#cpOk', m).onclick = () => { const rows = parseTabelaColada($('#cpTxt', m).value); if (!rows.length) { toast('Nenhuma linha reconhecida (precisa de 6 colunas separadas por tabulação).', 'bad'); return; } closeModal(); confirmarCatalogo(rows, {}, { fonte: 'colado do Excel' }, []); }; },
  });
}
function confirmarCatalogo(rows, grupos, info, ignorados) {
  if (!rows.length) { toast('Nenhum serviço reconhecido no arquivo.', 'bad'); return; }
  const ng = Object.keys(grupos).filter(k => !k.includes('.')).length;
  openModal({
    wide: true, title: `Tabela de serviços — ${rows.length} serviços`, sub: `${ng ? ng + ' grupos · ' : ''}${esc(info.fonte || '')}${info.dataBase ? ' · data base ' + esc(info.dataBase) : ''}`,
    body: `${state.ata.catalogo ? `<div class="alert warn" style="margin-bottom:12px">${ic('info', 18)}<div><b>Substitui a tabela atual (${state.ata.catalogo.n} serviços)</b>As OS já emitidas não mudam: cada uma guarda os serviços e valores da época.</div></div>` : ''}
      ${ignorados.length ? `<div class="alert info" style="margin-bottom:12px">${ic('info', 18)}<div><b>${ignorados.length} linha(s) não reconhecida(s)</b>${ignorados.slice(0, 4).map(esc).join('<br>')}</div></div>` : ''}
      <div class="table-wrap" style="max-height:46vh"><table class="tbl"><thead><tr><th>Item</th><th>Código</th><th>Banco</th><th>Descrição</th><th>Und.</th><th class="num">Valor</th></tr></thead><tbody>
      ${rows.slice(0, 40).map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td><td class="num">${fm(r[5])}</td></tr>`).join('')}
      ${rows.length > 40 ? `<tr><td colspan="6" class="muted">… e mais ${rows.length - 40} serviços (último: ${esc(rows[rows.length - 1][0])} — ${esc(rows[rows.length - 1][3].slice(0, 60))})</td></tr>` : ''}</tbody></table></div>`,
    foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="ctOk">${ic('save', 16)} Salvar tabela</button>`,
    onMount: m => {
      $('#ctOk', m).onclick = async () => {
        const b = $('#ctOk', m); b.disabled = true; b.textContent = 'Gravando…';
        try { await Catalogo.put(state.ataId, rows, grupos, info); }
        catch (e) { console.error(e); b.disabled = false; b.textContent = 'Salvar tabela'; toast('Não foi possível gravar a tabela: ' + catErro(e), 'bad'); return; }
        closeModal();
        commit(`Tabela de serviços importada: ${rows.length} serviços (${info.fonte || ''})`, s => { s.ata.catalogo = { n: rows.length, fonte: info.fonte || '', dataBase: info.dataBase || '', em: todayISO() }; });
        toast(`Tabela com ${rows.length} serviços salva.`, 'good');
      };
    },
  });
}

/* ---------------- Ordens de serviço ---------------- */
let osUI = { q: '', st: '' };
function renderOS(c) {
  $('#view').innerHTML = `<div class="toolbar"><label class="search">${ic('search', 16)}<input id="osQ" placeholder="Buscar OS, NE, serviço, processo…" value="${esc(osUI.q)}"></label>
    <select class="pill" id="osSt"><option value="">Todas as situações</option>${Object.entries(OS_STATUS).map(([k, v]) => `<option value="${k}" ${osUI.st === k ? 'selected' : ''}>${v}</option>`).join('')}<option value="vencida" ${osUI.st === 'vencida' ? 'selected' : ''}>Prazo vencido</option></select>
    <div class="grow"></div><span class="muted">Saldo para contratação: <b style="color:var(--ink)">${fm(c.T.vl)}</b></span>
    <button class="btn" onclick="exportCsvServ()">${ic('download', 16)} Planilha (CSV)</button><button class="btn primary" onclick="osForm()">${ic('plus', 16)} Nova ordem de serviço</button></div>
    <div class="card" style="padding:0" id="osT"></div>`;
  const draw = () => {
    const s = norm2(osUI.q.trim());
    const lista = state.servicos.filter(o => (!osUI.st || (osUI.st === 'vencida' ? o.status !== 'concluida' && osConta(o) && o.conclusao && daysUntil(o.conclusao) < 0 : o.status === osUI.st))
      && (!s || norm2([o.numero, o.descricao, o.local, o.processo, o.obs, ...osNEs(o)].join(' ')).includes(s)))
      .sort((x, y) => y.numero.localeCompare(x.numero, 'pt-BR', { numeric: true }));
    $('#osT').innerHTML = lista.length ? osTabela(lista, true) : `<div class="empty"><b>${state.servicos.length ? 'Nenhuma OS encontrada' : 'Nenhuma ordem de serviço'}</b>${state.servicos.length ? 'Ajuste os filtros.' : 'Clique em “Nova ordem de serviço”.'}</div>`;
  };
  $('#osQ').oninput = e => { osUI.q = e.target.value; draw(); };
  $('#osSt').onchange = e => { osUI.st = e.target.value; draw(); };
  draw();
}
function proximaOS() {
  const ano = new Date().getFullYear();
  const ns = state.servicos.map(o => /^(\d+)\/(\d{4})$/.exec(o.numero)).filter(m => m && +m[2] === ano).map(m => +m[1]);
  return `${String((ns.length ? Math.max(...ns) : 0) + 1).padStart(2, '0')}/${ano}`;
}

function osForm(id) {
  if (!id && bloqueioVencida('ordem de serviço')) return;
  const o0 = id ? state.servicos.find(x => x.id === id) : null;
  const o = JSON.parse(JSON.stringify(o0 || normOS({ numero: proximaOS(), data: todayISO() })));
  const a = state.ata;
  const f = (k, lbl, type = 'text', cls = '', extra = '') => `<label class="field ${cls}"><span>${lbl}</span><input data-k="${k}" type="${type}" value="${esc(o[k] ?? '')}" ${extra}></label>`;
  const inS = 'style="width:100%;border:1px solid var(--line-2);border-radius:9px;padding:6px 8px;font:inherit;font-size:13px"';
  openModal({
    wide: true, title: o0 ? `Editar ${osTitulo(o0)}` : 'Nova ordem de serviço',
    sub: 'A OS é um item único: a composição dos serviços da tabela forma o valor. A(s) nota(s) de empenho servem como ordem de fornecimento.',
    body: `<div class="form-grid">
        ${f('numero', 'Número da OS *', 'text', '', 'placeholder="ex.: 09/2026"')}
        <label class="field"><span>Situação</span><select data-k="status">${Object.entries(OS_STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        ${f('processo', 'Processo SEI', 'text', 'span2')}
        ${f('descricao', 'Descrição do serviço *', 'text', 'span4', 'placeholder="ex.: Serviços de adequação na Casa 10 do Complexo Sociocultural"')}
        ${f('local', 'Local', 'text', 'span2')}
        ${f('data', 'Data de expedição', 'date')}${f('inicio', 'Data de início', 'date')}
        ${f('conclusao', 'Prazo para conclusão', 'date')}
        <label class="field"><span>ou prazo em dias (a partir do início)</span><input id="osDias" type="number" min="0" placeholder="ex.: 60"></label>
        ${f('alertaDias', 'Alertar conclusão quantos dias antes', 'number', '', `min="0" placeholder="${OS_ALERTA.conclusao} (padrão)"`)}
      </div>
      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center">Notas de empenho<button type="button" class="btn sm" data-add="empenhos">${ic('plus', 13)} NE</button></div>
      <div id="osNE"></div>
      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">Composição do serviço (subitens da tabela)<span style="display:flex;gap:6px;text-transform:none;letter-spacing:0"><button type="button" class="btn sm ghost" id="osManual">${ic('plus', 13)} Linha avulsa</button></span></div>
      <div class="os-busca"><label class="search" style="width:100%">${ic('search', 16)}<input id="osBusca" placeholder="${a.catalogo ? `Buscar na tabela (${a.catalogo.n} serviços) por item, código ou descrição — Enter adiciona o primeiro` : 'Importe a tabela de serviços em “Tabela de serviços” para buscar aqui'}" autocomplete="off" ${a.catalogo ? '' : 'disabled'}></label><div id="osRes" class="os-res hidden"></div></div>
      <div id="osComp"></div>
      <div class="section-title">Recebimento e pagamento</div>
      <div class="form-grid">
        <label class="field"><span>Termo provisório — limite</span><input data-k="tpLimite" type="date" value="${esc(o.tpLimite)}"><small class="muted" id="tpAuto"></small></label>
        ${f('tpData', 'Termo provisório — emitido em', 'date')}
        <label class="field"><span>Termo definitivo — limite</span><input data-k="tdLimite" type="date" value="${esc(o.tdLimite)}"><small class="muted" id="tdAuto"></small></label>
        ${f('tdData', 'Termo definitivo — emitido em', 'date')}
      </div>
      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center">Faturas pagas<button type="button" class="btn sm" data-add="faturas">${ic('plus', 13)} Fatura</button></div>
      <div id="osFat"></div>
      <div class="form-grid" style="margin-top:12px">${f('obs', 'Observações', 'text', 'span4')}</div>
      <div class="form-summary"><ul class="err-list" id="osErr"></ul><div class="total-box">Valor da OS<b id="osTot">R$ 0,00</b><small id="osTotSub"></small></div></div>`,
    foot: `<span class="grow muted" style="font-size:12.5px">Saldo para contratação antes desta OS: <b>${fm(r2(calc().T.vl + (o0 && osConta(o0) ? osValor(o0) : 0)))}</b></span><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="osSave">${ic('save', 16)} Salvar OS</button>`,
    onMount: async m => {
      let cat = null;
      const rowsHtml = (k, cols) => o[k].length ? `<div class="table-wrap"><table class="tbl os-mini"><tbody>${o[k].map((r, i) => `<tr>${cols.map(([c, ph, t, w]) => `<td style="${w ? 'width:' + w : ''}"><input class="os-in" data-arr="${k}" data-i="${i}" data-c="${c}" ${t === 'date' ? 'type="date"' : ''} ${t === 'num' ? 'inputmode="decimal" style="text-align:right;width:100%;border:1px solid var(--line-2);border-radius:9px;padding:6px 8px"' : inS} value="${esc(t === 'num' ? fmtIn(r[c]) : r[c])}" placeholder="${ph}"></td>`).join('')}<td class="actions" style="width:40px"><button type="button" class="icon-btn plain del" data-rm="${k}:${i}" title="Remover">${ic('x', 14)}</button></td></tr>`).join('')}</tbody></table></div>` : '';
      const drawNE = () => { $('#osNE', m).innerHTML = rowsHtml('empenhos', [['numero', 'Número da NE (ex.: 678/2026)', '', '40%'], ['data', '', 'date', '20%'], ['valor', 'Valor empenhado', 'num', '']]) || '<div class="muted" style="font-size:12.5px">Nenhuma NE vinculada.</div>'; };
      const drawFat = () => { $('#osFat', m).innerHTML = rowsHtml('faturas', [['numero', 'Fatura / medição (ex.: Fatura 1)', '', '40%'], ['data', '', 'date', '20%'], ['valor', 'Valor pago', 'num', '']]) || '<div class="muted" style="font-size:12.5px">Nenhum pagamento registrado.</div>'; };
      const drawComp = () => {
        $('#osComp', m).innerHTML = o.itens.length ? `<div class="table-wrap"><table class="tbl os-comp"><thead><tr><th>Sub</th><th>Item / código</th><th>Descrição</th><th>Und.</th><th class="num">Valor unit.</th><th class="num">Quant.</th><th class="num">Total</th><th>Anotação</th><th></th></tr></thead><tbody>
          ${o.itens.map((l, i) => `<tr><td class="muted">1.${i + 1}</td><td><b>${esc(l.i || '—')}</b><small>${esc(l.c)}${l.b ? ' · ' + esc(l.b) : ''}</small></td>
            <td style="min-width:260px">${l.i ? `<small style="font-size:12px;color:var(--ink)">${esc(l.d)}</small>` : `<input class="os-in" data-arr="itens" data-i="${i}" data-c="d" value="${esc(l.d)}" placeholder="Descrição" ${inS}>`}</td>
            <td>${l.i ? esc(l.u) : `<input class="os-in" data-arr="itens" data-i="${i}" data-c="u" value="${esc(l.u)}" ${inS}>`}</td>
            <td class="num">${l.i ? fm(precoServ(l.p)) : `<input class="os-in" data-arr="itens" data-i="${i}" data-c="p" value="${esc(fmtIn(l.p))}" inputmode="decimal" ${inS}>`}</td>
            <td class="num" style="width:110px"><input class="os-in" data-arr="itens" data-i="${i}" data-c="qtd" value="${esc(fmtIn(l.qtd))}" inputmode="decimal" placeholder="0,00" style="text-align:right;width:100%;border:1px solid var(--line-2);border-radius:9px;padding:6px 8px"></td>
            <td class="num l-tot"><b>${fm(linhaTotal(l))}</b></td>
            <td><input class="os-in" data-arr="itens" data-i="${i}" data-c="obs" value="${esc(l.obs)}" placeholder="ex.: sala 2" ${inS}></td>
            <td class="actions"><button type="button" class="icon-btn plain del" data-rm="itens:${i}" title="Remover">${ic('x', 14)}</button></td></tr>`).join('')}</tbody></table></div>`
          : '<div class="muted" style="font-size:12.5px;padding:4px 0">Busque os serviços na tabela e informe as quantidades. Sem composição, o valor da OS é o valor empenhado.</div>';
      };
      const upd = () => {
        const errs = [];
        if (!o.numero.trim()) errs.push('Informe o número da OS.');
        else if (state.servicos.some(x => x.id !== o.id && norm(x.numero) === norm(o.numero))) errs.push(`Já existe a OS ${o.numero}.`);
        if (!o.descricao.trim()) errs.push('Descreva o serviço.');
        if (o.inicio && o.conclusao && o.conclusao < o.inicio) errs.push('A conclusão não pode ser antes do início.');
        if (o.itens.some(l => isNaN(l.qtd) || l.qtd < 0)) errs.push('Há quantidade inválida na composição.');
        const v = osValor(o), ve = osEmpenhado(o);
        $('#osTot', m).textContent = fm(v);
        const avisos = [];
        if (o.itens.length && o.empenhos.length && Math.abs(ve - v) > 0.01) avisos.push(`empenhado ${fm(ve)} (diferença ${fm(r2(v - ve))})`);
        const livre = r2(calc().T.vl + (o0 && osConta(o0) ? osValor(o0) : 0) - (osConta(o) ? v : 0));
        if (a.valorGlobal && livre < -0.005) errs.push(`Ultrapassa o saldo para contratação em ${fm(-livre)}.`);
        $('#osTotSub', m).textContent = avisos.join(' · ');
        $('#tpAuto', m).textContent = o.conclusao && !o.tpLimite ? `automático: ${fmtDate(addDias(o.conclusao, TERMO_DIAS.provisorio))} (conclusão + ${TERMO_DIAS.provisorio} dias)` : '';
        $('#tdAuto', m).textContent = o.conclusao && !o.tdLimite ? `automático: ${fmtDate(addDias(o.conclusao, TERMO_DIAS.definitivo))} (conclusão + ${TERMO_DIAS.definitivo} dias)` : '';
        $('#osErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        return errs;
      };
      const addServ = r => { o.itens.push({ id: uid(), i: r[0], c: r[1], b: r[2], d: r[3], u: r[4], p: r[5], qtd: 0, obs: '' }); drawComp(); upd(); const ins = $$('#osComp .os-in[data-c="qtd"]', m); const last = ins[ins.length - 1]; last && last.focus(); };
      m.addEventListener('input', ev => {
        const t = ev.target;
        if (t.dataset.k) { o[t.dataset.k] = t.value; if (t.dataset.k === 'inicio' || t.dataset.k === 'conclusao') { if (t.dataset.k === 'conclusao') $('#osDias', m).value = ''; } }
        if (t.id === 'osDias' && o.inicio && t.value !== '') { o.conclusao = addDias(o.inicio, +t.value); $('[data-k="conclusao"]', m).value = o.conclusao; }
        if (t.dataset.arr) {
          const r = o[t.dataset.arr][+t.dataset.i], c = t.dataset.c;
          r[c] = ['valor', 'qtd', 'p'].includes(c) ? r2(parseNum(t.value)) : t.value;
          if (t.dataset.arr === 'itens') { const tr = t.closest('tr'); $('.l-tot', tr).innerHTML = `<b>${fm(linhaTotal(r))}</b>`; }
        }
        upd();
      });
      m.addEventListener('change', ev => { if (ev.target.dataset.k === 'status') o.status = ev.target.value; upd(); });
      m.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.add) { o[b.dataset.add].push(b.dataset.add === 'empenhos' ? { id: uid(), numero: '', data: o.data || todayISO(), valor: o.empenhos.length ? 0 : osComposicao(o) } : { id: uid(), numero: `Fatura ${o.faturas.length + 1}`, data: todayISO(), valor: 0 }); b.dataset.add === 'empenhos' ? drawNE() : drawFat(); upd(); }
        if (b.dataset.rm) { const [k, i] = b.dataset.rm.split(':'); o[k].splice(+i, 1); k === 'empenhos' ? drawNE() : k === 'faturas' ? drawFat() : drawComp(); upd(); }
        if (b.dataset.cat != null && cat) { addServ(cat.rows[+b.dataset.cat]); $('#osBusca', m).value = ''; $('#osRes', m).classList.add('hidden'); }
      });
      $('#osManual', m).onclick = () => { o.itens.push({ id: uid(), i: '', c: '', b: '', d: '', u: 'un', p: 0, qtd: 1, obs: '' }); drawComp(); upd(); };
      // busca na tabela
      const busca = $('#osBusca', m), res = $('#osRes', m);
      let achados = [];
      const mostra = () => {
        const t = busca.value.trim(); if (!cat || t.length < 2) { res.classList.add('hidden'); return; }
        achados = Catalogo.busca(cat, t, '', 30);
        res.innerHTML = achados.length ? achados.map(r => `<button type="button" class="os-opt" data-cat="${cat.rows.indexOf(r)}"><b>${esc(r[0])}</b> <span class="muted">${esc(r[1])}</span> ${esc(r[3].slice(0, 140))}<em>${esc(r[4])} · ${fm(precoServ(r[5]))}</em></button>`).join('') : '<div class="muted" style="padding:10px">Nada encontrado.</div>';
        res.classList.remove('hidden');
      };
      busca.oninput = mostra;
      busca.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (achados[0]) { addServ(achados[0]); busca.value = ''; res.classList.add('hidden'); } } if (ev.key === 'Escape') { ev.stopPropagation(); res.classList.add('hidden'); } };
      $('#osSave', m).onclick = () => {
        const errs = upd(); if (errs.length) { toast('Corrija os erros antes de salvar.', 'bad'); return; }
        const rec = normOS({ ...o, itens: o.itens.filter(l => l.d || l.i) });
        if (o0) commit(`${osTitulo(rec)} alterada (${fm(osValor(rec))})`, s => { const i = s.servicos.findIndex(x => x.id === rec.id); s.servicos[i] = rec; });
        else commit(`${osTitulo(rec)} emitida: ${rec.descricao.slice(0, 60)} (${fm(osValor(rec))})`, s => s.servicos.push(rec));
        closeModal(); toast(`${osTitulo(rec)} salva.`, 'good', { label: 'Exportar p/ SEI', fn: () => exportarSEIServ(rec.id) });
      };
      m.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.ctrlKey) { ev.preventDefault(); $('#osSave', m).click(); } });
      drawNE(); drawFat(); drawComp(); upd();
      if (a.catalogo) { try { cat = await Catalogo.get(state.ataId); } catch (e) { busca.placeholder = 'Não foi possível carregar a tabela: ' + catErro(e); busca.disabled = true; } }
    },
  });
}
function arquivarOS(id, v = true) {
  const o = state.servicos.find(x => x.id === id); if (!o) return;
  commit(`${osTitulo(o)} ${v ? 'arquivada' : 'desarquivada'}`, s => { s.servicos.find(x => x.id === id).arquivada = v; });
  toast(`${osTitulo(o)} ${v ? 'arquivada — prazos não contam mais' : 'desarquivada'}.`, 'good', { label: 'Desfazer', fn: undo });
}
async function deleteOS(id) {
  if (!soAdmin()) return;
  const o = state.servicos.find(x => x.id === id); if (!o) return;
  if (!await confirmDialog(`Excluir a <b>${esc(osTitulo(o))}</b> (${fm(osValor(o))})? O valor volta para o saldo da ata.`, { title: 'Excluir OS', ok: 'Excluir', danger: true })) return;
  commit(`${osTitulo(o)} excluída`, s => { s.servicos = s.servicos.filter(x => x.id !== id); });
  toast(`${osTitulo(o)} excluída.`, '', { label: 'Desfazer', fn: undo });
}

/* ---------------- Exportar OS para o SEI ---------------- */
function seiHtmlServ(o, cfg) {
  const a = state.ata;
  const B = 'border:1px solid #000000;padding:3px 5px;vertical-align:middle;';
  const td = (t, { cs = 1, b = false, left = false } = {}) => `<td${cs > 1 ? ` colspan="${cs}"` : ''} style="${B}"><p class="${left ? 'Tabela_Texto_Alinhado_Esquerda' : 'Tabela_Texto_Centralizado'}" style="margin:0;text-align:${left ? 'left' : 'center'};">${b ? `<strong>${t}</strong>` : t}</p></td>`;
  const n2 = v => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), rs = v => `R$ ${n2(v)}`;
  const tab = '<table border="1" cellpadding="1" cellspacing="0" style="border-collapse:collapse;width:100%;margin-left:auto;margin-right:auto;"><tbody>';
  const nes = o.empenhos.map(e => esc(e.numero) + (cfg.epNE && o.empenhos.length === 1 ? ` (ep. ${esc(cfg.epNE)})` : '')).join(', ') || '—';
  let h = `<p class="Texto_Centralizado_Maiusculas_Negrito" style="text-align:center;font-weight:bold;text-transform:uppercase;">ORDEM DE SERVIÇO nº ${esc(o.numero)}${cfg.titulo ? ' ' + esc(cfg.titulo) : ''}</p>`;
  if (cfg.intro) cfg.intro.split(/\n+/).filter(x => x.trim()).forEach(p => { h += `<p class="Texto_Justificado" style="text-align:justify;">${esc(p.trim())}</p>`; });
  h += `${tab}<tr>${td('Número do Contrato:', { b: true, left: true })}${td(esc(a.contrato || '—'))}${td('Procedimento Administrativo:', { b: true })}${td(esc(o.processo || a.processo || '—'))}</tr>
    <tr>${td('Nota de Empenho:', { b: true, left: true })}${td(nes)}${td('Contratada:', { b: true })}${td(esc(a.fornecedor || '—'))}</tr>
    <tr>${td('Serviço:', { b: true, left: true })}${td(esc(o.descricao), { cs: 3, left: true })}</tr>
    ${o.local ? `<tr>${td('Local:', { b: true, left: true })}${td(esc(o.local), { cs: 3, left: true })}</tr>` : ''}</tbody></table><p>&nbsp;</p>`;
  if (o.itens.length) {
    h += `${tab}<tr>${td('SERVIÇOS SOLICITADOS', { cs: 8, b: true })}</tr><tr>${['Item', 'Código', 'Banco', 'Descrição', 'Und.', 'Quant.', 'Valor unit. (R$)', 'Total (R$)'].map(x => td(x, { b: true })).join('')}</tr>
      <tr>${td('1', { b: true })}${td(esc(o.descricao), { cs: 6, b: true, left: true })}${td(rs(osComposicao(o)), { b: true })}</tr>
      ${o.itens.map((l, i) => `<tr>${td(`1.${i + 1}`)}${td(esc(l.c || '-'))}${td(esc(l.b || '-'))}${td(esc(l.d) + (l.obs ? ` — ${esc(l.obs)}` : ''), { left: true })}${td(esc(l.u))}${td(n2(l.qtd))}${td(n2(precoServ(l.p)))}${td(n2(linhaTotal(l)))}</tr>`).join('')}
      <tr>${td('VALOR TOTAL DA ORDEM DE SERVIÇO', { cs: 7, b: true })}${td(rs(osComposicao(o)), { b: true })}</tr></tbody></table>`;
  } else h += `<p class="Texto_Justificado" style="text-align:justify;"><strong>Valor da Ordem de Serviço:</strong> ${rs(osValor(o))}</p>`;
  if (cfg.prazo) cfg.prazo.split(/\n+/).filter(x => x.trim()).forEach(p => { h += `<p class="Texto_Justificado" style="text-align:justify;">${esc(p.trim())}</p>`; });
  return h;
}
function exportarSEIServ(id) {
  const o = state.servicos.find(x => x.id === id); if (!o) return;
  const sei = o.sei || {};
  const prazoPadrao = [o.inicio ? `Data de início dos serviços: ${fmtDate(o.inicio)}.` : '', o.conclusao ? `Prazo para conclusão: ${fmtDate(o.conclusao)}${o.inicio ? ` (${Math.round((new Date(o.conclusao) - new Date(o.inicio)) / 864e5)} dias corridos)` : ''}.` : ''].filter(Boolean).join('\n');
  const cfg = { titulo: sei.titulo || '', intro: sei.intro || '', epNE: sei.epNE || '', prazo: sei.prazo ?? prazoPadrao };
  openModal({
    wide: true, dismissable: true, title: `Exportar ${esc(osTitulo(o))} para o SEI`, sub: 'Confira, copie e cole no documento do SEI.',
    body: `<div class="form-grid">
        <label class="field span2"><span>Complemento do título</span><input id="sTit" value="${esc(cfg.titulo)}" placeholder="ex.: RETIFICADA (opcional)"></label>
        <label class="field span2"><span>ep. da NE no SEI (opcional)</span><input id="sEpN" value="${esc(cfg.epNE)}"></label>
        <label class="field span4"><span>Texto antes da tabela (opcional)</span><textarea id="sIntro" rows="2">${esc(cfg.intro)}</textarea></label>
        <label class="field span4"><span>Prazos / texto final</span><textarea id="sPrazo" rows="2">${esc(cfg.prazo)}</textarea></label></div>
      <div class="section-title">Pré-visualização</div><div class="sei-prev" id="sPrev"></div>
      <details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Código-fonte (HTML)</summary><textarea id="sCode" rows="6" readonly style="width:100%;font:12px/1.4 ui-monospace,Consolas,monospace;margin-top:8px"></textarea></details>`,
    foot: `<span class="grow"></span><button class="btn" id="sSrc">${ic('copy', 15)} Copiar código-fonte</button><button class="btn primary" id="sCopy">${ic('copy', 15)} Copiar para o SEI</button>`,
    onMount: m => {
      const ler = () => ({ titulo: $('#sTit', m).value.trim(), intro: $('#sIntro', m).value.trim(), epNE: $('#sEpN', m).value.trim(), prazo: $('#sPrazo', m).value.trim() });
      const draw = () => { const h = seiHtmlServ(o, ler()); $('#sPrev', m).innerHTML = h; $('#sCode', m).value = h; return h; };
      const guardar = () => { const c = ler(); if (JSON.stringify(c) !== JSON.stringify(cfg)) commit(`Dados do SEI da ${osTitulo(o)} atualizados`, s => { const x = s.servicos.find(z => z.id === o.id); if (x) x.sei = c; }); };
      m.addEventListener('input', draw);
      $('#sCopy', m).onclick = async () => { const ok = await copiarHtml(draw()); guardar(); toast(ok ? 'Copiado! Cole no editor do SEI (Ctrl+V).' : 'Não foi possível copiar — use “Copiar código-fonte”.', ok ? 'good' : 'bad'); };
      $('#sSrc', m).onclick = async () => { const h = draw(); try { await navigator.clipboard.writeText(h); } catch (e) { $('#sCode', m).select(); document.execCommand('copy'); } guardar(); toast('Código-fonte copiado.', 'good'); };
      draw();
    },
  });
}

/* ---------------- Planilha (CSV) ---------------- */
function exportCsvServ() {
  const a = state.ata, c = calc().T, L = [];
  const cel = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const num = v => (+v || 0).toFixed(2).replace('.', ',');
  const row = (...x) => L.push(x.map(cel).join(';'));
  row(arpTitulo(a)); row('Contrato', a.contrato, 'Valor global', num(c.vc)); row('Autorizado em OS', num(c.ve), 'Pago', num(c.vx), 'Saldo para contratação', num(c.vl)); row('');
  row('OS', 'NE', 'Valor empenhado', 'Valor do serviço', 'Data de expedição', 'Data de início', 'Descrição', 'Processo SEI', 'Pago', 'A pagar', 'Prazo de conclusão', 'Situação', 'Termo provisório (limite)', 'Termo provisório (evento)', 'Termo definitivo (limite)', 'Termo definitivo (evento)');
  state.servicos.forEach(o => row(o.numero, osNEs(o).join(', '), num(osEmpenhado(o)), num(osValor(o)), fmtDate(o.data), fmtDate(o.inicio), o.descricao, o.processo, num(osPago(o)), num(osValor(o) - osPago(o)), fmtDate(o.conclusao), OS_STATUS[o.status], fmtDate(tpLim(o)), fmtDate(o.tpData), fmtDate(tdLim(o)), fmtDate(o.tdData)));
  row(''); row('COMPOSIÇÕES'); row('OS', 'Sub', 'Item', 'Código', 'Banco', 'Descrição', 'Und.', 'Quant.', 'Valor unit.', 'Total', 'Anotação');
  state.servicos.forEach(o => o.itens.forEach((l, i) => row(o.numero, `1.${i + 1}`, l.i, l.c, l.b, l.d, l.u, num(l.qtd), num(precoServ(l.p)), num(linhaTotal(l)), l.obs)));
  download(new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `Controle ${fileSafe(arpTitulo(a))} - ${todayISO()}.csv`);
  toast('Planilha baixada.', 'good');
}
const _exportXlsxItens = exportXlsx;
exportXlsx = function () { return isServ() ? exportCsvServ() : _exportXlsxItens(); };

/* ---------------- Dados da ata (campos extras) e nova ata ---------------- */
function configServ() {
  const a = state.ata, save = $('#aSave'); if (!save) return;
  const temDados = state.itens.length || state.empenhos.length || state.servicos.length;
  const f = (id, lbl, v, type = 'text', cls = '', extra = '') => `<label class="field ${cls}"><span>${lbl}</span><input id="${id}" type="${type}" value="${esc(v ?? '')}" ${extra}></label>`;
  const box = document.createElement('div');
  box.innerHTML = `<div class="section-title">Tipo de ata</div>
    <div class="form-grid"><label class="field span2"><span>Como a ata funciona</span><select id="aTipo" ${temDados ? 'disabled title="Já há itens, empenhos ou OS cadastrados"' : ''}>
      <option value="itens" ${!isServ() ? 'selected' : ''}>Itens com quantidade (NE → OF)</option><option value="servicos" ${isServ() ? 'selected' : ''}>Serviços por composição (tabela de serviços → OS)</option></select></label></div>
    ${isServ() ? `<div class="form-grid" style="margin-top:12px">
      ${f('aCtr', 'Número do contrato', a.contrato)}${f('aCtrFim', 'Vencimento do contrato', a.contratoFim, 'date')}
      ${f('aVal', 'Valor global da ata/contrato (R$)', fmtIn(a.valorGlobal), 'text', '', 'inputmode="decimal"')}${f('aDesc', 'Desconto sobre a tabela (%)', a.desconto || '', 'text', '', 'inputmode="decimal" placeholder="0"')}
      <label class="field span4"><span>Outras informações do contrato (CNO, ART…)</span><textarea id="aInfo" rows="2">${esc(a.infoContrato)}</textarea></label></div>` : ''}`;
  save.parentNode.insertBefore(box, save);
  save.style.marginTop = '16px';
  const orig = save.onclick;
  save.onclick = () => {
    const tipo = $('#aTipo').value;
    if (tipo !== (a.tipo || 'itens') && !temDados) commit(`Tipo da ata alterado para ${tipo === 'servicos' ? 'serviços por composição' : 'itens com quantidade'}`, s => { s.ata.tipo = tipo; });
    if (isServ() && $('#aVal')) {
      const v = parseNum($('#aVal').value), d = parseNum($('#aDesc').value);
      const novo = { contrato: $('#aCtr').value.trim(), contratoFim: $('#aCtrFim').value, valorGlobal: isNaN(v) ? 0 : r2(v), desconto: isNaN(d) ? 0 : d, infoContrato: $('#aInfo').value.trim() };
      if (Object.keys(novo).some(k => novo[k] !== a[k])) commit('Dados do contrato atualizados', s => Object.assign(s.ata, novo));
    }
    orig && orig();
  };
}
function novaAtaServicosForm() {
  const f = (id, lbl, extra = '', cls = '') => `<label class="field ${cls}"><span>${lbl}</span><input id="${id}" ${extra}></label>`;
  openModal({
    wide: true, title: 'Nova ata de serviços (por composição)', sub: 'Sem itens com quantidade: há uma tabela de serviços com preços unitários e um valor global. Cada OS compõe serviços da tabela.',
    body: `<div class="form-grid">
      <label class="field span4"><span>Setor(es)</span>${setorPicker('nSet', [])}</label>
      ${f('nNome', 'Nome da ata', 'placeholder="ex.: Serviços de engenharia"')}${f('nNum', 'Número da ARP *', `placeholder="ex.: 03/${new Date().getFullYear()}"`)}${f('nProc', 'Processo (SEI)')}${f('nPreg', 'Pregão')}
      ${f('nObj', 'Objeto', 'placeholder="ex.: Serviços comuns de engenharia (manutenção predial)"', 'span4')}
      ${f('nForn', 'Fornecedor / contratada', '', 'span2')}${f('nCnpj', 'CNPJ')}${f('nCtr', 'Número do contrato', 'placeholder="ex.: 12/2026"')}
      ${f('nVal', 'Valor global (R$) *', 'inputmode="decimal" placeholder="ex.: 3.000.000,00"')}${f('nDesc', 'Desconto sobre a tabela (%)', 'inputmode="decimal" placeholder="0"')}
      ${f('nIni', 'Início da vigência', 'type="date"')}${f('nFim', 'Validade da ARP', 'type="date"')}${f('nCtrFim', 'Vencimento do contrato', 'type="date"')}
    </div><ul class="err-list" id="nErr"></ul>`,
    foot: `<span class="grow muted" style="font-size:12.5px">Depois de criar, importe a tabela de serviços (PDF do Anexo II).</span><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="nSave">${ic('check', 16)} Criar ata</button>`,
    onMount: m => {
      $('#nSave', m).onclick = async () => {
        const v = id => $('#' + id, m).value.trim(), errs = [];
        const val = parseNum(v('nVal')), desc = parseNum(v('nDesc'));
        if (!v('nNum')) errs.push('Informe o número da ARP.');
        else if (atasList(true).some(s => norm(s.ata.numero) === norm(v('nNum')))) errs.push(`A ARP ${v('nNum')} já está cadastrada.`);
        if (isNaN(val) || val <= 0) errs.push('Informe o valor global.');
        $('#nErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join('');
        if (errs.length) return;
        const ns = normalizeState({ ata: { ...DEFAULT_ATA, tipo: 'servicos', nome: v('nNome'), setores: lerSetores('nSet', m), numero: v('nNum'), processo: v('nProc'), pregao: v('nPreg'), objeto: v('nObj'), fornecedor: v('nForn'), cnpj: v('nCnpj'), contrato: v('nCtr'), valorGlobal: r2(val), desconto: isNaN(desc) ? 0 : desc, vigenciaInicio: v('nIni'), vigenciaFim: v('nFim'), contratoFim: v('nCtrFim') }, itens: [], empenhos: [], ordens: [], servicos: [], log: [] });
        closeModal();
        await installAta(ns, { logMsg: `${arpTitulo(ns.ata)} (serviços por composição) criada — valor global ${fm(val)}` });
        location.hash = 'itens';
        toast(`${arpTitulo(ns.ata)} criada. Agora importe a tabela de serviços.`, 'good');
      };
    },
  });
}
