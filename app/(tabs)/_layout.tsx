import { Tabs } from "expo-router";
import { ChartPie, House, Receipt, Sparkles } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconeGato } from "../../components/IconeGato";
import { useTheme } from "../../lib/theme";

export default function TabsLayout() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  // área segura: barrinha de gestos do iPhone e navegação do Android
  const baixo = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: theme.soft,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopWidth: 0,
          height: 70 + baixo,
          paddingTop: 6,
          paddingBottom: baixo,
          overflow: "visible",
        },
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarLabelStyle: { fontFamily: "Inter_500Medium", fontSize: 11, marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Início", tabBarIcon: ({ color }) => <House size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="gastos"
        options={{ title: "Gastos", tabBarIcon: ({ color }) => <Receipt size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="importar"
        options={{
          title: "Importar",
          tabBarIcon: () => (
            <LinearGradient
              colors={[theme.hero[0], theme.hero[2]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 48, height: 48, borderRadius: 24, marginTop: -14, alignItems: "center", justifyContent: "center" }}
            >
              <Sparkles size={22} color="#fff" />
            </LinearGradient>
          ),
        }}
      />
      <Tabs.Screen
        name="graficos"
        options={{ title: "Gráficos", tabBarIcon: ({ color }) => <ChartPie size={22} color={color} /> }}
      />
      <Tabs.Screen
        name="reserva"
        options={{ title: "Reserva", tabBarIcon: ({ color }) => <IconeGato size={23} color={String(color)} /> }}
      />
    </Tabs>
  );
}
