import { useEffect, useState } from "react";
import { View } from "react-native";
import { brl, parseValor } from "../lib/format";
import { useStore } from "../lib/store";
import type { BillView } from "../lib/types";
import { Divisao } from "./Divisao";
import { Field } from "./form";
import { Chip, Txt } from "./ui";

const paraTexto = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Edita uma conta fixa já lançada: valor, dia do vencimento, quem paga e quanto é de cada um.
 * Cada mudança é salva na hora (valor e dia ao sair do campo).
 */
export function EditarContaFixa({ b, sobreCartao = true }: { b: BillView; sobreCartao?: boolean }) {
  const s = useStore();
  const [valor, setValor] = useState(paraTexto(b.amount));
  const [dia, setDia] = useState(String(b.dueDay));
  const [erro, setErro] = useState<string | null>(null);

  // se a outra pessoa mudar a conta, os campos acompanham
  useEffect(() => setValor(paraTexto(b.amount)), [b.amount]);
  useEffect(() => setDia(String(b.dueDay)), [b.dueDay]);

  function salvarValor() {
    const v = parseValor(valor);
    if (!(v > 0)) {
      setErro("Digite um valor maior que zero.");
      return;
    }
    setErro(null);
    const r = Math.round(v * 100) / 100;
    setValor(paraTexto(r));
    if (r !== b.amount) s.updateBill(b.id, { amount: r });
  }

  function salvarDia() {
    const d = Number(dia);
    if (!(d >= 1 && d <= 31)) {
      setErro("O dia do vencimento vai de 1 a 31.");
      return;
    }
    setErro(null);
    if (d !== b.dueDay) s.updateBill(b.id, { dueDay: d });
  }

  return (
    <View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field
            label="Valor (R$)"
            value={valor}
            onChangeText={(t) => (setValor(t), setErro(null))}
            onBlur={salvarValor}
            onSubmitEditing={salvarValor}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={14}
          />
        </View>
        <View className="w-28">
          <Field
            label="Vence dia"
            value={dia}
            onChangeText={(t) => (setDia(t.replace(/\D/g, "")), setErro(null))}
            onBlur={salvarDia}
            onSubmitEditing={salvarDia}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={2}
          />
        </View>
      </View>
      {erro ? (
        <Txt tone="expense" className="-mt-2 mb-3 text-xs" accessibilityLiveRegion="polite">
          {erro}
        </Txt>
      ) : null}

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quem paga
      </Txt>
      <View className="mb-3 flex-row gap-2">
        {(["eu", "esposa"] as const).map((w) => (
          <Chip key={w} label={s.nomes[w]} active={b.payer === w} onPress={() => s.updateBill(b.id, { payer: w })} />
        ))}
      </View>

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quanto é de cada um
      </Txt>
      <Divisao sobreCartao={sobreCartao} valor={b.split ?? 50} total={b.amount} onChange={(v) => s.updateBill(b.id, { split: v })} />
      <Txt tone="muted" className="mt-2 text-[11px]">
        Vale para todos os meses desta conta. Total: {brl(b.amount)}.
      </Txt>
    </View>
  );
}
