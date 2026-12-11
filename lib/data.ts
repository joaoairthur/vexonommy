import type { Aporte, Bill, Card, Category, Transaction, Who } from "./types";

/** Dados do modo demonstração (sem Supabase configurado). */

export const DEMO_NOMES: Record<Who, string> = { eu: "João Arthur", esposa: "Amanda" };

export const DEMO_CARDS: Card[] = [
  { id: "nubank", nome: "Nubank", final: "5894", owner: "eu", banco: "nubank" },
  { id: "picpay", nome: "PicPay", final: "1120", owner: "esposa", banco: "picpay" },
];

export const DEMO_BILLS: Bill[] = [
  { id: "aluguel", nome: "Aluguel", category: "Moradia", amount: 2350, dueDay: 5, payer: "eu" },
  { id: "luz", nome: "Conta de luz", category: "Contas", amount: 231.55, dueDay: 10, payer: "eu" },
  { id: "internet", nome: "Internet", category: "Contas", amount: 119.9, dueDay: 12, payer: "esposa" },
  { id: "carro", nome: "Financiamento do carro", category: "Veículo", amount: 1180, dueDay: 15, payer: "esposa" },
];

export const DEMO_PAID = [
  "aluguel:2026-12",
  "aluguel:2026-11",
  "luz:2026-11",
  "internet:2026-11",
  "carro:2026-11",
];

export const DEMO_RESERVA_META = 30000;

export const DEMO_APORTES: Aporte[] = [
  { id: "a1", date: "2026-12-05", amount: 500, who: "eu" },
  { id: "a2", date: "2026-12-05", amount: 500, who: "esposa" },
  { id: "a3", date: "2026-11-05", amount: 800, who: "eu" },
  { id: "a4", date: "2026-11-05", amount: 400, who: "esposa" },
  { id: "a5", date: "2026-10-05", amount: 6000, who: "eu" },
  { id: "a6", date: "2026-09-05", amount: 5200, who: "esposa" },
];

/** Lançamentos de exemplo de vários meses, para os gráficos terem histórico. */
function gerarDemo(): Transaction[] {
  const base: [string, Category, number, Who][] = [
    ["Supermercado Pão de Açúcar", "Supermercado", 412.9, "eu"],
    ["Carrefour", "Supermercado", 530.2, "esposa"],
    ["Posto Shell", "Combustível", 250, "eu"],
    ["Posto Ipiranga", "Combustível", 180, "esposa"],
    ["iFood", "iFood", 89.9, "eu"],
    ["iFood", "iFood", 64.5, "esposa"],
    ["iFood", "iFood", 52.3, "eu"],
    ["Outback", "Restaurante", 286, "eu"],
    ["Uber", "Transporte", 38.4, "esposa"],
    ["Drogasil", "Farmácia", 94.7, "esposa"],
    ["Netflix", "Assinaturas", 55.9, "esposa"],
    ["Spotify", "Assinaturas", 23.9, "eu"],
    ["Cinema", "Lazer", 72, "esposa"],
    ["Amazon", "Compras", 159.9, "eu"],
    ["Petz", "Pets", 142.3, "esposa"],
  ];
  const meses = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
  const out: Transaction[] = [];
  meses.forEach((m, mi) => {
    base.forEach(([title, category, amount, payer], i) => {
      if (m === "2026-12" && i % 3 === 2) return;
      const fator = 0.75 + ((i * 7 + mi * 13) % 10) / 20;
      const ultimoDia = m === "2026-12" ? 10 : 27;
      const dia = String(((i * 2 + mi) % ultimoDia) + 1).padStart(2, "0");
      out.push({
        id: `d-${m}-${i}`,
        title,
        category,
        amount: Math.round(amount * fator * 100) / 100,
        payer,
        date: `${m}-${dia}`,
        card: payer === "eu" ? "nubank" : "picpay",
      });
    });
  });
  return out;
}

export const DEMO_TRANSACTIONS = gerarDemo();
