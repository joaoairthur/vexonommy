import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { brl, shortDate } from "../lib/format";
import { useStore } from "../lib/store";
import type { BillView, Transaction } from "../lib/types";
import { CategoryIcon } from "./CategoryIcon";
import { Avatar, Txt } from "./ui";

export function TxRow({ t }: { t: Transaction }) {
  const { cardById } = useStore();
  const card = cardById(t.card);
  return (
    <View className="mb-2 flex-row items-center rounded-card bg-surface p-3">
      <CategoryIcon category={t.category} />
      <View className="ml-3 mr-2 flex-1">
        <Txt w="semibold" numberOfLines={1}>
          {t.title}
        </Txt>
        <Txt tone="muted" className="mt-0.5 text-xs" numberOfLines={1}>
          {shortDate(t.date)} · {t.category}
          {card ? ` · ${card.nome}` : ""}
        </Txt>
      </View>
      <View className="items-end">
        <Txt w="semibold" tone="expense">
          {brl(t.amount)}
        </Txt>
        <View className="mt-1">
          <Avatar who={t.payer} size={18} />
        </View>
      </View>
    </View>
  );
}

/** Conta fixa: toque para marcar como paga. */
export function BillRow({ b }: { b: BillView }) {
  const { togglePaid, nomes } = useStore();
  return (
    <Pressable
      onPress={() => togglePaid(b.id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: b.paid }}
      className="mb-2 flex-row items-center rounded-card bg-surface p-3"
    >
      <CategoryIcon category={b.category} />
      <View className="ml-3 mr-2 flex-1">
        <Txt w="semibold" numberOfLines={1}>
          {b.nome}
        </Txt>
        <Txt tone="muted" className="mt-0.5 text-xs" numberOfLines={1}>
          vence dia {b.dueDay} · paga {nomes[b.payer]}
        </Txt>
      </View>
      <View className="items-end">
        <Txt w="semibold" className={b.paid ? "opacity-50" : ""}>
          {brl(b.amount)}
        </Txt>
        <View
          className={`mt-1 flex-row items-center rounded-full px-2 py-0.5 ${b.paid ? "bg-income/20" : "bg-surface-2"}`}
        >
          {b.paid ? <Check size={11} color="#4ADE80" /> : null}
          <Txt w="medium" tone={b.paid ? "income" : "muted"} className="ml-0.5 text-[11px]">
            {b.paid ? "Paga" : "Pendente"}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}
