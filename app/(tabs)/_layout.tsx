import { Tabs } from "expo-router";
import { ChartPie, House, Receipt, Sparkles } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarraFlutuante } from "../../components/BarraFlutuante";
import { BarraLateral } from "../../components/BarraLateral";
import { IconeGato } from "../../components/IconeGato";
import { Txt } from "../../components/ui";
import { useDesktop } from "../../lib/layout";
import { useTheme } from "../../lib/theme";

/** Ícone da aba: a ativa ganha pílula de fundo, traço mais grosso e texto em negrito — não depende só da cor. */
function Aba({ focused, children }: { focused: boolean; children: ReactNode }) {
  const { theme } = useTheme();
  if (theme.pastel)
    // pastel: só o ícone; a aba ativa ganha um ponto preto embaixo, além do preenchimento amarelo
    return (
      <View style={{ alignItems: "center", justifyContent: "center", height: 34 }}>
        {children}
        <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: focused ? theme.ink : "transparent" }} />
      </View>
    );
  return (
    <View
      style={{
        width: 56,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? `${theme.primary}33` : "transparent",
        borderWidth: focused ? 1 : 0,
        borderColor: `${theme.primary}88`,
      }}
    >
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const desktop = useDesktop();
  const pastel = theme.pastel;
  /** pastel: ícone ativo preenchido de amarelo, com traço preto */
  const preench = (focused: boolean) => (pastel && focused ? pastel.destaque : "none");
  // área segura: barrinha de gestos do iPhone e navegação do Android
  const baixo = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 8);
  return (
    <Tabs
      tabBar={desktop ? (p) => <BarraLateral {...p} /> : pastel ? (p) => <BarraFlutuante {...p} /> : undefined}
      screenOptions={{
        tabBarPosition: desktop ? "left" : "bottom",
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: pastel ? theme.ink : theme.soft,
        tabBarInactiveTintColor: pastel ? "#6E6E68" : theme.muted,
        tabBarShowLabel: !pastel,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopWidth: 0,
          ...(pastel
            ? {
                position: "absolute",
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                height: 64 + baixo,
                paddingTop: 10,
                shadowColor: "#000",
                shadowOpacity: 0.06,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: -4 },
                elevation: 12,
              }
            : null),
          // iPhone: a área segura já dá o respiro de baixo, então a barra fica mais baixa
          height: (Platform.OS === "android" ? 70 : 62) + baixo,
          paddingTop: 6,
          paddingBottom: baixo,
          overflow: "visible",
          ...(pastel ? { height: 64 + baixo, paddingTop: 10 } : null),
        },
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarLabelStyle: { fontSize: 11, marginTop: 2 },
        tabBarLabel: ({ focused, color, children }) => (
          <Txt
            style={{ color, fontSize: 11, marginTop: 2, fontFamily: focused ? "GoogleSans_700Bold" : "GoogleSans_500Medium" }}
          >
            {children}
          </Txt>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Início", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <House size={22} color={color} fill={preench(focused)} strokeWidth={focused ? 2.2 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="gastos"
        options={{ title: "Gastos", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <Receipt size={22} color={color} fill={preench(focused)} strokeWidth={focused ? 2.2 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="importar"
        options={{
          title: "Adicionar",
          tabBarIcon: ({ focused }) =>
            pastel ? (
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  marginTop: -34,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#111",
                  borderWidth: focused ? 3 : 0,
                  borderColor: pastel.destaque,
                  shadowColor: "#000",
                  shadowOpacity: 0.25,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 6 },
                }}
              >
                <Sparkles size={24} color={pastel.destaque} />
              </View>
            ) : (
            <LinearGradient
              colors={[theme.hero[0], theme.hero[2]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                marginTop: -32, // 8px de respiro entre o círculo e o texto
                alignItems: "center",
                justifyContent: "center",
                // ativa: anel branco em volta do botão
                borderWidth: focused ? 3 : 0,
                borderColor: "#fff",
              }}
            >
              <Sparkles size={22} color="#fff" />
            </LinearGradient>
            ),
        }}
      />
      <Tabs.Screen
        name="graficos"
        options={{ title: "Gráficos", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <ChartPie size={22} color={color} fill={preench(focused)} strokeWidth={focused ? 2.2 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="reserva"
        options={{ title: "Reserva", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <IconeGato size={23} color={String(color)} fill={preench(focused)} strokeWidth={focused ? 2.2 : 1.8} />
            </Aba>
          ) }}
      />
    </Tabs>
  );
}
