import { useRouter } from "expo-router";
import { ChartPie, House, Receipt, Settings, Sparkles } from "lucide-react-native";
import type { ComponentProps, ReactNode } from "react";
import { Image, Pressable, View } from "react-native";
import { LARGURA_LATERAL } from "../lib/layout";
import { useTheme } from "../lib/theme";
import { IconeGato } from "./IconeGato";
import { Txt } from "./ui";

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

type Icone = (cor: string, traco: number) => ReactNode;

const ITENS: { rota: string; titulo: string; icone: Icone }[] = [
  { rota: "index", titulo: "Início", icone: (c, t) => <House size={20} color={c} strokeWidth={t} /> },
  { rota: "gastos", titulo: "Gastos", icone: (c, t) => <Receipt size={20} color={c} strokeWidth={t} /> },
  { rota: "graficos", titulo: "Gráficos", icone: (c, t) => <ChartPie size={20} color={c} strokeWidth={t} /> },
  { rota: "reserva", titulo: "Reserva", icone: (c, t) => <IconeGato size={21} color={c} strokeWidth={t} /> },
];

function Item({ ativo, titulo, icone, ...resto }: { ativo: boolean; titulo: string; icone: Icone } & ComponentProps<typeof Pressable>) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      className="mb-1 h-12 flex-row items-center rounded-2xl px-4 hover:bg-surface-2"
      style={ativo ? { backgroundColor: theme.pastel ? theme.pastel.destaque : `${theme.primary}33` } : undefined}
      {...resto}
    >
      {icone(ativo ? (theme.pastel ? "#111111" : theme.soft) : theme.muted, ativo ? 2.6 : 1.8)}
      <Txt w={ativo ? "bold" : "medium"} tone={ativo ? (theme.pastel ? "dark" : undefined) : "muted"} className="ml-3">
        {titulo}
      </Txt>
    </Pressable>
  );
}

export function BarraLateral({ state, navigateToTab }: Props) {
  const router = useRouter();
  const { theme } = useTheme();
  const atual = state.routes[state.index]?.name;
  const ir = (nome: string) => {
    const rota = state.routes.find((r) => r.name === nome);
    if (rota) navigateToTab(rota.key);
  };
  return (
    <View className="border-r border-line bg-surface px-4 py-6" style={{ width: LARGURA_LATERAL }}>
      <View className="mb-6 flex-row items-center px-1">
        <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: theme.pastel ? "transparent" : "#0B0A10" }}>
          <Image source={require("../assets/mascot.png")} style={{ width: theme.pastel ? 44 : 36, height: theme.pastel ? 44 : 36 }} resizeMode="contain" />
        </View>
        <Txt w="bold" className="ml-2 text-xl">
          vexonommy
        </Txt>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => ir("importar")}
        accessibilityState={{ selected: atual === "importar" }}
        className="mb-5 h-12 flex-row items-center justify-center rounded-full bg-primary hover:opacity-90"
      >
        <Sparkles size={18} color={theme.pastel ? theme.pastel.destaque : "#fff"} />
        <Txt w="semibold" tone="onPrimary" className="ml-2">
          Adicionar fatura
        </Txt>
      </Pressable>

      {ITENS.map((i) => (
        <Item key={i.rota} titulo={i.titulo} icone={i.icone} ativo={atual === i.rota} onPress={() => ir(i.rota)} />
      ))}

      <View className="flex-1" />
      <Item
        titulo="Ajustes"
        ativo={false}
        icone={(c, t) => <Settings size={20} color={c} strokeWidth={t} />}
        onPress={() => router.push("/ajustes")}
      />
    </View>
  );
}
