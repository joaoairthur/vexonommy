import type { Category, Draft, Transaction, Who } from "./types";

// ---------- finalidade sugerida pela descrição ----------
const REGRAS: [RegExp, Category][] = [
  [/ifood|i food|rappi|ze delivery|zé delivery|aiqfome/i, "iFood"],
  [/posto|shell|ipiranga|petrobras|br mania|combust|gasolina|ale comb/i, "Combustível"],
  // lojas online antes do "mercado" do supermercado (MERCADOLIVRE não é supermercado)
  [/mercado ?livre|mercadolivre|\bmeli\b|shopee|amazon|aliexpress|shein|magalu|magazine luiza|americanas|kabum/i, "Compras"],
  [/supermerc|mercado|carrefour|p[aã]o de a[cç]ucar|assa[ií]|atacad|extra |hortifruti|sams club|dia brasil|zaffari|savegnago|condor|oba /i, "Supermercado"],
  [/uber|99app|99 pop|99\*|cabify|taxi|t[aá]xi|metr[oô]|sptrans|bilhete|estapar|sem parar|veloe|conectcar/i, "Transporte"],
  [/farm[aá]cia|drogasil|droga ?raia|\braia\b|pague menos|panvel|drogaria|ultrafarma|s[aã]o jo[aã]o farm|nissei/i, "Farmácia"],
  [/netflix|spotify|amazon prime|prime video|disney|hbo|max\.com|youtube|apple\.com|icloud|google \*|deezer|globoplay|paramount|chatgpt|openai|claude|melimais|meli\+|meli plus|nubank vida|smart ?fit|academia|totalpass|gympass|wellhub/i, "Assinaturas"],
  [/restaurante|lanchonete|lanches|pizza|burger|mc ?donald|outback|habib|bk |subway|padaria|caf[eé]|bar |churrasc|sushi|starbucks/i, "Restaurante"],
  [/amazon|mercado ?livre|mercadolivre|shopee|magalu|magazine|aliexpress|shein|americanas|casas bahia|renner|riachuelo|c&a|zara/i, "Compras"],
  [/pet|cobasi|veterin/i, "Pets"],
  [/cinema|cinemark|ingresso|sympla|show|teatro|steam|playstation|xbox|nintendo/i, "Lazer"],
  [/aluguel|condom[ií]nio|imobili/i, "Moradia"],
  [/enel|light |cemig|copel|sabesp|energia|[aá]gua|vivo|claro|tim |oi |internet|net servi/i, "Contas"],
  [/financiamento|ve[ií]culo|seguro auto|ipva|detran|oficina|autope[cç]/i, "Veículo"],
  [/leroy|tok ?stok|camicado|etna|madeira ?madeira|telhanorte|do lar\b|utilidades|casa e constru|havan|lojas mel|cama mesa/i, "Casa"],
  [/^mp \*|mercadopago|pag\*|pagseguro|sumup|stone|cielo/i, "Compras"],
];

export function sugerirCategoria(descricao: string): Category {
  for (const [re, cat] of REGRAS) if (re.test(descricao)) return cat;
  return "Outros";
}

/** Pagamentos da fatura, estornos e créditos não são gastos. */
const NAO_E_GASTO = /pagamento (recebido|efetuado|de fatura)|pagto|estorno|cr[eé]dito de|reembolso|saldo anterior|ajuste a cr[eé]dito/i;

// ---------- utilitários ----------
function numeroBR(txt: string): number {
  let t = txt.replace(/[R$\s]/g, "").replace(/^\((.*)\)$/, "-$1");
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(/,/g, "");
  return Number(t);
}

function dataISO(txt: string): string | null {
  const t = txt.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const ano = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${ano}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  m = t.match(/^(\d{4})(\d{2})(\d{2})/); // OFX: 20261205120000[-3:BRT]
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function titulo(txt: string) {
  return txt.replace(/\s+/g, " ").trim().slice(0, 80) || "Lançamento";
}

export interface Bruto {
  date: string;
  title: string;
  /** como veio no arquivo (sinal original) */
  valor: number;
  /** finalidade já definida, quando o arquivo já traz */
  categoria?: Category;
}

/**
 * Decide qual sinal significa gasto. Faturas de cartão costumam trazer gastos
 * positivos; extratos de conta e OFX, gastos negativos. Usa o sinal da maioria.
 */
function soGastos(lista: Bruto[], preferirNegativo: boolean) {
  const neg = lista.filter((l) => l.valor < 0).length;
  const pos = lista.filter((l) => l.valor > 0).length;
  const gastoNegativo = neg === pos ? preferirNegativo : neg > pos;
  return lista
    .filter((l) => (gastoNegativo ? l.valor < 0 : l.valor > 0) && !NAO_E_GASTO.test(l.title))
    .map((l) => ({ ...l, valor: Math.abs(l.valor) }));
}

// ---------- OFX ----------
export function lerOFX(texto: string): Bruto[] {
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  const campo = (b: string, nome: string) => {
    const m = b.match(new RegExp(`<${nome}>([^<\\r\\n]*)`, "i"));
    return m ? m[1].trim() : "";
  };
  const lista: Bruto[] = [];
  for (const b of blocos) {
    const date = dataISO(campo(b, "DTPOSTED"));
    const valor = numeroBR(campo(b, "TRNAMT").replace(",", "."));
    const nome = campo(b, "NAME") || campo(b, "MEMO") || campo(b, "PAYEE");
    const memo = campo(b, "MEMO");
    if (!date || !Number.isFinite(valor)) continue;
    lista.push({ date, title: titulo(nome && memo && !memo.includes(nome) ? `${nome} ${memo}` : nome || memo), valor });
  }
  return soGastos(lista, true);
}

// ---------- CSV ----------
function separarLinha(linha: string, sep: string): string[] {
  const out: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else aspas = !aspas;
    } else if (c === sep && !aspas) {
      out.push(atual);
      atual = "";
    } else atual += c;
  }
  out.push(atual);
  return out.map((s) => s.trim());
}

const COL_DATA = /^(data|date|dt|data (da )?compra|data lan[cç]amento)/i;
const COL_DESC = /(descri|hist[oó]rico|lan[cç]amento|estabelecimento|title|t[ií]tulo|memo|detalhe|nome)/i;
const COL_VALOR = /^(valor|amount|value|valor \(r\$\)|valor em r\$|quantia)/i;

export function lerCSV(texto: string): Bruto[] {
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length < 2) return [];
  const amostra = linhas.slice(0, 5).join("\n");
  const sep = [";", "\t", ","].sort((a, b) => amostra.split(b).length - amostra.split(a).length)[0];

  // acha a linha de cabeçalho (alguns bancos colocam informações antes)
  let iCab = linhas.findIndex((l) => {
    const cols = separarLinha(l, sep);
    return cols.some((c) => COL_DATA.test(c)) && cols.some((c) => COL_VALOR.test(c));
  });
  let iData: number, iDesc: number, iValor: number;
  if (iCab >= 0) {
    const cab = separarLinha(linhas[iCab], sep);
    iData = cab.findIndex((c) => COL_DATA.test(c));
    iValor = cab.findIndex((c) => COL_VALOR.test(c));
    iDesc = cab.findIndex((c, i) => i !== iData && i !== iValor && COL_DESC.test(c));
  } else {
    // sem cabeçalho: adivinha pelas colunas da primeira linha
    iCab = -1;
    const cols = separarLinha(linhas[0], sep);
    iData = cols.findIndex((c) => dataISO(c));
    iValor = cols.findIndex((c, i) => i !== iData && /^-?\(?R?\$?\s?-?[\d.]+,?\d*\)?$/.test(c.replace(/\s/g, "")));
    iDesc = cols.findIndex((_, i) => i !== iData && i !== iValor);
  }
  if (iData < 0 || iValor < 0) return [];

  const lista: Bruto[] = [];
  for (const linha of linhas.slice(iCab + 1)) {
    const cols = separarLinha(linha, sep);
    const date = dataISO(cols[iData] ?? "");
    const valor = numeroBR(cols[iValor] ?? "");
    if (!date || !Number.isFinite(valor) || valor === 0) continue;
    lista.push({ date, title: titulo(iDesc >= 0 ? cols[iDesc] : ""), valor });
  }
  return soGastos(lista, false);
}

// ---------- montar os rascunhos para revisão ----------
export function paraRascunhos(
  brutos: Bruto[],
  cardId: string,
  payer: Who,
  existentes: Transaction[],
  prefixo: string,
): Draft[] {
  const chave = (d: string, v: number, t: string) => `${d}|${v.toFixed(2)}|${t.toLowerCase()}`;
  const ja = new Set(existentes.map((t) => chave(t.date, t.amount, t.title)));
  return brutos.map((b, i) => {
    const duplicado = ja.has(chave(b.date, b.valor, b.title));
    return {
      id: `${prefixo}-${i}`,
      title: b.title,
      date: b.date,
      amount: Math.round(b.valor * 100) / 100,
      category: b.categoria ?? sugerirCategoria(b.title),
      payer,
      card: cardId,
      selected: !duplicado,
      origem: "arquivo",
      duplicado,
    };
  });
}
