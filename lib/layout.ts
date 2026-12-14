import { Platform, useWindowDimensions } from "react-native";

/** Largura da barra lateral no computador. */
export const LARGURA_LATERAL = 240;
/** Largura máxima do conteúdo ao lado da barra. */
export const LARGURA_CONTEUDO = 720;

/** Web em tela larga: navegação na lateral esquerda. Celular e app nativo seguem com a barra inferior. */
export function useDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === "web" && width >= 900;
}
