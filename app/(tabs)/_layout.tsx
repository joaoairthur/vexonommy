import { Tabs } from "expo-router";
import { ChartPie, House, PiggyBank, Receipt, Sparkles } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../lib/theme";

export default function TabsLayout() {
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: theme.soft,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopWidth: 0, height: 84, paddingTop: 8 },
        tabBarLabelStyle: { fontFamily: "Inter_500Medium", fontSize: 11 },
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
              style={{ width: 50, height: 50, borderRadius: 25, marginTop: -16, alignItems: "center", justifyContent: "center" }}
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
        options={{ title: "Reserva", tabBarIcon: ({ color }) => <PiggyBank size={22} color={color} /> }}
      />
    </Tabs>
  );
}
