'use strict';
/* =====================================================================
   Cadastro automático a partir de PDF (ARP, Nota de Empenho, OF)
   ---------------------------------------------------------------------
   1. Lê o texto do PDF no próprio navegador (pdf.js). Nada é enviado
      para servidores.
   2. Se o PDF for uma imagem escaneada (sem texto), usa OCR (Tesseract)
      — mais lento, também no navegador.
   3. Reconhece os campos e abre o formulário PREENCHIDO para conferência.
      Nada é gravado sem você revisar e clicar em Salvar.
   ===================================================================== */
const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

const _scripts = {};
function loadScript(src) {
  return _scripts[src] ??= new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete _scripts[src]; rej(new Error('Não foi possível carregar ' + src.split('/').pop() + ' (verifique a internet).')); }; document.head.appendChild(s); });
}
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const brNum = s => parseNum(String(s).replace(/\s/g, ''));
const brDate = s => { const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s || ''); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const MONEY = '(\\d{1,3}(?:\\.\\d{3})*,\\d{2})';
const CNPJ_RE = /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g;
const soDig = s => String(s || '').replace(/\D/g, '');
const unidadeDe = u => { const x = norm2(u).replace(/\.$/, ''); return /^(und|unid|un|unidade)$/.test(x) ? 'un' : /^(m2|m²)$/.test(x) ? 'm²' : /^(m3|m³)$/.test(x) ? 'm³' : /^(pc|pç|peca)$/.test(x) ? 'pç' : x === 'cj' ? 'conjunto' : x; };
const tokens = s => new Set(norm2(s).split(/[^a-z0-9]+/).filter(w => w.length > 2));
function simil(a, b) { const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(w => B.has(w) && n++); return n / Math.min(A.size, B.size); }

/* ---------------- extração do texto ---------------- */
/** Retorna { texto, linhas, ocr }. texto = ordem de leitura do PDF; linhas = linhas visuais. */
async function lerPdf(file, prog = () => { }) {
  await loadScript(PDFJS_URL);
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const partes = [], linhas = [];
  let worker = null, ocr = false;
  try {
    for (let p = 1; p <= pdf.numPages; p++) {
      prog(`Lendo texto · página ${p} de ${pdf.numPages}`);
      const page = await pdf.getPage(p), tc = await page.getTextContent();
      const txt = tc.items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('');
      // página "imagem": quase sem texto (só rodapé/assinatura do SEI) → OCR desta página
      const util = txt.replace(SEI_RODAPE, '').replace(/\s/g, '');
      const ops = util.length < 400 ? await page.getOperatorList() : null;
      const temImagem = ops && ops.fnArray.some(f => f === pdfjsLib.OPS.paintImageXObject || f === pdfjsLib.OPS.paintJpegXObject);
      if (temImagem) {
        ocr = true;
        if (!worker) {
          prog('Carregando OCR (primeira vez pode levar alguns segundos)…');
          await loadScript(TESSERACT_URL);
          worker = await Tesseract.createWorker('por', 1, { logger: m => m.status === 'recognizing text' && prog(`Reconhecendo texto (OCR) · página ${p} · ${Math.round(m.progress * 100)}%`) });
        }
        const vp = page.getViewport({ scale: 2.5 });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        const { data } = await worker.recognize(cv);
        partes.push(data.text + '\n' + txt); linhas.push(...data.text.split('\n'));
        continue;
      }
      partes.push(txt);
      // linhas visuais (agrupa pedaços na mesma altura)
      const its = tc.items.filter(i => i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], h: Math.abs(i.transform[3]) || 8 })).sort((a, b) => b.y - a.y || a.x - b.x);
      const ls = [];
      its.forEach(it => { const L = ls.find(l => Math.abs(l.y - it.y) < Math.max(2, it.h * 0.45)); L ? L.i.push(it) : ls.push({ y: it.y, i: [it] }); });
      ls.forEach(l => linhas.push(l.i.sort((a, b) => a.x - b.x).map(i => i.s).join(' ')));
    }
  } finally { if (worker) await worker.terminate(); }
  return { texto: partes.join('\n'), linhas, ocr };
}
function tipoDoc(t) {
  const x = norm2(t.slice(0, 4000));
  if (/ata de registro de precos/.test(x) && !/nota de empenho/.test(x.slice(0, 600))) return 'arp';
  if (/nota de empenho/.test(x)) return 'ne';
  if (/ordem de fornecimento/.test(x)) return 'of';
  return null;
}

/* ---------------- ARP ---------------- */
// rodapé das páginas do SEI: "Ata de Registro de Preços 17 (2567336) SEI 0019268-12.2025.8.23.8000 / pg. 5"
const SEI_RODAPE = /[A-ZÀ-Úa-zà-ú][\wÀ-ú ]{2,60}?\s*\d*\s*\(\d{6,8}\)\s*SEI\s+[\d.\-]+\s*\/\s*pg\.\s*\d+/g;
function parseARP(texto) {
  const flat = texto.replace(/\s+/g, ' ').replace(SEI_RODAPE, ' ').replace(/\s+/g, ' '), av = [];
  const a = {};
  let m = /ATA DE REGISTRO DE PRE[ÇC]OS\s*N[º°o.]*\s*(\d+)(?:\s*\/\s*(\d{4}))?(?:\s*,?\s*DE\s+(\d{1,2})\s+DE\s+([A-ZÇa-zç]+)\s+DE\s+(\d{4}))?/i.exec(flat);
  if (m) {
    a.numero = `${m[1]}/${m[2] || m[5] || new Date().getFullYear()}`;
    const mi = m[4] ? MESES.indexOf(norm2(m[4])) : -1;
    if (mi >= 0) a.dataAssinatura = `${m[5]}-${String(mi + 1).padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  if ((m = /Procedimento Administrativo\s*n?\.?\s*[º°o]?\s*([\d.\-]{10,})/i.exec(flat) || /SEI\s+([\d]{7}-[\d.\-]+)/.exec(flat))) a.processo = m[1].replace(/\.$/, '');
  if ((m = /Preg[ãa]o\s+Eletr[ôo]nico\s*n?\.?\s*[º°o]?\s*(\d+\s*\/\s*\d{4})/i.exec(flat))) a.pregao = m[1].replace(/\s/g, '');
  if ((m = /^\s*O\s+(.+?)\s*,\s*com sede/im.exec(texto) || /\bO\s+([A-ZÇÃÁÉÍÓÚÂÊÔ ]{10,80}?)\s*,\s*com sede/.exec(flat))) a.orgao = m[1].trim().toLowerCase().split(/\s+/).map((w, i) => i && /^(de|do|da|dos|das|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  if ((m = /DO OBJETO\s*1\.1\.?\s*(.+?)(?:\s*,?\s*conforme\s+Termo|\s+2\.\s*DAS)/i.exec(flat))) {
    let o = m[1].replace(/^r\s?egistro de pre[çc]os para (a )?(eventual )?/i, '').replace(/[.,;\s]+$/, '');
    a.objeto = o.charAt(0).toUpperCase() + o.slice(1);
  }
  const campo = (rot, ate) => { const r = new RegExp(rot + '\\s*:\\s*(.+?)\\s*(?=' + ate + '|$)', 'i').exec(flat); return r ? r[1].trim().replace(/[\s\-–/]+$/, '') : ''; };
  a.fornecedor = campo('EMPRESA', 'CNPJ|ENDERE');
  a.cnpj = (campo('CNPJ', 'ENDERE|REPRESENT|TELEFONE').match(CNPJ_RE) || [''])[0];
  a.endereco = campo('ENDERE[ÇC]O(?: COMPLETO)?', 'REPRESENTANTE|TELEFONE|E-MAIL');
  a.representante = campo('REPRESENTANTE', 'TELEFONE|E-MAIL|PRAZO');
  a.telefone = campo('TELEFONE', '/\\s*E-MAIL|E-MAIL|PRAZO');
  a.email = (flat.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0].replace(/\.$/, '');
  if ((m = /PRAZO DE ENTREGA\s*:\s*(.+?)(?:\.\s|ITEM\s+1\b)/i.exec(flat))) a.prazoEntrega = m[1].replace(/^O fornecedor dispor[áa] do prazo de\s*/i, '').replace(/\s*\((?:[a-zç ]+)\)/i, '').replace(/\s+para entrega/i, '').trim().slice(0, 120);
  if ((m = /validade da Ata de Registro de Pre[çc]os ser[áa] de\s*([^,]+?)\s*,?\s*(contad[oa]s?[^.]{0,140})/i.exec(flat))) av.push(`Vigência: ${m[1]} ${m[2]}. Informe as datas de início e de validade.`);
  else av.push('Informe as datas de início e de validade da ARP.');

  // itens: "... <descrição> Und. 5 R$ 2.351,36 R$ 11.756,80"
  const itens = [];
  const re = new RegExp(`([A-Za-zÀ-ú²³]{1,12}\\.?)\\s+(\\d+(?:[.,]\\d+)?)\\s+R\\$\\s*${MONEY}\\s+R\\$\\s*${MONEY}`, 'g');
  let last = 0;
  while ((m = re.exec(flat))) {
    const qt = brNum(m[2]), pu = brNum(m[3]), tot = brNum(m[4]);
    if (!(qt > 0 && Math.abs(qt * pu - tot) < 0.06)) continue;
    // a descrição começa depois do último cabeçalho da tabela ("Item Descrição Und. Qtd." ou "...Unitário Total")
    const trecho = flat.slice(last, m.index);
    let ini = 0;
    for (const h of trecho.matchAll(/Descri[çc][ãa]o\s+Und\.?\s+Qtd\.?(?:\s+(?:Valor\s+)?Unit[áa]rio\s+(?:Valor\s+)?Total)?|Unit[áa]rio\s+(?:Valor\s+)?Total/gi)) ini = h.index + h[0].length;
    let desc = trecho.slice(ini).trim().replace(/^(\d{1,3})\s+/, '').replace(/\s*Valor Total.*$/i, '');
    last = re.lastIndex;
    itens.push({ descricao: desc, nome: shortName(desc), unidade: unidadeDe(m[1]), quantidade: qt, preco: pu });
  }
  if (!itens.length) av.push('Não reconheci os itens: cadastre-os manualmente ou use “Colar do Excel”.');
  else av.push(`${itens.length} item(ns) reconhecido(s). Confira descrições — o PDF pode juntar textos de colunas vizinhas.`);
  const tg = /Valor Total do (?:GRUPO|LOTE|ATA)[^R]*R\$\s*([\d.]+,\d{2})/i.exec(flat);
  const valorPdf = tg ? brNum(tg[1]) : 0;
  if (valorPdf && Math.abs(valorPdf - sum(itens, i => i.quantidade * i.preco)) > 0.05) av.push(`O total do PDF (${fm(valorPdf)}) difere da soma dos itens lidos — confira.`);
  return { ata: a, itens, avisos: av, valorPdf };
}

/* ---------------- NE / OF: itens com quantidade e preço ---------------- */
function parseLinhasItens(texto) {
  // remove rodapé do SEI e ruídos típicos do OCR (bordas de tabela lidas como | [ ] —)
  const flat = texto.replace(/\s+/g, ' ').replace(SEI_RODAPE, ' ').replace(/[|\[\]{}—–]/g, ' ').replace(/\s+/g, ' '), out = [];
  const re = new RegExp(`(?:^|\\s)(\\d{1,3})\\s+(UND|UNID|UN|M²|M2|M3|M³|M|KG|CX|PÇ|PC|PAR|L|KIT|CJ|RL|PCT|SV|SERV)\\.?\\s+(\\d+(?:[.,]\\d+)?)\\s+(.+?)\\s+${MONEY}\\s+${MONEY}(?=\\s|$)`, 'gi');
  let m;
  while ((m = re.exec(flat))) {
    const qt = brNum(m[3]), pu = brNum(m[5]), tot = brNum(m[6]);
    if (qt > 0 && Math.abs(qt * pu - tot) < 0.06) out.push({ n: +m[1], unidade: unidadeDe(m[2]), quantidade: qt, preco: pu, total: tot, desc: m[4].trim() });
    else re.lastIndex = m.index + m[1].length + 1;
  }
  return out;
}
/** Escolhe a ARP que corresponde ao documento (CNPJ do fornecedor + preços). */
function acharAta(texto, linhas) {
  const cnpjs = (texto.match(CNPJ_RE) || []).map(soDig);
  let best = null, bs = 0;
  atasList().forEach(s => {
    let sc = cnpjs.includes(soDig(s.ata.cnpj)) && s.ata.cnpj ? 5 : 0;
    linhas.forEach(l => { if (s.itens.some(it => Math.abs(it.preco - l.preco) < 0.006)) sc += 2; });
    if (state && state.ataId === s.ataId) sc += 0.5;
    if (sc > bs) { bs = sc; best = s; }
  });
  return bs >= 2 ? best : null;
}
function casarItens(s, linhas, av) {
  const quantidades = {};
  linhas.forEach(l => {
    const cands = s.itens.filter(it => Math.abs(it.preco - l.preco) < 0.006);
    let it = null;
    if (cands.length === 1) it = cands[0];
    else {
      // vários itens com o mesmo preço (ou nenhum): decide pela semelhança da descrição
      const best = (cands.length ? cands : s.itens).map(x => ({ x, sc: simil(x.descricao || x.nome, l.desc) })).sort((a, b) => b.sc - a.sc)[0];
      if (best && (cands.length || best.sc >= 0.35)) it = best.x;
    }
    if (!it) { av.push(`Linha ${l.n} (“${l.desc.slice(0, 60)}…”, ${fq(l.quantidade)} × ${fm(l.preco)}) não corresponde a nenhum item da ARP ${s.ata.numero}.`); return; }
    if (Math.abs(it.preco - l.preco) >= 0.006) av.push(`Linha ${l.n}: preço ${fm(l.preco)} difere do registrado no item ${it.id} (${fm(it.preco)}).`);
    quantidades[it.id] = r2((quantidades[it.id] || 0) + l.quantidade);
  });
  return quantidades;
}
async function escolherAta(msg) {
  const atas = atasList(); if (!atas.length) { toast('Cadastre a ARP antes de importar este documento.', 'bad'); return null; }
  return new Promise(res => {
    modalOnClose = () => res(null);
    openModal({
      title: 'Qual ARP?', sub: msg, dismissable: true,
      body: `<label class="field"><span>Ata de Registro de Preços</span><select id="eAta">${atas.map(s => `<option value="${s.ataId}" ${state?.ataId === s.ataId ? 'selected' : ''}>ARP ${esc(s.ata.numero)} — ${esc(s.ata.fornecedor || s.ata.objeto)}</option>`).join('')}</select></label>`,
      foot: `<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="eOk">Continuar</button>`,
      onMount: m => { $('#eOk', m).onclick = () => { const id = $('#eAta', m).value; modalOnClose = null; closeModal(); res(Store.get('atas', id)); }; }
    });
  });
}
function parseNE(texto) {
  const flat = texto.replace(/\s+/g, ' '), av = [];
  const r = {};
  let m = /(\d{1,6}\s*\/\s*20\d{2})\s+(\d{2}\/\d{2}\/\d{4})/.exec(flat)                                   // "984/2026 09/11/2026"
    || /N[ÚU]MERO\s*:?\s*(\d{1,6}\s*\/\s*20\d{2})/i.exec(flat);
  if (m) { r.numero = m[1].replace(/\s/g, ''); r.data = brDate(m[2] || ''); }
  if (!r.data && (m = /DATA\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i.exec(flat))) r.data = brDate(m[1]);
  if ((m = /SEI\s+(\d{7}-\d{2}\.\d{4}[\d.]*)/.exec(flat))) r.processo = m[1].replace(/\.$/, '');
  if ((m = /VALOR\s*R[S$]\s*:?\s*(?:\S+\s+){0,3}?(\d{1,3}(?:\.\d{3})*,\d{2})/i.exec(flat.replace(/[|\[\]]/g, ' ')) || /VALOR EMPENHADO\s*R[S$]?.{0,60}?\d,\d{2}\)?\s+(\d{1,3}(?:\.\d{3})*,\d{2})/i.exec(flat))) r.valorPdf = brNum(m[1]);
  if (!r.numero) av.push('Não encontrei o número da NE.');
  return { ...r, avisos: av };
}

/* ---------------- fluxo principal ---------------- */
function importarPdf(tipo) { pickFile('.pdf', f => importarPdfArquivo(f, tipo)); }
async function importarPdfArquivo(file, tipo = null) {
  if (!Store.canWrite()) { toast('Sem conexão com a nuvem.', 'bad'); return; }
  openModal({ title: 'Lendo PDF…', sub: esc(file.name), body: `<div class="pdf-prog"><div class="spinner"></div><span id="pProg">Carregando leitor de PDF…</span></div><p class="muted" style="font-size:12.5px">O arquivo é lido aqui no seu navegador — não é enviado a nenhum servidor.</p>` });
  const prog = t => { const e = $('#pProg'); if (e) e.textContent = t; };
  let lido;
  try { lido = await lerPdf(file, prog); }
  catch (e) { closeModal(); console.error(e); toast('Não foi possível ler o PDF: ' + e.message, 'bad'); return; }
  closeModal();
  tipo = tipo || tipoDoc(lido.texto);
  if (!tipo) { toast('Não reconheci o tipo de documento (ARP, nota de empenho ou OF). Use os botões de importação específicos.', 'bad'); return; }
  const ocrAviso = lido.ocr ? 'PDF escaneado: o texto foi lido por OCR e pode ter erros. Confira números e quantidades.' : null;

  if (tipo === 'arp') {
    const r = parseARP(lido.texto);
    if (ocrAviso) r.avisos.unshift(ocrAviso);
    if (r.ata.numero && atasList(true).some(s => norm(s.ata.numero) === norm(r.ata.numero))) r.avisos.unshift(`A ARP ${r.ata.numero} já está cadastrada.`);
    novaAtaForm(r); return;
  }
  const linhas = parseLinhasItens(lido.texto.length > 80 ? lido.texto : lido.linhas.join('\n'));
  let s = acharAta(lido.texto, linhas);
  if (!s) s = await escolherAta(linhas.length ? 'Não identifiquei a ARP automaticamente pelos preços/CNPJ.' : 'Não reconheci os itens no PDF; escolha a ARP e preencha as quantidades.');
  if (!s) return;
  const av = ocrAviso ? [ocrAviso] : [];
  if (tipo === 'ne') {
    const r = parseNE(lido.texto);
    av.push(...r.avisos, `ARP identificada: ${s.ata.numero}${s.ata.fornecedor ? ' — ' + s.ata.fornecedor : ''}.`);
    if (!linhas.length) av.push('Não reconheci as linhas de itens; preencha as quantidades.');
    const quantidades = withState(s, () => casarItens(s, linhas, av));
    if (r.numero && s.empenhos.some(e => norm(e.numero) === norm(r.numero))) av.unshift(`A NE ${r.numero} já está cadastrada nesta ARP.`);
    openAta(s.ataId, 'empenhos');
    empenhoForm(null, { ...r, quantidades, avisos: av });
  } else {
    // OF — leitura genérica (campos específicos a definir)
    const flat = lido.texto.replace(/\s+/g, ' ');
    const num = /ORDEM DE FORNECIMENTO\s*N?[º°o.]*\s*:?\s*(\d{1,4}\s*\/\s*\d{4})/i.exec(flat)?.[1]?.replace(/\s/g, '');
    const neNum = /(?:NOTA DE EMPENHO|EMPENHO|NE)\s*N?[º°o.]*\s*:?\s*(\d{1,6}\s*\/\s*\d{4})/i.exec(flat)?.[1]?.replace(/\s/g, '');
    const e = neNum && s.empenhos.find(x => norm(x.numero) === norm(neNum));
    av.push(`ARP identificada: ${s.ata.numero}.`, e ? `NE ${e.numero} identificada.` : 'Escolha a nota de empenho.');
    const quantidades = withState(s, () => casarItens(s, linhas, av));
    openAta(s.ataId, 'ordens');
    if (!s.empenhos.length) { toast('Esta ARP ainda não tem nota de empenho.', 'bad'); return; }
    ofForm(null, { empenhoId: e?.id, pre: { numero: num, data: brDate(/(?:EMISS[ÃA]O|DATA)\s*:?\s*(\d{2}\/\d{2}\/\d{4})/i.exec(flat)?.[1]), quantidades, avisos: av } });
  }
}
