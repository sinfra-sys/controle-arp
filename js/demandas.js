'use strict';
/* =====================================================================
   Gerenciamento de Demandas
   ---------------------------------------------------------------------
   Cada demanda tem responsável, início, prazo, alerta, situação,
   prioridade, checklist e (opcional) a ARP relacionada.
   Telas: Quadro (por situação), Lista, Gantt semanal e resumo gráfico.
   ===================================================================== */
const DEM_STATUS = { afazer: 'A fazer', andamento: 'Em andamento', aguardando: 'Aguardando terceiros', concluida: 'Concluída', cancelada: 'Cancelada' };
const DEM_COR = { afazer: '#8a95a6', andamento: '#257de0', aguardando: '#fbb315', concluida: '#0aac23', cancelada: '#c7ced9' };
const DEM_PRIOR = { baixa: 'Baixa', media: 'Média', alta: 'Alta', urgente: 'Urgente' };
const demAberta = d => d.status !== 'concluida' && d.status !== 'cancelada';
const alDem = d => dflt(d.alertaDias, ALERTA_PADRAO.demanda);

function normDemanda(d) {
  d = d || {};
  // vários checklists por demanda; cada etapa pertence a um (campo "lista") e pode ter data (opcional)
  const listas = (Array.isArray(d.listas) && d.listas.length ? d.listas : [{ id: 'l1', nome: 'Checklist' }]).map(l => ({ id: l.id || uid(), nome: l.nome || 'Checklist' }));
  const lid = x => listas.some(l => l.id === x) ? x : listas[0].id;
  return {
    ...d,
    id: d.id || uid(), titulo: d.titulo || '', descricao: d.descricao || '', responsavel: d.responsavel || '',
    inicio: d.inicio || '', prazo: d.prazo || '', alertaDias: d.alertaDias ?? '',
    status: DEM_STATUS[d.status] ? d.status : 'afazer', prioridade: DEM_PRIOR[d.prioridade] ? d.prioridade : 'media',
    setores: Array.isArray(d.setores) ? d.setores.filter(Boolean) : [],
    ataId: d.ataId || '', processo: d.processo || '', concluidaEm: d.concluidaEm || '',
    listas,
    checklist: (d.checklist || []).map(c => ({ id: c.id || uid(), texto: c.texto || '', feito: !!c.feito, data: c.data || '', lista: lid(c.lista) })),
    log: Array.isArray(d.log) ? d.log.slice(-200) : [],
  };
}
const demList = () => Object.values(Store.all('demandas'));
/** % concluído: pela checklist; sem checklist, 0% / 100% pela situação. */
function demPct(d) {
  if (d.status === 'concluida') return 1;
  if (!d.checklist.length) return d.status === 'andamento' ? 0.5 : 0;
  return d.checklist.filter(c => c.feito).length / d.checklist.length;
}
const demDias = d => demAberta(d) ? daysUntil(d.prazo) : null;
const demAtrasada = d => demAberta(d) && d.prazo && daysUntil(d.prazo) < 0;
/** Etapas abertas com data vencida ou para hoje. */
const etapasVencidas = d => demAberta(d) ? d.checklist.filter(c => !c.feito && c.data && daysUntil(c.data) <= 0) : [];
/** Chip da data de uma etapa (vermelho se vencida, amarelo se faltam até 2 dias). */
function etapaChip(c) {
  if (!c.data) return '';
  const x = daysUntil(c.data), cls = c.feito ? '' : x < 0 ? 'bad' : x <= 2 ? 'warn' : '';
  return `<span class="chip etapa-dt ${cls}">${ic('cal', 11)} ${fmtDate(c.data).slice(0, 5)}${!c.feito && x < 0 ? ` · ${-x}d atraso` : !c.feito && x === 0 ? ' · hoje' : ''}</span>`;
}
/** Demandas com prazo vencido ou dentro da janela de alerta (+ etapas com data vencida). */
function demUrgentes() {
  const out = demList().filter(d => { const x = demDias(d); return x != null && x <= alDem(d); })
    .map(d => ({ tipo: 'demanda', id: d.id, titulo: demDias(d) < 0 ? `Demanda atrasada: ${d.titulo}` : `Demanda vence em ${daysLabel(demDias(d))}: ${d.titulo}`, det: `${d.responsavel ? 'Responsável: ' + Store.nomeDe(d.responsavel) + ' · ' : ''}prazo ${fmtDate(d.prazo)} · ${fp(demPct(d))} concluído`, dias: demDias(d) }));
  demList().forEach(d => etapasVencidas(d).forEach(c => {
    const x = daysUntil(c.data), l = d.listas.length > 1 ? (d.listas.find(l => l.id === c.lista)?.nome || '') + ' · ' : '';
    out.push({ tipo: 'demanda', id: d.id, titulo: x < 0 ? `Etapa atrasada: ${c.texto}` : `Etapa para hoje: ${c.texto}`, det: `${d.titulo} · ${l}data ${fmtDate(c.data)}${d.responsavel ? ' · ' + Store.nomeDe(d.responsavel) : ''}`, dias: x });
  }));
  return out.sort((a, b) => a.dias - b.dias);
}
const respNome = r => r ? (r.includes('@') ? Store.nomeDe(r) : r) : 'Sem responsável';
const prazoChip = d => {
  if (!d.prazo) return '<span class="chip">sem prazo</span>';
  if (!demAberta(d)) return `<span class="chip">${ic('cal', 12)} ${fmtDate(d.prazo)}</span>`;
  const x = daysUntil(d.prazo), cls = x < 0 || x <= alDem(d) ? 'bad' : 'good';
  return `<span class="chip ${cls}">${ic('cal', 12)} ${x < 0 ? `atrasada ${-x}d` : x === 0 ? 'vence hoje' : `${fmtDate(d.prazo)} · ${x}d`}</span>`;
};

async function saveDemanda(d, msg) {
  if (!Store.canWrite()) { toast('Sem conexão com a nuvem.', 'bad'); return false; }
  d.log.push({ ts: Date.now(), msg, by: Store.userName() }); if (d.log.length > 200) d.log.shift();
  try { await Store.put('demandas', d.id, d); render(); return true; }
  catch (e) {
    toast(e.code === 'conflict' ? 'Outra pessoa alterou esta demanda ao mesmo tempo. Os dados foram atualizados — refaça a alteração.' : 'Não foi possível gravar: ' + e.message, 'bad');
    render(); return false;
  }
}

/** Descreve o que mudou numa demanda (vai para o histórico). Retorna '' se nada mudou. */
function demDiff(a, b) {
  const out = [], dt = x => x ? fmtDate(x) : '—';
  if (a.titulo !== b.titulo) out.push(`Título: “${b.titulo}”`);
  if (a.responsavel !== b.responsavel) out.push(`Responsável: ${respNome(a.responsavel)} → ${respNome(b.responsavel)}`);
  if (a.status !== b.status) out.push(`Situação: ${DEM_STATUS[a.status]} → ${DEM_STATUS[b.status]}`);
  if (a.prioridade !== b.prioridade) out.push(`Prioridade: ${DEM_PRIOR[a.prioridade]} → ${DEM_PRIOR[b.prioridade]}`);
  if (a.inicio !== b.inicio) out.push(`Início: ${dt(a.inicio)} → ${dt(b.inicio)}`);
  if (a.prazo !== b.prazo) out.push(`Prazo: ${dt(a.prazo)} → ${dt(b.prazo)}`);
  if (String(a.alertaDias) !== String(b.alertaDias)) out.push(`Alerta: ${b.alertaDias === '' ? 'padrão' : b.alertaDias + ' dias'}`);
  if ((a.setores || []).join('|') !== b.setores.join('|')) out.push(`Setores: ${b.setores.join(', ') || 'nenhum'}`);
  if (a.processo !== b.processo) out.push(`Processo: ${b.processo || '—'}`);
  if (a.ataId !== b.ataId) { const s = b.ataId && Store.get('atas', b.ataId); out.push(`ARP: ${s ? arpTitulo(s.ata) : 'nenhuma'}`); }
  if (a.descricao !== b.descricao) out.push('Descrição alterada');
  const ca = new Map((a.checklist || []).map(c => [c.id, c])), cb = new Map(b.checklist.map(c => [c.id, c]));
  const la = new Map((a.listas || []).map(l => [l.id, l])), lb = new Map(b.listas.map(l => [l.id, l]));
  b.listas.forEach(l => { const o = la.get(l.id); if (!o) { if (!(l.id === 'l1' && !a.listas)) out.push(`Checklist criado: “${l.nome}”`); } else if (o.nome !== l.nome) out.push(`Checklist renomeado: “${o.nome}” → “${l.nome}”`); });
  la.forEach((l, id) => { if (!lb.has(id)) out.push(`Checklist removido: “${l.nome}”`); });
  b.checklist.forEach(c => { const o = ca.get(c.id); if (!o) out.push(`Etapa incluída: “${c.texto}”${c.data ? ' (' + fmtDate(c.data) + ')' : ''}`); else { if (o.texto !== c.texto) out.push(`Etapa renomeada: “${o.texto}” → “${c.texto}”`); if (o.feito !== c.feito) out.push(`Etapa “${c.texto}” ${c.feito ? 'concluída' : 'reaberta'}`); if ((o.data || '') !== c.data) out.push(`Etapa “${c.texto}”: data ${c.data ? fmtDate(c.data) : 'removida'}`); } });
  ca.forEach((c, id) => { if (!cb.has(id)) out.push(`Etapa removida: “${c.texto}”`); });
  return out.join(' · ');
}
/** Histórico de todas as demandas (mais recente primeiro). */
function demHistorico() {
  const all = [];
  demList().forEach(d => d.log.forEach(l => all.push({ ...l, d })));
  all.sort((x, y) => y.ts - x.ts);
  openModal({
    wide: true, dismissable: true, title: 'Histórico das demandas', sub: `${all.length} movimentação(ões) registradas`,
    body: `<div class="dem-hist" style="max-height:60vh">${all.length ? all.slice(0, 500).map(l => `<div class="log-item" style="cursor:pointer" data-id="${l.d.id}"><time>${new Date(l.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div style="flex:1"><b>${esc(l.d.titulo)}</b><br>${esc(l.msg)}</div>${l.by ? `<span class="muted">${esc(Store.nomeDe(l.by))}</span>` : ''}</div>`).join('') : '<div class="empty"><b>Sem registros</b></div>'}</div>`,
    foot: '<button class="btn" data-close>Fechar</button>',
    onMount: m => m.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) { closeModal(); demandaForm(r.dataset.id); } })
  });
}

/* ---------------- formulário ---------------- */
function demandaForm(id, pre = {}) {
  const d0 = id ? Store.get('demandas', id) : null;
  const d = normDemanda(JSON.parse(JSON.stringify(d0 || { inicio: todayISO(), responsavel: Store.mode === 'cloud' ? Store.userEmail() : '', ...pre })));
  const users = Store.users();
  const atas = atasList();
  // Responsável: administradores atribuem a qualquer usuário; os demais só a si mesmos.
  const eu = Store.userEmail(), adm = Store.isAdmin();
  const opcoes = [...users.map(u => ({ v: u.email, t: u.nome || u.email }))];
  if (d.responsavel && !opcoes.some(o => o.v === d.responsavel)) opcoes.push({ v: d.responsavel, t: respNome(d.responsavel) });
  const podeEscolher = r => adm || r === eu || r === d.responsavel;
  const respSelect = `<select id="dResp" ${adm ? '' : 'title="Somente administradores atribuem demandas a outras pessoas"'}>
    <option value="" ${!d.responsavel ? 'selected' : ''} ${adm || !d.responsavel ? '' : 'disabled'}>— sem responsável —</option>
    ${opcoes.map(o => `<option value="${esc(o.v)}" ${d.responsavel === o.v ? 'selected' : ''} ${podeEscolher(o.v) ? '' : 'disabled'}>${esc(o.t)}${o.v === eu ? ' (você)' : ''}</option>`).join('')}</select>`;
  const hist = [...d.log].reverse();
  openModal({
    wide: true, title: d0 ? 'Editar demanda' : 'Nova demanda',
    sub: d0 ? `Criada${d.log[0] ? ' em ' + new Date(d.log[0].ts).toLocaleDateString('pt-BR') + ' por ' + esc(Store.nomeDe(d.log[0].by)) : ''}` : 'Defina responsável, prazos e o checklist de etapas.',
    body: `<div class="form-grid">
        <label class="field span4"><span>Título *</span><input id="dTit" value="${esc(d.titulo)}" placeholder="ex.: Instalar persianas do Fórum Cível"></label>
        <label class="field span4"><span>Descrição</span><textarea id="dDesc">${esc(d.descricao)}</textarea></label>
        <label class="field span2"><span>Responsável${adm ? '' : ' <small class="muted">(só administradores atribuem a outros)</small>'}</span>${respSelect}</label>
        <label class="field span4"><span>Setor(es)</span>${setorPicker('dSet', d.setores)}</label>
        <label class="field"><span>Situação</span><select id="dSt">${Object.entries(DEM_STATUS).map(([k, v]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>Prioridade</span><select id="dPr">${Object.entries(DEM_PRIOR).map(([k, v]) => `<option value="${k}" ${d.prioridade === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>Início</span><input id="dIni" type="date" value="${d.inicio}"></label>
        <label class="field"><span>Prazo final</span><input id="dPrazo" type="date" value="${d.prazo}"></label>
        <label class="field"><span>Alertar quantos dias antes</span><input id="dAl" type="number" min="0" value="${esc(d.alertaDias)}" placeholder="${ALERTA_PADRAO.demanda} (padrão)"></label>
        <label class="field"><span>Processo (SEI)</span><input id="dProc" value="${esc(d.processo)}"></label>
        <label class="field span4"><span>ARP relacionada (opcional)</span><select id="dAta"><option value="">— nenhuma —</option>${atas.map(s => `<option value="${s.ataId}" ${d.ataId === s.ataId ? 'selected' : ''}>${esc(arpTitulo(s.ata))} — ${esc(s.ata.objeto || '')}</option>`).join('')}</select></label>
      </div>
      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center">Checklists <span class="muted" id="dPct" style="text-transform:none;letter-spacing:0"></span></div>
      <div class="progress" style="margin-bottom:12px"><i id="dBar" style="width:0;background:var(--good)"></i></div>
      <div id="dChk"></div>
      <button type="button" class="btn sm" id="dNovaLista" style="margin-top:10px">${ic('plus', 14)} Novo checklist</button>
      <ul class="err-list" id="dErr" style="margin-top:14px"></ul>
      ${d0 ? `<div class="section-title">Histórico de movimentações (${hist.length})</div>
      <div class="dem-hist">${hist.length ? hist.map(l => `<div class="log-item"><time>${new Date(l.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div style="flex:1">${esc(l.msg)}</div>${l.by ? `<span class="muted">${esc(Store.nomeDe(l.by))}</span>` : ''}</div>`).join('') : '<div class="muted" style="padding:8px 0">Sem registros.</div>'}</div>` : ''}`,
    foot: `${d0 && adm ? `<button class="btn ghost danger" id="dDel" style="margin-right:auto">${ic('trash', 15)} Excluir</button>` : '<span class="grow"></span>'}<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="dSave">${ic('save', 16)} Salvar</button>`,
    onMount: m => {
      // um bloco por checklist; cada etapa tem texto, data opcional, subir e remover
      const drawChk = () => {
        const varias = d.listas.length > 1;
        $('#dChk', m).innerHTML = d.listas.map(l => {
          const its = d.checklist.map((c, i) => ({ c, i })).filter(x => x.c.lista === l.id);
          const feitos = its.filter(x => x.c.feito).length;
          return `<div class="chk-grupo" data-l="${l.id}">
            <div class="chk-ghead"><input class="chk-gnome" data-ln="${l.id}" value="${esc(l.nome)}" title="Nome do checklist" placeholder="Nome do checklist"><span class="muted">${its.length ? `${feitos}/${its.length}` : ''}</span>${varias ? `<button type="button" class="icon-btn plain del" data-rml="${l.id}" title="Excluir este checklist">${ic('trash', 14)}</button>` : ''}</div>
            <div class="chk-list">${its.length ? its.map(({ c, i }, k) => `<div class="chk-row ${c.feito ? 'done' : ''}"><label class="chk"><input type="checkbox" data-ck="${i}" ${c.feito ? 'checked' : ''}> <input class="chk-txt" data-tx="${i}" value="${esc(c.texto)}"></label>
              <input type="date" class="chk-dt ${!c.feito && c.data && daysUntil(c.data) < 0 ? 'late' : ''}" data-dt="${i}" value="${c.data}" title="Data da etapa (opcional)">
              <button type="button" class="icon-btn plain" data-up="${i}" title="Subir" ${k ? '' : 'disabled'}>↑</button><button type="button" class="icon-btn plain del" data-rm="${i}" title="Remover">${ic('x', 14)}</button></div>`).join('')
              : '<div class="muted" style="font-size:13px;padding:2px 4px">Nenhuma etapa. Ex.: “Emitir OF”, “Agendar entrega”, “Conferir instalação”.</div>'}</div>
            <div class="chk-add"><input data-novo="${l.id}" placeholder="Nova etapa — Enter para adicionar"><input type="date" data-novod="${l.id}" title="Data (opcional)"><button type="button" class="btn sm" data-add="${l.id}">${ic('plus', 14)} Adicionar</button></div>
          </div>`;
        }).join('');
        const p = demPct({ ...d, status: $('#dSt', m).value });
        $('#dPct', m).textContent = d.checklist.length ? `${d.checklist.filter(c => c.feito).length} de ${d.checklist.length} · ${fp(p)}` : '';
        $('#dBar', m).style.width = p * 100 + '%';
      };
      const add = lid => {
        const inp = $(`[data-novo="${lid}"]`, m), dt = $(`[data-novod="${lid}"]`, m), t = inp.value.trim(); if (!t) return;
        d.checklist.push({ id: uid(), texto: t, feito: false, data: dt.value, lista: lid });
        drawChk(); $(`[data-novo="${lid}"]`, m).focus();
      };
      m.addEventListener('change', ev => {
        const t = ev.target, i = t.dataset.ck;
        if (i != null) { d.checklist[+i].feito = t.checked; drawChk(); }
        if (t.dataset.dt != null) { d.checklist[+t.dataset.dt].data = t.value; t.classList.toggle('late', !!t.value && !d.checklist[+t.dataset.dt].feito && daysUntil(t.value) < 0); }
        if (t.id === 'dSt') drawChk();
      });
      m.addEventListener('input', ev => {
        const t = ev.target;
        if (t.dataset.tx != null) d.checklist[+t.dataset.tx].texto = t.value;
        if (t.dataset.ln) d.listas.find(l => l.id === t.dataset.ln).nome = t.value;
      });
      m.addEventListener('keydown', ev => { const t = ev.target; if (ev.key === 'Enter' && (t.dataset.novo || t.dataset.novod)) { ev.preventDefault(); add(t.dataset.novo || t.dataset.novod); } });
      m.addEventListener('click', ev => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.add) add(b.dataset.add);
        if (b.dataset.rm != null) { d.checklist.splice(+b.dataset.rm, 1); drawChk(); }
        if (b.dataset.up != null) {
          // sobe a etapa dentro do próprio checklist
          const i = +b.dataset.up, l = d.checklist[i].lista;
          let j = i - 1; while (j >= 0 && d.checklist[j].lista !== l) j--;
          if (j >= 0) { [d.checklist[j], d.checklist[i]] = [d.checklist[i], d.checklist[j]]; drawChk(); }
        }
        if (b.dataset.rml) {
          const l = d.listas.find(x => x.id === b.dataset.rml), n = d.checklist.filter(c => c.lista === l.id).length;
          if (n && !confirm(`Excluir o checklist “${l.nome}” e suas ${n} etapa(s)?`)) return;
          d.listas = d.listas.filter(x => x !== l); d.checklist = d.checklist.filter(c => c.lista !== l.id); drawChk();
        }
      });
      $('#dNovaLista', m).onclick = () => {
        const l = { id: uid(), nome: `Checklist ${d.listas.length + 1}` }; d.listas.push(l); drawChk();
        const n = $(`[data-ln="${l.id}"]`, m); n.focus(); n.select();
      };
      if (d0 && adm) $('#dDel', m).onclick = async () => {
        closeModal();
        if (!Store.isAdmin()) { toast('Somente administradores podem excluir.', 'bad'); return; }
        if (!await confirmDialog(`Excluir a demanda <b>${esc(d0.titulo)}</b>? Não é possível desfazer.`, { title: 'Excluir demanda', ok: 'Excluir', danger: true })) return;
        try { await Store.del('demandas', d0.id); toast('Demanda excluída.'); } catch (e) { toast('Não foi possível excluir: ' + e.message, 'bad'); }
        render();
      };
      $('#dSave', m).onclick = async () => {
        const v = x => $('#' + x, m).value.trim(), errs = [];
        if (!v('dTit')) errs.push('Informe o título.');
        if (v('dIni') && v('dPrazo') && v('dPrazo') < v('dIni')) errs.push('O prazo final é anterior ao início.');
        $('#dErr', m).innerHTML = errs.map(x => `<li>${esc(x)}</li>`).join(''); if (errs.length) return;
        const st = v('dSt'), al = v('dAl');
        const antes = d0 ? d0.status : null;
        Object.assign(d, { titulo: v('dTit'), descricao: $('#dDesc', m).value.trim(), responsavel: v('dResp'), setores: lerSetores('dSet', m), status: st, prioridade: v('dPr'), inicio: v('dIni'), prazo: v('dPrazo'), alertaDias: al === '' ? '' : Math.max(0, Math.round(+al)), processo: v('dProc'), ataId: v('dAta'), listas: d.listas.map(l => ({ ...l, nome: l.nome.trim() || 'Checklist' })), checklist: d.checklist.filter(c => c.texto.trim()) });
        if (st === 'concluida' && antes !== 'concluida') d.concluidaEm = todayISO();
        if (st !== 'concluida') d.concluidaEm = '';
        if (!adm && d.responsavel && d.responsavel !== eu && d.responsavel !== (d0 && d0.responsavel)) { toast('Somente administradores atribuem demandas a outras pessoas.', 'bad'); return; }
        if (d0) d.rev = d0.rev;
        closeModal();
        const msg = d0 ? demDiff(d0, d) : `Demanda criada${d.responsavel ? ' · responsável: ' + respNome(d.responsavel) : ''}${d.prazo ? ' · prazo ' + fmtDate(d.prazo) : ''}`;
        if (!msg) { toast('Nada foi alterado.'); return; }
        if (await saveDemanda(d, msg)) toast('Demanda salva.', 'good');
      };
      drawChk();
    }
  });
}
/** Marca/desmarca uma etapa direto no cartão. */
async function toggleEtapa(id, cid) {
  const d0 = Store.get('demandas', id); if (!d0) return;
  const d = normDemanda(JSON.parse(JSON.stringify(d0))); d.rev = d0.rev;
  const c = d.checklist.find(x => x.id === cid); if (!c) return;
  c.feito = !c.feito;
  if (d.status === 'afazer' && c.feito) d.status = 'andamento';
  await saveDemanda(d, `Etapa “${c.texto}” ${c.feito ? 'concluída' : 'reaberta'}`);
}
async function setDemStatus(id, st) {
  const d0 = Store.get('demandas', id); if (!d0 || d0.status === st) return;
  const d = normDemanda(JSON.parse(JSON.stringify(d0))); d.rev = d0.rev;
  d.status = st; d.concluidaEm = st === 'concluida' ? todayISO() : '';
  await saveDemanda(d, `Situação: ${DEM_STATUS[st]}`);
}

/* ---------------- telas ---------------- */
function demFiltradas() {
  const s = norm2(ui.demSearch.trim());
  return demList().filter(d => passaSetor(d.setores, ui.demSetor) && (!ui.demResp || (ui.demResp === '-' ? !d.responsavel : d.responsavel === ui.demResp))
    && (!ui.demStatus || (ui.demStatus === 'abertas' ? demAberta(d) : ui.demStatus === 'atrasadas' ? demAtrasada(d) : d.status === ui.demStatus))
    && (!s || norm2(`${d.titulo} ${d.descricao} ${d.processo} ${d.setores.join(' ')} ${respNome(d.responsavel)} ${d.checklist.map(c => c.texto).join(' ')}`).includes(s)))
    .sort((a, b) => (demAberta(b) - demAberta(a)) || (a.prazo || '9999').localeCompare(b.prazo || '9999'));
}
function demToolbar(vista) {
  const resps = [...new Set(demList().map(d => d.responsavel).filter(Boolean))];
  return `<div class="toolbar">
    <label class="search">${ic('search', 16)}<input id="demSearch" placeholder="Buscar demanda, etapa, processo…  ( / )" value="${esc(ui.demSearch)}"></label>
    <select class="pill" id="demResp"><option value="">Todos os responsáveis</option>${resps.map(r => `<option value="${esc(r)}" ${ui.demResp === r ? 'selected' : ''}>${esc(respNome(r))}</option>`).join('')}<option value="-" ${ui.demResp === '-' ? 'selected' : ''}>Sem responsável</option></select>
    ${setorFiltro('demSetor', ui.demSetor)}
    <select class="pill" id="demStatus"><option value="">Todas as situações</option><option value="abertas" ${ui.demStatus === 'abertas' ? 'selected' : ''}>Abertas</option><option value="atrasadas" ${ui.demStatus === 'atrasadas' ? 'selected' : ''}>Atrasadas</option>${Object.entries(DEM_STATUS).map(([k, v]) => `<option value="${k}" ${ui.demStatus === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <div class="seg">${[['quadro', 'Quadro'], ['lista', 'Lista']].map(([k, v]) => `<button class="${vista === k ? 'on' : ''}" onclick="ui.demVista='${k}';location.hash='demandas';render()">${v}</button>`).join('')}<button class="${vista === 'gantt' ? 'on' : ''}" onclick="location.hash='gantt'">Gráfico de Gantt</button></div>
    <div class="grow"></div><button class="btn" onclick="demHistorico()">${ic('historico', 16)} Histórico</button><button class="btn primary" onclick="demandaForm()">${ic('plus', 16)} Nova demanda</button></div>`;
}
function wireDemToolbar() {
  const s = $('#demSearch');
  s.oninput = () => { ui.demSearch = s.value; const p = s.selectionStart; render(); const n = $('#demSearch'); n.focus(); n.setSelectionRange(p, p); };
  $('#demResp').onchange = e => { ui.demResp = e.target.value; render(); };
  $('#demStatus').onchange = e => { ui.demStatus = e.target.value; render(); };
  $('#demSetor').onchange = e => { ui.demSetor = e.target.value; render(); };
}
/** Resumo gráfico das demandas (usado também na página inicial e no modo TV). */
function demResumo(list = demList()) {
  const ab = list.filter(demAberta), atr = list.filter(demAtrasada);
  const mes = todayISO().slice(0, 7), concMes = list.filter(d => d.status === 'concluida' && (d.concluidaEm || '').startsWith(mes)).length;
  const media = ab.length ? sum(ab, demPct) / ab.length : 0;
  const porSt = Object.keys(DEM_STATUS).filter(k => k !== 'cancelada').map(k => ({ k, n: list.filter(d => d.status === k).length }));
  const tot = sum(porSt, 'n') || 1;
  const porResp = {}; ab.forEach(d => { const r = d.responsavel || ''; (porResp[r] ??= []).push(d); });
  return { ab, atr, concMes, media, porSt, tot, porResp };
}
function demChartsHtml(R) {
  const stack = `<div class="stack" style="height:22px">${R.porSt.filter(x => x.n).map(x => `<i style="width:${x.n / R.tot * 100}%;background:${DEM_COR[x.k]}" data-tip="${esc(`<b class="t">${DEM_STATUS[x.k]}</b>${tipRow('', 'Demandas', x.n)}`)}"></i>`).join('')}</div>
    <div class="legend-row" style="margin-top:10px">${R.porSt.map(x => `<span><i style="background:${DEM_COR[x.k]}"></i>${DEM_STATUS[x.k]} · <b>${x.n}</b></span>`).join('')}</div>`;
  const resp = Object.entries(R.porResp).sort((a, b) => b[1].length - a[1].length).map(([r, ds]) => {
    const p = sum(ds, demPct) / ds.length, at = ds.filter(demAtrasada).length;
    return `<div class="bar-row"><div class="top"><b>${esc(respNome(r))}</b><span>${ds.length} aberta(s)${at ? ` · <b style="color:var(--bad-ink)">${at} atrasada(s)</b>` : ''} · <b style="color:var(--ink)">${fp(p)}</b></span></div><div class="stack"><i style="width:${p * 100}%;background:var(--good)"></i></div></div>`;
  }).join('') || '<div class="empty"><b>Nenhuma demanda aberta</b></div>';
  return { stack, resp };
}
/** Etapas no cartão: agrupadas por checklist (se houver mais de um), até 6 visíveis. */
function demChkCard(d) {
  let resto = 6, ocultas = 0;
  const linha = c => `<label class="chk ${c.feito ? 'done' : ''}"><input type="checkbox" ${c.feito ? 'checked' : ''} onchange="toggleEtapa('${d.id}','${c.id}')"> <span class="chk-t">${esc(c.texto)}</span>${etapaChip(c)}</label>`;
  const html = d.listas.map(l => {
    const its = d.checklist.filter(c => c.lista === l.id); if (!its.length) return '';
    const vis = its.slice(0, Math.max(0, resto)); resto -= vis.length; ocultas += its.length - vis.length;
    return (d.listas.length > 1 ? `<div class="dem-chk-l">${esc(l.nome)} <span>${its.filter(c => c.feito).length}/${its.length}</span></div>` : '') + vis.map(linha).join('');
  }).join('');
  return `<div class="dem-chk">${html}${ocultas ? `<small class="muted">+${ocultas} etapa(s)</small>` : ''}</div>`;
}
function demCard(d) {
  const p = demPct(d), feitos = d.checklist.filter(c => c.feito).length;
  const ata = d.ataId ? Store.get('atas', d.ataId) : null;
  return `<div class="dem-card prior-${d.prioridade} ${demAtrasada(d) ? 'late' : ''}" onclick="if(!event.target.closest('input,select,button'))demandaForm('${d.id}')">
    <div class="dem-top"><b>${esc(d.titulo)}</b>${d.prioridade === 'alta' || d.prioridade === 'urgente' ? `<span class="chip ${d.prioridade === 'urgente' ? 'bad' : 'warn'}">${DEM_PRIOR[d.prioridade]}</span>` : ''}</div>
    <div class="dem-meta"><span>${ic('user', 13)} ${esc(respNome(d.responsavel))}</span>${ata ? `<span>${ic('atas', 13)} ${esc(arpTitulo(ata.ata))}</span>` : ''}</div>
    ${d.setores.length ? `<div class="dem-meta">${setorChips(d.setores)}</div>` : ''}
    <div class="dem-meta">${prazoChip(d)}${d.checklist.length ? `<span class="chip">${ic('check', 12)} ${feitos}/${d.checklist.length}</span>` : ''}${etapasVencidas(d).length ? `<span class="chip bad">${ic('alert', 12)} ${etapasVencidas(d).length} etapa(s) vencida(s)</span>` : ''}</div>
    <div class="progress" style="margin-top:10px;height:6px"><i style="width:${p * 100}%;background:${DEM_COR[d.status]}"></i></div>
    ${d.checklist.length && demAberta(d) ? demChkCard(d) : ''}
  </div>`;
}
function renderDemandas() {
  const vista = ui.demVista === 'lista' ? 'lista' : 'quadro';
  const list = demFiltradas(), R = demResumo(demList()), ch = demChartsHtml(R);
  const kpi = (lbl, val, foot, cls = '') => `<div class="card kpi ${cls}"><div class="lbl">${lbl}</div><div class="val">${val}</div><div class="foot">${foot}</div></div>`;
  let corpo;
  if (!demList().length) corpo = `<div class="card empty" style="padding:56px"><b>Nenhuma demanda cadastrada</b>Crie a primeira com responsável, prazo e checklist.<div style="margin-top:16px"><button class="btn primary" onclick="demandaForm()">${ic('plus', 16)} Nova demanda</button></div></div>`;
  else if (vista === 'quadro') {
    const cols = ['afazer', 'andamento', 'aguardando', 'concluida'];
    corpo = `<div class="kanban">${cols.map(k => { const ds = list.filter(d => d.status === k); return `<div class="kcol"><div class="kcol-h"><span class="dot" style="color:${DEM_COR[k]}"></span>${DEM_STATUS[k]}<span class="badge">${ds.length}</span></div>${ds.map(demCard).join('') || '<div class="muted" style="font-size:12.5px;padding:8px">—</div>'}</div>`; }).join('')}</div>`;
  } else {
    corpo = `<div class="card" style="padding:0"><div class="table-wrap" style="border:0"><table class="tbl"><thead><tr><th>Demanda</th><th>Setor(es)</th><th>Responsável</th><th>Início</th><th>Prazo</th><th>Situação</th><th style="min-width:120px">Progresso</th></tr></thead><tbody>
      ${list.map(d => `<tr style="cursor:pointer" onclick="if(!event.target.closest('select'))demandaForm('${d.id}')"><td><b>${esc(d.titulo)}</b>${d.processo ? `<small>${esc(d.processo)}</small>` : ''}</td><td>${setorChips(d.setores) || '—'}</td><td>${esc(respNome(d.responsavel))}</td><td>${fmtDate(d.inicio)}</td><td>${prazoChip(d)}</td>
        <td><select class="inline" style="background:${DEM_COR[d.status]}22" onchange="setDemStatus('${d.id}',this.value)">${Object.entries(DEM_STATUS).map(([k, v]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td><div class="cell-bar"><i style="width:${demPct(d) * 100}%;background:${DEM_COR[d.status]}"></i></div><small>${fp(demPct(d))}</small></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Nenhuma demanda encontrada.</td></tr>'}
      </tbody></table></div></div>`;
  }
  $('#view').innerHTML = `${demToolbar(vista)}
    <div class="grid kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
      ${kpi('Demandas abertas', R.ab.length, `${demList().length} no total`)}
      ${kpi('Atrasadas', R.atr.length, R.atr.length ? 'precisam de atenção' : 'nenhuma atrasada', R.atr.length ? 'kpi-bad' : '')}
      ${kpi('Concluídas no mês', R.concMes, new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}
      ${kpi('% médio concluído', fp(R.media), 'das demandas abertas')}
    </div>
    <div class="grid dash">
      <div class="card s6"><div class="card-head"><div><h3>Demandas por situação</h3><p>Todas as demandas, exceto canceladas</p></div></div>${ch.stack}</div>
      <div class="card s6"><div class="card-head"><div><h3>% concluído por responsável</h3><p>Média das demandas abertas (pela checklist)</p></div></div><div class="bars">${ch.resp}</div></div>
    </div>
    <div class="section-title">${vista === 'quadro' ? 'Quadro' : 'Lista'} · ${list.length} demanda(s)</div>${corpo}`;
  wireDemToolbar();
}

/* ---------------- Gantt semanal ---------------- */
const dOf = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const isoOf = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const mondayOf = dt => { const x = new Date(dt); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
/**
 * Gantt por semanas: cada semana é um quadrado e a demanda ocupa as semanas
 * inteiras em que acontece (da semana do início até a semana do prazo).
 */
function ganttHtml(list, { maxSemanas = 52, compacto = false } = {}) {
  const items = list.filter(d => d.status !== 'cancelada' && (d.inicio || d.prazo));
  if (!items.length) return `<div class="empty"><b>Nenhuma demanda com datas</b>Informe início e prazo para ver o cronograma.</div>`;
  const SEM = 7 * 864e5, hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const st = d => mondayOf(dOf(d.inicio || d.prazo)), en = d => mondayOf(dOf(d.prazo || d.inicio));
  const semHoje = mondayOf(hoje);
  // período: das demandas, com no mínimo 6 semanas antes e 30 depois de hoje
  let ini = new Date(Math.min(...items.map(d => +st(d)), +semHoje - (compacto ? 2 : 6) * SEM));
  const fim = new Date(Math.max(...items.map(d => +en(d)), +semHoje + (compacto ? 10 : 30) * SEM));
  let semanas = Math.round((fim - ini) / SEM) + 1;
  if (semanas > maxSemanas) { ini = new Date(Math.max(+ini, +semHoje - 8 * SEM)); semanas = Math.min(maxSemanas, Math.round((fim - ini) / SEM) + 1); }
  const idx = dt => Math.round((dt - ini) / SEM);
  const cols = Array.from({ length: semanas }, (_, i) => new Date(+ini + i * SEM));
  const iHoje = idx(semHoje);
  const meses = []; cols.forEach((c, i) => { const k = c.getFullYear() * 12 + c.getMonth(); if (!meses.length || meses[meses.length - 1].k !== k) meses.push({ k, i, n: 1, t: c.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '') }); else meses[meses.length - 1].n++; });
  const headMes = meses.map(m => `<div class="g-mes" style="grid-column:${m.i + 1} / span ${m.n}">${m.n > 1 ? esc(m.t) : ''}</div>`).join('');
  const head = cols.map((c, i) => `<div class="g-wk ${i === iHoje ? 'now' : ''}" title="Semana de ${fmtDate(isoOf(c))}">${String(c.getDate()).padStart(2, '0')}/${String(c.getMonth() + 1).padStart(2, '0')}</div>`).join('');
  const rows = items.sort((a, b) => st(a) - st(b) || en(a) - en(b)).map(d => {
    let a = idx(st(d)), b = idx(en(d)); if (b < 0 || a >= semanas) return '';
    a = Math.max(0, a); b = Math.min(semanas - 1, b);
    const p = demPct(d), cor = demAtrasada(d) ? 'var(--bad)' : DEM_COR[d.status];
    const tip = `<b class="t">${esc(d.titulo)}</b>${tipRow('', 'Responsável', esc(respNome(d.responsavel)))}${d.setores.length ? tipRow('', 'Setor', esc(d.setores.join(', '))) : ''}${tipRow('', 'Período', `${fmtDate(d.inicio)} → ${fmtDate(d.prazo)}`)}${tipRow('', 'Situação', demAtrasada(d) ? 'Atrasada' : DEM_STATUS[d.status])}${tipRow('', 'Concluído', fp(p))}`;
    return `<div class="g-row"><div class="g-name" ${compacto ? '' : `onclick="demandaForm('${d.id}')"`} title="${esc(d.titulo)}"><b>${esc(d.titulo)}</b><small>${esc(respNome(d.responsavel))}</small></div>
      <div class="g-track"><div class="g-now" style="left:calc(${iHoje} * var(--w))"></div>
        <div class="g-bar" style="left:calc(${a} * var(--w));width:calc(${b - a + 1} * var(--w));--c:${cor}" data-tip="${esc(tip)}" ${compacto ? '' : `onclick="demandaForm('${d.id}')"`}><i style="width:${p * 100}%"></i>${b - a >= 1 ? `<span>${fp(p)}</span>` : ''}</div></div></div>`;
  }).join('');
  return `<div class="gantt ${compacto ? 'compact' : ''}" style="--n:${semanas}"><div class="g-inner">
    <div class="g-row g-head g-head-m"><div class="g-name"></div><div class="g-weeks">${headMes}</div></div>
    <div class="g-row g-head"><div class="g-name">Demanda</div><div class="g-weeks">${head}</div></div>${rows}</div></div>`;
}function renderGantt() {
  const list = demFiltradas();
  $('#view').innerHTML = `${demToolbar('gantt')}<div class="card"><div class="card-head"><div><h3>Gráfico de Gantt</h3><p>Cada quadrado é uma semana (segunda a domingo). A demanda ocupa as semanas inteiras entre início e prazo; a coluna destacada é a semana atual e o preenchimento mais escuro é o % concluído.</p></div>
    <div class="legend-row">${Object.entries(DEM_STATUS).filter(([k]) => k !== 'cancelada').map(([k, v]) => `<span><i style="background:${DEM_COR[k]}"></i>${v}</span>`).join('')}<span><i style="background:var(--bad)"></i>Atrasada</span></div></div>
    ${ganttHtml(list)}</div>`;
  wireDemToolbar();
}
