import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { monthLabel, shiftMonth } from "../lib/format";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import { Txt } from "./ui";

export function MonthSwitcher({ onDark = true, fundoBotao }: { onDark?: boolean; fundoBotao?: string }) {
  const { month, setMonth } = useStore();
  const { theme } = useTheme();
  const cor = onDark ? "#fff" : theme.ink;
  const btn = `h-10 w-10 items-center justify-center rounded-full ${fundoBotao ?? (onDark ? "bg-white/15" : "bg-surface-2")}`;
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => setMonth(shiftMonth(month, -1))} className={btn}>
        <ChevronLeft size={20} color={cor} />
      </Pressable>
      <Txt w="semibold" tone={onDark ? "onPrimary" : "ink"} className="text-base">
        {monthLabel(month)}
      </Txt>
      <Pressable
        accessibilityRole="button" accessibilityLabel="Próximo mês" onPress={() => setMonth(shiftMonth(month, 1))} className={btn}>
        <ChevronRight size={20} color={cor} />
      </Pressable>
    </View>
  );
}
