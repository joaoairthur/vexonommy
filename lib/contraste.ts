// Contraste de cores pela fórmula da WCAG 2.1 (texto normal precisa de 4,5:1).

function canais(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number];
}

function luminancia(hex: string) {
  const [r, g, b] = canais(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Mistura `cor` com branco (`t` = quanto de branco, 0 a 1). */
export function clarear(cor: string, t: number) {
  const m = canais(cor).map((v) => Math.round(v + (255 - v) * t));
  return "#" + m.map((v) => v.toString(16).padStart(2, "0")).join("");
}

const ESCURO = "#111111";
const BRANCO = "#FFFFFF";

/** Branco ou quase preto: o que tiver mais contraste com TODOS os fundos (ex.: as duas pontas de um degradê). */
export function textoLegivel(...fundos: string[]) {
  const pior = (cor: string) => Math.min(...fundos.map((f) => contraste(cor, f)));
  return pior(BRANCO) >= pior(ESCURO) ? BRANCO : ESCURO;
}
