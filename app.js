import { S, state, start, onChange, save, saveFields, del, entrar, criarConta, esqueciSenha, sair, criarFamilia, salvarFamilia, salvarFoto, lerFoto, apagarFoto, setOnError, COLS } from './data.js';

/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isN = v => v !== '' && v != null && !isNaN(+v);
const num = (v, d = 0) => isN(v) ? (+v).toLocaleString('pt-BR', { maximumFractionDigits: d }) : '';
const brl = v => isN(v) ? (+v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '';
const pad = n => String(n).padStart(2, '0');
const fmtD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoje = () => fmtD(new Date());
const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmtD(d); };
const diff = s => s ? Math.round((parse(s) - parse(hoje())) / 864e5) : null;
const dt = s => { if (!s) return ''; const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : m ? `${m}/${y}` : esc(s); };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesNome = m => { const [y, mm] = m.split('-'); return `${MESES[+mm - 1]}/${y}`; };
const mesAtual = () => hoje().slice(0, 7);
const fimMes = m => { const [y, mm] = m.split('-').map(Number); return fmtD(new Date(y, mm, 0)); };
const safraDe = s => { const d = parse(s), y = d.getFullYear(); return d.getMonth() >= 6 ? `${y}/${pad((y + 1) % 100)}` : `${y - 1}/${pad(y % 100)}`; };
const safraAtual = () => safraDe(hoje());
const byDate = k => (a, b) => (a[k] || '').localeCompare(b[k] || '');
const byDateDesc = k => (a, b) => (b[k] || '').localeCompare(a[k] || '');
const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
const get = (c, id) => S[c].find(x => x.id === id);
const ativo = a => (a.status || 'Ativo') === 'Ativo';
const cmpNome = (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt', { numeric: true });
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ================= listas e constantes ================= */
const ESP = ['Bovino', 'Suíno', 'Aves', 'Equino', 'Cão', 'Gato', 'Ovino', 'Caprino', 'Outro'];
const CAT = {
  Bovino: ['Vaca em lactação', 'Vaca seca', 'Novilha', 'Bezerra', 'Bezerro', 'Touro', 'Boi / garrote'],
  Suíno: ['Matriz', 'Cachaço', 'Leitão', 'Engorda'], Aves: ['Poedeiras', 'Frangos de corte', 'Galo', 'Pintinhos'],
  Equino: ['Égua', 'Cavalo', 'Potro(a)'], Cão: ['Adulto', 'Filhote', 'Idoso'], Gato: ['Adulto', 'Filhote', 'Idoso'], x: ['Adulto', 'Filhote', 'Matriz', 'Reprodutor']
};
const FEM = ['Vaca em lactação', 'Vaca seca', 'Novilha', 'Bezerra', 'Matriz', 'Égua', 'Poedeiras'];
const GEST = { Bovino: 283, Suíno: 114, Equino: 340, Ovino: 150, Caprino: 150, Cão: 63, Gato: 65 };
const REPRO = ['Cio', 'Inseminação', 'Monta natural', 'Diagnóstico de prenhez', 'Secagem', 'Parto', 'Aborto / perda', 'Outro'];
const SAN = ['Vacina', 'Vermífugo', 'Antibiótico', 'Anti-inflamatório', 'Carrapaticida / mosquicida', 'Vitamina / mineral', 'Tratamento de mastite', 'Exame', 'Outro'];
const PET_VAC = [
  { n: 'V10 / V8 (polivalente)', m: /\bv ?(8|10|11)\b|polivalente|m[uú]ltipla|d[eé]ctupla|[oó]ctupla/i, d: 365, esp: 'Cão' },
  { n: 'V4 / V5 (felina)', m: /\bv ?(3|4|5)\b|felina|qu[aá]drupla|qu[ií]ntupla|tr[ií]plice felina/i, d: 365, esp: 'Gato' },
  { n: 'Antirrábica', m: /r[aá]bica|raiva/i, d: 365 },
  { n: 'Gripe canina', m: /gripe|tosse dos canis|bordetella/i, d: 365, esp: 'Cão' },
  { n: 'Giárdia', m: /gi[aá]rdia/i, d: 365, esp: 'Cão' },
  { n: 'Leishmaniose', m: /leish/i, d: 365, esp: 'Cão' },
  { n: 'Vermífugo', m: /verm/i, d: 90, tipo: 'Vermífugo' },
  { n: 'Antipulgas e carrapatos', m: /pulga|carrap|bravecto|nexgard|simparic|credeli|frontline|seresto/i, d: 30, tipo: 'Carrapaticida / mosquicida' }
];
const SUGEST_PROD = ['V10 (polivalente)', 'V8 (polivalente)', 'V4 felina', 'V5 felina', 'Antirrábica', 'Gripe canina', 'Giárdia', 'Leishmaniose', 'Vermífugo', 'Antipulgas e carrapatos',
  'Brucelose (B19)', 'Raiva bovina', 'Clostridioses (polivalente)', 'Leptospirose', 'IBR / BVD', 'Mastite', 'Ivermectina', 'Ocitocina'];
const isPet = a => a.especie === 'Cão' || a.especie === 'Gato';
const CATFIN = ['Leite', 'Grãos', 'Venda de animais', 'Compra de animais', 'Insumos lavoura', 'Ração e sal', 'Sanidade animal', 'Reprodução', 'Máquinas e combustível', 'Mão de obra', 'Energia e água', 'Arrendamento', 'Financiamento', 'Impostos e taxas', 'Outros'];
const TURNOS = [['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite']];
const LIM = { gordura: [3.0, null, '%'], proteina: [2.9, null, '%'], ccs: [null, 500, 'mil cél/mL'], cbt: [null, 300, 'mil UFC/mL'] };
const diasSec = () => +(state.familia && state.familia.diasSecagem) || 45;
const gestDe = a => a.especie === 'Bovino' ? (+(state.familia && state.familia.gestBovino) || 283) : (GEST[a.especie] || 283);
const femea = a => a.sexo === 'Fêmea' || FEM.includes(a.categoria);
const lactacao = a => ativo(a) && a.especie === 'Bovino' && a.categoria === 'Vaca em lactação';

const LBL = {
  animais: a => a ? (a.nome || '') + (a.brinco && a.brinco !== a.nome ? ` (${a.brinco})` : '') : '—',
  plantios: p => p ? `${p.talhao} · ${p.cultura || ''} ${p.safra || ''}` : '—',
  insumos: i => i ? i.nome : '—', maquinas: m => m ? m.nome : '—'
};

/* ================= esquemas dos formulários ================= */
const SC = {
  animais: { nome: 'animal', f: [
    { k: 'nome', l: 'Nome', req: 1 }, { k: 'brinco', l: 'Brinco / número' },
    { k: 'especie', l: 'Espécie', t: 'sel', o: ESP, def: () => 'Bovino' },
    { k: 'categoria', l: 'Categoria', t: 'sel', o: v => CAT[v.especie] || CAT.x },
    { k: 'raca', l: 'Raça' }, { k: 'sexo', l: 'Sexo', t: 'sel', o: ['Fêmea', 'Macho', 'Lote misto'] },
    { k: 'nascimento', l: 'Nascimento', t: 'date' },
    { k: 'quantidade', l: 'Quantidade (se for um lote, ex.: galinhas)', t: 'num' },
    { k: 'mae', l: 'Mãe' }, { k: 'pai', l: 'Pai / touro / sêmen' },
    { k: 'origem', l: 'Origem', t: 'sel', o: ['Nascido na propriedade', 'Comprado'] },
    { k: 'valorCompra', l: 'Valor de compra (R$)', t: 'num', show: v => v.origem === 'Comprado' },
    { k: 'status', l: 'Situação', t: 'sel', o: ['Ativo', 'Vendido', 'Morto', 'Doado'], def: () => 'Ativo' },
    { k: 'fotos', l: 'Fotos', t: 'fotos' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  reproducao: { nome: 'evento de reprodução', f: [
    { k: 'animalId', l: 'Animal', t: 'ref', ref: 'animais', req: 1, filtro: femea },
    { k: 'tipo', l: 'O que aconteceu', t: 'sel', o: REPRO, req: 1 },
    { k: 'data', l: 'Data', t: 'date', req: 1, def: hoje },
    { k: 'touro', l: 'Touro / sêmen', show: v => ['Inseminação', 'Monta natural'].includes(v.tipo) },
    { k: 'inseminador', l: 'Inseminador', show: v => v.tipo === 'Inseminação' },
    { k: 'resultado', l: 'Resultado', t: 'sel', o: ['Prenhe', 'Vazia'], show: v => v.tipo === 'Diagnóstico de prenhez', req: 1 },
    { k: 'tipoParto', l: 'Como foi o parto', t: 'sel', o: ['Normal', 'Com ajuda', 'Cesárea'], show: v => v.tipo === 'Parto' },
    { k: 'criaNome', l: 'Nome / brinco da cria', show: v => v.tipo === 'Parto' },
    { k: 'criaSexo', l: 'Sexo da cria', t: 'sel', o: ['Fêmea', 'Macho'], show: v => v.tipo === 'Parto' },
    { k: '_cria', l: 'Cadastrar a cria como novo animal', t: 'bool', newOnly: 1, show: v => v.tipo === 'Parto' },
    { k: 'custo', l: 'Custo (R$)', t: 'num' }, { k: 'obs', l: 'Observações', t: 'area' }],
    after(r, isNew) {
      const a = get('animais', r.animalId); if (!a) return;
      if (a.especie === 'Bovino' && r.tipo === 'Parto' && r.data >= (lastOf(a.id, ['Parto', 'Secagem'])?.data || '')) save('animais', { ...a, categoria: 'Vaca em lactação' });
      if (a.especie === 'Bovino' && r.tipo === 'Secagem') save('animais', { ...a, categoria: 'Vaca seca' });
      if (isNew && r._cria && r.criaNome) save('animais', { nome: r.criaNome, especie: a.especie, sexo: r.criaSexo || '', nascimento: r.data, mae: a.nome, pai: lastServ(a.id)?.touro || '', categoria: a.especie === 'Bovino' ? (r.criaSexo === 'Macho' ? 'Bezerro' : 'Bezerra') : '', origem: 'Nascido na propriedade', status: 'Ativo' });
    } },
  sanidade: { nome: 'vacina ou remédio', f: [
    { k: 'animalId', l: 'Animal', t: 'ref', ref: 'animais', req: 1, multiNew: 1 },
    { k: 'tipo', l: 'Tipo', t: 'sel', o: SAN, req: 1 }, { k: 'produto', l: 'Produto / vacina', req: 1, list: () => SUGEST_PROD },
    { k: 'dose', l: 'Dose (ex.: 5 mL)' }, { k: 'via', l: 'Via', t: 'sel', o: ['Subcutânea', 'Intramuscular', 'Intravenosa', 'Oral', 'Intramamária', 'Pour-on (dorso)', 'Outra'] },
    { k: 'data', l: 'Data', t: 'date', req: 1, def: hoje }, { k: 'proxima', l: 'Próxima dose / reforço', t: 'date' },
    { k: 'carenciaLeite', l: 'Carência do leite (dias)', t: 'num' }, { k: 'carenciaCarne', l: 'Carência da carne (dias)', t: 'num' },
    { k: 'custo', l: 'Custo por animal (R$)', t: 'num' }, { k: 'responsavel', l: 'Quem aplicou / veterinário' },
    { k: 'obs', l: 'Observações', t: 'area' }] },
  entregas: { nome: 'pagamento do laticínio', f: [
    { k: 'mes', l: 'Mês', t: 'month', req: 1, def: mesAtual }, { k: 'laticinio', l: 'Laticínio' },
    { k: 'litros', l: 'Litros entregues', t: 'num', req: 1 }, { k: 'preco', l: 'Preço por litro (R$)', t: 'num' },
    { k: 'bonificacao', l: 'Bonificações (R$)', t: 'num' }, { k: 'descontos', l: 'Descontos (frete, Funrural etc.) (R$)', t: 'num' },
    { k: 'situacao', l: 'Situação', t: 'sel', o: ['Em aberto', 'Recebido'], def: () => 'Em aberto' },
    { k: 'dataPagamento', l: 'Data do pagamento', t: 'date' }, { k: 'obs', l: 'Observações', t: 'area' }],
    extra: () => `<button type="button" class="btn sec full" id="usarProd">Usar a produção anotada no mês</button>`,
    calc: v => { const b = (+v.litros || 0) * (+v.preco || 0); return b ? `Bruto ${brl(b)} · <b>Líquido ${brl(b + (+v.bonificacao || 0) - (+v.descontos || 0))}</b>` : ''; } },
  qualidade: { nome: 'análise do leite', f: [
    { k: 'data', l: 'Data da análise', t: 'date', req: 1, def: hoje }, { k: 'laticinio', l: 'Laticínio / laboratório' },
    { k: 'gordura', l: 'Gordura (%)', t: 'num' }, { k: 'proteina', l: 'Proteína (%)', t: 'num' },
    { k: 'ccs', l: 'CCS (mil células/mL)', t: 'num' }, { k: 'cbt', l: 'CBT (mil UFC/mL)', t: 'num' },
    { k: 'st', l: 'Sólidos totais (%)', t: 'num' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  plantios: { nome: 'plantio', f: [
    { k: 'talhao', l: 'Talhão / área', req: 1 }, { k: 'cultura', l: 'Cultura', t: 'sel', o: ['Soja', 'Milho', 'Milho safrinha', 'Milho silagem', 'Outro'], req: 1 },
    { k: 'safra', l: 'Safra', def: safraAtual }, { k: 'area', l: 'Área (ha)', t: 'num' },
    { k: 'variedade', l: 'Variedade / híbrido' }, { k: 'populacao', l: 'População (plantas/ha)', t: 'num' },
    { k: 'plantio', l: 'Data de plantio', t: 'date' }, { k: 'colheitaPrev', l: 'Colheita prevista', t: 'date' },
    { k: 'colheita', l: 'Data da colheita', t: 'date' }, { k: 'producao', l: 'Produção (sacas de 60 kg)', t: 'num' },
    { k: 'status', l: 'Situação', t: 'sel', o: ['Planejado', 'Plantado', 'Em desenvolvimento', 'Colhido'] },
    { k: 'fotos', l: 'Fotos', t: 'fotos' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  aplicacoes: { nome: 'aplicação na lavoura', f: [
    { k: 'talhao', l: 'Área / talhão (ex.: Área do açude)', req: 1, list: talhoes },
    { k: 'data', l: 'Data da aplicação', t: 'date', req: 1, def: hoje },
    { k: 'plantioId', l: 'Plantio da área (opcional)', t: 'ref', ref: 'plantios' },
    { k: 'insumoId', l: 'Produto do estoque (opcional)', t: 'ref', ref: 'insumos' },
    { k: 'produto', l: 'Produto', req: 1 },
    { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Fertilizante de base', 'Adubo de cobertura', 'Foliar', 'Calcário', 'Gesso', 'Inoculante', 'Tratamento de semente', 'Dessecação', 'Herbicida', 'Inseticida', 'Fungicida', 'Acaricida', 'Nematicida', 'Adjuvante / óleo', 'Semente', 'Outro'] },
    { k: 'alvo', l: 'Para combater (praga, doença ou mato)', show: v => DEF.includes(v.tipo) },
    { k: 'formula', l: 'Fórmula NPK (ex.: 04-14-08)' }, { k: 'dose', l: 'Dose por hectare', t: 'num' },
    { k: 'unidade', l: 'Unidade', t: 'sel', o: ['kg/ha', 'L/ha', 't/ha', 'g/ha', 'mL/ha', 'sc/ha', 'un/ha'] },
    { k: 'areaAplic', l: 'Área aplicada (ha)', t: 'num' },
    { k: 'calda', l: 'Volume de calda (L/ha)', t: 'num', show: v => DEF.includes(v.tipo) },
    { k: 'carencia', l: 'Carência / intervalo de segurança (dias)', t: 'num', show: v => DEF.includes(v.tipo) },
    { k: 'custo', l: 'Custo total (R$)', t: 'num' },
    { k: 'responsavel', l: 'Quem aplicou' }, { k: 'clima', l: 'Clima / condições' },
    { k: '_desc', l: 'Descontar do estoque (dose × área)', t: 'bool', newOnly: 1, def: () => true, show: v => !!v.insumoId },
    { k: 'obs', l: 'Observações', t: 'area' }],
    calc: v => { const t = (+v.dose || 0) * (+v.areaAplic || 0); return [t ? `Total aplicado: <b>${num(t, 2)} ${esc((v.unidade || '').replace('/ha', ''))}</b>` : '', +v.carencia && v.data ? `Não colher antes de <b>${dt(addDays(v.data, +v.carencia))}</b>` : ''].filter(Boolean).join(' · '); },
    after(r, isNew) {
      if (isNew && r._desc && r.insumoId && r.dose && r.areaAplic) { const i = get('insumos', r.insumoId); if (i) save('insumos', { ...i, quantidade: Math.round(((+i.quantidade || 0) - r.dose * r.areaAplic) * 100) / 100 }); }
    } },
  pragas: { nome: 'praga / doença', f: [
    { k: 'talhao', l: 'Área / talhão', req: 1, list: talhoes }, { k: 'data', l: 'Data', t: 'date', req: 1, def: hoje },
    { k: 'plantioId', l: 'Plantio da área (opcional)', t: 'ref', ref: 'plantios' },
    { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Praga', 'Doença', 'Planta daninha', 'Deficiência nutricional', 'Outro'] },
    { k: 'nome', l: 'O que foi encontrado (ex.: percevejo, ferrugem)', req: 1 },
    { k: 'nivel', l: 'Nível', t: 'sel', o: ['Baixo', 'Médio', 'Alto'] }, { k: 'estadio', l: 'Estádio da lavoura (ex.: V4, R5)' },
    { k: 'local', l: 'Onde no talhão' }, { k: 'acao', l: 'Ação tomada / recomendação', t: 'area' },
    { k: 'fotos', l: 'Fotos', t: 'fotos' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  vendas: { nome: 'venda da colheita', f: [
    { k: 'data', l: 'Data da venda', t: 'date', req: 1, def: hoje }, { k: 'cultura', l: 'Cultura', t: 'sel', o: ['Soja', 'Milho', 'Outro'], req: 1 },
    { k: 'safra', l: 'Safra', def: safraAtual }, { k: 'sacas', l: 'Sacas (60 kg)', t: 'num', req: 1 },
    { k: 'preco', l: 'Preço (R$ por saca)', t: 'num' }, { k: 'comprador', l: 'Comprador' }, { k: 'contrato', l: 'Nº do contrato / nota' },
    { k: 'situacao', l: 'Situação', t: 'sel', o: ['Contratado', 'Entregue', 'Recebido'], def: () => 'Contratado' },
    { k: 'dataRecebimento', l: 'Data do recebimento', t: 'date' }, { k: 'obs', l: 'Observações', t: 'area' }],
    calc: v => (+v.sacas && +v.preco) ? `Valor total: <b>${brl(v.sacas * v.preco)}</b>` : '' },
  insumos: { nome: 'insumo', f: [
    { k: 'nome', l: 'Nome do produto', req: 1 },
    { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Fertilizante', 'Calcário / Gesso', 'Herbicida', 'Inseticida', 'Fungicida', 'Semente', 'Inoculante', 'Ração / Sal mineral', 'Vacina / Medicamento', 'Sêmen', 'Combustível', 'Outro'] },
    { k: 'formula', l: 'Fórmula NPK' }, { k: 'quantidade', l: 'Quantidade em estoque', t: 'num', req: 1 },
    { k: 'unidade', l: 'Unidade', t: 'sel', o: ['kg', 't', 'sc', 'L', 'un', 'doses', 'frascos'] },
    { k: 'minimo', l: 'Estoque mínimo (para aviso)', t: 'num' }, { k: 'custoUnit', l: 'Custo por unidade (R$)', t: 'num' },
    { k: 'fornecedor', l: 'Fornecedor' }, { k: 'validade', l: 'Validade', t: 'date' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  maquinas: { nome: 'máquina', f: [
    { k: 'nome', l: 'Nome', req: 1 }, { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Trator', 'Colheitadeira', 'Plantadeira', 'Pulverizador', 'Distribuidor de adubo', 'Caminhão', 'Camionete / carro', 'Moto', 'Ordenhadeira', 'Resfriador de leite', 'Gerador', 'Outro'] },
    { k: 'modelo', l: 'Marca / modelo' }, { k: 'ano', l: 'Ano', t: 'num' }, { k: 'placa', l: 'Placa / chassi' },
    { k: 'horimetro', l: 'Horímetro ou km atual', t: 'num' }, { k: 'fotos', l: 'Fotos', t: 'fotos' }, { k: 'obs', l: 'Observações', t: 'area' }] },
  maqreg: { nome: 'registro da máquina', f: [
    { k: 'maquinaId', l: 'Máquina', t: 'ref', ref: 'maquinas', req: 1 },
    { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Abastecimento', 'Manutenção', 'Troca de óleo', 'Conserto', 'Uso / serviço'], req: 1 },
    { k: 'data', l: 'Data', t: 'date', req: 1, def: hoje }, { k: 'horimetro', l: 'Horímetro ou km', t: 'num' },
    { k: 'litros', l: 'Litros de combustível', t: 'num', show: v => v.tipo === 'Abastecimento' },
    { k: 'valor', l: 'Valor (R$)', t: 'num' }, { k: 'descricao', l: 'O que foi feito' }, { k: 'oficina', l: 'Oficina / posto' },
    { k: 'proxData', l: 'Próxima manutenção (data)', t: 'date', show: v => v.tipo !== 'Abastecimento' },
    { k: 'proxHoras', l: 'Próxima manutenção (horímetro)', t: 'num', show: v => v.tipo !== 'Abastecimento' },
    { k: 'obs', l: 'Observações', t: 'area' }],
    after(r) { const m = get('maquinas', r.maquinaId); if (m && +r.horimetro > (+m.horimetro || 0)) save('maquinas', { ...m, horimetro: +r.horimetro }); } },
  financeiro: { nome: 'lançamento', f: [
    { k: 'tipo', l: 'Tipo', t: 'sel', o: ['Despesa', 'Receita'], req: 1, def: () => 'Despesa' },
    { k: 'data', l: 'Data', t: 'date', req: 1, def: hoje }, { k: 'descricao', l: 'Descrição', req: 1 },
    { k: 'categoria', l: 'Categoria', t: 'sel', o: CATFIN, req: 1 }, { k: 'valor', l: 'Valor (R$)', t: 'num', req: 1 },
    { k: 'situacao', l: 'Situação', t: 'sel', o: ['Pago / recebido', 'Em aberto'], def: () => 'Pago / recebido' },
    { k: 'vencimento', l: 'Vencimento', t: 'date', show: v => v.situacao === 'Em aberto' },
    { k: 'pessoa', l: 'Fornecedor / cliente' }, { k: 'fotos', l: 'Foto da nota / recibo', t: 'fotos' },
    { k: 'obs', l: 'Observações', t: 'area' }] }
};

/* ================= regras do rebanho ================= */
const evOf = aid => S.reproducao.filter(e => e.animalId === aid).sort(byDate('data'));
const lastOf = (aid, tipos) => evOf(aid).filter(e => tipos.includes(e.tipo)).at(-1);
const lastServ = aid => lastOf(aid, ['Inseminação', 'Monta natural']);
function repro(a) {
  let parto = null, serv = null, diag = null, sec = null, nServ = 0;
  for (const e of evOf(a.id)) {
    if (e.tipo === 'Parto' || e.tipo === 'Aborto / perda') { if (e.tipo === 'Parto') parto = e; serv = null; diag = null; nServ = 0; if (e.tipo === 'Parto') sec = null; }
    else if (e.tipo === 'Inseminação' || e.tipo === 'Monta natural') { serv = e; diag = null; nServ++; }
    else if (e.tipo === 'Diagnóstico de prenhez') diag = e;
    else if (e.tipo === 'Secagem') sec = e;
  }
  const g = gestDe(a);
  let st = 'Sem registro', cls = '', prev = null, acao = '';
  if (serv) {
    prev = addDays(serv.data, g);
    if (diag && diag.resultado === 'Prenhe') { st = 'Prenhe'; cls = 'ok'; }
    else if (diag && diag.resultado === 'Vazia') { st = 'Vazia'; cls = 'r'; prev = null; acao = 'Observar cio e inseminar de novo'; }
    else {
      st = serv.tipo === 'Inseminação' ? 'Inseminada' : 'Coberta'; cls = 'w';
      const d = -diff(serv.data);
      acao = d >= 30 ? 'Fazer diagnóstico de prenhez' : d >= 17 ? 'Observar retorno de cio' : `Diagnóstico a partir de ${dt(addDays(serv.data, 30))}`;
    }
  } else if (parto) { st = 'Parida'; cls = ''; const d = -diff(parto.data); acao = d >= 45 ? 'Liberada para inseminar' : `Período de espera (${d} dias pós-parto)`; }
  const del = parto && !(sec && sec.data >= parto.data) && a.categoria !== 'Vaca seca' ? -diff(parto.data) : null;
  const prenhe = ['Prenhe', 'Inseminada', 'Coberta'].includes(st);
  const secPrev = prev && prenhe && a.especie === 'Bovino' && a.categoria !== 'Vaca seca' && (a.categoria === 'Vaca em lactação' || del != null) ? addDays(prev, -diasSec()) : null;
  return { st, cls, prev, acao, del, parto, serv, diag, nServ, secPrev, prenhe, g };
}
function carencias() {
  const m = {};
  for (const s of S.sanidade) if (+s.carenciaLeite > 0 && s.data) { const fim = addDays(s.data, +s.carenciaLeite); if (diff(fim) >= 0 && (!m[s.animalId] || fim > m[s.animalId].fim)) m[s.animalId] = { fim, produto: s.produto }; }
  return m;
}
const leiteDia = l => { let t = 0; for (const [k] of TURNOS) for (const v of Object.values((l.ordenhas || {})[k] || {})) t += +v || 0; return t; };
const leiteTotal = l => { const o = leiteDia(l); return o || +l.tanque || 0; };
function leiteVaca(aid, dias = 7) {
  const de = addDays(hoje(), -dias); let t = 0, n = 0;
  for (const l of S.leite) if (l.data > de) { let s = 0, tem = false; for (const [k] of TURNOS) { const v = ((l.ordenhas || {})[k] || {})[aid]; if (isN(v)) { s += +v; tem = true; } } if (tem) { t += s; n++; } }
  return { total: t, dias: n, media: n ? t / n : 0 };
}

/* ================= áreas da lavoura ================= */
const DEF = ['Dessecação', 'Herbicida', 'Inseticida', 'Fungicida', 'Acaricida', 'Nematicida', 'Tratamento de semente', 'Adjuvante / óleo'];
const norm = t => String(t || '').trim().toLowerCase();
const talhaoOf = x => (x.talhao || get('plantios', x.plantioId)?.talhao || '').trim();
function talhoes() {
  const m = new Map(); const add = n => { n = String(n || '').trim(); if (n && !m.has(norm(n))) m.set(norm(n), n); };
  S.plantios.forEach(p => add(p.talhao)); S.aplicacoes.forEach(a => add(talhaoOf(a))); S.pragas.forEach(x => add(talhaoOf(x)));
  return [...m.values()].sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
}
const daArea = (lista, nome) => lista.filter(x => norm(talhaoOf(x)) === norm(nome));
const plantioDe = (nome, data) => S.plantios.find(p => norm(p.talhao) === norm(nome) && p.safra === safraDe(data || hoje()));
function carenciaArea(nome) {
  let r = null;
  for (const a of daArea(S.aplicacoes, nome)) if (+a.carencia > 0 && a.data) { const fim = addDays(a.data, +a.carencia); if (diff(fim) >= 0 && (!r || fim > r.fim)) r = { fim, produto: a.produto }; }
  return r;
}

/* ================= financeiro automático ================= */
function lancAuto() {
  const r = [];
  for (const a of S.aplicacoes) if (+a.custo) { const p = get('plantios', a.plantioId); r.push({ tipo: 'Despesa', data: a.data, categoria: 'Insumos lavoura', descricao: `${a.produto} · ${talhaoOf(a)}`, valor: +a.custo, src: 'aplicacoes', id: a.id }); }
  for (const s of S.sanidade) if (+s.custo) { const an = get('animais', s.animalId); r.push({ tipo: 'Despesa', data: s.data, categoria: 'Sanidade animal', descricao: `${s.produto} · ${an ? an.nome : ''}`, valor: +s.custo, src: 'sanidade', id: s.id }); }
  for (const e of S.reproducao) if (+e.custo) { const an = get('animais', e.animalId); r.push({ tipo: 'Despesa', data: e.data, categoria: 'Reprodução', descricao: `${e.tipo} · ${an ? an.nome : ''}`, valor: +e.custo, src: 'reproducao', id: e.id }); }
  for (const m of S.maqreg) if (+m.valor) { const mq = get('maquinas', m.maquinaId); r.push({ tipo: 'Despesa', data: m.data, categoria: 'Máquinas e combustível', descricao: `${m.tipo} · ${mq ? mq.nome : ''}`, valor: +m.valor, src: 'maqreg', id: m.id }); }
  for (const v of S.vendas) if (+v.sacas && +v.preco) r.push({ tipo: 'Receita', data: v.dataRecebimento || v.data, categoria: 'Grãos', descricao: `${num(v.sacas)} sc de ${v.cultura} · ${v.comprador || ''}`, valor: v.sacas * v.preco, src: 'vendas', id: v.id, aberto: v.situacao !== 'Recebido' });
  for (const e of S.entregas) { const b = (+e.litros || 0) * (+e.preco || 0); if (b) r.push({ tipo: 'Receita', data: e.dataPagamento || fimMes(e.mes), categoria: 'Leite', descricao: `Leite de ${mesNome(e.mes)} · ${e.laticinio || ''}`, valor: b + (+e.bonificacao || 0) - (+e.descontos || 0), src: 'entregas', id: e.id, aberto: e.situacao !== 'Recebido' }); }
  return r;
}
let incluirAuto = true;
try { incluirAuto = localStorage.getItem('cf:auto') !== '0'; } catch (e) {}
const lancTodos = () => [...S.financeiro.map(f => ({ ...f, valor: +f.valor || 0, src: 'financeiro', aberto: f.situacao === 'Em aberto' })), ...(incluirAuto ? lancAuto() : [])];

/* ================= ícones ================= */
const IC = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  animais: '<path d="M4 9c0-2 1-4 3-4s2 2 5 2 3-2 5-2 3 2 3 4-2 3-2 5v4H6v-4c0-2-2-3-2-5z"/><circle cx="9.5" cy="11" r=".8"/><circle cx="14.5" cy="11" r=".8"/>',
  leite: '<path d="M8 3h8v3l2 4v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V10l2-4z"/><path d="M6 13h12"/>',
  lavoura: '<path d="M12 21V9M12 13c-3 0-5-2-5-5 3 0 5 2 5 5zM12 13c3 0 5-2 5-5-3 0-5 2-5 5zM12 9c-2 0-3-2-3-4 2 0 3 2 3 4zM12 9c2 0 3-2 3-4-2 0-3 2-3 4z"/>',
  gestao: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15l3-3 3 2 4-5"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'
};

/* ================= navegação ================= */
const TABS = {
  inicio: { l: 'Início', subs: [] },
  animais: { l: 'Animais', subs: [['rebanho', 'Rebanho'], ['reproducao', 'Reprodução'], ['sanidade', 'Vacinas e remédios'], ['pets', 'Cães e gatos']] },
  leite: { l: 'Leite', subs: [['ordenha', 'Ordenha'], ['laticinio', 'Laticínio'], ['qualidade', 'Qualidade']] },
  lavoura: { l: 'Lavoura', subs: [['areas', 'Áreas'], ['plantios', 'Plantios'], ['aplicacoes', 'Aplicações'], ['pragas', 'Pragas'], ['vendas', 'Vendas']] },
  gestao: { l: 'Gestão', subs: [['financeiro', 'Financeiro'], ['estoque', 'Estoque'], ['maquinas', 'Máquinas'], ['relatorios', 'Relatórios'], ['familia', 'Família e conta']] }
};
let view = 'inicio', sub = '', q = '', filt = '';
function route() {
  const [v, s] = location.hash.slice(1).split('/');
  view = TABS[v] ? v : 'inicio';
  const subs = TABS[view].subs;
  sub = subs.some(x => x[0] === s) ? s : (subs[0] || [''])[0];
  q = ''; filt = ''; closeSheet(); render(); window.scrollTo(0, 0);
}

/* ================= folha (janela) ================= */
let SHEET = null; // {kind:'detail', fn} | {kind:'form'}
function openSheet(html, kind = 'form', fn = null) {
  SHEET = { kind, fn };
  $('#sh').innerHTML = html; $('#ov').classList.add('on'); document.body.classList.add('lock');
  $('#sh').scrollTop = 0;
  const f = $('#sh input:not([type=checkbox]):not([type=file]),#sh select,#sh textarea'); if (f && kind === 'form' && matchMedia('(min-width:700px)').matches) f.focus();
}
function closeSheet() { SHEET = null; $('#ov').classList.remove('on'); document.body.classList.remove('lock'); $('#sh').innerHTML = ''; }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
setOnError(toast);

/* ================= formulários ================= */
let FORM = null;
const optList = (f, v) => typeof f.o === 'function' ? f.o(v) : f.o;
function refItems(f, val) {
  return S[f.ref].filter(x => (f.ref !== 'animais' || ativo(x) || x.id === val) && (!f.filtro || f.filtro(x) || x.id === val)).slice().sort((a, b) => LBL[f.ref](a).localeCompare(LBL[f.ref](b), 'pt', { numeric: true }));
}
function field(f, val, v, isNew) {
  const id = 'f_' + f.k, r = f.req ? ' required' : '', lb = `${esc(f.l)}${f.req ? ' *' : ''}`;
  let inp;
  if (f.t === 'sel') { const o = optList(f, v); inp = `<select id="${id}" name="${f.k}"${r}><option value="">—</option>${o.map(x => `<option${x === val ? ' selected' : ''}>${esc(x)}</option>`).join('')}${val && !o.includes(val) ? `<option selected>${esc(val)}</option>` : ''}</select>`; }
  else if (f.t === 'ref' && f.multiNew && isNew) {
    const items = refItems(f, val); const grupos = [...new Set(items.map(a => a.categoria || a.especie).filter(Boolean))];
    return `<div class="full lbl" data-k="${f.k}">${lb}<input class="multiq" placeholder="Filtrar animais…" type="search"><div class="chips">${grupos.map(g => `<button type="button" class="chip" data-grp="${esc(g)}">+ ${esc(g)}</button>`).join('')}<button type="button" class="chip" data-grp="">Limpar</button></div><div class="multi">${items.map(a => `<label class="ck"><input type="checkbox" name="${f.k}" value="${esc(a.id)}" data-g="${esc(a.categoria || a.especie || '')}"${a.id === val ? ' checked' : ''}> ${esc(LBL.animais(a))}</label>`).join('') || '<span class="mut">Nenhum animal cadastrado.</span>'}</div><small class="mut" id="multiN"></small></div>`;
  }
  else if (f.t === 'ref') { const items = refItems(f, val); inp = `<select id="${id}" name="${f.k}"${r}><option value="">${f.req ? 'Escolha…' : '— nenhum —'}</option>${items.map(o => `<option value="${esc(o.id)}"${o.id === val ? ' selected' : ''}>${esc(LBL[f.ref](o))}${f.ref === 'insumos' ? ` (${esc(num(o.quantidade, 2))} ${esc(o.unidade || '')})` : ''}</option>`).join('')}</select>`; }
  else if (f.t === 'area') inp = `<textarea id="${id}" name="${f.k}">${esc(val)}</textarea>`;
  else if (f.t === 'bool') return `<label class="full ck" data-k="${f.k}"><input type="checkbox" id="${id}" name="${f.k}"${val ? ' checked' : ''}> ${esc(f.l)}</label>`;
  else if (f.t === 'fotos') { FORM.fotos = [...(val || [])]; return `<div class="full lbl" data-k="${f.k}">${esc(f.l)}<div class="fotos" id="fotos"></div></div>`; }
  else { const ty = { date: 'date', month: 'month', num: 'number' }[f.t] || 'text'; inp = `<input id="${id}" name="${f.k}" type="${ty}"${f.t === 'num' ? ' step="any" inputmode="decimal"' : ''}${f.list ? ` list="dl_${f.k}" autocomplete="off"` : ''} value="${esc(val)}"${r}>${f.list ? `<datalist id="dl_${f.k}">${f.list().map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`; }
  return `<label class="${f.t === 'area' ? 'full ' : ''}lbl" data-k="${f.k}">${lb}${inp}</label>`;
}
function formVals() {
  const fm = $('#fm'), v = {};
  for (const f of SC[FORM.c].f) {
    if (f.t === 'fotos') { v[f.k] = FORM.fotos; continue; }
    if (f.t === 'ref' && f.multiNew && FORM.isNew) { v[f.k] = $$(`input[name="${f.k}"]:checked`, fm).map(x => x.value); continue; }
    const el = fm.elements[f.k]; if (!el) continue;
    if (f.t === 'bool') { v[f.k] = el.checked; continue; }
    let x = String(el.value ?? '').trim();
    v[f.k] = f.t === 'num' && x !== '' ? +x.replace(',', '.') : x;
  }
  return v;
}
function renderFotos() {
  const box = $('#fotos'); if (!box) return;
  box.innerHTML = FORM.fotos.map((id, i) => `<div class="th"><img data-foto="${esc(id)}" alt=""><button type="button" class="x" data-rmfoto="${i}" aria-label="Remover foto">×</button></div>`).join('') +
    `<label class="th add">${icon('cam')}<span>Foto</span><input type="file" accept="image/*" multiple hidden id="fotoIn"></label>`;
  loadFotos(box);
  $('#fotoIn').onchange = async e => {
    for (const file of e.target.files) { try { const id = await salvarFoto(file); FORM.fotos.push(id); FORM.novas.push(id); } catch (err) { toast('Não foi possível usar essa imagem'); } }
    renderFotos();
  };
}
function loadFotos(root) { $$('img[data-foto]', root).forEach(async im => { const u = await lerFoto(im.dataset.foto); if (u) im.src = u; else im.alt = 'sem internet'; }); }

function form(c, o, preset = {}, opt = {}) {
  const isNew = !o || !o.id; o = o || {};
  const v0 = { ...preset, ...o };
  FORM = { c, o, isNew, fotos: [], novas: [], removidas: [], back: opt.back };
  for (const f of SC[c].f) if (v0[f.k] === undefined && isNew && f.def) v0[f.k] = f.def();
  const sc = SC[c];
  const fields = sc.f.filter(f => !(f.newOnly && !isNew)).map(f => field(f, v0[f.k] ?? '', v0, isNew)).join('');
  openSheet(`<h2>${isNew ? 'Novo registro' : 'Editar'}: ${esc(sc.nome)}</h2><form id="fm" class="fm" novalidate>${fields}${sc.extra && isNew ? sc.extra(v0) : ''}
    <div class="calc full" id="calc"></div><p class="err full" id="err" hidden></p>
    <div class="acts full">${isNew ? '' : '<button type="button" class="btn del" id="bdel">Excluir</button>'}<span class="sp"></span><button type="button" class="btn sec" id="bcan">Cancelar</button><button class="btn" id="bsav">Salvar</button></div></form>`, 'form');
  const fm = $('#fm');
  renderFotos();
  const refresh = () => {
    const v = formVals();
    for (const f of sc.f) {
      const lab = fm.querySelector(`[data-k="${f.k}"]`); if (!lab) continue;
      if (f.show) lab.hidden = !f.show(v);
      if (f.t === 'sel' && typeof f.o === 'function') { const el = fm.elements[f.k], cur = el.value, o = f.o(v); if (el.dataset.o !== o.join('|')) { el.dataset.o = o.join('|'); el.innerHTML = `<option value="">—</option>` + o.map(x => `<option${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join(''); } }
    }
    $('#calc').innerHTML = sc.calc ? sc.calc(v) : '';
    const mn = $('#multiN'); if (mn) mn.textContent = `${v.animalId.length} selecionado(s)`;
  };
  fm.addEventListener('input', e => { hooks(c, e.target.name, fm); refresh(); });
  fm.addEventListener('change', e => { hooks(c, e.target.name, fm); refresh(); });
  fm.addEventListener('click', e => {
    const g = e.target.closest('[data-grp]');
    if (g) { const grp = g.dataset.grp; $$('.multi input', fm).forEach(x => { if (!grp) x.checked = false; else if (x.dataset.g === grp && !x.closest('label').hidden) x.checked = true; }); refresh(); }
    const rm = e.target.closest('[data-rmfoto]');
    if (rm) { const [id] = FORM.fotos.splice(+rm.dataset.rmfoto, 1); FORM.removidas.push(id); renderFotos(); }
  });
  const mq = $('.multiq', fm); if (mq) mq.oninput = () => { const t = mq.value.toLowerCase(); $$('.multi label', fm).forEach(l => l.hidden = t && !l.textContent.toLowerCase().includes(t)); };
  const up = $('#usarProd'); if (up) up.onclick = () => { const m = fm.elements.mes.value; if (!m) return; const ls = S.leite.filter(l => (l.data || '').startsWith(m)); const t = sum(ls, leiteTotal) - sum(ls, l => l.descarte); fm.elements.litros.value = Math.round(t); refresh(); toast(`${num(t)} litros anotados em ${mesNome(m)}`); };
  refresh();
  const done = () => { if (FORM.back) FORM.back(); else closeSheet(); };
  $('#bcan').onclick = () => { FORM.novas.forEach(apagarFoto); done(); };
  if (!isNew) $('#bdel').onclick = () => confirmar(`Excluir este registro de ${sc.nome}?`, 'Ele será apagado para todos da família.', () => {
    (o.fotos || []).forEach(apagarFoto); del(c, o.id); toast('Excluído'); if (FORM.back && c !== 'animais' && c !== 'plantios' && c !== 'maquinas') FORM.back(); else closeSheet();
  }, () => form(c, o, preset, opt));
  fm.onsubmit = e => {
    e.preventDefault();
    const v = formVals(); const falta = sc.f.filter(f => f.req && (!f.show || f.show(v)) && (Array.isArray(v[f.k]) ? !v[f.k].length : v[f.k] === '' || v[f.k] == null));
    if (falta.length) { const er = $('#err'); er.hidden = false; er.textContent = 'Preencha: ' + falta.map(f => f.l).join(', '); return; }
    for (const f of sc.f) if (f.show && !f.show(v) && f.t !== 'fotos') v[f.k] = f.t === 'bool' ? false : '';
    const extras = {}; for (const k of Object.keys(v)) if (k.startsWith('_')) { extras[k] = v[k]; delete v[k]; }
    FORM.removidas.forEach(apagarFoto);
    const multi = sc.f.find(f => f.multiNew && isNew);
    if (multi) { for (const aid of v[multi.k]) { const r = { ...v, [multi.k]: aid }; save(c, r); sc.after && sc.after({ ...r, ...extras }, true); } toast(`Salvo para ${v[multi.k].length} animal(is)`); }
    else { const r = { ...o, ...v }; const id = save(c, r); sc.after && sc.after({ ...r, id, ...extras }, isNew); toast('Salvo'); }
    done();
  };
}
function hooks(c, name, fm) {
  const E = fm.elements;
  if (c === 'sanidade' && (name === 'produto' || name === 'data' || name === 'tipo')) {
    const ids = E.animalId instanceof RadioNodeList || E.animalId?.type === 'checkbox' ? $$('input[name=animalId]:checked', fm).map(x => x.value) : [E.animalId?.value];
    const soPets = ids.length && ids.every(id => { const a = get('animais', id); return a && isPet(a); });
    const v = PET_VAC.find(x => x.m.test(E.produto.value)) || (soPets ? PET_VAC.find(x => x.tipo && x.tipo === E.tipo.value) : null);
    if (v) { if (name === 'produto' && !E.tipo.value) E.tipo.value = v.tipo || 'Vacina'; if (E.data.value && (!E.proxima.value || E.proxima.dataset.auto)) { E.proxima.value = addDays(E.data.value, v.d); E.proxima.dataset.auto = 1; } }
  }
  if (c === 'sanidade' && name === 'proxima') delete E.proxima.dataset.auto;
  if ((c === 'aplicacoes' || c === 'pragas') && (name === 'talhao' || name === 'data') && !E.plantioId.value) {
    const p = plantioDe(E.talhao.value, E.data.value); if (p) { E.plantioId.value = p.id; if (c === 'aplicacoes' && !E.areaAplic.value && p.area) E.areaAplic.value = p.area; }
  }
  if (c === 'pragas' && name === 'plantioId') { const p = get('plantios', E.plantioId.value); if (p) E.talhao.value = p.talhao || ''; }
  if (c === 'aplicacoes') {
    if (name === 'insumoId') { const i = get('insumos', E.insumoId.value); if (i) { E.produto.value = i.nome || ''; if (i.formula) E.formula.value = i.formula; const map = { 'Fertilizante': 'Fertilizante de base', 'Calcário / Gesso': 'Calcário', 'Herbicida': 'Herbicida', 'Inseticida': 'Inseticida', 'Fungicida': 'Fungicida', 'Semente': 'Semente', 'Inoculante': 'Inoculante' }; if (map[i.tipo]) E.tipo.value = map[i.tipo]; const u = { kg: 'kg/ha', t: 't/ha', sc: 'sc/ha', L: 'L/ha', un: 'un/ha' }[i.unidade]; if (u) E.unidade.value = u; } }
    if (name === 'plantioId') { const p = get('plantios', E.plantioId.value); if (p) { E.talhao.value = p.talhao || ''; if (!E.areaAplic.value) E.areaAplic.value = p.area || ''; } }
    if (name === 'custo') E.custo.dataset.t = 1;
    if (['insumoId', 'dose', 'areaAplic', 'plantioId'].includes(name) && !E.custo.dataset.t) { const i = get('insumos', E.insumoId.value), d = +E.dose.value, a = +E.areaAplic.value; if (i && +i.custoUnit && d && a) E.custo.value = (d * a * i.custoUnit).toFixed(2); }
  }
}
function confirmar(titulo, texto, ok, cancel) {
  openSheet(`<h2>${esc(titulo)}</h2><p>${esc(texto)} Isso não pode ser desfeito.</p><div class="acts"><button class="btn sec" id="bx">Cancelar</button><button class="btn del" id="bok">Excluir</button></div>`, 'form');
  $('#bx').onclick = () => cancel ? cancel() : closeSheet(); $('#bok').onclick = ok;
}

/* ================= peças de tela ================= */
const head = (t, novo, busca = true) => `<div class="bar"><h2>${t}</h2>${busca ? `<input class="search" id="q" type="search" placeholder="Buscar…" value="${esc(q)}" aria-label="Buscar">` : ''}${novo ? `<button class="btn" data-new="${novo[0]}">+ ${novo[1]}</button>` : ''}</div>`;
const chips = (opts, cur = filt) => opts.length > 1 ? `<div class="chips filt">${opts.map(([v, l]) => `<button class="chip" data-f="${esc(v)}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>` : '';
const match = o => !q || JSON.stringify(o).toLowerCase().includes(q.toLowerCase());
const vazio = t => `<div class="empty">${t}</div>`;
const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
const quando = d => d == null ? '' : d < 0 ? `atrasado ${-d} d` : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} d`;
const avatar = a => a.fotos && a.fotos[0] ? `<span class="av"><img data-foto="${esc(a.fotos[0])}" alt=""></span>` : `<span class="av">${esc((a.nome || '?').slice(0, 2).toUpperCase())}</span>`;
function bars(dados, fmt = v => num(v)) {
  const max = Math.max(1, ...dados.map(d => d.v));
  return `<div class="bars" role="img" aria-label="Gráfico">${dados.map(d => `<div class="b" title="${esc(d.l)}: ${esc(fmt(d.v))}"><i style="height:${(d.v / max * 100).toFixed(1)}%"></i><span>${esc(d.s)}</span></div>`).join('')}</div>`;
}

/* ================= INÍCIO ================= */
function alertas() {
  const A = []; const car = carencias();
  for (const [aid, c] of Object.entries(car)) { const a = get('animais', aid); if (a && ativo(a)) A.push({ p: 0, c: 'r', t: `Leite de ${a.nome} em carência`, s: `${c.produto} · descartar até ${dt(c.fim)}`, go: `an:${aid}` }); }
  const ult = {}; for (const s of S.sanidade) { const k = s.animalId + '|' + s.produto; if (!ult[k] || s.data > ult[k].data) ult[k] = s; }
  for (const s of Object.values(ult)) if (s.proxima) { const d = diff(s.proxima), a = get('animais', s.animalId); if (a && ativo(a) && d <= 7) A.push({ p: d < 0 ? 0 : 1, c: d < 0 ? 'r' : 'w', t: `${s.tipo}: ${s.produto} — ${a.nome}`, s: `Próxima dose ${dt(s.proxima)} (${quando(d)})`, go: `an:${a.id}` }); }
  for (const a of S.animais.filter(x => ativo(x) && femea(x))) {
    const r = repro(a);
    if (r.prev && r.prenhe) { const d = diff(r.prev); if (d <= 30) A.push({ p: d <= 7 ? 0 : 2, c: d <= 7 ? 'r' : 'w', t: `Cria prevista: ${a.nome}`, s: `${dt(r.prev)} (${quando(d)})${r.st !== 'Prenhe' ? ' · prenhez não confirmada' : ''}`, go: `an:${a.id}` }); }
    if (r.secPrev) { const d = diff(r.secPrev); if (d <= 15) A.push({ p: d <= 0 ? 0 : 1, c: d <= 0 ? 'r' : 'w', t: d <= 0 ? `Secar ${a.nome} agora` : `Secar ${a.nome}`, s: `Secagem ${dt(r.secPrev)} (${quando(d)}) · cria prevista ${dt(r.prev)}`, go: `an:${a.id}` }); }
    if (r.acao === 'Fazer diagnóstico de prenhez' || r.acao === 'Observar retorno de cio') A.push({ p: 3, c: '', t: `${r.acao}: ${a.nome}`, s: `${r.serv.tipo} em ${dt(r.serv.data)}`, go: `an:${a.id}` });
  }
  for (const m of S.maquinas) {
    const regs = S.maqreg.filter(r => r.maquinaId === m.id).sort(byDate('data')); const ul = regs.filter(r => r.proxData || r.proxHoras).at(-1);
    if (ul && ul.proxData && diff(ul.proxData) <= 15) A.push({ p: 2, c: diff(ul.proxData) < 0 ? 'r' : 'w', t: `Manutenção: ${m.nome}`, s: `${dt(ul.proxData)} (${quando(diff(ul.proxData))})`, go: `mq:${m.id}` });
    if (ul && +ul.proxHoras && +m.horimetro && ul.proxHoras - m.horimetro <= 20) A.push({ p: 2, c: ul.proxHoras <= m.horimetro ? 'r' : 'w', t: `Manutenção: ${m.nome}`, s: `com ${num(ul.proxHoras)} h — está em ${num(m.horimetro)} h`, go: `mq:${m.id}` });
  }
  for (const i of S.insumos) {
    if (isN(i.minimo) && +i.quantidade <= +i.minimo) A.push({ p: 3, c: 'w', t: `Estoque baixo: ${i.nome}`, s: `${num(i.quantidade, 2)} ${i.unidade || ''} (mínimo ${num(i.minimo, 2)})`, go: `in:${i.id}` });
    if (i.validade && diff(i.validade) <= 60 && +i.quantidade > 0) A.push({ p: 3, c: diff(i.validade) < 0 ? 'r' : 'w', t: `${diff(i.validade) < 0 ? 'Vencido' : 'Vence logo'}: ${i.nome}`, s: dt(i.validade), go: `in:${i.id}` });
  }
  for (const n of talhoes()) { const c = carenciaArea(n); if (c) A.push({ p: 1, c: 'w', t: `Carência na ${n}`, s: `${c.produto} · não colher antes de ${dt(c.fim)}`, go: `ar:${n}` }); }
  for (const f of S.financeiro) if (f.situacao === 'Em aberto' && f.vencimento && diff(f.vencimento) <= 7) A.push({ p: 1, c: diff(f.vencimento) < 0 ? 'r' : 'w', t: `${f.tipo === 'Receita' ? 'A receber' : 'A pagar'}: ${f.descricao}`, s: `${brl(f.valor)} · ${dt(f.vencimento)} (${quando(diff(f.vencimento))})`, go: `fi:${f.id}` });
  return A.sort((a, b) => a.p - b.p);
}
const DESC = {
  animais: o => ['Animal', o.nome], reproducao: o => [o.tipo || 'Reprodução', get('animais', o.animalId)?.nome],
  sanidade: o => [o.tipo || 'Vacina / remédio', `${o.produto || ''} · ${get('animais', o.animalId)?.nome || ''}`],
  leite: o => ['Leite', `dia ${dt(o.data)} · ${num(leiteTotal(o), 1)} L`], entregas: o => ['Laticínio', o.mes ? mesNome(o.mes) : ''],
  qualidade: o => ['Análise do leite', dt(o.data)], plantios: o => ['Plantio', `${o.talhao || ''} · ${o.cultura || ''}`],
  aplicacoes: o => [o.tipo || 'Aplicação', `${o.produto || ''} · ${talhaoOf(o)}`], pragas: o => [o.tipo || 'Praga / doença', `${o.nome || ''} · ${talhaoOf(o)}`],
  vendas: o => ['Venda', `${num(o.sacas)} sc de ${o.cultura || ''}`], insumos: o => ['Estoque', o.nome], maquinas: o => ['Máquina', o.nome],
  maqreg: o => [o.tipo || 'Máquina', get('maquinas', o.maquinaId)?.nome], financeiro: o => [o.tipo || 'Financeiro', `${o.descricao || ''} · ${brl(o.valor)}`]
};
function haQuanto(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'agora'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h} h`;
  const d = new Date(t); return diff(fmtD(d)) === -1 ? 'ontem' : dt(fmtD(d));
}
function atividade() {
  const it = [];
  for (const c of COLS) for (const o of S[c]) if (o.atualizado) it.push({ c, o });
  it.sort((a, b) => b.o.atualizado - a.o.atualizado);
  if (!it.length) return '';
  return `<div class="card"><h3>Últimas alterações da família</h3><div class="list">${it.slice(0, 12).map(({ c, o }) => { const [t, d] = DESC[c](o);
    const alvo = c === 'leite' ? `data-go="leite/ordenha"` : c === 'animais' ? `data-open="an:${esc(o.id)}"` : c === 'plantios' ? `data-open="pl:${esc(o.id)}"` : c === 'maquinas' ? `data-open="mq:${esc(o.id)}"` : `data-edit="${c}:${esc(o.id)}"`;
    return `<button class="it" ${alvo}><span class="av sm">${esc((o.por || '?').slice(0, 1).toUpperCase())}</span><div class="tx"><b>${esc(o.por || 'Alguém')} · ${esc(t)}</b><small>${esc(d || '')} · ${haQuanto(o.atualizado)}</small></div></button>`; }).join('')}</div></div>`;
}
function vInicio() {
  const at = S.animais.filter(ativo), lact = at.filter(lactacao);
  const lOntem = S.leite.find(l => l.id === addDays(hoje(), -1)), lHoje = S.leite.find(l => l.id === hoje());
  const ult7 = S.leite.filter(l => l.data >= addDays(hoje(), -7) && l.data < hoje()); const media7 = ult7.length ? sum(ult7, leiteTotal) / ult7.length : 0;
  const pl = S.plantios.filter(p => p.safra === safraAtual()); const ha = c => sum(pl.filter(p => (p.cultura || '').startsWith(c)), p => p.area);
  const m = mesAtual(), lm = lancTodos().filter(l => (l.data || '').startsWith(m));
  const saldo = sum(lm.filter(l => l.tipo === 'Receita'), l => l.valor) - sum(lm.filter(l => l.tipo === 'Despesa'), l => l.valor);
  const A = alertas(); const vazioTudo = !COLS.some(c => S[c].length);
  return `${vazioTudo ? `<div class="card hello"><h3>Bem-vindos!</h3><p>Comecem cadastrando os animais, os plantios e o que tem no estoque. Tudo o que um da família anotar aparece para os outros.</p><div class="chips"><button class="btn" data-new="animais">+ Animal</button><button class="btn" data-new="plantios">+ Plantio</button><button class="btn sec" data-new="insumos">+ Insumo</button></div></div>` : ''}
  ${instalarBanner()}
  <div class="quick"><button class="qb" data-go="leite/ordenha">${icon('leite')}Anotar ordenha</button><button class="qb" data-new="sanidade">${icon('animais')}Vacina / remédio</button><button class="qb" data-new="reproducao">${icon('animais')}Cio, inseminação, parto</button><button class="qb" data-new="aplicacoes">${icon('lavoura')}Aplicação na lavoura</button><button class="qb" data-new="financeiro">${icon('gestao')}Gasto / receita</button></div>
  <div class="kpi">
    <div class="card"><b>${num(lHoje ? leiteTotal(lHoje) : lOntem ? leiteTotal(lOntem) : 0, 1)} L</b><span>leite ${lHoje ? 'hoje' : 'ontem'} · média 7 dias ${num(media7, 1)} L</span></div>
    <div class="card"><b>${lact.length}</b><span>vacas em lactação · ${at.length} animais ativos</span></div>
    <div class="card"><b>${num(ha('Soja'), 1)} · ${num(ha('Milho'), 1)}</b><span>ha de soja · milho na safra ${safraAtual()}</span></div>
    <div class="card"><b class="${saldo < 0 ? 'neg' : ''}">${brl(saldo).replace(/,00$/, '')}</b><span>saldo de ${mesNome(m)}</span></div>
  </div>
  <div class="card"><h3>Avisos e lembretes</h3>${A.length ? `<div class="list">${A.slice(0, 25).map(a => `<button class="it" data-open="${esc(a.go)}"><span class="dot ${a.c}"></span><div class="tx"><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div></button>`).join('')}</div>` : '<p class="mut">Nenhum aviso agora. Aparecem aqui: carência do leite, próximas vacinas, partos e secagens previstos, diagnósticos de prenhez, manutenção das máquinas, estoque baixo e contas a vencer.</p>'}</div>
  ${atividade()}`;
}

/* ================= ANIMAIS ================= */
function vRebanho() {
  const esp = [...new Set(S.animais.map(a => a.especie).filter(Boolean))];
  const list = S.animais.filter(a => (filt === 'inativos' ? !ativo(a) : ativo(a) && (!filt || a.especie === filt)) && match(a)).sort(cmpNome);
  const car = carencias();
  const cont = {}; S.animais.filter(ativo).forEach(a => { const k = a.categoria || a.especie || 'Outros'; cont[k] = (cont[k] || 0) + (+a.quantidade || 1); });
  return `${head('Rebanho', ['animais', 'Animal'])}${chips([['', 'Todos'], ...esp.map(e => [e, e]), ['inativos', 'Vendidos / mortos']])}
  ${Object.keys(cont).length ? `<div class="chips sumr">${Object.entries(cont).map(([k, v]) => `<span class="tag">${esc(k)}: ${num(v)}</span>`).join('')}</div>` : ''}
  <div class="list">${list.length ? list.map(a => { const r = femea(a) && ['Bovino', 'Suíno', 'Equino', 'Ovino', 'Caprino'].includes(a.especie) ? repro(a) : null;
    return `<button class="it" data-open="an:${esc(a.id)}">${avatar(a)}<div class="tx"><b>${esc(LBL.animais(a))}</b><small>${esc([a.categoria || a.especie, a.raca, a.nascimento ? idade(a.nascimento) : '', +a.quantidade > 1 ? num(a.quantidade) + ' cabeças' : ''].filter(Boolean).join(' · '))}</small></div>
    <div class="tags">${car[a.id] ? tag('carência', 'r') : ''}${r && r.st !== 'Sem registro' ? tag(r.st, r.cls) : ''}${!ativo(a) ? tag(a.status, 's') : ''}</div></button>`; }).join('') : vazio('Nenhum animal aqui. Toque em “+ Animal” para cadastrar.')}</div>`;
}
function idade(n) { const d = parse(n), h = new Date(); let m = (h.getFullYear() - d.getFullYear()) * 12 + h.getMonth() - d.getMonth(); if (h.getDate() < d.getDate()) m--; if (m < 0) return ''; return m < 1 ? `${-diff(n)} dias` : m < 24 ? `${m} meses` : `${Math.floor(m / 12)} anos`; }
function fichaRepro(a, r, dentro) {
  const desde = r.serv ? -diff(r.serv.data) : null, g = r.g;
  const pct = r.prenhe && desde != null ? Math.max(0, Math.min(100, desde / g * 100)) : null;
  const secPct = r.secPrev ? (g - diasSec()) / g * 100 : null;
  const meses = desde != null ? Math.floor(desde / 30.4) : null;
  const linha = (l, v, c = '') => `<div class="fl ${c}"><span>${l}</span><b>${v}</b></div>`;
  const dSec = r.secPrev ? diff(r.secPrev) : null, dPar = r.prev ? diff(r.prev) : null;
  return `${dentro ? '' : `<div class="fh">${avatar(a)}<div class="tx"><b>${esc(LBL.animais(a))}</b><small>${esc(a.categoria || a.especie || '')}</small></div>${tag(r.st, r.cls)}</div>`}
  ${r.serv ? linha(r.serv.tipo === 'Inseminação' ? 'Inseminada em' : 'Coberta em', `${dt(r.serv.data)} <small>(${desde} dias${meses ? `, ${meses} ${meses === 1 ? 'mês' : 'meses'}` : ''})</small>`) : ''}
  ${r.serv && r.serv.touro ? linha('Touro / sêmen', esc(r.serv.touro)) : ''}
  ${r.prenhe && r.prev ? linha('Cria prevista', `${dt(r.prev)} <small>(${quando(dPar)})</small>`, dPar <= 15 ? 'hl' : '') : ''}
  ${r.secPrev ? linha('Secar em', `${dt(r.secPrev)} <small>(${quando(dSec)})</small>`, dSec <= 0 ? 'hr' : dSec <= 15 ? 'hl' : '') : ''}
  ${pct != null ? `<div class="gest" role="img" aria-label="Gestação: ${Math.round(pct)}%"><i style="width:${pct.toFixed(1)}%"></i>${secPct != null ? `<em style="left:${secPct.toFixed(1)}%"></em>` : ''}</div>
    <div class="gl"><span>${r.serv.tipo === 'Inseminação' ? 'Inseminação' : 'Cobertura'}</span>${secPct != null ? `<span class="s" style="left:${secPct.toFixed(1)}%">Secar</span>` : ''}<span>Cria</span></div>` : ''}
  ${r.st === 'Inseminada' || r.st === 'Coberta' ? `<p class="fn">Prenhez ainda não confirmada${r.acao ? ' · ' + esc(r.acao) : ''}.</p>` : !r.prenhe && r.acao ? `<p class="fn">${esc(r.acao)}${r.del != null && a.especie === 'Bovino' ? ` · ${r.del} dias em lactação` : ''}</p>` : ''}
  ${!r.serv && !r.parto ? '<p class="fn">Nenhuma inseminação anotada.</p>' : ''}
  ${dentro ? '' : `<div class="fa">${r.secPrev && dSec <= 15 ? `<button class="btn sm" data-acao="Secagem:${esc(a.id)}">Registrar secagem</button>` : ''}${r.prenhe && dPar != null && dPar <= 15 ? `<button class="btn sm" data-acao="Parto:${esc(a.id)}">Registrar parto</button>` : ''}${!r.prenhe ? `<button class="btn sm" data-acao="Inseminação:${esc(a.id)}">Registrar inseminação</button>` : r.st !== 'Prenhe' ? `<button class="btn sm sec" data-acao="Diagnóstico de prenhez:${esc(a.id)}">Confirmar prenhez</button>` : ''}<button class="btn sm sec" data-open="an:${esc(a.id)}">Ver tudo</button></div>`}`;
}
function vReproducao() {
  const fem = S.animais.filter(a => ativo(a) && femea(a) && match(a)).map(a => ({ a, r: repro(a) }));
  const ordem = { Prenhe: 1, Inseminada: 2, Coberta: 2, Parida: 3, Vazia: 0, 'Sem registro': 4 };
  const sts = [...new Set(fem.map(x => x.r.st))];
  const prox = x => x.r.secPrev && x.r.secPrev >= addDays(hoje(), -60) ? x.r.secPrev : x.r.prev || 'z';
  const list = fem.filter(x => !filt || x.r.st === filt).sort((x, y) => (x.r.prenhe ? 0 : 1) - (y.r.prenhe ? 0 : 1) || prox(x).localeCompare(prox(y)) || ordem[x.r.st] - ordem[y.r.st]);
  const cont = st => fem.filter(x => x.r.st === st).length;
  const ev = S.reproducao.slice().sort(byDateDesc('data')).slice(0, 15);
  return `${head('Reprodução', ['reproducao', 'Evento'])}
  <div class="kpi"><div class="card"><b>${cont('Prenhe')}</b><span>prenhes</span></div><div class="card"><b>${cont('Inseminada') + cont('Coberta')}</b><span>inseminadas, sem confirmar</span></div><div class="card"><b>${fem.filter(x => x.r.secPrev && diff(x.r.secPrev) <= 15).length}</b><span>para secar em 15 dias</span></div><div class="card"><b>${fem.filter(x => x.r.prenhe && x.r.prev && diff(x.r.prev) <= 30).length}</b><span>crias nos próximos 30 dias</span></div></div>
  ${chips([['', 'Todas'], ...sts.map(s => [s, s])])}
  <p class="mut small">Aviso para secar ${diasSec()} dias (${diasSec() === 45 ? 'um mês e meio' : num(diasSec() / 30.4, 1) + ' meses'}) antes da cria prevista. Gestação da vaca: ${gestDe({ especie: 'Bovino' })} dias. Dá para mudar em Gestão → Família e conta.</p>
  <div class="grid">${list.length ? list.map(({ a, r }) => `<div class="card ficha${r.secPrev && diff(r.secPrev) <= 0 ? ' alerta' : ''}">${fichaRepro(a, r)}</div>`).join('') : vazio('Nenhuma fêmea cadastrada. No cadastro do animal, marque o sexo “Fêmea”.')}</div>
  <h3 class="sec">Últimos eventos</h3><div class="list">${ev.length ? ev.map(e => { const a = get('animais', e.animalId); return `<button class="it" data-edit="reproducao:${esc(e.id)}"><div class="tx"><b>${esc(e.tipo)} · ${esc(a ? a.nome : '—')}</b><small>${dt(e.data)}${e.touro ? ' · ' + esc(e.touro) : ''}${e.resultado ? ' · ' + esc(e.resultado) : ''}${e.criaNome ? ' · cria: ' + esc(e.criaNome) : ''}</small></div></button>`; }).join('') : vazio('Nenhum evento ainda.')}</div>`;
}
function idadeLonga(n) {
  if (!n) return 'não informada';
  const d = parse(n), h = new Date(); let m = (h.getFullYear() - d.getFullYear()) * 12 + h.getMonth() - d.getMonth(); if (h.getDate() < d.getDate()) m--;
  if (m < 0) return '—'; if (m < 1) return `${-diff(n)} dias`;
  const a = Math.floor(m / 12), r = m % 12;
  return [a ? `${a} ${a === 1 ? 'ano' : 'anos'}` : '', r ? `${r} ${r === 1 ? 'mês' : 'meses'}` : ''].filter(Boolean).join(' e ');
}
function vacinasPet(a) {
  const san = S.sanidade.filter(x => x.animalId === a.id).sort(byDateDesc('data'));
  return PET_VAC.filter(v => !v.esp || v.esp === a.especie).map(v => {
    const ult = san.find(x => v.m.test(x.produto || '') || (v.tipo && x.tipo === v.tipo && !PET_VAC.some(o => o !== v && o.m.test(x.produto || ''))));
    const prox = ult ? (ult.proxima || addDays(ult.data, v.d)) : null;
    return { v, ult, prox, d: prox ? diff(prox) : null };
  });
}
function vPets() {
  const list = S.animais.filter(a => isPet(a) && (filt === 'inativos' ? !ativo(a) : ativo(a)) && match(a)).sort(cmpNome);
  const atras = list.flatMap(a => vacinasPet(a).filter(x => x.ult && x.d < 0)).length;
  return `<div class="bar"><h2>Cães e gatos</h2><input class="search" id="q" type="search" placeholder="Buscar…" value="${esc(q)}" aria-label="Buscar"><button class="btn" id="npet">+ Cão ou gato</button></div>
  ${chips([['', 'Ativos'], ['inativos', 'Que já não estão']])}
  ${atras ? `<div class="card warn"><b>${atras} vacina(s) ou remédio(s) atrasado(s).</b> Veja os itens em vermelho.</div>` : ''}
  <div class="grid">${list.length ? list.map(a => `<div class="card ficha"><div class="fh">${avatar(a)}<div class="tx"><b>${esc(LBL.animais(a))}</b><small>${esc([a.especie === 'Cão' ? 'Cachorro' : 'Gato', a.raca, a.sexo].filter(Boolean).join(' · '))}</small></div></div>
    <div class="fl"><span>Idade</span><b>${esc(idadeLonga(a.nascimento))}${a.nascimento ? ` <small>(nasceu ${dt(a.nascimento)})</small>` : ''}</b></div>
    ${vacinasPet(a).map(x => `<div class="fl ${x.d == null ? '' : x.d < 0 ? 'hr' : x.d <= 30 ? 'hl' : ''}"><span>${esc(x.v.n)}</span><b>${x.ult ? `${dt(x.ult.data)} <small>· próxima ${dt(x.prox)} (${quando(x.d)})</small>` : '<small>não anotada</small>'}</b></div>`).join('')}
    <div class="fa"><button class="btn sm" data-vac="${esc(a.id)}">+ Vacina / remédio</button><button class="btn sm sec" data-open="an:${esc(a.id)}">Ver tudo</button></div></div>`).join('')
    : vazio('Nenhum cão ou gato cadastrado. Toque em “+ Cão ou gato”.')}</div>
  <p class="mut small">A próxima dose é preenchida sozinha: vacinas a cada 1 ano, vermífugo a cada 3 meses e antipulgas a cada 1 mês. Dá para mudar a data no registro, por exemplo nas doses de filhote, conforme o veterinário indicar.</p>`;
}
function vSanidade() {
  const tipos = [...new Set(S.sanidade.map(s => s.tipo).filter(Boolean))];
  const list = S.sanidade.filter(s => (!filt || s.tipo === filt) && match({ ...s, a: get('animais', s.animalId)?.nome })).sort(byDateDesc('data'));
  const car = carencias();
  return `${head('Vacinas e remédios', ['sanidade', 'Aplicação'])}${chips([['', 'Todos'], ...tipos.map(t => [t, t])])}
  ${Object.keys(car).length ? `<div class="card warn"><b>Leite em carência — não entregar:</b> ${Object.entries(car).map(([id, c]) => `${esc(get('animais', id)?.nome || '?')} até ${dt(c.fim)}`).join(' · ')}</div>` : ''}
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Animal</th><th>Tipo</th><th>Produto</th><th>Dose</th><th>Próxima</th><th>Carência leite</th><th class="n">Custo</th></tr></thead><tbody>${list.slice(0, 300).map(s => { const a = get('animais', s.animalId); return `<tr data-edit="sanidade:${esc(s.id)}"><td>${dt(s.data)}</td><td>${esc(a ? a.nome : '—')}</td><td>${esc(s.tipo)}</td><td>${esc(s.produto)}</td><td>${esc(s.dose || '')}</td><td>${s.proxima ? dt(s.proxima) : ''}</td><td>${+s.carenciaLeite ? `${num(s.carenciaLeite)} d (até ${dt(addDays(s.data, +s.carenciaLeite))})` : ''}</td><td class="n">${brl(s.custo)}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('Nenhuma vacina ou remédio anotado. Dá para aplicar em vários animais de uma vez.')}`;
}
function animalDetail(id) {
  const a = get('animais', id); if (!a) return closeSheet();
  const r = repro(a), car = carencias()[id], lv = leiteVaca(id, 7), lv30 = leiteVaca(id, 30);
  const ev = evOf(id).reverse(), san = S.sanidade.filter(s => s.animalId === id).sort(byDateDesc('data'));
  const filhos = S.animais.filter(x => x.mae && (x.mae === a.nome || x.mae === a.brinco));
  const back = () => animalDetail(id);
  openSheet(`<div class="dh">${avatar(a)}<div><h2>${esc(LBL.animais(a))}</h2><p class="mut">${esc([a.categoria || a.especie, a.raca, a.sexo].filter(Boolean).join(' · '))}</p></div></div>
  ${(a.fotos || []).length ? `<div class="gal">${a.fotos.map(f => `<img data-foto="${esc(f)}" alt="">`).join('')}</div>` : ''}
  ${car ? `<div class="card warn">Leite em carência até <b>${dt(car.fim)}</b> (${esc(car.produto)}). Não entregar ao laticínio.</div>` : ''}
  ${femea(a) && ['Bovino', 'Suíno', 'Equino', 'Ovino', 'Caprino'].includes(a.especie) ? `<div class="card ficha">${fichaRepro(a, r, true)}</div>` : ''}
  <dl class="dl"><dt>Nascimento</dt><dd>${a.nascimento ? `${dt(a.nascimento)} (${isPet(a) ? idadeLonga(a.nascimento) : idade(a.nascimento)})` : '—'}</dd>
  ${+a.quantidade > 1 ? `<dt>Quantidade</dt><dd>${num(a.quantidade)}</dd>` : ''}<dt>Mãe / pai</dt><dd>${esc(a.mae || '—')} / ${esc(a.pai || '—')}</dd>
  <dt>Origem</dt><dd>${esc(a.origem || '—')}${a.valorCompra ? ' · ' + brl(a.valorCompra) : ''}</dd><dt>Situação</dt><dd>${esc(a.status || 'Ativo')}</dd>
  ${lv30.dias ? `<dt>Leite</dt><dd>média ${num(lv.media, 1)} L/dia (7 dias) · ${num(lv30.media, 1)} L/dia (30 dias)</dd>` : ''}
  ${filhos.length ? `<dt>Crias</dt><dd>${filhos.map(f => esc(f.nome)).join(', ')}</dd>` : ''}${a.obs ? `<dt>Obs.</dt><dd>${esc(a.obs)}</dd>` : ''}</dl>
  <div class="acts left"><button class="btn sec" id="ed">Editar animal</button><button class="btn" id="nr">+ Reprodução</button><button class="btn" id="ns">+ Vacina / remédio</button></div>
  ${femea(a) || ev.length ? `<h3 class="sec">Reprodução</h3><div class="list">${ev.length ? ev.map(e => `<button class="it" data-sedit="reproducao:${esc(e.id)}"><div class="tx"><b>${esc(e.tipo)}${e.resultado ? ' · ' + esc(e.resultado) : ''}</b><small>${dt(e.data)}${e.touro ? ' · ' + esc(e.touro) : ''}${e.criaNome ? ' · cria: ' + esc(e.criaNome) : ''}${e.obs ? ' · ' + esc(e.obs) : ''}</small></div></button>`).join('') : vazio('Nenhum evento.')}</div>` : ''}
  <h3 class="sec">Vacinas e remédios</h3><div class="list">${san.length ? san.map(s => `<button class="it" data-sedit="sanidade:${esc(s.id)}"><div class="tx"><b>${esc(s.tipo)} · ${esc(s.produto)}</b><small>${dt(s.data)}${s.dose ? ' · ' + esc(s.dose) : ''}${s.proxima ? ' · próxima ' + dt(s.proxima) : ''}${+s.carenciaLeite ? ' · carência ' + num(s.carenciaLeite) + ' d' : ''}</small></div></button>`).join('') : vazio('Nada anotado.')}</div>
  <div class="acts"><button class="btn sec" id="bx">Fechar</button></div>`, 'detail', back);
  loadFotos($('#sh'));
  $('#bx').onclick = closeSheet; $('#ed').onclick = () => form('animais', a, {}, { back });
  $('#nr').onclick = () => form('reproducao', null, { animalId: id }, { back }); $('#ns').onclick = () => form('sanidade', null, { animalId: id }, { back });
  $$('[data-sedit]', $('#sh')).forEach(b => b.onclick = () => { const [c, i] = b.dataset.sedit.split(':'); form(c, get(c, i), {}, { back }); });
}

/* ================= LEITE ================= */
let ordData = null, ordTurno = 'manha';
function vOrdenha() {
  if (!ordData) { ordData = hoje(); ordTurno = new Date().getHours() < 12 ? 'manha' : 'tarde'; }
  const lact = S.animais.filter(lactacao).sort(cmpNome), car = carencias();
  const dia = S.leite.find(l => l.id === ordData) || {}; const cur = ((dia.ordenhas || {})[ordTurno]) || {};
  const ant = S.leite.filter(l => l.data < ordData).sort(byDateDesc('data'))[0]; const prevT = ant ? ((ant.ordenhas || {})[ordTurno] || {}) : {};
  const dias = []; for (let i = 29; i >= 0; i--) { const d = addDays(hoje(), -i); const l = S.leite.find(x => x.id === d); dias.push({ l: dt(d), s: i % 5 === 0 ? d.slice(8) : '', v: l ? leiteTotal(l) : 0 }); }
  const hist = S.leite.slice().sort(byDateDesc('data')).slice(0, 31);
  const rank = lact.map(a => ({ a, ...leiteVaca(a.id, 7) })).filter(x => x.dias).sort((x, y) => y.media - x.media);
  return `<div class="bar"><h2>Ordenha</h2></div>
  <div class="card"><div class="ordh"><label class="lbl">Dia<input type="date" id="odata" value="${ordData}" max="${hoje()}"></label>
    <div class="seg" role="group" aria-label="Ordenha">${TURNOS.map(([k, l]) => `<button data-turno="${k}" aria-pressed="${k === ordTurno}">${l}</button>`).join('')}</div></div>
    ${lact.length ? `<form id="ordf" class="ord">${lact.map(a => `<label class="orow"><span>${esc(LBL.animais(a))}${car[a.id] ? ' ' + tag('carência', 'r') : ''}</span><input type="number" step="any" inputmode="decimal" name="${esc(a.id)}" value="${isN(cur[a.id]) ? cur[a.id] : ''}" placeholder="${isN(prevT[a.id]) ? num(prevT[a.id], 1) : 'L'}" aria-label="Litros de ${esc(a.nome)}"><i>L</i></label>`).join('')}
      <div class="ototal">Total desta ordenha: <b id="otot">0 L</b></div><button class="btn wide">Salvar ordenha</button></form>`
      : `<p class="mut">Para anotar vaca por vaca, cadastre as vacas com a categoria “Vaca em lactação” (ou registre um parto). Ou use só o total do dia abaixo.</p>`}
    <form id="tanf" class="fm tan"><label class="lbl">Total do dia no tanque (L)<input type="number" step="any" inputmode="decimal" name="tanque" value="${isN(dia.tanque) ? dia.tanque : ''}"></label>
      <label class="lbl">Leite descartado (L)<input type="number" step="any" inputmode="decimal" name="descarte" value="${isN(dia.descarte) ? dia.descarte : ''}"></label>
      <button class="btn sec full">Salvar total do dia</button></form></div>
  <div class="card"><h3>Últimos 30 dias</h3>${bars(dias, v => num(v) + ' L')}</div>
  ${rank.length ? `<div class="card"><h3>Média por vaca (últimos 7 dias)</h3><div class="rank">${rank.map(x => `<button class="rk" data-open="an:${esc(x.a.id)}"><span>${esc(x.a.nome)}</span><i style="width:${(x.media / rank[0].media * 100).toFixed(1)}%"></i><b>${num(x.media, 1)} L</b></button>`).join('')}</div></div>` : ''}
  <h3 class="sec">Dias anotados</h3>${hist.length ? `<div class="scroll"><table><thead><tr><th>Dia</th>${TURNOS.map(t => `<th class="n">${t[1]}</th>`).join('')}<th class="n">Total</th><th class="n">Tanque</th><th class="n">Descarte</th></tr></thead><tbody>${hist.map(l => `<tr data-dia="${esc(l.id)}"><td>${dt(l.data)}</td>${TURNOS.map(([k]) => { const v = sum(Object.values((l.ordenhas || {})[k] || {}), x => x); return `<td class="n">${v ? num(v, 1) : ''}</td>`; }).join('')}<td class="n"><b>${num(leiteTotal(l), 1)}</b></td><td class="n">${num(l.tanque, 1)}</td><td class="n">${num(l.descarte, 1)}</td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma ordenha anotada ainda.')}`;
}
function bindOrdenha() {
  const od = $('#odata'); if (!od) return;
  od.onchange = () => { ordData = od.value || hoje(); render(); };
  const f = $('#ordf');
  const tot = () => { if (f) $('#otot').textContent = num(sum($$('input', f), i => i.value.replace(',', '.')), 1) + ' L'; };
  if (f) { f.oninput = () => { f.dataset.dirty = ''; tot(); }; tot();
    f.onsubmit = e => { e.preventDefault(); delete f.dataset.dirty; const m = {}; $$('input', f).forEach(i => { const v = i.value.replace(',', '.'); if (v !== '' && isN(v)) m[i.name] = +v; });
      saveFields('leite', ordData, { data: ordData, ordenhas: { [ordTurno]: m } }, ['data', 'ordenhas.' + ordTurno]); toast(`Ordenha salva: ${num(sum(Object.values(m), x => x), 1)} L`); }; }
  $('#tanf').oninput = e => e.currentTarget.dataset.dirty = '';
  $('#tanf').onsubmit = e => { e.preventDefault(); delete e.target.dataset.dirty; const E = e.target.elements, t = E.tanque.value.replace(',', '.'), d = E.descarte.value.replace(',', '.');
    saveFields('leite', ordData, { data: ordData, tanque: t === '' ? null : +t, descarte: d === '' ? null : +d }, ['data', 'tanque', 'descarte']); toast('Total do dia salvo'); };
}
function vLaticinio() {
  const list = S.entregas.filter(match).sort(byDateDesc('mes'));
  const meses = []; for (let i = 11; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const m = fmtD(d).slice(0, 7); const ls = S.leite.filter(l => (l.data || '').startsWith(m)); meses.push({ l: mesNome(m), s: MESES[+m.slice(5) - 1], v: sum(ls, leiteTotal) }); }
  const aberto = sum(list.filter(e => e.situacao !== 'Recebido'), e => (+e.litros || 0) * (+e.preco || 0) + (+e.bonificacao || 0) - (+e.descontos || 0));
  return `${head('Laticínio', ['entregas', 'Mês entregue'])}
  <div class="card"><h3>Produção por mês (litros anotados)</h3>${bars(meses, v => num(v) + ' L')}</div>
  ${aberto ? `<p class="mut">A receber: <b>${brl(aberto)}</b></p>` : ''}
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Mês</th><th>Laticínio</th><th class="n">Litros</th><th class="n">R$/L</th><th class="n">Líquido</th><th>Situação</th></tr></thead><tbody>${list.map(e => { const liq = (+e.litros || 0) * (+e.preco || 0) + (+e.bonificacao || 0) - (+e.descontos || 0); return `<tr data-edit="entregas:${esc(e.id)}"><td>${mesNome(e.mes)}</td><td>${esc(e.laticinio || '')}</td><td class="n">${num(e.litros)}</td><td class="n">${e.preco ? num(e.preco, 4) : ''}</td><td class="n">${brl(liq)}</td><td>${tag(e.situacao || 'Em aberto', e.situacao === 'Recebido' ? 'ok' : 'w')}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('Anote aqui o que o laticínio paga a cada mês: litros, preço, bonificações e descontos.')}`;
}
function vQualidade() {
  const list = S.qualidade.filter(match).sort(byDateDesc('data'));
  const cel = (k, v) => { if (!isN(v)) return '<td class="n"></td>'; const [mn, mx] = LIM[k] || []; const bad = (mn != null && v < mn) || (mx != null && v > mx); return `<td class="n${bad ? ' bad' : ''}">${num(v, 2)}${bad ? ' ⚠' : ''}</td>`; };
  return `${head('Qualidade do leite', ['qualidade', 'Análise'])}
  <p class="mut">Referência da IN 76 (tanque): gordura ≥ 3,0 %, proteína ≥ 2,9 %, CCS ≤ 500 mil/mL, CBT ≤ 300 mil UFC/mL. Valores fora ficam marcados.</p>
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Laticínio</th><th class="n">Gordura %</th><th class="n">Proteína %</th><th class="n">CCS</th><th class="n">CBT</th><th class="n">ST %</th></tr></thead><tbody>${list.map(x => `<tr data-edit="qualidade:${esc(x.id)}"><td>${dt(x.data)}</td><td>${esc(x.laticinio || '')}</td>${cel('gordura', x.gordura)}${cel('proteina', x.proteina)}${cel('ccs', x.ccs)}${cel('cbt', x.cbt)}${cel('st', x.st)}</tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma análise anotada.')}`;
}

/* ================= LAVOURA ================= */
const safrasList = () => [...new Set([safraAtual(), ...S.plantios.map(p => p.safra).filter(Boolean), ...[...S.aplicacoes, ...S.pragas].filter(x => x.data).map(x => safraDe(x.data)), ...S.vendas.map(v => v.safra).filter(Boolean)])].sort().reverse();
function vPlantios() {
  const sf = filt || safraAtual();
  const list = S.plantios.filter(p => (p.safra || '') === sf && match(p)).sort((a, b) => (a.talhao || '').localeCompare(b.talhao || '', 'pt', { numeric: true }));
  const tot = c => sum(list.filter(p => (p.cultura || '').startsWith(c)), p => p.area);
  return `${head('Plantios', ['plantios', 'Plantio'])}${chips(safrasList().map(s => [s, 'Safra ' + s]), sf)}
  <p class="mut">${list.length} talhões · soja ${num(tot('Soja'), 2)} ha · milho ${num(tot('Milho'), 2)} ha</p>
  <div class="grid">${list.length ? list.map(p => { const ap = S.aplicacoes.filter(a => a.plantioId === p.id), c = sum(ap, a => a.custo), d = p.plantio && !p.colheita ? -diff(p.plantio) : null, pr = S.pragas.filter(x => x.plantioId === p.id).sort(byDateDesc('data'))[0];
    return `<button class="it card col" data-open="pl:${esc(p.id)}"><div class="row"><h3>${esc(p.talhao)}</h3>${tag(p.cultura || '—', (p.cultura || '').startsWith('Soja') ? 'ok' : 'w')}</div>
    <small class="mut">${p.area ? num(p.area, 2) + ' ha' : 'Área não informada'}${p.variedade ? ' · ' + esc(p.variedade) : ''}<br>${p.plantio ? 'Plantado ' + dt(p.plantio) + (d != null && d >= 0 ? ` (${d} dias)` : '') : 'Plantio não informado'}${p.status ? ' · ' + esc(p.status) : ''}<br>${ap.length} aplicações · ${brl(c)}${p.area && c ? ' (' + brl(c / p.area) + '/ha)' : ''}${p.producao && p.area ? `<br><b>${num(p.producao / p.area, 1)} sc/ha</b>` : ''}${pr ? `<br>Última praga: ${esc(pr.nome)} (${esc(pr.nivel || '')}) ${dt(pr.data)}` : ''}</small></button>`; }).join('') : vazio('Nenhum plantio nesta safra.')}</div>`;
}
function plantioDetail(id) {
  const p = get('plantios', id); if (!p) return closeSheet();
  const ap = S.aplicacoes.filter(e => e.plantioId === id).sort(byDateDesc('data')), pr = S.pragas.filter(e => e.plantioId === id).sort(byDateDesc('data'));
  const custo = sum(ap, a => a.custo), prod = p.producao && p.area ? p.producao / p.area : null;
  const vend = S.vendas.filter(v => v.safra === p.safra && (p.cultura || '').startsWith(v.cultura));
  const precoMed = sum(vend, v => v.sacas * v.preco) / (sum(vend, v => v.sacas) || 1);
  const back = () => plantioDetail(id);
  openSheet(`<h2>${esc(p.talhao)} · ${esc(p.cultura || '')}</h2>
  ${(p.fotos || []).length ? `<div class="gal">${p.fotos.map(f => `<img data-foto="${esc(f)}" alt="">`).join('')}</div>` : ''}
  <dl class="dl"><dt>Safra</dt><dd>${esc(p.safra || '—')}</dd><dt>Área</dt><dd>${p.area ? num(p.area, 2) + ' ha' : '—'}</dd><dt>Variedade</dt><dd>${esc(p.variedade || '—')}${p.populacao ? ' · ' + num(p.populacao) + ' pl/ha' : ''}</dd>
  <dt>Plantio</dt><dd>${dt(p.plantio) || '—'}</dd><dt>Colheita</dt><dd>${dt(p.colheita) || (p.colheitaPrev ? 'prevista ' + dt(p.colheitaPrev) : '—')}</dd>
  ${p.producao ? `<dt>Produção</dt><dd>${num(p.producao)} sc${prod ? ' · <b>' + num(prod, 1) + ' sc/ha</b>' : ''}</dd>` : ''}
  <dt>Custo de insumos</dt><dd>${brl(custo)}${p.area ? ' · ' + brl(custo / p.area) + '/ha' : ''}${prod && custo ? ' · ' + num(custo / p.area / (precoMed || 1), 1) + ' sc/ha' : ''}</dd>
  ${p.producao && vend.length ? `<dt>Receita estimada</dt><dd>${brl(p.producao * precoMed)} (preço médio ${brl(precoMed)}/sc) · saldo ${brl(p.producao * precoMed - custo)}</dd>` : ''}${p.obs ? `<dt>Obs.</dt><dd>${esc(p.obs)}</dd>` : ''}</dl>
  <div class="acts left"><button class="btn sec" id="ed">Editar plantio</button><button class="btn" id="na">+ Aplicação</button><button class="btn" id="np">+ Praga / doença</button></div>
  <h3 class="sec">Aplicações</h3><div class="list">${ap.length ? ap.map(e => `<button class="it" data-sedit="aplicacoes:${esc(e.id)}"><div class="tx"><b>${esc(e.produto)}${e.formula ? ' (' + esc(e.formula) + ')' : ''}</b><small>${[dt(e.data), e.tipo, e.alvo, e.dose ? num(e.dose, 2) + ' ' + (e.unidade || '') : '', e.custo ? brl(e.custo) : ''].filter(Boolean).map(esc).join(' · ')}</small></div></button>`).join('') : vazio('Nenhuma aplicação.')}</div>
  <h3 class="sec">Pragas e doenças</h3><div class="list">${pr.length ? pr.map(e => `<button class="it" data-sedit="pragas:${esc(e.id)}"><div class="tx"><b>${esc(e.nome)}</b><small>${[dt(e.data), e.tipo, e.estadio, e.acao].filter(Boolean).map(esc).join(' · ')}</small></div>${e.nivel ? tag(e.nivel, e.nivel === 'Alto' ? 'r' : e.nivel === 'Médio' ? 'w' : '') : ''}</button>`).join('') : vazio('Nada anotado.')}</div>
  <div class="acts"><button class="btn sec" id="bx">Fechar</button></div>`, 'detail', back);
  loadFotos($('#sh'));
  $('#bx').onclick = closeSheet; $('#ed').onclick = () => form('plantios', p, {}, { back });
  $('#na').onclick = () => form('aplicacoes', null, { plantioId: id, talhao: p.talhao, areaAplic: p.area }, { back }); $('#np').onclick = () => form('pragas', null, { plantioId: id, talhao: p.talhao }, { back });
  $$('[data-sedit]', $('#sh')).forEach(b => b.onclick = () => { const [c, i] = b.dataset.sedit.split(':'); form(c, get(c, i), {}, { back }); });
}
function vAreas() {
  const list = talhoes().filter(n => !q || norm(n).includes(norm(q)));
  return `${head('Áreas', ['aplicacoes', 'Aplicação'])}
  <p class="mut">O histórico de cada área: o que foi aplicado, plantado e encontrado nela, em todas as safras. Uma área aparece aqui assim que você registra algo nela.</p>
  <div class="grid">${list.length ? list.map(n => { const ap = daArea(S.aplicacoes, n).sort(byDateDesc('data')), u = ap[0], pl = plantioDe(n, hoje()), car = carenciaArea(n), pr = daArea(S.pragas, n).sort(byDateDesc('data'))[0];
    return `<button class="it card col" data-open="ar:${esc(n)}"><div class="row"><h3>${esc(n)}</h3>${pl ? tag(pl.cultura || '—', (pl.cultura || '').startsWith('Soja') ? 'ok' : 'w') : ''}${car ? tag('em carência', 'r') : ''}</div>
    <small class="mut">${u ? `Última aplicação: <b>${esc(u.produto)}</b>${u.tipo ? ' (' + esc(u.tipo) + ')' : ''} em ${dt(u.data)} · ${quandoPass(u.data)}` : 'Nenhuma aplicação ainda'}
    ${car ? `<br>Não colher antes de ${dt(car.fim)}` : ''}${pr ? `<br>Última ocorrência: ${esc(pr.nome)} em ${dt(pr.data)}` : ''}<br>${ap.length} aplicações registradas</small></button>`; }).join('') : vazio('Nenhuma área ainda. Toque em “+ Aplicação” e escreva o nome da área (ex.: Área do açude).')}</div>`;
}
const quandoPass = d => { const n = -diff(d); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : n > 0 ? `há ${n} dias` : `daqui a ${-n} dias`; };
function areaDetail(nome) {
  const ap = daArea(S.aplicacoes, nome), pr = daArea(S.pragas, nome), pls = S.plantios.filter(p => norm(p.talhao) === norm(nome)).sort(byDateDesc('safra'));
  if (!ap.length && !pr.length && !pls.length) return closeSheet();
  nome = talhoes().find(n => norm(n) === norm(nome)) || nome;
  const car = carenciaArea(nome), back = () => areaDetail(nome), atual = plantioDe(nome, hoje());
  const itens = [...ap.map(a => ({ k: 'aplicacoes', d: a.data, x: a })), ...pr.map(x => ({ k: 'pragas', d: x.data, x }))].sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  let sAnt = '', linhas = '';
  for (const it of itens) {
    const sf = safraDe(it.d || hoje()); if (sf !== sAnt) { linhas += `<h4 class="sf">Safra ${esc(sf)}</h4>`; sAnt = sf; }
    const x = it.x;
    linhas += it.k === 'aplicacoes'
      ? `<button class="it" data-sedit="aplicacoes:${esc(x.id)}"><span class="dot ${DEF.includes(x.tipo) ? 'w' : ''}"></span><div class="tx"><b>${dt(x.data)} · ${esc(x.produto)}</b><small>${[x.tipo, x.alvo ? 'contra ' + x.alvo : '', x.dose ? num(x.dose, 2) + ' ' + (x.unidade || '') : '', x.calda ? num(x.calda) + ' L/ha de calda' : '', +x.carencia ? 'carência ' + num(x.carencia) + ' d' : '', x.responsavel, x.clima].filter(Boolean).map(esc).join(' · ')}</small></div></button>`
      : `<button class="it" data-sedit="pragas:${esc(x.id)}"><span class="dot r"></span><div class="tx"><b>${dt(x.data)} · ${esc(x.nome)}</b><small>${[x.tipo, x.nivel ? 'nível ' + x.nivel : '', x.estadio, x.acao].filter(Boolean).map(esc).join(' · ')}</small></div></button>`;
  }
  openSheet(`<h2>${esc(nome)}</h2>
  ${car ? `<div class="card warn">Em carência: <b>não colher antes de ${dt(car.fim)}</b> (${esc(car.produto)}).</div>` : ''}
  ${pls.length ? `<div class="chips" style="margin-bottom:12px">${pls.map(p => `<button class="chip" data-pl="${esc(p.id)}">${esc(p.safra || '')} · ${esc(p.cultura || '')}${p.area ? ' · ' + num(p.area, 2) + ' ha' : ''}</button>`).join('')}</div>` : ''}
  <div class="acts left"><button class="btn" id="na">+ Aplicação</button><button class="btn sec" id="np">+ Praga / doença</button>${atual ? '' : '<button class="btn sec" id="npl">+ Plantio nesta área</button>'}</div>
  <h3 class="sec">Histórico</h3><div class="list">${linhas || vazio('Nada registrado ainda.')}</div>
  <p class="mut small">Ponto amarelo: veneno (defensivo). Ponto verde: adubo e outros. Ponto vermelho: praga ou doença encontrada.</p>
  <div class="acts"><button class="btn sec" id="bx">Fechar</button></div>`, 'detail', back);
  $('#bx').onclick = closeSheet;
  $('#na').onclick = () => form('aplicacoes', null, { talhao: nome, plantioId: atual?.id || '', areaAplic: atual?.area || '' }, { back });
  $('#np').onclick = () => form('pragas', null, { talhao: nome, plantioId: atual?.id || '' }, { back });
  const npl = $('#npl'); if (npl) npl.onclick = () => form('plantios', null, { talhao: nome }, { back });
  $$('[data-pl]', $('#sh')).forEach(b => b.onclick = () => plantioDetail(b.dataset.pl));
  $$('[data-sedit]', $('#sh')).forEach(b => b.onclick = () => { const [c, i] = b.dataset.sedit.split(':'); form(c, get(c, i), {}, { back }); });
}
function vAplicacoes() {
  const sf = filt || safraAtual();
  const list = S.aplicacoes.filter(a => { const p = get('plantios', a.plantioId); return (p ? p.safra : safraDe(a.data || hoje())) === sf && match({ ...a, t: talhaoOf(a) }); }).sort(byDateDesc('data'));
  const porTipo = {}; list.forEach(a => porTipo[a.tipo || 'Outro'] = (porTipo[a.tipo || 'Outro'] || 0) + (+a.custo || 0));
  return `${head('Aplicações na lavoura', ['aplicacoes', 'Aplicação'])}${chips(safrasList().map(s => [s, 'Safra ' + s]), sf)}
  <p class="mut">${list.length} registros · ${brl(sum(list, a => a.custo))}${Object.keys(porTipo).length ? ' — ' + Object.entries(porTipo).filter(x => x[1]).map(([k, v]) => `${esc(k)} ${brl(v)}`).join(' · ') : ''}</p>
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Área</th><th>Produto</th><th>Tipo</th><th class="n">Dose</th><th class="n">Hectares</th><th class="n">Custo</th></tr></thead><tbody>${list.map(a => { const p = get('plantios', a.plantioId); return `<tr data-edit="aplicacoes:${esc(a.id)}"><td>${dt(a.data)}</td><td>${esc(talhaoOf(a) || '—')}${p ? ' · ' + esc(p.cultura || '') : ''}</td><td>${esc(a.produto)}${a.formula ? ' (' + esc(a.formula) + ')' : ''}</td><td>${esc(a.tipo || '')}${a.alvo ? ' · ' + esc(a.alvo) : ''}${+a.carencia ? ` · carência ${num(a.carencia)} d` : ''}</td><td class="n">${a.dose ? num(a.dose, 2) + ' ' + esc(a.unidade || '') : ''}</td><td class="n">${a.areaAplic ? num(a.areaAplic, 2) + ' ha' : ''}</td><td class="n">${brl(a.custo)}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('Nenhuma aplicação nesta safra.')}`;
}
function vPragas() {
  const list = S.pragas.filter(x => match({ ...x, t: talhaoOf(x) })).sort(byDateDesc('data'));
  return `${head('Pragas e doenças', ['pragas', 'Ocorrência'])}
  <div class="list">${list.length ? list.map(x => { const p = get('plantios', x.plantioId); return `<button class="it" data-edit="pragas:${esc(x.id)}">${x.fotos && x.fotos[0] ? `<span class="av sq"><img data-foto="${esc(x.fotos[0])}" alt=""></span>` : ''}<div class="tx"><b>${esc(x.nome)}</b><small>${[dt(x.data), talhaoOf(x) + (p ? ` (${p.cultura || ''})` : ''), x.estadio, x.acao].filter(Boolean).map(esc).join(' · ')}</small></div>${x.nivel ? tag(x.nivel, x.nivel === 'Alto' ? 'r' : x.nivel === 'Médio' ? 'w' : '') : ''}</button>`; }).join('') : vazio('Anote o que encontrar no monitoramento: praga, doença ou planta daninha, com foto.')}</div>`;
}
function vVendas() {
  const sf = filt || safraAtual();
  const list = S.vendas.filter(v => (v.safra || '') === sf && match(v)).sort(byDateDesc('data'));
  const prod = c => sum(S.plantios.filter(p => p.safra === sf && (p.cultura || '').startsWith(c)), p => p.producao);
  const vend = c => sum(list.filter(v => v.cultura === c), v => v.sacas);
  const resumo = ['Soja', 'Milho'].map(c => { const pr = prod(c), ve = vend(c); return pr || ve ? `<div class="card"><b>${num(ve)} sc</b><span>${c} vendida${pr ? ` de ${num(pr)} colhidas · saldo ${num(pr - ve)} sc` : ''}</span></div>` : ''; }).join('');
  return `${head('Venda da colheita', ['vendas', 'Venda'])}${chips(safrasList().map(s => [s, 'Safra ' + s]), sf)}
  ${resumo ? `<div class="kpi">${resumo}</div>` : ''}
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Cultura</th><th class="n">Sacas</th><th class="n">R$/sc</th><th class="n">Total</th><th>Comprador</th><th>Situação</th></tr></thead><tbody>${list.map(v => `<tr data-edit="vendas:${esc(v.id)}"><td>${dt(v.data)}</td><td>${esc(v.cultura)}</td><td class="n">${num(v.sacas)}</td><td class="n">${brl(v.preco)}</td><td class="n">${brl((+v.sacas || 0) * (+v.preco || 0))}</td><td>${esc(v.comprador || '')}${v.contrato ? ' · ' + esc(v.contrato) : ''}</td><td>${tag(v.situacao || '', v.situacao === 'Recebido' ? 'ok' : 'w')}</td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhuma venda nesta safra.')}`;
}

/* ================= GESTÃO ================= */
let finMes = null;
function vFinanceiro() {
  if (!finMes) finMes = mesAtual();
  const todos = lancTodos(); const anoM = finMes === 'ano';
  const list = todos.filter(l => (anoM ? (l.data || '').startsWith(hoje().slice(0, 4)) : (l.data || '').startsWith(finMes)) && (!filt || l.tipo === filt) && match(l)).sort(byDateDesc('data'));
  const R = sum(list.filter(l => l.tipo === 'Receita'), l => l.valor), D = sum(list.filter(l => l.tipo === 'Despesa'), l => l.valor);
  const cats = {}; list.filter(l => l.tipo === 'Despesa').forEach(l => cats[l.categoria] = (cats[l.categoria] || 0) + l.valor);
  const catArr = Object.entries(cats).sort((a, b) => b[1] - a[1]); const mx = catArr[0] ? catArr[0][1] : 1;
  const meses = [...new Set([mesAtual(), ...todos.map(l => (l.data || '').slice(0, 7)).filter(Boolean)])].sort().reverse().slice(0, 24);
  const aberto = todos.filter(l => l.aberto);
  return `${head('Financeiro', ['financeiro', 'Lançamento'])}
  <div class="ordh"><label class="lbl">Período<select id="finm"><option value="ano"${anoM ? ' selected' : ''}>Ano de ${hoje().slice(0, 4)}</option>${meses.map(m => `<option value="${m}"${m === finMes ? ' selected' : ''}>${mesNome(m)}</option>`).join('')}</select></label>
  <label class="ck"><input type="checkbox" id="fauto"${incluirAuto ? ' checked' : ''}> Incluir custos e vendas anotados nas outras telas</label></div>
  ${chips([['', 'Tudo'], ['Receita', 'Receitas'], ['Despesa', 'Despesas']])}
  <div class="kpi"><div class="card"><b>${brl(R)}</b><span>receitas</span></div><div class="card"><b>${brl(D)}</b><span>despesas</span></div><div class="card"><b class="${R - D < 0 ? 'neg' : ''}">${brl(R - D)}</b><span>saldo</span></div>
  ${aberto.length ? `<div class="card"><b>${brl(sum(aberto.filter(l => l.tipo === 'Receita'), l => l.valor) - sum(aberto.filter(l => l.tipo === 'Despesa'), l => l.valor))}</b><span>em aberto (a receber − a pagar)</span></div>` : ''}</div>
  ${catArr.length ? `<div class="card"><h3>Despesas por categoria</h3><div class="rank">${catArr.map(([k, v]) => `<div class="rk"><span>${esc(k)}</span><i style="width:${(v / mx * 100).toFixed(1)}%"></i><b>${brl(v)}</b></div>`).join('')}</div></div>` : ''}
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="n">Valor</th><th>Origem</th></tr></thead><tbody>${list.map(l => `<tr data-edit="${esc(l.src)}:${esc(l.id)}"><td>${dt(l.data)}</td><td>${esc(l.descricao)}${l.aberto ? ' ' + tag('em aberto', 'w') : ''}${l.fotos && l.fotos.length ? ' 📎' : ''}</td><td>${esc(l.categoria || '')}</td><td class="n ${l.tipo === 'Despesa' ? 'neg' : 'pos'}">${l.tipo === 'Despesa' ? '−' : '+'}${brl(l.valor)}</td><td class="mut">${l.src === 'financeiro' ? 'lançamento' : 'automático'}</td></tr>`).join('')}</tbody></table></div>` : vazio('Nenhum lançamento no período.')}
  <p class="mut small">“Automático” vem dos custos anotados em adubação, vacinas, reprodução e máquinas, e das vendas de grãos e do leite. Para não contar duas vezes, não lance de novo aqui o que já foi anotado nessas telas.</p>`;
}
function vEstoque() {
  const tipos = [...new Set(S.insumos.map(i => i.tipo).filter(Boolean))];
  const list = S.insumos.filter(i => (!filt || i.tipo === filt) && match(i)).sort(cmpNome);
  return `${head('Estoque de insumos', ['insumos', 'Insumo'])}${chips([['', 'Todos'], ...tipos.map(t => [t, t])])}
  <p class="mut">${list.length} itens · valor estimado ${brl(sum(list, i => (+i.quantidade || 0) * (+i.custoUnit || 0)))}</p>
  ${list.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Produto</th><th>Tipo</th><th class="n">Quantidade</th><th class="n">Custo/un</th><th>Validade</th><th>Fornecedor</th></tr></thead><tbody>${list.map(i => { const low = isN(i.minimo) && +i.quantidade <= +i.minimo, v = i.validade ? diff(i.validade) : null; return `<tr data-edit="insumos:${esc(i.id)}"><td><b>${esc(i.nome)}</b>${i.formula ? ' (' + esc(i.formula) + ')' : ''}</td><td>${esc(i.tipo || '')}</td><td class="n">${num(i.quantidade, 2)} ${esc(i.unidade || '')}${low ? ' ' + tag('baixo', 'w') : ''}</td><td class="n">${brl(i.custoUnit)}</td><td>${dt(i.validade)}${v != null && v < 0 ? ' ' + tag('vencido', 'r') : ''}</td><td>${esc(i.fornecedor || '')}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('Nenhum insumo cadastrado.')}`;
}
function vMaquinas() {
  const list = S.maquinas.filter(match).sort(cmpNome);
  return `${head('Máquinas', ['maquinas', 'Máquina'])}
  <div class="grid">${list.length ? list.map(m => { const regs = S.maqreg.filter(r => r.maquinaId === m.id), ano = hoje().slice(0, 4), ra = regs.filter(r => (r.data || '').startsWith(ano));
    return `<button class="it card col" data-open="mq:${esc(m.id)}"><div class="row"><h3>${esc(m.nome)}</h3>${tag(m.tipo || '—')}</div><small class="mut">${esc([m.modelo, m.ano].filter(Boolean).join(' · '))}${m.horimetro ? `<br>Horímetro/km: ${num(m.horimetro)}` : ''}<br>Em ${ano}: ${brl(sum(ra, r => r.valor))} · ${num(sum(ra, r => r.litros))} L de combustível</small></button>`; }).join('') : vazio('Cadastre tratores, colheitadeira, carros e equipamentos.')}</div>`;
}
function maquinaDetail(id) {
  const m = get('maquinas', id); if (!m) return closeSheet();
  const regs = S.maqreg.filter(r => r.maquinaId === id).sort(byDateDesc('data')); const back = () => maquinaDetail(id);
  openSheet(`<h2>${esc(m.nome)}</h2>${(m.fotos || []).length ? `<div class="gal">${m.fotos.map(f => `<img data-foto="${esc(f)}" alt="">`).join('')}</div>` : ''}
  <dl class="dl"><dt>Tipo</dt><dd>${esc(m.tipo || '—')}</dd><dt>Modelo</dt><dd>${esc([m.modelo, m.ano].filter(Boolean).join(' · ') || '—')}</dd><dt>Horímetro/km</dt><dd>${num(m.horimetro) || '—'}</dd><dt>Total gasto</dt><dd>${brl(sum(regs, r => r.valor))} · ${num(sum(regs, r => r.litros))} L</dd>${m.obs ? `<dt>Obs.</dt><dd>${esc(m.obs)}</dd>` : ''}</dl>
  <div class="acts left"><button class="btn sec" id="ed">Editar</button><button class="btn" id="nb">+ Abastecimento</button><button class="btn" id="nm">+ Manutenção</button></div>
  <h3 class="sec">Registros</h3><div class="list">${regs.length ? regs.map(r => `<button class="it" data-sedit="maqreg:${esc(r.id)}"><div class="tx"><b>${esc(r.tipo)}${r.descricao ? ' · ' + esc(r.descricao) : ''}</b><small>${[dt(r.data), r.horimetro ? num(r.horimetro) + ' h/km' : '', r.litros ? num(r.litros, 1) + ' L' : '', r.valor ? brl(r.valor) : '', r.proxData ? 'próxima ' + dt(r.proxData) : '', r.proxHoras ? 'próxima com ' + num(r.proxHoras) + ' h' : ''].filter(Boolean).map(esc).join(' · ')}</small></div></button>`).join('') : vazio('Nenhum registro.')}</div>
  <div class="acts"><button class="btn sec" id="bx">Fechar</button></div>`, 'detail', back);
  loadFotos($('#sh'));
  $('#bx').onclick = closeSheet; $('#ed').onclick = () => form('maquinas', m, {}, { back });
  $('#nb').onclick = () => form('maqreg', null, { maquinaId: id, tipo: 'Abastecimento' }, { back }); $('#nm').onclick = () => form('maqreg', null, { maquinaId: id, tipo: 'Manutenção' }, { back });
  $$('[data-sedit]', $('#sh')).forEach(b => b.onclick = () => { const [c, i] = b.dataset.sedit.split(':'); form(c, get(c, i), {}, { back }); });
}

/* ================= RELATÓRIOS ================= */
let rep = { tipo: 'leite', de: null, ate: null, safra: null };
function tabela(titulo, cols, rows) {
  return `<section class="rt"><h3>${esc(titulo)}</h3>${rows.length ? `<div class="scroll"><table data-csv="${esc(titulo)}"><thead><tr>${cols.map(c => `<th${c[1] ? ' class="n"' : ''}>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td${cols[i][1] ? ' class="n"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="mut">Sem registros no período.</p>'}</section>`;
}
function relatorio() {
  const { tipo, de, ate } = rep, inP = d => d && d >= de && d <= ate;
  if (tipo === 'leite') {
    const dias = S.leite.filter(l => inP(l.data)).sort(byDate('data'));
    const vacas = S.animais.filter(a => a.especie === 'Bovino').map(a => { let t = 0, n = 0; for (const l of dias) { let s = 0, tem = 0; for (const [k] of TURNOS) { const v = ((l.ordenhas || {})[k] || {})[a.id]; if (isN(v)) { s += +v; tem = 1; } } if (tem) { t += s; n++; } } return { a, t, n }; }).filter(x => x.n).sort((x, y) => y.t / y.n - x.t / x.n);
    const ent = S.entregas.filter(e => e.mes >= de.slice(0, 7) && e.mes <= ate.slice(0, 7)).sort(byDate('mes'));
    const tot = sum(dias, leiteTotal);
    return `<p><b>Total produzido:</b> ${num(tot)} L em ${dias.length} dias anotados (média ${num(dias.length ? tot / dias.length : 0, 1)} L/dia) · descarte ${num(sum(dias, l => l.descarte))} L</p>` +
      tabela('Produção por dia', [['Dia'], ...TURNOS.map(t => [t[1] + ' (L)', 1]), ['Total (L)', 1], ['Tanque (L)', 1], ['Descarte (L)', 1]], dias.map(l => [dt(l.data), ...TURNOS.map(([k]) => num(sum(Object.values((l.ordenhas || {})[k] || {}), x => x), 1)), num(leiteTotal(l), 1), num(l.tanque, 1), num(l.descarte, 1)])) +
      tabela('Produção por vaca', [['Vaca'], ['Dias', 1], ['Total (L)', 1], ['Média (L/dia)', 1]], vacas.map(x => [LBL.animais(x.a), x.n, num(x.t, 1), num(x.t / x.n, 1)])) +
      tabela('Laticínio', [['Mês'], ['Laticínio'], ['Litros', 1], ['R$/L', 1], ['Líquido (R$)', 1], ['Situação']], ent.map(e => [mesNome(e.mes), e.laticinio || '', num(e.litros), num(e.preco, 4), num((+e.litros || 0) * (+e.preco || 0) + (+e.bonificacao || 0) - (+e.descontos || 0), 2), e.situacao || ''])) +
      tabela('Qualidade', [['Data'], ['Gordura %', 1], ['Proteína %', 1], ['CCS', 1], ['CBT', 1], ['ST %', 1]], S.qualidade.filter(x => inP(x.data)).sort(byDate('data')).map(x => [dt(x.data), num(x.gordura, 2), num(x.proteina, 2), num(x.ccs), num(x.cbt), num(x.st, 2)]));
  }
  if (tipo === 'rebanho') {
    const at = S.animais.filter(ativo).sort(cmpNome);
    return tabela('Animais ativos', [['Nome'], ['Brinco'], ['Espécie'], ['Categoria'], ['Raça'], ['Nascimento'], ['Reprodução'], ['Parto previsto']], at.map(a => { const r = femea(a) ? repro(a) : null; return [a.nome, a.brinco || '', a.especie || '', a.categoria || '', a.raca || '', dt(a.nascimento), r ? r.st : '', r && r.st === 'Prenhe' ? dt(r.prev) : '']; })) +
      tabela('Reprodução no período', [['Data'], ['Animal'], ['Evento'], ['Touro / sêmen'], ['Resultado / cria']], S.reproducao.filter(e => inP(e.data)).sort(byDate('data')).map(e => [dt(e.data), get('animais', e.animalId)?.nome || '', e.tipo, e.touro || '', e.resultado || e.criaNome || ''])) +
      tabela('Vacinas e remédios no período', [['Data'], ['Animal'], ['Tipo'], ['Produto'], ['Dose'], ['Carência leite (d)', 1], ['Próxima'], ['Custo (R$)', 1]], S.sanidade.filter(s => inP(s.data)).sort(byDate('data')).map(s => [dt(s.data), get('animais', s.animalId)?.nome || '', s.tipo, s.produto, s.dose || '', num(s.carenciaLeite), dt(s.proxima), num(s.custo, 2)])) +
      tabela('Saídas (vendidos, mortos, doados)', [['Nome'], ['Espécie'], ['Situação']], S.animais.filter(a => !ativo(a)).map(a => [a.nome, a.especie || '', a.status]));
  }
  if (tipo === 'lavoura') {
    const sf = rep.safra || safraAtual(); const pl = S.plantios.filter(p => p.safra === sf).sort((a, b) => (a.talhao || '').localeCompare(b.talhao || '', 'pt', { numeric: true }));
    const ids = new Set(pl.map(p => p.id));
    return tabela(`Plantios — safra ${sf}`, [['Talhão'], ['Cultura'], ['Área (ha)', 1], ['Variedade'], ['Plantio'], ['Colheita'], ['Produção (sc)', 1], ['sc/ha', 1], ['Custo insumos (R$)', 1], ['R$/ha', 1]], pl.map(p => { const c = sum(S.aplicacoes.filter(a => a.plantioId === p.id), a => a.custo); return [p.talhao, p.cultura || '', num(p.area, 2), p.variedade || '', dt(p.plantio), dt(p.colheita), num(p.producao), p.producao && p.area ? num(p.producao / p.area, 1) : '', num(c, 2), p.area ? num(c / p.area, 2) : '']; })) +
      tabela('Aplicações (adubos e defensivos)', [['Data'], ['Área'], ['Produto'], ['Tipo'], ['Alvo'], ['Carência (d)', 1], ['NPK'], ['Dose'], ['Hectares', 1], ['Custo (R$)', 1]], S.aplicacoes.filter(a => ids.has(a.plantioId) || (!a.plantioId && safraDe(a.data || hoje()) === sf)).sort(byDate('data')).map(a => [dt(a.data), talhaoOf(a), a.produto, a.tipo || '', a.alvo || '', num(a.carencia), a.formula || '', a.dose ? num(a.dose, 2) + ' ' + (a.unidade || '') : '', num(a.areaAplic, 2), num(a.custo, 2)])) +
      tabela('Pragas e doenças', [['Data'], ['Talhão'], ['Ocorrência'], ['Nível'], ['Estádio'], ['Ação']], S.pragas.filter(x => ids.has(x.plantioId) || (!x.plantioId && safraDe(x.data || hoje()) === sf)).sort(byDate('data')).map(x => [dt(x.data), talhaoOf(x), x.nome, x.nivel || '', x.estadio || '', x.acao || ''])) +
      tabela('Vendas', [['Data'], ['Cultura'], ['Sacas', 1], ['R$/sc', 1], ['Total (R$)', 1], ['Comprador'], ['Situação']], S.vendas.filter(v => v.safra === sf).sort(byDate('data')).map(v => [dt(v.data), v.cultura, num(v.sacas), num(v.preco, 2), num((+v.sacas || 0) * (+v.preco || 0), 2), v.comprador || '', v.situacao || '']));
  }
  if (tipo === 'financeiro') {
    const l = lancTodos().filter(x => inP(x.data)).sort(byDate('data')); const cats = {};
    l.forEach(x => { const k = x.tipo + '|' + x.categoria; cats[k] = (cats[k] || 0) + x.valor; });
    const R = sum(l.filter(x => x.tipo === 'Receita'), x => x.valor), D = sum(l.filter(x => x.tipo === 'Despesa'), x => x.valor);
    return `<p><b>Receitas</b> ${brl(R)} · <b>Despesas</b> ${brl(D)} · <b>Saldo</b> ${brl(R - D)}</p>` +
      tabela('Resumo por categoria', [['Tipo'], ['Categoria'], ['Valor (R$)', 1]], Object.entries(cats).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [...k.split('|'), num(v, 2)])) +
      tabela('Lançamentos', [['Data'], ['Tipo'], ['Categoria'], ['Descrição'], ['Valor (R$)', 1], ['Situação']], l.map(x => [dt(x.data), x.tipo, x.categoria || '', x.descricao || '', num(x.valor, 2), x.aberto ? 'Em aberto' : 'Pago / recebido']));
  }
  return '';
}
function vRelatorios() {
  if (!rep.de) { rep.ate = hoje(); rep.de = mesAtual() + '-01'; }
  const T = { leite: 'Leite', rebanho: 'Rebanho e sanidade', lavoura: 'Lavoura (por safra)', financeiro: 'Financeiro' };
  return `<div class="bar noprint"><h2>Relatórios</h2></div>
  <div class="card noprint"><div class="fm"><label class="lbl">Relatório<select id="rt">${Object.entries(T).map(([k, l]) => `<option value="${k}"${k === rep.tipo ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  ${rep.tipo === 'lavoura' ? `<label class="lbl">Safra<select id="rsf">${safrasList().map(s => `<option${s === (rep.safra || safraAtual()) ? ' selected' : ''}>${s}</option>`).join('')}</select></label>` : `<label class="lbl">De<input type="date" id="rde" value="${rep.de}"></label><label class="lbl">Até<input type="date" id="rate" value="${rep.ate}"></label>`}
  <div class="chips full"><button class="chip" data-per="mes">Este mês</button><button class="chip" data-per="mesant">Mês passado</button><button class="chip" data-per="ano">Este ano</button><button class="chip" data-per="12">Últimos 12 meses</button></div>
  <div class="acts full left"><button class="btn" id="rprint">Imprimir / salvar PDF</button><button class="btn sec" id="rcsv">Baixar planilha (Excel)</button></div></div></div>
  <div id="rep" class="card"><h2>${T[rep.tipo]}</h2><p class="mut">${rep.tipo === 'lavoura' ? 'Safra ' + esc(rep.safra || safraAtual()) : `${dt(rep.de)} a ${dt(rep.ate)}`} · ${esc(state.familia?.nome || '')} · gerado em ${dt(hoje())}</p>${relatorio()}</div>`;
}
function bindRel() {
  const rt = $('#rt'); if (!rt) return;
  rt.onchange = () => { rep.tipo = rt.value; render(); };
  const de = $('#rde'), at = $('#rate'), sf = $('#rsf');
  if (de) de.onchange = () => { rep.de = de.value || rep.de; render(); }; if (at) at.onchange = () => { rep.ate = at.value || rep.ate; render(); };
  if (sf) sf.onchange = () => { rep.safra = sf.value; render(); };
  $$('[data-per]').forEach(b => b.onclick = () => { const p = b.dataset.per, h = new Date();
    if (p === 'mes') { rep.de = mesAtual() + '-01'; rep.ate = hoje(); }
    if (p === 'mesant') { const d = new Date(h.getFullYear(), h.getMonth() - 1, 1); rep.de = fmtD(d); rep.ate = fimMes(fmtD(d).slice(0, 7)); }
    if (p === 'ano') { rep.de = h.getFullYear() + '-01-01'; rep.ate = hoje(); }
    if (p === '12') { rep.de = addDays(hoje(), -365); rep.ate = hoje(); }
    render(); });
  $('#rprint').onclick = () => window.print();
  $('#rcsv').onclick = () => {
    const q = v => { v = String(v ?? ''); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    let out = '';
    $$('#rep table').forEach(t => { out += q(t.dataset.csv) + '\n'; for (const tr of t.rows) out += [...tr.cells].map(c => q(c.textContent)).join(';') + '\n'; out += '\n'; });
    baixar(`relatorio-${rep.tipo}-${hoje()}.csv`, '﻿' + out, 'text/csv;charset=utf-8');
  };
}
function baixar(nome, conteudo, tipo) {
  const b = new Blob([conteudo], { type: tipo }), u = URL.createObjectURL(b), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 1500);
}

/* ================= FAMÍLIA E CONTA ================= */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; render(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function instalarBanner(forcar) {
  if (standalone()) return forcar ? '<p class="mut">O app já está instalado neste aparelho. ✔</p>' : '';
  let dispensado = false; try { dispensado = localStorage.getItem('cf:noinst') === '1'; } catch (e) {}
  if (dispensado && !forcar) return '';
  const txt = deferredPrompt ? `<button class="btn" id="binst">Instalar o app</button>` :
    isIOS() ? `<p>No iPhone: abra este endereço no <b>Safari</b>, toque em <b>Compartilhar</b> (quadrado com seta) e depois em <b>“Adicionar à Tela de Início”</b>.</p>` :
      `<p>No Android: toque no menu <b>⋮</b> do Chrome e em <b>“Instalar app”</b> ou <b>“Adicionar à tela inicial”</b>.</p>`;
  return `<div class="card inst"><h3>Instale no celular</h3>${txt}${forcar ? '' : '<button class="lnk" id="bnoinst">Agora não</button>'}</div>`;
}
function vFamilia() {
  const f = state.familia || { nome: '', emails: [], membros: [] };
  const demo = state.mode === 'demo';
  return `<div class="bar"><h2>Família e conta</h2></div>
  ${demo ? `<div class="card warn"><b>Modo demonstração.</b> Os dados ficam só neste aparelho. Quando o banco da família for ligado, cada pessoa entra com seu e-mail e todos veem as mesmas informações.</div>` : ''}
  <div class="card"><h3>Você</h3><p>${esc(state.user?.nome || '')}${state.user?.email ? ' · ' + esc(state.user.email) : ''}</p>${demo ? '' : '<button class="btn sec" id="bsair">Sair da conta</button>'}</div>
  ${demo ? '' : `<div class="card"><h3>Quem pode usar</h3><p class="mut">Só os e-mails desta lista conseguem ver e editar os dados. A pessoa cria a conta no app com o mesmo e-mail.</p>
  <div class="list">${(f.membros || f.emails.map(e => ({ email: e }))).map(m => `<div class="it nob"><div class="tx"><b>${esc(m.nome || m.email)}</b><small>${esc(m.email)}</small></div>${m.email !== state.user.email ? `<button class="btn del sm" data-rmem="${esc(m.email)}">Remover</button>` : tag('você')}</div>`).join('')}</div>
  <form id="addm" class="fm" style="margin-top:12px"><label class="lbl">Nome<input name="nome" required></label><label class="lbl">E-mail<input name="email" type="email" required autocapitalize="off"></label><button class="btn full">Adicionar à família</button></form></div>`}
  ${instalarBanner(true)}
  <form class="card" id="cfgrep"><h3>Reprodução das vacas</h3><div class="fm">
  <label class="lbl">Avisar para secar quantos dias antes da cria<input name="diasSecagem" type="number" inputmode="numeric" min="0" value="${diasSec()}"></label>
  <label class="lbl">Dias de gestação da vaca<input name="gestBovino" type="number" inputmode="numeric" min="200" value="${gestDe({ especie: 'Bovino' })}"></label>
  <p class="mut small full">45 dias = um mês e meio. A gestação da vaca dura em média 283 dias (pouco mais de 9 meses).</p><button class="btn sec full">Salvar</button></div></form>
  <div class="card"><h3>Cópia de segurança</h3><p class="mut">Baixa todos os dados (menos as fotos) num arquivo. Bom fazer de vez em quando.</p><button class="btn sec" id="bbak">Baixar cópia de segurança</button>
  ${demo ? `<label class="btn sec" style="margin-top:8px">Restaurar de um arquivo<input type="file" accept=".json,application/json" id="brest" hidden></label>` : ''}</div>
  <p class="mut small">Caderno da Fazenda · versão 1.0</p>`;
}
function bindFamilia() {
  const bs = $('#bsair'); if (bs) bs.onclick = () => sair();
  const am = $('#addm'); if (am) am.onsubmit = e => { e.preventDefault(); const nome = am.elements.nome.value.trim(), email = am.elements.email.value.trim().toLowerCase(); if (!email) return; const f = state.familia;
    if (f.emails.includes(email)) return toast('Esse e-mail já está na lista');
    salvarFamilia({ ...f, emails: [...f.emails, email], membros: [...(f.membros || []), { nome, email }] }).then(() => toast(`${nome} adicionado(a). Peça para criar a conta com ${email}`)).catch(() => toast('Não foi possível salvar')); };
  $$('[data-rmem]').forEach(b => b.onclick = () => { const em = b.dataset.rmem, f = state.familia; salvarFamilia({ ...f, emails: f.emails.filter(x => x !== em), membros: (f.membros || []).filter(m => m.email !== em) }).then(() => toast('Removido')); });
  $('#cfgrep').onsubmit = e => { e.preventDefault(); const E = e.target.elements, ds = Math.round(+E.diasSecagem.value), gb = Math.round(+E.gestBovino.value);
    if (!(ds >= 0 && gb >= 200)) return toast('Confira os números');
    salvarFamilia({ ...state.familia, diasSecagem: ds, gestBovino: gb }).then(() => toast('Salvo para toda a família')).catch(() => toast('Não foi possível salvar')); };
  $('#bbak').onclick = () => { const d = {}; COLS.forEach(c => d[c] = S[c]); baixar(`caderno-fazenda-backup-${hoje()}.json`, JSON.stringify({ versao: 1, data: hoje(), dados: d }), 'application/json'); };
  const br = $('#brest'); if (br) br.onchange = async () => { try { const j = JSON.parse(await br.files[0].text()); for (const c of COLS) for (const o of (j.dados[c] || [])) save(c, o); toast('Dados restaurados'); } catch (e) { toast('Arquivo inválido'); } };
}

/* ================= telas de entrada ================= */
function vLogin() {
  return `<div class="login"><div class="lh">${LOGO}<h1>Caderno da Fazenda</h1><p>Animais, leite, lavoura e contas da família.</p></div>
  <form id="lf" class="card fm1"><div class="seg" role="group"><button type="button" data-lm="entrar" aria-pressed="${lmode === 'entrar'}">Entrar</button><button type="button" data-lm="criar" aria-pressed="${lmode === 'criar'}">Criar conta</button></div>
  ${lmode === 'criar' ? '<label class="lbl">Seu nome<input name="nome" autocomplete="name" required></label>' : ''}
  <label class="lbl">E-mail<input name="email" type="email" autocomplete="email" autocapitalize="off" required></label>
  <label class="lbl">Senha${lmode === 'criar' ? ' (mínimo 6 letras ou números)' : ''}<input name="senha" type="password" autocomplete="${lmode === 'criar' ? 'new-password' : 'current-password'}" required></label>
  <p class="err" id="lerr" hidden></p><button class="btn wide">${lmode === 'criar' ? 'Criar conta' : 'Entrar'}</button>
  ${lmode === 'entrar' ? '<button type="button" class="lnk" id="esq">Esqueci a senha</button>' : ''}</form>${instalarBanner()}</div>`;
}
let lmode = 'entrar';
function bindLogin() {
  $$('[data-lm]').forEach(b => b.onclick = () => { lmode = b.dataset.lm; render(); });
  const f = $('#lf'), err = $('#lerr');
  const show = m => { err.hidden = false; err.textContent = m; };
  f.onsubmit = async e => { e.preventDefault(); const E = f.elements; err.hidden = true; const b = $('button.wide', f); b.disabled = true; b.textContent = 'Aguarde…';
    try { if (lmode === 'criar') await criarConta(E.nome.value, E.email.value, E.senha.value); else await entrar(E.email.value, E.senha.value); }
    catch (x) { show(x.message); b.disabled = false; b.textContent = lmode === 'criar' ? 'Criar conta' : 'Entrar'; } };
  const esq = $('#esq'); if (esq) esq.onclick = async () => { const em = f.elements.email.value; if (!em) return show('Digite seu e-mail acima e toque de novo em “Esqueci a senha”.'); try { await esqueciSenha(em); toast('Enviamos um e-mail para trocar a senha'); } catch (x) { show(x.message); } };
}
function vNovaFamilia() {
  return `<div class="login"><div class="lh">${LOGO}<h1>Primeiro acesso</h1><p>Você é a primeira pessoa a entrar. Dê um nome para a propriedade; depois você adiciona os e-mails da família.</p></div>
  <form id="nf" class="card fm1"><label class="lbl">Nome da propriedade / família<input name="nome" required placeholder="Ex.: Sítio Boa Vista"></label><button class="btn wide">Começar</button><button type="button" class="lnk" id="bsair2">Sair</button></form></div>`;
}
function vNaoMembro() {
  return `<div class="login"><div class="lh">${LOGO}<h1>Quase lá</h1><p>O e-mail <b>${esc(state.user.email)}</b> ainda não foi liberado. Peça para alguém da família abrir o app, ir em <b>Gestão → Família e conta</b> e adicionar esse e-mail. Depois disso, abra o app de novo.</p></div>
  <div class="card fm1"><button class="btn sec wide" id="bsair2">Entrar com outro e-mail</button></div></div>`;
}
const LOGO = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#1f5130"/><circle cx="44" cy="24" r="9" fill="#e8b931"/><path d="M0 44q16-8 32-2t32-4v26H0z" fill="#2e6b40"/><path d="M0 52q18-6 34-1t30-3v16H0z" fill="#7a5230"/><path d="M20 50V34m0 6c-3 0-5-2-5-5 3 0 5 2 5 5zm0 0c3 0 5-2 5-5-3 0-5 2-5 5z" stroke="#9ccf6e" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;

/* ================= render ================= */
function labelStack(root) { $$('table.stack', root).forEach(t => { const h = [...(t.rows[0]?.cells || [])].map(c => c.textContent); for (const r of [...t.rows].slice(1)) [...r.cells].forEach((c, i) => c.dataset.l = h[i] || ''); }); }
function syncTxt() {
  if (state.mode === 'demo') return ['Modo demonstração', 'w'];
  if (!navigator.onLine) return ['Sem internet — salvando no aparelho', 'w'];
  if (state.pending) return ['Enviando…', 'w'];
  return ['Sincronizado', 'ok'];
}
const VIEWS = { pets: vPets, rebanho: vRebanho, reproducao: vReproducao, sanidade: vSanidade, ordenha: vOrdenha, laticinio: vLaticinio, qualidade: vQualidade, areas: vAreas, plantios: vPlantios, aplicacoes: vAplicacoes, pragas: vPragas, vendas: vVendas, financeiro: vFinanceiro, estoque: vEstoque, maquinas: vMaquinas, relatorios: vRelatorios, familia: vFamilia };
function render() {
  const app = $('#app');
  if (!state.ready) { app.innerHTML = `<div class="login"><div class="lh">${LOGO}<p>Carregando…</p></div></div>`; return; }
  if (state.error && state.mode === 'firebase' && !state.user) { app.innerHTML = `<div class="login"><div class="lh">${LOGO}<p>${esc(state.error)}</p><button class="btn" onclick="location.reload()">Tentar de novo</button></div></div>`; return; }
  if (!state.user) { app.innerHTML = vLogin(); bindLogin(); return; }
  if (state.needFamilia) { app.innerHTML = vNovaFamilia(); $('#nf').onsubmit = e => { e.preventDefault(); criarFamilia(e.target.elements.nome.value).catch(() => toast('Não foi possível criar')); }; $('#bsair2').onclick = sair; return; }
  if (state.notMember) { app.innerHTML = vNaoMembro(); $('#bsair2').onclick = sair; return; }
  if (!$('#main')) app.innerHTML = `<header class="top"><div class="tin">${LOGO}<div><h1>Caderno da Fazenda</h1><span id="sync"></span></div></div></header><nav id="nav"></nav><div id="subnav"></div><main id="main"></main>`;
  const [st, sc] = syncTxt(); $('#sync').innerHTML = `<i class="${sc}"></i>${esc(st)}`;
  $('.top h1').textContent = state.familia?.nome || 'Caderno da Fazenda';
  $('#nav').innerHTML = Object.entries(TABS).map(([k, t]) => `<a href="#${k}"${k === view ? ' aria-current="page"' : ''}>${icon(k)}<span>${t.l}</span></a>`).join('');
  const subs = TABS[view].subs;
  $('#subnav').innerHTML = subs.length ? `<div class="subs">${subs.map(([k, l]) => `<a href="#${view}/${k}"${k === sub ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</div>` : '';
  const foc = document.activeElement && document.activeElement.id === 'q', pos = foc ? document.activeElement.selectionStart : 0;
  const scrollY = window.scrollY, keep = {}, ae = document.activeElement;
  const kk = i => `${ordData}|${ordTurno}|${i.form.id}|${i.name}`;
  $$('#main form[data-dirty] input').forEach(i => keep[kk(i)] = i.value);
  const focK = ae && ae.form && ae.form.dataset.dirty !== undefined && $('#main').contains(ae) ? kk(ae) : null;
  $('#main').innerHTML = view === 'inicio' ? vInicio() : VIEWS[sub]();
  window.scrollTo(0, scrollY);
  $$('#main form input').forEach(i => { if (i.form && i.form.id && kk(i) in keep) { i.value = keep[kk(i)]; i.form.dataset.dirty = ''; if (kk(i) === focK) i.focus(); } });
  labelStack($('#main'));
  loadFotos($('#main'));
  const qi = $('#q'); if (qi) { qi.oninput = e => { q = e.target.value; render(); }; if (foc) { qi.focus(); qi.setSelectionRange(pos, pos); } }
  if (sub === 'ordenha' && view === 'leite') bindOrdenha();
  if (sub === 'relatorios') bindRel();
  if (sub === 'familia') bindFamilia();
  const np = $('#npet'); if (np) np.onclick = () => form('animais', null, { especie: 'Cão', categoria: 'Adulto' });
  if (sub === 'financeiro') { $('#finm').onchange = e => { finMes = e.target.value; render(); }; $('#fauto').onchange = e => { incluirAuto = e.target.checked; try { localStorage.setItem('cf:auto', incluirAuto ? '1' : '0'); } catch (x) {} render(); }; }
  const bi = $('#binst'); if (bi) bi.onclick = async () => { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; render(); };
  const bn = $('#bnoinst'); if (bn) bn.onclick = () => { try { localStorage.setItem('cf:noinst', '1'); } catch (e) {} render(); };
  if (SHEET && SHEET.kind === 'detail' && SHEET.fn) { const st2 = $('#sh').scrollTop; SHEET.fn(); $('#sh').scrollTop = st2; }
}

/* ================= eventos globais ================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-vac],[data-acao],[data-new],[data-open],[data-edit],[data-f],[data-go],[data-turno],[data-dia]'); if (!t || !$('#app').contains(t)) return;
  const d = t.dataset;
  if (d.vac) { form('sanidade', null, { animalId: d.vac }); return; }
  if (d.acao) { const i = d.acao.lastIndexOf(':'); form('reproducao', null, { animalId: d.acao.slice(i + 1), tipo: d.acao.slice(0, i) }); return; }
  if (d.new) {
    const need = { sanidade: ['animais', 'Cadastre um animal primeiro', 'animais/rebanho'], reproducao: ['animais', 'Cadastre um animal primeiro', 'animais/rebanho'], maqreg: ['maquinas', 'Cadastre uma máquina primeiro', 'gestao/maquinas'] }[d.new];
    if (need && !S[need[0]].length) { toast(need[1]); location.hash = need[2]; return; }
    form(d.new);
  }
  else if (d.open) { const i = d.open.indexOf(':'), k = d.open.slice(0, i), id = d.open.slice(i + 1); ({ an: animalDetail, pl: plantioDetail, mq: maquinaDetail, ar: areaDetail, in: i => form('insumos', get('insumos', i)), fi: i => form('financeiro', get('financeiro', i)) })[k](id); }
  else if (d.edit) { const [c, id] = d.edit.split(':'); const o = get(c, id); if (o) form(c, o); }
  else if (d.f !== undefined) { filt = d.f; render(); }
  else if (d.go) { location.hash = d.go; }
  else if (d.turno) { ordTurno = d.turno; render(); }
  else if (d.dia) { ordData = d.dia; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
});
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SHEET) closeSheet(); });
window.addEventListener('hashchange', route);
window.addEventListener('online', render); window.addEventListener('offline', render);
let lastDay = hoje(); setInterval(() => { if (hoje() !== lastDay) { lastDay = hoje(); ordData = null; if (!SHEET) render(); } }, 60000);
onChange(render);
route();
start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
