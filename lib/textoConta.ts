// Lê o texto de um print/PDF de conta (luz, água, internet, boleto) e acha valor, vencimento e nome.
// Tudo no aparelho, sem IA. É só um ponto de partida: a pessoa confere antes de salvar.
import type { Category } from "./types";

export interface ContaLida {
  nome: string | null;
  valor: number | null;
  /** AAAA-MM-DD */
  vencimento: string | null;
  categoria: Category | null;
}

const EMPRESAS: [RegExp, string, Category][] = [
  [/\b(cpfl|enel|light|cemig|copel|celesc|coelba|celpe|cosern|energisa|equatorial|neoenergia|edp|eletropaulo|rge|amazonas energia|elektro)\b/i, "Conta de luz", "Contas"],
  [/\b(sabesp|sanepar|cedae|copasa|embasa|compesa|caesb|corsan|casan|cagece|saae|dae|aguas? de)\b/i, "Conta de água", "Contas"],
  [/\b(comg[aá]s|naturgy|ultragaz|liquig[aá]s|supergasbras|copergas)\b/i, "Gás", "Contas"],
  [/\b(vivo|claro|tim|oi|net|nio|algar|sky|brisanet|desktop|unifique)\b/i, "Internet / telefone", "Contas"],
  [/\b(condom[ií]nio)\b/i, "Condomínio", "Moradia"],
  [/\b(aluguel|loca[cç][aã]o|imobili[aá]ria)\b/i, "Aluguel", "Moradia"],
  [/\b(iptu)\b/i, "IPTU", "Moradia"],
  [/\b(ipva|licenciamento|detran)\b/i, "IPVA / licenciamento", "Veículo"],
  [/\b(financiamento|parcela do contrato|cons[oó]rcio)\b/i, "Financiamento", "Veículo"],
  [/\b(escola|col[eé]gio|faculdade|mensalidade)\b/i, "Mensalidade", "Outros"],
  [/\b(plano de sa[uú]de|unimed|amil|bradesco sa[uú]de|sulam[eé]rica|hapvida)\b/i, "Plano de saúde", "Farmácia"],
];

/** \b do JavaScript não entende acento ("Condomínio" teria "nio" como palavra): usa limites com letras Unicode */
function palavraInteira(re: RegExp) {
  const corpo = re.source.replace(/^\\b/, "").replace(/\\b$/, "");
  return new RegExp(`(?<![\\p{L}\\d])${corpo}(?![\\p{L}\\d])`, "iu");
}

const VALOR = /(\d{1,3}(?:\.\d{3})*,\d{2})(?!\d)/g;
const numero = (t: string) => Number(t.replace(/\./g, "").replace(",", "."));

function dataISO(d: string, m: string, a: string) {
  const ano = a.length === 2 ? 2000 + Number(a) : Number(a);
  const mes = Number(m);
  const dia = Number(d);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function interpretarTextoConta(texto: string): ContaLida {
  const linhas = texto.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const tudo = linhas.join("\n");

  // valor: o que vem junto de "total a pagar / valor a pagar / valor do documento / total"
  let valor: number | null = null;
  const rotulos = /(total a pagar|valor a pagar|valor do documento|valor cobrado|valor total|total da conta|total)/i;
  for (let i = 0; i < linhas.length && valor === null; i++) {
    if (!rotulos.test(linhas[i]) || /\b(pago|anterior|tributos|impostos)\b/i.test(linhas[i])) continue;
    const aqui = [...linhas[i].matchAll(VALOR)];
    const prox = aqui.length ? aqui : [...(linhas[i + 1] ?? "").matchAll(VALOR)];
    if (prox.length) valor = numero(prox[prox.length - 1][1]);
  }
  // sem rótulo: o maior valor com centavos do texto (geralmente é o total)
  if (valor === null) {
    const todos = [...tudo.matchAll(VALOR)].map((m) => numero(m[1])).filter((n) => n > 0 && n < 1000000);
    if (todos.length) valor = Math.max(...todos);
  }

  // vencimento: data perto de "vencimento"/"vence"; senão a primeira data do texto
  let vencimento: string | null = null;
  const perto = /venc\w*[^\d]{0,25}(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/i.exec(tudo);
  if (perto) vencimento = dataISO(perto[1], perto[2], perto[3]);
  if (!vencimento) {
    const qualquer = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(tudo);
    if (qualquer) vencimento = dataISO(qualquer[1], qualquer[2], qualquer[3]);
  }

  let nome: string | null = null;
  let categoria: Category | null = null;
  for (const [re, n, c] of EMPRESAS)
    if (palavraInteira(re).test(tudo)) {
      nome = n;
      categoria = c;
      break;
    }

  return { nome, valor: valor && valor > 0 ? Math.round(valor * 100) / 100 : null, vencimento, categoria };
}
