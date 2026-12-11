import { Check, PencilLine, X } from "lucide-react-native";
import { ReactNode, useState } from "react";
import { Pressable, View } from "react-native";
import { brl, shortDate } from "../lib/format";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import type { BillView, Transaction } from "../lib/types";
import { SeloCartao } from "./Cartao";
import { CategoryIcon } from "./CategoryIcon";
import { textoDivisao } from "./Divisao";
import { EditarContaFixa } from "./EditarContaFixa";
import { Avatar, Txt } from "./ui";

export function TxRow({
  t,
  onPress,
  aberto,
  children,
}: {
  t: Transaction;
  onPress?: () => void;
  aberto?: boolean;
  /** ações mostradas quando o lançamento está aberto */
  children?: ReactNode;
}) {
  const { cardById, nomes } = useStore();
  const card = cardById(t.card);
  return (
    <View className={`mb-2 rounded-card p-3 ${aberto ? "bg-surface-2" : "bg-surface"}`}>
      <Pressable
        accessibilityRole="button" onPress={onPress} disabled={!onPress} className="flex-row items-center">
        <CategoryIcon category={t.category} />
        <View className="ml-3 mr-2 flex-1">
          <Txt w="semibold" numberOfLines={1}>
            {t.title}
          </Txt>
          <Txt tone="muted" className="mt-0.5 text-xs" numberOfLines={1}>
            {shortDate(t.date)} · {t.category}
            {card ? ` · ${card.nome}` : " · sem cartão"}
          </Txt>
          {(t.split ?? 50) !== 50 ? (
            <Txt tone="primary" className="mt-0.5 text-[11px]" numberOfLines={1}>
              {textoDivisao(t.split ?? 50, nomes)}
            </Txt>
          ) : null}
        </View>
        <View className="items-end">
          <Txt w="semibold" tone="expense">
            {brl(t.amount)}
          </Txt>
          <View className="mt-1 flex-row items-center gap-1">
            {card ? <SeloCartao card={card} size={18} /> : null}
            <Avatar who={t.payer} size={18} />
          </View>
        </View>
      </Pressable>
      {aberto && children ? <View className="mt-3">{children}</View> : null}
    </View>
  );
}

/** Conta fixa: toque para marcar como paga. */
export function BillRow({ b, editavel = false }: { b: BillView; editavel?: boolean }) {
  const { togglePaid, nomes } = useStore();
  const { theme, claro } = useTheme();
  const [editando, setEditando] = useState(false);
  return (
    <View className="mb-2 rounded-card bg-surface p-3">
      <View className="flex-row items-center">
        <Pressable
          onPress={() => togglePaid(b.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: b.paid }}
          aria-checked={b.paid}
          accessibilityLabel={`${b.nome}, ${brl(b.amount)}, ${b.paid ? "paga" : "pendente"}. Toque para marcar como ${b.paid ? "pendente" : "paga"}`}
          className="flex-1 flex-row items-center"
        >
          <CategoryIcon category={b.category} />
          <View className="ml-3 mr-2 flex-1">
            <Txt w="semibold" numberOfLines={1}>
              {b.nome}
            </Txt>
            <Txt tone="muted" className="mt-0.5 text-xs" numberOfLines={2}>
              vence dia {b.dueDay} · paga {nomes[b.payer]}
            </Txt>
            {(b.split ?? 50) !== 50 ? (
              <Txt tone="primary" className="mt-0.5 text-[11px]" numberOfLines={2}>
                {textoDivisao(b.split ?? 50, nomes)}
              </Txt>
            ) : null}
          </View>
          <View className="items-end">
            <Txt w="semibold">{brl(b.amount)}</Txt>
            <View
              className={`mt-1 flex-row items-center rounded-full px-2 py-0.5 ${b.paid ? "bg-income/20" : "bg-surface-2"}`}
            >
              {b.paid ? <Check size={11} color={claro ? "#166534" : "#4ADE80"} /> : null}
              <Txt w="medium" tone={b.paid ? "income" : "muted"} className="ml-0.5 text-[11px]">
                {b.paid ? "Paga" : "Pendente"}
              </Txt>
            </View>
          </View>
        </Pressable>
        {editavel ? (
          <Pressable
            onPress={() => setEditando((x) => !x)}
            accessibilityRole="button"
            accessibilityLabel={editando ? `Fechar edição de ${b.nome}` : `Editar ${b.nome}`}
            accessibilityState={{ expanded: editando }}
            hitSlop={6}
            className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-surface-2"
          >
            {editando ? <X size={16} color={theme.ink} /> : <PencilLine size={16} color={theme.ink} />}
          </Pressable>
        ) : null}
      </View>
      {editando ? (
        <View className="mt-3 border-t border-line pt-3">
          <EditarContaFixa b={b} />
        </View>
      ) : null}
    </View>
  );
}
