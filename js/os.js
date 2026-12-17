'use strict';
/* =====================================================================
   Ordem de fornecimento detalhada
   ---------------------------------------------------------------------
   • Campos do item: cada item da ata define as especificações que a OF
     pede (ex.: persiana → Cor, Altura, Largura, Área; bandô → Cor, Largura). Tipos:
       - Texto livre ........ preenchido à vontade na OF
       - Lista de opções .... escolhe entre as opções definidas no item
       - Número ............. com unidade; pode "multiplicar a quantidade"
                              (Altura × Largura × Qtd = m² do subitem)
       - Cálculo (produto) .. só exibe o produto de campos numéricos
                              (ex.: Área = Altura × Largura)
   • Subitens: na OF, cada item da ata pode ser dividido em subitens
     (1.1, 1.2…) com anotação (ex.: "Janela da sala X") e os campos.
     A quantidade do item é a soma dos subitens.
   • Exportar para o SEI: gera a tabela no formato da Ordem de
     Fornecimento do TJRR, para colar no editor do SEI.
   ===================================================================== */
const CAMPO_TIPOS = { texto: 'Texto livre', lista: 'Lista de opções', numero: 'Número', produto: 'Cálculo (produto)' };

function normCampos(arr) {
  return (Array.isArray(arr) ? arr : []).map(c => ({
    id: c.id || uid(), nome: String(c.nome || '').trim(), tipo: CAMPO_TIPOS[c.tipo] ? c.tipo : 'texto',
    opcoes: (Array.isArray(c.opcoes) ? c.opcoes : String(c.opcoes || '').split(/[;\n]/)).map(x => String(x).trim()).filter(Boolean),
    unidade: String(c.unidade || '').trim(), multiplica: !!c.multiplica, fatores: Array.isArray(c.fatores) ? c.fatores.slice() : [],
  })).filter(c => c.nome);
}
function normSubitens(m) {
  const out = {};
  for (const k in (m || {})) {
    const arr = (Array.isArray(m[k]) ? m[k] : []).map(s => ({ id: s.id || uid(), desc: String(s.desc || '').trim(), v: { ...(s.v || {}) }, qtd: r2(s.qtd) }))
      .filter(s => s.desc || q(s.qtd) || Object.values(s.v).some(x => String(x ?? '').trim() !== ''));
    if (arr.length) out[k] = arr;
  }
  return out;
}
/** Número digitado num campo (vazio → null). */
const campoNum = v => { if (String(v ?? '').trim() === '') return null; const n = parseNum(v); return isNaN(n) ? null : n; };
/** Valor de um campo "produto" (ex.: Área = Altura × Largura); null se faltar algum fator. */
function campoProduto(c, sub, campos) {
  const fs = campos.filter(x => c.fatores.includes(x.id)); if (!fs.length) return null;
  let p = 1; for (const f of fs) { const n = campoNum(sub.v[f.id]); if (n == null) return null; p *= n; }
  return r2(p);
}
/** Total do subitem na unidade do item = (produto dos campos que multiplicam, arredondado) × quantidade. */
function subTotal(sub, campos) {
  let f = 1, usou = false;
  campos.filter(c => c.tipo === 'numero' && c.multiplica).forEach(c => { const n = campoNum(sub.v[c.id]); if (n != null) { f *= n; usou = true; } });
  return r2((usou ? r2(f) : 1) * q(sub.qtd));
}
const n2 = v => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Texto exibido de um campo num subitem (com unidade). */
function campoTexto(c, sub, campos) {
  if (c.tipo === 'produto') { const p = campoProduto(c, sub, campos); return p == null ? '' : `${n2(p)}${c.unidade ? ' ' + c.unidade : ''}`; }
  const v = String(sub.v[c.id] ?? '').trim(); if (!v) return '';
  if (c.tipo === 'numero') { const n = campoNum(v); return n == null ? v : `${n2(n)}${c.unidade ? ' ' + c.unidade : ''}`; }
  return v;
}

/* ---------------- Editor de campos (tela Dados da ata) ---------------- */
const MODELOS_CAMPOS = {
  persianas: () => { const a = uid(), l = uid(); return [
    { id: uid(), nome: 'Cor', tipo: 'lista', opcoes: ['Bege', 'Azul', 'Cinza'] },
    { id: a, nome: 'Altura', tipo: 'numero', unidade: 'm', multiplica: true },
    { id: l, nome: 'Largura', tipo: 'numero', unidade: 'm', multiplica: true },
    { id: uid(), nome: 'Área', tipo: 'produto', unidade: 'm²', fatores: [a, l] }]; },
};
function camposEditorHtml(it) {
  const outros = state.itens.filter(x => (!it || x.id !== it.id) && x.campos && x.campos.length);
  return `<div class="section-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">Campos deste item na ordem de fornecimento
      <span style="display:flex;gap:6px;text-transform:none;letter-spacing:0;flex-wrap:wrap">${outros.length ? `<select id="cpCopy" class="btn sm ghost" style="max-width:220px"><option value="">Copiar campos do item…</option>${outros.map(x => `<option value="${x.id}">${x.id}. ${esc(x.nome)}</option>`).join('')}</select>` : ''}<button type="button" class="btn sm ghost" id="cpModelo" title="Cor (lista), Altura e Largura (m, multiplicam), Área (m²)">Usar modelo: persianas</button><button type="button" class="btn sm" id="cpAdd">${ic('plus', 14)} Campo</button></span></div>
    <p class="muted" style="font-size:12.5px;margin:-4px 0 10px;line-height:1.55">Especificações pedidas em cada subitem deste item na OF (ex.: cor, altura, largura). Listas de opções valem só para este item. Números marcados com <b>multiplica a quantidade</b> formam o total do subitem — ex.: Altura × Largura × Qtd = m². Os campos aparecem como colunas na OF exportada para o SEI.</p>
    <div id="cpEd"></div>`;
}
/** Liga o editor; "campos" é alterado no lugar. */
function wireCamposEditor(root, campos, it) {
  const box = $('#cpEd', root);
  const draw = () => {
    const nums = campos.filter(c => c.tipo === 'numero');
    box.innerHTML = campos.length ? `<div class="table-wrap"><table class="tbl cp-tbl"><thead><tr><th style="width:24%">Campo</th><th style="width:22%">Tipo</th><th>Opções · unidade · cálculo</th><th></th></tr></thead><tbody>${campos.map((c, i) => `<tr data-i="${i}">
      <td><input class="cp-in" data-k="nome" value="${esc(c.nome)}" placeholder="ex.: Cor"></td>
      <td><select class="cp-in" data-k="tipo">${Object.entries(CAMPO_TIPOS).map(([k, v]) => `<option value="${k}" ${c.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td>${c.tipo === 'lista' ? `<input class="cp-in" data-k="opcoes" value="${esc(c.opcoes.join('; '))}" placeholder="Opções separadas por ponto e vírgula — ex.: Bege; Azul; Cinza">`
        : c.tipo === 'numero' ? `<div class="cp-row"><input class="cp-in" data-k="unidade" value="${esc(c.unidade)}" placeholder="unidade (ex.: m)" style="width:120px"><label class="chk"><input type="checkbox" class="cp-in" data-k="multiplica" ${c.multiplica ? 'checked' : ''}> multiplica a quantidade</label></div>`
        : c.tipo === 'produto' ? `<div class="cp-row"><input class="cp-in" data-k="unidade" value="${esc(c.unidade)}" placeholder="unidade (ex.: m²)" style="width:120px"><span class="muted">=</span>${nums.length ? nums.map(n => `<label class="chk"><input type="checkbox" class="cp-fat" value="${n.id}" ${c.fatores.includes(n.id) ? 'checked' : ''}> ${esc(n.nome || '?')}</label>`).join('<span class="muted">×</span>') : '<span class="muted">crie antes os campos numéricos</span>'}</div>`
        : '<span class="muted">preenchido livremente em cada subitem</span>'}</td>
      <td class="actions"><button type="button" class="icon-btn plain" data-up="${i}" title="Subir" ${i ? '' : 'disabled'}>↑</button><button type="button" class="icon-btn plain del" data-rm="${i}" title="Remover">${ic('x', 14)}</button></td></tr>`).join('')}</tbody></table></div>`
      : '<div class="muted" style="font-size:13px;padding:6px 0">Nenhum campo — a OF terá só a anotação e a quantidade de cada subitem.</div>';
  };
  box.addEventListener('input', ev => {
    const t = ev.target, tr = t.closest('tr[data-i]'); if (!tr || !t.classList.contains('cp-in') || t.type === 'checkbox' || t.tagName === 'SELECT') return;
    const c = campos[+tr.dataset.i], k = t.dataset.k;
    if (k === 'opcoes') c.opcoes = t.value.split(';').map(x => x.trim()).filter(Boolean); else c[k] = t.value;
  });
  box.addEventListener('change', ev => {
    const t = ev.target, tr = t.closest('tr[data-i]'); if (!tr) return;
    const c = campos[+tr.dataset.i];
    if (t.classList.contains('cp-fat')) { c.fatores = $$('.cp-fat:checked', tr).map(x => x.value); return; }
    if (t.dataset.k === 'multiplica') { c.multiplica = t.checked; return; }
    if (t.dataset.k === 'tipo') { c.tipo = t.value; draw(); }
    if (t.dataset.k === 'nome') draw(); // atualiza nomes nos fatores
  });
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rm != null) { campos.splice(+b.dataset.rm, 1); draw(); }
    if (b.dataset.up != null) { const i = +b.dataset.up; [campos[i - 1], campos[i]] = [campos[i], campos[i - 1]]; draw(); }
  });
  $('#cpAdd', root).onclick = () => { campos.push({ id: uid(), nome: '', tipo: 'texto', opcoes: [], unidade: '', multiplica: false, fatores: [] }); draw(); $$('.cp-in[data-k="nome"]', box).pop()?.focus(); };
  const cp = $('#cpCopy', root);
  if (cp) cp.onchange = () => { const src = state.itens.find(x => x.id === +cp.value); cp.value = ''; if (!src) return; if (campos.length && !confirm(`Substituir os campos atuais pelos do item ${src.id}?`)) return; campos.splice(0, campos.length, ...JSON.parse(JSON.stringify(src.campos)).map(c => ({ ...c }))); draw(); };
  $('#cpModelo', root).onclick = () => { if (campos.length && !confirm('Substituir os campos atuais pelo modelo de persianas?')) return; campos.splice(0, campos.length, ...normCampos(MODELOS_CAMPOS.persianas())); draw(); };
  draw();
}

/* ---------------- Subitens dentro do formulário da OF ---------------- */
/** HTML da caixa de subitens de um item (linha extra da tabela da OF). */
function subBoxHtml(it, lista, campos) {
  // item com campos mas sem subitens ainda: linha compacta com o botão
  if (!lista.length) return `<div class="sub-vazio"><button type="button" class="btn sm" data-subadd="${it.id}">${ic('plus', 13)} Subitem ${it.id}.1</button><span class="muted">Preencha ${campos.map(c => esc(c.nome)).join(', ') || 'a anotação'} em cada subitem (ex.: cada janela). A quantidade do item será a soma.</span></div>`;
  const n = 1 + campos.length + 3; // anotação + campos + qtd/total/custo
  return `<table class="tbl sub-tbl"><thead><tr><th style="width:44px">Sub</th><th>Anotação / local</th>${campos.map(c => `<th>${esc(c.nome)}${c.unidade ? ` <small>(${esc(c.unidade)})</small>` : ''}</th>`).join('')}<th class="num">Qtd.</th><th class="num">Total</th><th class="num">Custo</th><th></th></tr></thead><tbody>
    ${lista.map((s, i) => `<tr data-si="${i}"><td class="muted">${it.id}.${i + 1}</td>
      <td><input class="sub-in" data-it="${it.id}" data-i="${i}" data-k="desc" value="${esc(s.desc)}" placeholder="ex.: Janela da sala de reuniões"></td>
      ${campos.map(c => `<td>${c.tipo === 'produto' ? `<span class="sub-calc" data-c="${c.id}"></span>`
        : c.tipo === 'lista' ? `<select class="sub-in" data-it="${it.id}" data-i="${i}" data-k="c:${c.id}"><option value=""></option>${c.opcoes.map(o => `<option ${s.v[c.id] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}${s.v[c.id] && !c.opcoes.includes(s.v[c.id]) ? `<option selected>${esc(s.v[c.id])}</option>` : ''}</select>`
        : `<input class="sub-in ${c.tipo === 'numero' ? 'num' : ''}" data-it="${it.id}" data-i="${i}" data-k="c:${c.id}" value="${esc(s.v[c.id] ?? '')}" ${c.tipo === 'numero' ? 'inputmode="decimal" placeholder="0,00"' : ''}>`}</td>`).join('')}
      <td class="num"><input class="sub-in num" data-it="${it.id}" data-i="${i}" data-k="qtd" value="${esc(fmtIn(s.qtd))}" inputmode="decimal" placeholder="1"></td>
      <td class="num sub-tot"></td><td class="num sub-cus"></td>
      <td class="actions"><button type="button" class="icon-btn plain" data-subdup="${it.id}:${i}" title="Duplicar">${ic('copy', 14)}</button><button type="button" class="icon-btn plain del" data-subrm="${it.id}:${i}" title="Remover">${ic('x', 14)}</button></td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="${n - 2}"><button type="button" class="btn sm ghost" data-subadd="${it.id}">${ic('plus', 13)} Subitem ${it.id}.${lista.length + 1}</button></td><td class="num sub-sum"></td><td class="num sub-sumc"></td><td></td></tr></tfoot></table>`;
}

/* ---------------- Exportação para o SEI ---------------- */
/** Linhas (itens e subitens) da OF, prontas para a tabela. */
function ofLinhas(o) {
  return state.itens.filter(it => q(o.quantidades[it.id]) > 0).map(it => {
    const campos = it.campos || [];
    const subs = (o.subitens && o.subitens[it.id]) || [];
    const linhas = subs.map((s, i) => { const tot = subTotal(s, campos); return { n: `${it.id}.${i + 1}`, s, tot, custo: r2(tot * it.preco) }; });
    const total = q(o.quantidades[it.id]);
    return { it, linhas, total, custo: linhas.length ? r2(sum(linhas, 'custo')) : r2(total * it.preco) };
  });
}
function seiHtml(o, cfg) {
  const a = state.ata, e = empById(o.empenhoId), L = ofLinhas(o);
  // colunas = união (por nome) dos campos dos itens presentes na OF, na ordem em que aparecem
  const campos = [], visto = new Set();
  L.forEach(x => (x.it.campos || []).forEach(c => { const k = norm2(c.nome); if (!visto.has(k)) { visto.add(k); campos.push(c); } }));
  const campoDoItem = (it, col) => (it.campos || []).find(c => norm2(c.nome) === norm2(col.nome));
  const B = 'border:1px solid #000000;padding:3px 5px;vertical-align:middle;';
  const P = (t, cls = 'Tabela_Texto_Centralizado', st = 'text-align:center;') => `<p class="${cls}" style="margin:0;${st}">${t}</p>`;
  const td = (t, { cs = 1, b = false, left = false, w = '' } = {}) => `<td${cs > 1 ? ` colspan="${cs}"` : ''} style="${B}${w ? 'width:' + w + ';' : ''}">${P(b ? `<strong>${t}</strong>` : t, left ? 'Tabela_Texto_Alinhado_Esquerda' : 'Tabela_Texto_Centralizado', left ? 'text-align:left;' : 'text-align:center;')}</td>`;
  const th = (t, cs = 1) => td(t, { cs, b: false });
  const nCols = 2 + campos.length + 3;
  const un = (v, u) => `${n2(v)}${u ? ' ' + esc(u) : ''}`;
  const rs = v => `R$ ${n2(v)}`;
  let h = '';
  h += `<p class="Texto_Centralizado_Maiusculas_Negrito" style="text-align:center;font-weight:bold;text-transform:uppercase;">ORDEM DE FORNECIMENTO nº ${esc(o.numero)}${cfg.titulo ? ' ' + esc(cfg.titulo) : ''}</p>`;
  if (cfg.intro) cfg.intro.split(/\n+/).filter(x => x.trim()).forEach(p => { h += `<p class="Texto_Centralizado" style="text-align:center;">${esc(p.trim())}</p>`; });
  h += `<table border="1" cellpadding="1" cellspacing="0" style="border-collapse:collapse;width:100%;margin-left:auto;margin-right:auto;"><tbody>
    <tr>${td('Número do Contrato:', { b: true, left: true })}${td(esc(cfg.contrato || '—'))}${td(cfg.epContrato ? 'ep. ' + esc(cfg.epContrato) : '')}${td('Procedimento Administrativo:', { b: true })}${td(esc(cfg.processo || '—'))}</tr>
    <tr>${td('Nota de Empenho:', { b: true })}${td(esc(e?.numero || '—'))}${td(cfg.epNE ? 'ep. ' + esc(cfg.epNE) : '')}${td('Contratada:', { b: true })}${td(esc(a.fornecedor || '—'))}</tr>
  </tbody></table><p>&nbsp;</p>`;
  h += `<table border="1" cellpadding="1" cellspacing="0" style="border-collapse:collapse;width:100%;margin-left:auto;margin-right:auto;"><tbody>
    <tr>${td('ITENS SOLICITADOS', { cs: nCols, b: true })}</tr>
    <tr>${th('Item')}${th('Descrição')}${campos.map(c => th(esc(c.nome))).join('')}${th('Quantidade')}${th('Total')}${th('Custo (R$)')}</tr>`;
  L.forEach(x => {
    const desc = `<strong>${esc(x.it.descricao || x.it.nome)}</strong>`;
    if (x.linhas.length) {
      h += `<tr>${td(String(x.it.id), { b: true })}<td colspan="${2 + campos.length}" style="${B}">${P(desc)}</td>${td(un(x.total, x.it.unidade), { b: true })}${td(rs(x.custo), { b: true })}</tr>`;
      x.linhas.forEach(l => { h += `<tr>${td(l.n)}${td(esc(l.s.desc))}${campos.map(col => { const c = campoDoItem(x.it, col); const v = c ? campoTexto(c, l.s, x.it.campos) : ''; return td(esc(v || (c ? '' : '-'))); }).join('')}${td(n2(l.s.qtd))}${td(un(l.tot, x.it.unidade))}${td(rs(l.custo))}</tr>`; });
    } else {
      h += `<tr>${td(String(x.it.id), { b: true })}<td colspan="${1 + campos.length}" style="${B}">${P(desc)}</td>${td(n2(x.total))}${td(un(x.total, x.it.unidade), { b: true })}${td(rs(x.custo), { b: true })}</tr>`;
    }
  });
  h += `<tr>${td('VALOR TOTAL DA ORDEM DE FORNECIMENTO', { cs: nCols - 1, b: true })}${td(rs(sum(L, 'custo')), { b: true })}</tr>`;
  h += `</tbody></table>`;
  if (cfg.local) h += `<p class="Texto_Justificado" style="text-align:justify;"><strong>Local de entrega:</strong> ${esc(cfg.local)}</p>`;
  if (cfg.prazo) cfg.prazo.split(/\n+/).filter(x => x.trim()).forEach(p => { h += `<p class="Texto_Centralizado" style="text-align:center;">${esc(p.trim())}</p>`; });
  return h;
}
/** Copia HTML formatado (cola no SEI já como tabela). */
async function copiarHtml(html) {
  const txt = html.replace(/<\/(p|tr)>/g, '\n').replace(/<\/td>/g, '\t').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([txt], { type: 'text/plain' }) })]);
    return true;
  } catch (e) {
    const d = document.createElement('div'); d.contentEditable = 'true'; d.style.cssText = 'position:fixed;left:-9999px;top:0'; d.innerHTML = html; document.body.appendChild(d);
    const r = document.createRange(); r.selectNodeContents(d); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    const ok = document.execCommand('copy'); s.removeAllRanges(); d.remove(); return ok;
  }
}
function exportarSEI(id) {
  const o = state.ordens.find(x => x.id === id); if (!o) return;
  const a = state.ata, e = empById(o.empenhoId) || {};
  const sei = o.sei || {};
  const cfg = {
    titulo: sei.titulo || '', intro: sei.intro || '', contrato: e.contrato || '', epContrato: e.epContrato || '', epNE: e.epNE || '',
    processo: e.processo || a.processo || '', local: sei.local ?? (o.local || ''),
    prazo: sei.prazo ?? (a.prazoEntrega ? `A CONTRATADA disporá do prazo de ${a.prazoEntrega} para confecção e entrega dos itens, contados da data de recebimento da Ordem de Fornecimento juntamente com a Nota de Empenho.` : ''),
  };
  const f = (id, lbl, v, cls = '', ph = '') => `<label class="field ${cls}"><span>${lbl}</span><input id="${id}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
  openModal({
    wide: true, dismissable: true, title: `Exportar OF ${esc(o.numero)} para o SEI`,
    sub: 'Confira os dados, copie e cole no documento “Ordem de Serviço” do SEI. Os números de contrato e ep. ficam guardados na NE.',
    body: `<div class="form-grid">
        ${f('sCtr', 'Número do contrato', cfg.contrato, '', 'ex.: 045/2026')}${f('sEpC', 'ep. do contrato (SEI)', cfg.epContrato, '', 'ex.: 2982229')}
        ${f('sEpN', `ep. da NE ${esc(e.numero || '')} (SEI)`, cfg.epNE, '', 'ex.: 2987939')}${f('sProc', 'Procedimento administrativo', cfg.processo)}
        ${f('sTit', 'Complemento do título', cfg.titulo, 'span2', 'ex.: RETIFICADA (opcional)')}${f('sLocal', 'Local de entrega (opcional)', cfg.local, 'span2')}
        <label class="field span4"><span>Texto antes da tabela (opcional)</span><textarea id="sIntro" rows="2" placeholder="ex.: A presente Ordem de Fornecimento retifica…">${esc(cfg.intro)}</textarea></label>
        <label class="field span4"><span>Texto do prazo</span><textarea id="sPrazo" rows="2">${esc(cfg.prazo)}</textarea></label>
      </div>
      <div class="section-title">Pré-visualização</div>
      <div class="sei-prev" id="sPrev"></div>
      <details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Código-fonte (HTML) — para colar pelo botão “Código-Fonte” do editor do SEI</summary><textarea id="sCode" rows="6" readonly style="width:100%;font:12px/1.4 ui-monospace,Consolas,monospace;margin-top:8px"></textarea></details>`,
    foot: `<span class="grow muted" style="font-size:12.5px">No SEI: abra o documento → Editar → clique no corpo → <kbd>Ctrl</kbd>+<kbd>V</kbd>.</span><button class="btn" id="sHtml">${ic('download', 15)} Baixar .html</button><button class="btn" id="sSrc">${ic('copy', 15)} Copiar código-fonte</button><button class="btn primary" id="sCopy">${ic('copy', 15)} Copiar para o SEI</button>`,
    onMount: m => {
      const ler = () => ({ titulo: $('#sTit', m).value.trim(), intro: $('#sIntro', m).value.trim(), contrato: $('#sCtr', m).value.trim(), epContrato: $('#sEpC', m).value.trim(), epNE: $('#sEpN', m).value.trim(), processo: $('#sProc', m).value.trim(), local: $('#sLocal', m).value.trim(), prazo: $('#sPrazo', m).value.trim() });
      const draw = () => { const h = seiHtml(o, ler()); $('#sPrev', m).innerHTML = h; $('#sCode', m).value = h; return h; };
      m.addEventListener('input', draw);
      // guarda contrato/ep. na NE e os textos na OF (só se mudou)
      const guardar = () => {
        const c = ler(), ne = empById(o.empenhoId);
        const neMud = ne && (c.contrato !== (ne.contrato || '') || c.epContrato !== (ne.epContrato || '') || c.epNE !== (ne.epNE || '') || (c.processo && c.processo !== (ne.processo || '') && c.processo !== (a.processo || '')));
        const ofSei = { titulo: c.titulo, intro: c.intro, local: c.local, prazo: c.prazo };
        const ofMud = JSON.stringify(ofSei) !== JSON.stringify({ titulo: sei.titulo || '', intro: sei.intro || '', local: sei.local ?? (o.local || ''), prazo: sei.prazo ?? cfg.prazo }) ;
        if (!neMud && !ofMud) return;
        commit(`Dados do SEI da OF ${o.numero} atualizados`, s => {
          const x = s.ordens.find(z => z.id === o.id); if (x) x.sei = ofSei;
          const n = s.empenhos.find(z => z.id === o.empenhoId);
          if (n) Object.assign(n, { contrato: c.contrato, epContrato: c.epContrato, epNE: c.epNE }, c.processo && c.processo !== (a.processo || '') ? { processo: c.processo } : {});
        });
      };
      $('#sCopy', m).onclick = async () => { const ok = await copiarHtml(draw()); guardar(); toast(ok ? 'Copiado! Cole no editor do SEI (Ctrl+V).' : 'Não foi possível copiar — use “Copiar código-fonte”.', ok ? 'good' : 'bad'); };
      $('#sSrc', m).onclick = async () => { const h = draw(); try { await navigator.clipboard.writeText(h); toast('Código-fonte copiado. No SEI, clique em “Código-Fonte” e cole.', 'good'); } catch (e) { $('#sCode', m).select(); document.execCommand('copy'); toast('Código-fonte copiado.', 'good'); } guardar(); };
      $('#sHtml', m).onclick = () => { const h = draw(); download(new Blob([`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>OF ${esc(o.numero)}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;max-width:900px;margin:30px auto}</style></head><body>${h}</body></html>`], { type: 'text/html' }), `OF ${fileSafe(o.numero)} - SEI.html`); guardar(); };
      draw();
    }
  });
}
