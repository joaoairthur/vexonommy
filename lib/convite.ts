import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { Platform, Share } from "react-native";

export const SITE = "https://vexonommy.vercel.app";
const CHAVE = "vexonommy:convite";

/** Link que a outra pessoa abre para entrar no espaço. */
export const linkConvite = (codigo: string) => `${SITE}/?convite=${codigo}`;

/**
 * Na web, guarda o código que veio no link (?convite=ABC123) antes do login,
 * para a tela de entrada já vir preenchida depois que a pessoa entrar com o Google.
 */
export async function capturarConviteDaUrl() {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  const codigo = new URLSearchParams(window.location.search).get("convite");
  if (codigo && /^[A-Za-z0-9]{6}$/.test(codigo)) {
    await AsyncStorage.setItem(CHAVE, codigo.toUpperCase());
  }
}

export async function conviteGuardado() {
  try {
    return await AsyncStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export async function limparConvite() {
  try {
    await AsyncStorage.removeItem(CHAVE);
  } catch {}
}

/**
 * Abre o compartilhamento do celular (WhatsApp, Mensagens...) com o link.
 * Onde não houver, copia o link. Devolve "copiado" quando copiou.
 */
export async function compartilharConvite(codigo: string, nome: string): Promise<"ok" | "copiado"> {
  const url = linkConvite(codigo);
  const texto = `${nome} te convidou para o espaço dele(a) no vexonommy. Entre pelo link e use sua conta Google: ${url} (código ${codigo})`;
  if (Platform.OS === "web") {
    const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }) : null;
    if (nav?.share) {
      try {
        await nav.share({ title: "vexonommy", text: texto, url });
        return "ok";
      } catch {
        // pessoa cancelou ou o navegador recusou: cai para copiar
      }
    }
    await Clipboard.setStringAsync(url);
    return "copiado";
  }
  await Share.share({ message: texto, url });
  return "ok";
}
