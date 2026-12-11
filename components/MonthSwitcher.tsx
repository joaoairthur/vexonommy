import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { monthLabel, shiftMonth } from "../lib/format";
import { useStore } from "../lib/store";
import { Txt } from "./ui";

export function MonthSwitcher({ onDark = true }: { onDark?: boolean }) {
  const { month, setMonth } = useStore();
  const btn = `h-10 w-10 items-center justify-center rounded-full ${onDark ? "bg-white/15" : "bg-surface-2"}`;
  return (
    <View className="flex-row items-center justify-between">
      <Pressable accessibilityLabel="Mês anterior" onPress={() => setMonth(shiftMonth(month, -1))} className={btn}>
        <ChevronLeft size={20} color="#fff" />
      </Pressable>
      <Txt w="semibold" tone="onPrimary" className="text-base">
        {monthLabel(month)}
      </Txt>
      <Pressable accessibilityLabel="Próximo mês" onPress={() => setMonth(shiftMonth(month, 1))} className={btn}>
        <ChevronRight size={20} color="#fff" />
      </Pressable>
    </View>
  );
}
