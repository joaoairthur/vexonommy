const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const brl = (n: number) => brlFmt.format(n);

/** R$ 1,2 mil — para rótulos curtos dos gráficos */
export function brlCurto(n: number) {
  if (n >= 1000) return `R$ ${(n / 1000).toFixed(1).replace(".", ",")} mil`;
  return `R$ ${Math.round(n)}`;
}

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const monthName = (key: string) => MESES[Number(key.slice(5, 7)) - 1];

export const monthShort = (key: string) => monthName(key).slice(0, 3);

export const monthLabel = (key: string) => {
  const s = `${monthName(key)} de ${key.slice(0, 4)}`;
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d} ${MESES[Number(m) - 1].slice(0, 3)}`;
}

/** Converte "1.234,56" ou "1234.56" em número. */
/**
 * Valor digitado em reais -> número. Aceita "1.234,56", "1234,56", "41.713" (ponto de milhar),
 * "1234.56" (ponto decimal com 1 ou 2 casas) e "1234".
 */
export function parseValor(txt: string) {
  const limpo = txt.replace(/[^\d,.-]/g, "");
  if (!limpo || limpo === "-") return NaN;
  let n: number;
  if (limpo.includes(",")) n = Number(limpo.replace(/\./g, "").replace(",", "."));
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) n = Number(limpo.replace(/\./g, "")); // 41.713 = quarenta e um mil
  else n = Number(limpo);
  return Number.isFinite(n) ? n : NaN;
}
