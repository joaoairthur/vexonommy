import { ChartPie, House, Receipt, Sparkles } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../lib/theme";
import { IconeGato } from "./IconeGato";

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

const NOITE = "#0E0E16";
/** ícones inativos: branco a 70% sobre o fundo escuro (≥ 7:1) */
const INATIVO = "rgba(255,255,255,0.72)";

const ITENS: Record<string, { titulo: string; icone: (cor: string) => ReactNode }> = {
  index: { titulo: "Início", icone: (c) => <House size={22} color={c} strokeWidth={2} /> },
  gastos: { titulo: "Gastos", icone: (c) => <Receipt size={22} color={c} strokeWidth={2} /> },
  importar: { titulo: "Adicionar", icone: (c) => <Sparkles size={22} color={c} strokeWidth={2} /> },
  graficos: { titulo: "Gráficos", icone: (c) => <ChartPie size={22} color={c} strokeWidth={2} /> },
  reserva: { titulo: "Reserva", icone: (c) => <IconeGato size={23} color={c} strokeWidth={2} /> },
};

/** Tema pastel no celular: barra escura flutuante, com a aba ativa num círculo branco. */
export function BarraFlutuante({ state, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  const { claro } = useTheme();
  const baixo = Math.max(insets.bottom, Platform.OS === "android" ? 12 : 10);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: baixo, alignItems: "center" }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          // no escuro a barra fica um pouco mais clara que o fundo, com um contorno sutil
          backgroundColor: claro ? NOITE : "#24222F",
          borderWidth: claro ? 0 : 1,
          borderColor: "rgba(255,255,255,0.12)",
          borderRadius: 40,
          padding: 6,
          width: "92%",
          maxWidth: 420,
          shadowColor: "#000",
          shadowOpacity: 0.2,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 14,
        }}
      >
        {state.routes.map((r, i) => {
          const item = ITENS[r.name];
          if (!item) return null;
          const ativo = state.index === i;
          return (
            <Pressable
              key={r.key}
              accessibilityRole="tab"
              accessibilityLabel={item.titulo}
              accessibilityState={{ selected: ativo }}
              onPress={() => navigateToTab(r.key)}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: ativo ? "#FFFFFF" : "transparent",
              }}
            >
              {item.icone(ativo ? "#111111" : INATIVO)}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
