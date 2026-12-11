import type { Category, Draft, Who } from "./types";

/**
 * Lê os prints da fatura e devolve os lançamentos para revisão.
 *
 * ATENÇÃO: nesta versão é uma SIMULAÇÃO (devolve lançamentos de exemplo) para
 * que o fluxo de envio e revisão já funcione. A leitura real por IA entra no
 * passo seguinte: uma Edge Function do Supabase que recebe as imagens, chama o
 * Claude com visão e devolve este mesmo formato.
 */
export async function extrairLancamentos(
  uris: string[],
  cardId: string,
  payer: Who,
  month: string,
): Promise<Draft[]> {
  await new Promise((r) => setTimeout(r, 1400));
  const base = Date.now();
  const exemplo: [string, number, Category, string][] = [
    ["Mercado Extra", 318.4, "Supermercado", "03"],
    ["iFood *Burger King", 64.9, "iFood", "06"],
    ["Posto Shell", 180.0, "Combustível", "09"],
    ["Amazon Prime", 19.9, "Assinaturas", "12"],
    ["Petz", 142.3, "Pets", "14"],
  ];
  return exemplo.slice(0, Math.max(3, Math.min(5, uris.length + 2))).map(([title, amount, category, dia], i) => ({
    id: `imp-${base}-${i}`,
    title,
    amount,
    category,
    date: `${month}-${dia}`,
    payer,
    card: cardId,
    selected: true,
    origem: "exemplo" as const,
  }));
}
