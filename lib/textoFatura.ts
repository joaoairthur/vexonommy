// Interpreta o TEXTO de um print ou PDF de fatura (lido no aparelho, sem IA) e separa cada compra:
// data, descrição, valor e parcela. Funciona com listas como a do app do Nubank
// ("11 de dezembro" / "LOJA  R$ 39,90" / "Compra  Parcela 3 de 10") e com faturas em linha única
// ("12/11  IFOOD *RESTAURANTE  45,90").
import type { Bruto } from "./extratos";

const MESES: Record<string, number> = {
  jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12,
};
const NOME_MES = "(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\\.?";

/** "11 de dezembro", "11 DEZ", "11 de dez. de 2026" — linha que é só uma data (cabeçalho de grupo) */
const CABECALHO_DATA = new RegExp(`^(\\d{1,2})\\s*(?:de\\s+)?${NOME_MES}(?:\\s+(?:de\\s+)?(\\d{4}))?$`, "i");
/** data no começo da linha: "12/11", "12/11/2026", "12 NOV" */
const DATA_INICIO = new RegExp(`^(\\d{1,2})(?:[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?|\\s+${NOME_MES})\\b\\s*`, "i");
/** valor em reais com centavos: "R$ 1.234,56", "-R$39,90", "39,90" (o OCR às vezes lê R$ como RS ou R5) */
const VALOR = /([+\-−–]?)\s*(?:R\s?[$S5]\s?)?(\d{1,3}(?:\.\d{3})*,\d{2})(?!\d)/gi;
const PARCELA = /parcela\s*(\d{1,2})\s*(?:de|\/)\s*(\d{1,2})|\b(\d{1,2})\s*\/\s*(\d{1,2})\b(?!\s*\/)/i;

/** linhas que não são compras */
const RUIDO =
  /\b(total|subtotal|limite|saldo|dispon[ií]vel|fatura (atual|fechada|aberta|anterior)|pagamento m[ií]nimo|valor m[ií]nimo|vencimento|valor da fatura|resumo|cota[cç][aã]o|iof|cet|a\.m\.?|a\.a\.?|juros (do|de|e)|parcelamento de fatura|fatura parcelada|compras parceladas|lan[cç]amentos futuros|saque|tarifa de|consumos de|multa|encargos|\d+\s*\+\s*\[?\d+\]?\s*x)\b/i;
/** créditos: não são gastos */
const CREDITO = /pagamento (recebido|efetuado|de fatura|da fatura|fatura)|pagamentos e|\bpagto\b|estorno|cr[eé]dito|reembolso|devolu[cç][aã]o|cashback/i;

function mesDoTexto(t: string) {
  return MESES[t.slice(0, 3).toLowerCase()] ?? 0;
}

function limparDescricao(t: string) {
  return t
    .replace(/[|•·~_]+/g, " ")
    .replace(/\s{2,}/g, " ")
    // símbolos que o OCR lê nos ícones/logos antes do nome ("= MERCADOLIVRE", "© IFOOD")
    .replace(/^[^a-zà-ú0-9]+/i, "")
    .replace(/[\s\-–:=]+$/g, "")
    .replace(/\s*\.{2,}$/, "")
    .trim();
}

const temLetras = (t: string) => (t.match(/[a-zà-ú]/gi) ?? []).length >= 3;

/** "2026-12" de referência: compra de mês posterior ao da fatura é do ano anterior (fatura de jan com compras de dez) */
function montarData(dia: number, mes: number, ano: number | null, ref: string) {
  const [anoRef, mesRef] = ref.split("-").map(Number);
  let a = ano ?? anoRef;
  if (a < 100) a += 2000;
  if (!ano && mes > mesRef) a -= 1;
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12) return null;
  return `${a}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/**
 * Separa as compras do texto. `mesRef` é o mês da fatura (AAAA-MM), usado para completar o ano
 * e como data quando o print não mostra a data da compra.
 */
export function interpretarTextoFatura(
  texto: string,
  mesRef: string,
  /** PDF de fatura: toda compra tem a data na coluna da esquerda. Linhas sem data são texto explicativo. */
  { exigirData = false }: { exigirData?: boolean } = {},
): Bruto[] {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const itens: (Bruto & { parcela?: string })[] = [];
  let dataAtual: string | null = null;
  let descricaoPendente: string | null = null;

  for (const linha of linhas) {
    // 1) cabeçalho de data ("11 de dezembro")
    const cab = CABECALHO_DATA.exec(linha);
    if (cab) {
      dataAtual = montarData(Number(cab[1]), mesDoTexto(cab[2]), cab[3] ? Number(cab[3]) : null, mesRef) ?? dataAtual;
      descricaoPendente = null;
      continue;
    }

    // 2) parcela numa linha própria ("Compra · Parcela 3 de 10") vai para a compra anterior
    const valores = [...linha.matchAll(VALOR)];
    const parc = PARCELA.exec(linha);
    if (!valores.length) {
      if (parc && /parcela/i.test(linha) && itens.length) {
        const ultimo = itens[itens.length - 1];
        if (!ultimo.parcela) {
          ultimo.parcela = `${parc[1]}/${parc[2]}`;
          ultimo.title = `${ultimo.title} (${ultimo.parcela})`;
        }
        continue;
      }
      // linha só com texto: pode ser a descrição de um valor que vem na linha seguinte
      descricaoPendente = temLetras(linha) && !RUIDO.test(linha) ? linha : null;
      continue;
    }

    if (RUIDO.test(linha)) {
      descricaoPendente = null;
      continue;
    }

    // 3) linha com valor: usa o último valor da linha (o da direita)
    const v = valores[valores.length - 1];
    const sinal = v[1];
    const valor = Number(v[2].replace(/\./g, "").replace(",", "."));
    let resto = (linha.slice(0, v.index) + " " + linha.slice((v.index ?? 0) + v[0].length)).trim();

    // data no começo da linha ("12/11 IFOOD")
    let data = dataAtual;
    const di = DATA_INICIO.exec(resto);
    if (exigirData && !di) {
      descricaoPendente = null;
      continue;
    }
    if (di) {
      const mes = di[2] ? Number(di[2]) : mesDoTexto(di[4] ?? "");
      const d = montarData(Number(di[1]), mes, di[3] ? Number(di[3]) : null, mesRef);
      if (d) {
        data = d;
        resto = resto.slice(di[0].length);
      }
    }

    let parcela: string | undefined;
    const p = PARCELA.exec(resto);
    if (p) {
      parcela = p[1] ? `${p[1]}/${p[2]}` : `${p[3]}/${p[4]}`;
      resto = resto.replace(p[0], " ");
    }

    let descricao = limparDescricao(resto.replace(/\b(compra|d[eé]bito|cr[eé]dito)\b$/i, ""));
    if (!temLetras(descricao) && descricaoPendente) descricao = limparDescricao(descricaoPendente);
    descricaoPendente = null;
    if (!temLetras(descricao) || !(valor > 0)) continue;
    if (sinal === "+" || CREDITO.test(descricao)) continue;

    itens.push({
      date: data ?? `${mesRef}-01`,
      title: parcela ? `${descricao} (${parcela})` : descricao,
      valor,
      parcela,
    });
  }
  // parcela: o banco mostra a data da compra original (ex.: parcela 12 de 12 "6 de janeiro"),
  // mas ela é cobrada NESTA fatura. Coloca no mês da fatura, mantendo o dia.
  const [anoRef, mesRefN] = mesRef.split("-").map(Number);
  const ultimoDia = new Date(anoRef, mesRefN, 0).getDate();
  return itens.map(({ parcela, ...b }) => {
    if (parcela && b.date.slice(0, 7) !== mesRef) {
      const dia = Math.min(Number(b.date.slice(8, 10)) || 1, ultimoDia);
      return { ...b, date: `${mesRef}-${String(dia).padStart(2, "0")}` };
    }
    return b;
  });
}

/** Junta compras de vários prints da mesma fatura sem repetir as que aparecem em dois prints. */
export function juntarSemRepetir(listas: Bruto[][]): Bruto[] {
  const vistos = new Map<string, number>();
  const saida: Bruto[] = [];
  for (const lista of listas) {
    const nesta = new Map<string, number>();
    for (const b of lista) {
      const k = `${b.date}|${b.valor.toFixed(2)}|${b.title.toLowerCase()}`;
      const n = (nesta.get(k) ?? 0) + 1;
      nesta.set(k, n);
      // repete só se este print tiver mais cópias que os anteriores (duas compras iguais no mesmo dia)
      if (n > (vistos.get(k) ?? 0)) {
        saida.push(b);
        vistos.set(k, n);
      }
    }
  }
  return saida;
}

const MES_NOME = new RegExp(`${NOME_MES}`, "i");

/**
 * Mês da fatura pelo vencimento escrito nela ("Vencimento: 17/11/2026", "Vence em 17/dez").
 * Sem vencimento legível, usa `padrao` (o mês aberto no app).
 */
export function mesDaFatura(texto: string, padrao: string): string {
  const [anoPadrao] = padrao.split("-").map(Number);
  const num = /venc\w*\s*(?:em|:)?\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i.exec(texto);
  if (num) {
    const a = Number(num[3]) < 100 ? 2000 + Number(num[3]) : Number(num[3]);
    return `${a}-${String(Number(num[2])).padStart(2, "0")}`;
  }
  const nome = new RegExp(`venc\\w*\\s*(?:em|:)?\\s*\\d{1,2}\\s*(?:\\/|de)?\\s*${NOME_MES}`, "i").exec(texto);
  if (nome) {
    const m = MES_NOME.exec(nome[0].replace(/^venc\w*/i, ""));
    const mes = m ? mesDoTexto(m[1]) : 0;
    if (mes) {
      // sem ano no print: o mais próximo do mês aberto (fatura de jan vista em dez é do ano seguinte)
      const [, mesPadrao] = padrao.split("-").map(Number);
      let a = anoPadrao;
      if (mes - mesPadrao > 6) a -= 1;
      if (mesPadrao - mes > 6) a += 1;
      return `${a}-${String(mes).padStart(2, "0")}`;
    }
  }
  return padrao;
}
