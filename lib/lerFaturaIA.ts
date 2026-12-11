import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File as ArquivoExpo } from "expo-file-system";
import { Platform } from "react-native";
import { supabase } from "./supabase";
import type { Category } from "./types";

export interface ArquivoVisual {
  uri: string;
  tipo: "imagem" | "pdf";
  /** só na web: o File escolhido */
  file?: Blob;
  largura?: number;
  altura?: number;
}

export interface LancamentoIA {
  data: string;
  descricao: string;
  valor: number;
  tipo: "gasto" | "pagamento" | "estorno" | "credito" | "tarifa" | "juros";
  parcela: string | null;
  categoria: Category;
}

export interface ResultadoIA {
  banco: string | null;
  final_cartao: string | null;
  lancamentos: LancamentoIA[];
}

const LADO_MAX = 2000;

function paraBase64(bytes: Uint8Array): string {
  const tabela = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += tabela[(n >> 18) & 63] + tabela[(n >> 12) & 63] + tabela[(n >> 6) & 63] + tabela[n & 63];
  }
  const resto = bytes.length - i;
  if (resto === 1) {
    const n = bytes[i] << 16;
    out += tabela[(n >> 18) & 63] + tabela[(n >> 12) & 63] + "==";
  } else if (resto === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += tabela[(n >> 18) & 63] + tabela[(n >> 12) & 63] + tabela[(n >> 6) & 63] + "=";
  }
  return out;
}

/** Print → JPEG com no máximo 2000px no lado maior (prints de iPhone vêm em HEIC). */
async function prepararImagem(a: ArquivoVisual) {
  const ctx = ImageManipulator.manipulate(a.uri);
  const maior = Math.max(a.largura ?? 0, a.altura ?? 0);
  if (maior > LADO_MAX) {
    ctx.resize((a.altura ?? 0) >= (a.largura ?? 0) ? { height: LADO_MAX } : { width: LADO_MAX });
  }
  const ref = await ctx.renderAsync();
  const img = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  if (!img.base64) throw new Error("Não consegui preparar a imagem.");
  return { media_type: "image/jpeg", data: img.base64 };
}

async function prepararPdf(a: ArquivoVisual) {
  let bytes: Uint8Array;
  if (Platform.OS === "web") {
    const blob = a.file ?? (await (await fetch(a.uri)).blob());
    bytes = new Uint8Array(await blob.arrayBuffer());
  } else {
    bytes = await new ArquivoExpo(a.uri).bytes();
  }
  return { media_type: "application/pdf", data: paraBase64(bytes) };
}

/** Envia os prints/PDF de uma fatura para a leitura por IA e devolve os lançamentos. */
export async function lerFaturaComIA(arquivos: ArquivoVisual[], mes: string): Promise<ResultadoIA> {
  if (!supabase) throw new Error("A leitura por IA precisa do Supabase configurado.");
  const preparados = [];
  for (const a of arquivos) preparados.push(a.tipo === "pdf" ? await prepararPdf(a) : await prepararImagem(a));

  const { data, error } = await supabase.functions.invoke("ler-fatura", { body: { arquivos: preparados, mes } });
  if (error) {
    let msg = "Não consegui ler a fatura agora. Tente de novo.";
    try {
      const ctx = (error as { context?: Response }).context;
      const corpo = ctx ? await ctx.json() : null;
      if (corpo?.erro) msg = corpo.erro;
    } catch {}
    throw new Error(msg);
  }
  return data as ResultadoIA;
}

/** Só gastos de verdade (tarifas e juros também custam); pagamentos e estornos ficam de fora. */
export const ehGasto = (l: LancamentoIA) => l.tipo === "gasto" || l.tipo === "tarifa" || l.tipo === "juros";

export interface CaixinhaIA {
  banco: string | null;
  nome: string;
  saldo: number;
}

/** Lê prints de caixinhas/cofrinhos dos bancos e devolve o saldo de cada uma. */
export async function lerCaixinhasComIA(arquivos: ArquivoVisual[]): Promise<CaixinhaIA[]> {
  if (!supabase) throw new Error("A leitura por IA precisa do Supabase configurado.");
  const preparados = [];
  for (const a of arquivos) preparados.push(a.tipo === "pdf" ? await prepararPdf(a) : await prepararImagem(a));
  const { data, error } = await supabase.functions.invoke("ler-fatura", { body: { arquivos: preparados, tipo: "caixinhas" } });
  if (error) {
    let msg = "Não consegui ler os prints agora. Tente de novo.";
    try {
      const ctx = (error as { context?: Response }).context;
      const corpo = ctx ? await ctx.json() : null;
      if (corpo?.erro) msg = corpo.erro;
    } catch {}
    throw new Error(msg);
  }
  return ((data as { caixinhas?: CaixinhaIA[] })?.caixinhas ?? []).filter((c) => c.saldo >= 0);
}
