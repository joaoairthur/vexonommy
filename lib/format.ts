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
export function parseValor(txt: string) {
  const limpo = txt.replace(/[^\d,.-]/g, "");
  const n = limpo.includes(",") ? Number(limpo.replace(/\./g, "").replace(",", ".")) : Number(limpo);
  return Number.isFinite(n) ? n : NaN;
}
