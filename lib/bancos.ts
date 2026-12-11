/**
 * Bancos e emissores mais usados no Brasil: cor da marca, código do banco (usado
 * nos arquivos OFX) e palavras para reconhecer a fatura pelo nome do arquivo.
 * O selo do cartão usa a cor do banco com a inicial; para usar a imagem oficial
 * do cartão, a pessoa envia a própria imagem em Ajustes.
 */
export interface Banco {
  id: string;
  nome: string;
  /** cor de fundo do selo e do cartão */
  cor: string;
  /** segunda cor do degradê do cartão */
  cor2: string;
  /** cor da letra sobre o fundo */
  tinta: string;
  /** letras do selo */
  sigla: string;
  /** códigos do banco (BANKID/FID do OFX) */
  codigos: string[];
  /** reconhecimento pelo nome do arquivo ou pelo <ORG> do OFX */
  padrao: RegExp;
}

export const BANCOS: Banco[] = [
  { id: "nubank", nome: "Nubank", cor: "#820AD1", cor2: "#4B0679", tinta: "#FFFFFF", sigla: "N", codigos: ["260", "0260"], padrao: /nubank|nu pagamentos|\bnu\b/i },
  { id: "picpay", nome: "PicPay", cor: "#21C25E", cor2: "#0F7A39", tinta: "#FFFFFF", sigla: "P", codigos: ["380", "0380"], padrao: /picpay|pic pay/i },
  { id: "itau", nome: "Itaú", cor: "#EC7000", cor2: "#003399", tinta: "#FFFFFF", sigla: "I", codigos: ["341", "0341"], padrao: /ita[uú]|itaucard|iti\b/i },
  { id: "inter", nome: "Inter", cor: "#FF7A00", cor2: "#B34F00", tinta: "#FFFFFF", sigla: "In", codigos: ["077", "0077", "77"], padrao: /banco inter|\binter\b/i },
  { id: "c6", nome: "C6 Bank", cor: "#2B2B2B", cor2: "#0A0A0A", tinta: "#FFFFFF", sigla: "C6", codigos: ["336", "0336"], padrao: /\bc6\b|c6 ?bank/i },
  { id: "santander", nome: "Santander", cor: "#EC0000", cor2: "#8A0000", tinta: "#FFFFFF", sigla: "S", codigos: ["033", "0033", "33"], padrao: /santander/i },
  { id: "bradesco", nome: "Bradesco", cor: "#CC092F", cor2: "#7A0019", tinta: "#FFFFFF", sigla: "B", codigos: ["237", "0237"], padrao: /bradesco|bradescard/i },
  { id: "bb", nome: "Banco do Brasil", cor: "#FCEC00", cor2: "#465EFF", tinta: "#1A2A8C", sigla: "BB", codigos: ["001", "0001", "1"], padrao: /banco do brasil|ourocard|\bbb\b/i },
  { id: "caixa", nome: "Caixa", cor: "#005CA9", cor2: "#003366", tinta: "#FFFFFF", sigla: "CX", codigos: ["104", "0104"], padrao: /caixa/i },
  { id: "mercadopago", nome: "Mercado Pago", cor: "#00B1EA", cor2: "#0A3C8C", tinta: "#FFFFFF", sigla: "MP", codigos: ["323", "0323"], padrao: /mercado ?pago/i },
  { id: "btg", nome: "BTG", cor: "#0B2A5B", cor2: "#04142E", tinta: "#FFFFFF", sigla: "BTG", codigos: ["208", "0208"], padrao: /\bbtg\b/i },
  { id: "xp", nome: "XP", cor: "#1E1E1E", cor2: "#000000", tinta: "#FFDD00", sigla: "XP", codigos: ["102", "0102", "348"], padrao: /\bxp\b/i },
  { id: "neon", nome: "Neon", cor: "#00A5E3", cor2: "#003E66", tinta: "#FFFFFF", sigla: "Ne", codigos: ["735", "0735", "536"], padrao: /\bneon\b/i },
  { id: "will", nome: "Will Bank", cor: "#FFD500", cor2: "#B39500", tinta: "#1A1A1A", sigla: "W", codigos: ["280"], padrao: /will ?bank/i },
  { id: "outro", nome: "Outro", cor: "#3A3648", cor2: "#1C1A24", tinta: "#FFFFFF", sigla: "?", codigos: [], padrao: /$^/ },
];

export const bancoPorId = (id?: string | null) => BANCOS.find((b) => b.id === id) ?? null;

/** Tenta reconhecer o banco pelo nome do cartão (para cartões antigos sem banco salvo). */
export function bancoDoNome(nome: string) {
  return BANCOS.find((b) => b.id !== "outro" && b.padrao.test(nome)) ?? null;
}

/** Reconhece o banco de uma fatura pelo nome do arquivo e, no OFX, pelo <BANKID>/<FID>/<ORG>. */
export function detectarBanco(nomeArquivo: string, texto?: string): Banco | null {
  if (texto) {
    const tag = (t: string) => texto.match(new RegExp(`<${t}>([^<\\r\\n]*)`, "i"))?.[1]?.trim() ?? "";
    const codigo = tag("BANKID") || tag("FID");
    if (codigo) {
      const b = BANCOS.find((x) => x.codigos.includes(codigo.replace(/^0+(?=\d{3})/, "")) || x.codigos.includes(codigo));
      if (b) return b;
    }
    const org = tag("ORG");
    if (org) {
      const b = BANCOS.find((x) => x.padrao.test(org));
      if (b) return b;
    }
  }
  return BANCOS.find((b) => b.id !== "outro" && b.padrao.test(nomeArquivo.replace(/[_-]/g, " "))) ?? null;
}

/** Final do cartão no OFX de cartão de crédito (<ACCTID> costuma vir mascarado, com os 4 últimos dígitos). */
export function finalDoArquivo(texto?: string): string | null {
  if (!texto) return null;
  const acct = texto.match(/<CCACCTFROM>[\s\S]*?<ACCTID>([^<\r\n]*)/i)?.[1] ?? "";
  const m = acct.replace(/\D/g, "").match(/(\d{4})$/);
  return m ? m[1] : null;
}
