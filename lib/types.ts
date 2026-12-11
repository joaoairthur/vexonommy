/** As duas pessoas do casal. "eu" = quem criou o casal, "esposa" = quem entrou pelo convite. */
export type Who = "eu" | "esposa";

/** Finalidade do gasto. */
export type Category =
  | "Supermercado"
  | "Combustível"
  | "iFood"
  | "Restaurante"
  | "Transporte"
  | "Farmácia"
  | "Assinaturas"
  | "Lazer"
  | "Compras"
  | "Pets"
  | "Casa"
  | "Moradia"
  | "Contas"
  | "Veículo"
  | "Outros";

export const CATEGORIES: Category[] = [
  "Supermercado",
  "Combustível",
  "iFood",
  "Restaurante",
  "Transporte",
  "Farmácia",
  "Assinaturas",
  "Lazer",
  "Compras",
  "Pets",
  "Casa",
  "Moradia",
  "Contas",
  "Veículo",
  "Outros",
];

/** Cor de cada finalidade nos gráficos. */
export const CATEGORY_COLOR: Record<Category, string> = {
  Supermercado: "#8B5CF6",
  Combustível: "#F97316",
  iFood: "#F43F5E",
  Restaurante: "#EC4899",
  Transporte: "#06B6D4",
  Farmácia: "#22C55E",
  Assinaturas: "#6366F1",
  Lazer: "#EAB308",
  Compras: "#14B8A6",
  Pets: "#84CC16",
  Casa: "#F59E0B",
  Moradia: "#3B82F6",
  Contas: "#FDE047",
  Veículo: "#FB7185",
  Outros: "#94A3B8",
};

export interface Card {
  id: string;
  nome: string;
  /** últimos 4 dígitos (pode ficar vazio) */
  final: string;
  owner: Who;
  /** id do banco em lib/bancos.ts */
  banco?: string | null;
  /** imagem do cartão enviada pela pessoa (data URL) */
  logo?: string | null;
}

export interface Transaction {
  id: string;
  title: string;
  /** ISO yyyy-mm-dd */
  date: string;
  /** valor positivo = gasto */
  amount: number;
  category: Category;
  /** quem pagou */
  payer: Who;
  /** id do cartão */
  card: string;
  /** % da compra que cabe a "eu" (o resto é da outra pessoa). Padrão 50. */
  split?: number;
}

/** Lançamento extraído do print, ainda em revisão. */
export interface Draft extends Transaction {
  selected: boolean;
  /** "arquivo" = lido de OFX/CSV; "exemplo" = leitura de print/PDF ainda simulada */
  origem?: "arquivo" | "exemplo";
  /** já existe um lançamento igual (mesma data, valor e descrição) */
  duplicado?: boolean;
}

/** Conta fixa mensal (aluguel, luz, financiamento...). */
export interface Bill {
  id: string;
  nome: string;
  category: Category;
  amount: number;
  /** dia do vencimento */
  dueDay: number;
  payer: Who;
  /** % da conta que cabe a "eu" (o resto é da outra pessoa). Padrão 50. */
  split?: number;
}

export interface BillView extends Bill {
  paid: boolean;
  dueDate: string;
}

export interface Aporte {
  id: string;
  date: string;
  /** pode ser negativo quando é um ajuste de saldo */
  amount: number;
  who: Who;
  /** "aporte" = guardou dinheiro; "ajuste" = saldo atualizado pelas caixinhas */
  tipo?: "aporte" | "ajuste";
  nota?: string | null;
}

/** Uma despesa qualquer (cartão ou conta fixa), usada nos gráficos. */
export interface Despesa {
  category: Category;
  amount: number;
  payer: Who;
}
