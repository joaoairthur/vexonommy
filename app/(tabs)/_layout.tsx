import { Tabs } from "expo-router";
import { ChartPie, House, Receipt, Sparkles } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarraLateral } from "../../components/BarraLateral";
import { IconeGato } from "../../components/IconeGato";
import { Txt } from "../../components/ui";
import { useDesktop } from "../../lib/layout";
import { useTheme } from "../../lib/theme";

/** Ícone da aba: a ativa ganha pílula de fundo, traço mais grosso e texto em negrito — não depende só da cor. */
function Aba({ focused, children }: { focused: boolean; children: ReactNode }) {
  const { theme } = useTheme();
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
  // área segura: barrinha de gestos do iPhone e navegação do Android
  const baixo = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 8);
  return (
    <Tabs
      tabBar={desktop ? (p) => <BarraLateral {...p} /> : undefined}
      screenOptions={{
        tabBarPosition: desktop ? "left" : "bottom",
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: theme.soft,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopWidth: 0,
          // iPhone: a área segura já dá o respiro de baixo, então a barra fica mais baixa
          height: (Platform.OS === "android" ? 70 : 62) + baixo,
          paddingTop: 6,
          paddingBottom: baixo,
          overflow: "visible",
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
              <House size={22} color={color} strokeWidth={focused ? 2.6 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="gastos"
        options={{ title: "Gastos", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <Receipt size={22} color={color} strokeWidth={focused ? 2.6 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="importar"
        options={{
          title: "Adicionar",
          tabBarIcon: ({ focused }) => (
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
              <ChartPie size={22} color={color} strokeWidth={focused ? 2.6 : 1.8} />
            </Aba>
          ) }}
      />
      <Tabs.Screen
        name="reserva"
        options={{ title: "Reserva", tabBarIcon: ({ color, focused }) => (
            <Aba focused={focused}>
              <IconeGato size={23} color={String(color)} strokeWidth={focused ? 2.6 : 1.8} />
            </Aba>
          ) }}
      />
    </Tabs>
  );
}
