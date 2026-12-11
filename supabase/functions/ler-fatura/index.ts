// Edge Function: lê prints e PDFs de fatura (ou prints de caixinhas) com o Claude (visão).
// Precisa do segredo ANTHROPIC_API_KEY (Supabase > Edge Functions > Secrets).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const MODELO = "claude-sonnet-5-5";
const MAX_ARQUIVOS = 8;
const MAX_BYTES_BASE64 = 24 * 1024 * 1024;

const CATEGORIAS = [
  "Supermercado", "Combustível", "iFood", "Restaurante", "Transporte", "Farmácia", "Assinaturas",
  "Lazer", "Compras", "Pets", "Casa", "Moradia", "Contas", "Veículo", "Outros",
];
const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { ...CORS, "Content-Type": "application/json" } });

/** O gateway já validou a assinatura do JWT; aqui só exigimos que seja um usuário logado. */
function usuarioLogado(req: Request): string | null {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || token.split(".").length !== 3) return null;
  try {
    const p = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return p.role === "authenticated" && p.sub ? p.sub : null;
  } catch {
    return null;
  }
}

const FERRAMENTA = {
  name: "registrar_fatura",
  description: "Registra todos os lançamentos encontrados na fatura de cartão ou extrato.",
  input_schema: {
    type: "object",
    properties: {
      banco: { type: "string", description: "Banco ou emissor do cartão, se aparecer (ex.: Nubank, PicPay, Itaú). Vazio se não souber." },
      final_cartao: { type: "string", description: "Últimos 4 dígitos do cartão, se aparecerem. Vazio se não souber." },
      lancamentos: {
        type: "array",
        items: {
          type: "object",
          properties: {
            data: { type: "string", description: "Data da compra no formato AAAA-MM-DD." },
            descricao: { type: "string", description: "Estabelecimento ou descrição, como aparece na fatura." },
            valor: { type: "number", description: "Valor em reais, sempre positivo (ex.: 1234.56)." },
            tipo: {
              type: "string",
              enum: ["gasto", "pagamento", "estorno", "credito", "tarifa", "juros"],
              description: "gasto = compra; pagamento = pagamento da fatura; estorno/credito = devolução; tarifa e juros = encargos.",
            },
            parcela: { type: "string", description: "Parcela no formato 3/10, se for compra parcelada. Vazio se não for." },
            categoria: { type: "string", enum: CATEGORIAS },
          },
          required: ["data", "descricao", "valor", "tipo", "categoria"],
        },
      },
    },
    required: ["lancamentos"],
  },
};

const FERRAMENTA_CAIXINHAS = {
  name: "registrar_caixinhas",
  description: "Registra o saldo atual de cada caixinha, cofrinho ou investimento visível nos prints.",
  input_schema: {
    type: "object",
    properties: {
      caixinhas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            banco: { type: "string", description: "Banco ou app (ex.: Nubank, PicPay, Inter, Mercado Pago). Vazio se não souber." },
            nome: { type: "string", description: "Nome da caixinha/cofrinho como aparece (ex.: Reserva, Viagem). Use o nome do produto se não houver nome." },
            saldo: { type: "number", description: "Saldo atual em reais, positivo (ex.: 1234.56)." },
          },
          required: ["nome", "saldo"],
        },
      },
    },
    required: ["caixinhas"],
  },
};

const INSTRUCOES_CAIXINHAS = `Você lê prints de apps de bancos brasileiros mostrando caixinhas, cofrinhos, porquinhos,
reservas ou investimentos de liquidez diária (Nubank Caixinhas, PicPay Cofrinhos, Inter Meu Porquinho, Mercado Pago
Reservas, CDB etc.). Para cada caixinha visível, registre banco, nome e SALDO ATUAL.
- "1.234,56" vira 1234.56.
- Não use rendimento do mês, meta, valor investido inicial, aportes ou percentuais: só o saldo atual.
- Não repita a mesma caixinha se ela aparecer em mais de um print.
- Ignore saldo da conta corrente, limite do cartão e propagandas.
- Se não houver caixinhas legíveis, devolva a lista vazia.
Chame a ferramenta registrar_caixinhas com o resultado.`;

function instrucoes(mesReferencia: string) {
  return `Você lê faturas de cartão de crédito e extratos bancários brasileiros (prints de tela ou PDF).
Extraia TODOS os lançamentos visíveis, um por linha da fatura, sem inventar nada e sem repetir linhas que
aparecem em mais de uma imagem (os prints podem se sobrepor).

Regras:
- Valores em reais. "1.234,56" vira 1234.56. Valor sempre positivo; use "tipo" para dizer o que é.
- Pagamento da fatura, "pagamento recebido", estornos e créditos NÃO são gastos: marque o tipo certo.
- Compras parceladas ("PARC 3/10", "3 de 10"): use o valor da parcela mostrado e preencha "parcela".
- Datas: se a linha mostrar só dia e mês, use o ano que faz sentido para uma fatura do mês de referência
  ${mesReferencia} (compras de dezembro numa fatura de janeiro são do ano anterior).
- Ignore totais, limites, saldo, resumo da fatura e propagandas.
- Categoria: escolha a mais provável pela descrição. Use "Outros" se não der para saber.
- Se não houver lançamentos legíveis, devolva a lista vazia.
Chame a ferramenta registrar_fatura com o resultado.`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erro: "Use POST" }, 405);
  if (!usuarioLogado(req)) return json({ erro: "Faça login para ler faturas." }, 401);

  const chave = Deno.env.get("ANTHROPIC_API_KEY");
  if (!chave) return json({ erro: "A leitura por IA ainda não foi ativada (falta a chave ANTHROPIC_API_KEY no Supabase)." }, 503);

  let corpo: { arquivos?: { media_type: string; data: string }[]; mes?: string; tipo?: "fatura" | "caixinhas" };
  try {
    corpo = await req.json();
  } catch {
    return json({ erro: "Pedido inválido." }, 400);
  }
  const arquivos = corpo.arquivos ?? [];
  if (!arquivos.length) return json({ erro: "Envie ao menos um arquivo." }, 400);
  if (arquivos.length > MAX_ARQUIVOS) return json({ erro: `Envie no máximo ${MAX_ARQUIVOS} arquivos por vez.` }, 400);
  const tamanho = arquivos.reduce((s, a) => s + (a.data?.length ?? 0), 0);
  if (tamanho > MAX_BYTES_BASE64) return json({ erro: "Arquivos grandes demais. Envie menos prints por vez." }, 413);

  const conteudo: unknown[] = [];
  for (const [i, a] of arquivos.entries()) {
    if (a.media_type === "application/pdf") {
      conteudo.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: a.data } });
    } else if (TIPOS_IMAGEM.includes(a.media_type)) {
      conteudo.push({ type: "text", text: `Imagem ${i + 1}:` });
      conteudo.push({ type: "image", source: { type: "base64", media_type: a.media_type, data: a.data } });
    } else {
      return json({ erro: `Formato não suportado: ${a.media_type}` }, 400);
    }
  }
  const caixinhas = corpo.tipo === "caixinhas";
  const mes = /^\d{4}-\d{2}$/.test(corpo.mes ?? "") ? corpo.mes! : new Date().toISOString().slice(0, 7);
  conteudo.push({
    type: "text",
    text: caixinhas ? "Extraia o saldo atual de cada caixinha." : `Mês de referência da fatura: ${mes}. Extraia os lançamentos.`,
  });
  const ferramenta = caixinhas ? FERRAMENTA_CAIXINHAS : FERRAMENTA;

  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: caixinhas ? 4000 : 16000,
      system: caixinhas ? INSTRUCOES_CAIXINHAS : instrucoes(mes),
      tools: [ferramenta],
      tool_choice: { type: "tool", name: ferramenta.name },
      messages: [{ role: "user", content: conteudo }],
    }),
  });

  if (!resp.ok) {
    const detalhe = await resp.text();
    console.error("Anthropic", resp.status, detalhe.slice(0, 500));
    const msg =
      resp.status === 401
        ? "A chave da IA é inválida. Confira o segredo ANTHROPIC_API_KEY no Supabase."
        : resp.status === 429
          ? "Muitas leituras ao mesmo tempo. Tente de novo em instantes."
          : resp.status === 400 && detalhe.includes("credit")
            ? "A conta da API da Anthropic está sem créditos."
            : "Não consegui ler a fatura agora. Tente de novo.";
    return json({ erro: msg }, 502);
  }

  const dados = await resp.json();
  const uso = dados.content?.find((c: { type: string }) => c.type === "tool_use");
  if (!uso) return json({ erro: "A IA não devolveu lançamentos. Tente prints mais nítidos." }, 502);

  const r = uso.input ?? {};
  if (caixinhas) {
    const lista = (Array.isArray(r.caixinhas) ? r.caixinhas : [])
      .filter((c: Record<string, unknown>) => typeof c.saldo === "number" && Number(c.saldo) >= 0)
      .map((c: Record<string, unknown>) => ({
        banco: c.banco ? String(c.banco).slice(0, 40) : null,
        nome: String(c.nome ?? "Caixinha").slice(0, 60),
        saldo: Math.round(Number(c.saldo) * 100) / 100,
      }));
    return json({ caixinhas: lista, uso: dados.usage ?? null });
  }
  const lancamentos = (Array.isArray(r.lancamentos) ? r.lancamentos : [])
    .filter((l: Record<string, unknown>) => typeof l.valor === "number" && /^\d{4}-\d{2}-\d{2}$/.test(String(l.data)))
    .map((l: Record<string, unknown>) => ({
      data: l.data,
      descricao: String(l.descricao ?? "").slice(0, 120),
      valor: Math.abs(Number(l.valor)),
      tipo: l.tipo,
      parcela: l.parcela || null,
      categoria: CATEGORIAS.includes(String(l.categoria)) ? l.categoria : "Outros",
    }));

  return json({
    banco: r.banco || null,
    final_cartao: /^\d{4}$/.test(String(r.final_cartao ?? "")) ? r.final_cartao : null,
    lancamentos,
    uso: dados.usage ?? null,
  });
});
