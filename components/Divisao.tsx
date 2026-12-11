import { Minus, Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { brl } from "../lib/format";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import { Txt } from "./ui";

/** Texto curto da divisão: "Meio a meio", "Só João", "João 70% · Ana 30%". */
export function textoDivisao(split: number, nomes: { eu: string; esposa: string }) {
  if (split === 50) return "Meio a meio";
  if (split === 100) return `Só ${nomes.eu}`;
  if (split === 0) return `Só ${nomes.esposa}`;
  return `${nomes.eu} ${split}% · ${nomes.esposa} ${100 - split}%`;
}

/** Escolhe quanto da compra cabe a cada pessoa. `valor` é a % de "eu". */
export function Divisao({
  valor,
  total,
  onChange,
  sobreCartao = false,
}: {
  valor: number;
  total: number;
  onChange: (v: number) => void;
  /** dentro de um cartão (fundo "surface"): usa um tom mais escuro para os botões aparecerem */
  sobreCartao?: boolean;
}) {
  const fundo = sobreCartao ? "bg-surface-2" : "bg-surface";
  const fundoBotao = sobreCartao ? "bg-surface" : "bg-surface-2";
  const { nomes } = useStore();
  const { theme } = useTheme();
  const atalhos: [number, string][] = [
    [50, "Meio a meio"],
    [100, `Só ${nomes.eu}`],
    [0, `Só ${nomes.esposa}`],
    [70, "70 / 30"],
    [30, "30 / 70"],
  ];
  const mudar = (v: number) => onChange(Math.max(0, Math.min(100, Math.round(v / 5) * 5)));

  return (
    <View>
      <View className="flex-row flex-wrap gap-2">
        {atalhos.map(([v, rotulo]) => (
          <Pressable
            key={v}
            onPress={() => mudar(v)}
            accessibilityRole="button"
            accessibilityState={{ selected: valor === v }}
            accessibilityLabel={valor === v ? `${rotulo}, selecionado` : rotulo}
            className={`rounded-full px-3 py-1.5 ${valor === v ? "bg-primary" : fundo}`}
          >
            <Txt w="semibold" tone={valor === v ? "onPrimary" : "muted"} className="text-xs">
              {rotulo}
            </Txt>
          </Pressable>
        ))}
      </View>

      <View className={`mt-3 flex-row items-center rounded-2xl p-2 ${fundo}`}>
        <Pressable
        accessibilityRole="button"
          onPress={() => mudar(valor - 5)}
          accessibilityLabel={`Menos para ${nomes.eu}`}
          className={`h-9 w-9 items-center justify-center rounded-full ${fundoBotao}`}
        >
          <Minus size={16} color={theme.ink} />
        </Pressable>
        <View className="mx-3 flex-1">
          {/* barra mostrando a fatia de cada um */}
          <View className="h-2.5 flex-row overflow-hidden rounded-full">
            <View style={{ flex: valor || 0.0001, backgroundColor: theme.pessoa.eu }} />
            <View style={{ flex: 100 - valor || 0.0001, backgroundColor: theme.pessoa.esposa }} />
          </View>
          <View className="mt-1.5 flex-row justify-between">
            <Txt className="text-[11px]" style={{ color: theme.pessoa.eu }}>
              {nomes.eu} {valor}% · {brl((total * valor) / 100)}
            </Txt>
            <Txt className="text-[11px]" style={{ color: theme.pessoa.esposa }}>
              {nomes.esposa} {100 - valor}% · {brl((total * (100 - valor)) / 100)}
            </Txt>
          </View>
        </View>
        <Pressable
        accessibilityRole="button"
          onPress={() => mudar(valor + 5)}
          accessibilityLabel={`Mais para ${nomes.eu}`}
          className={`h-9 w-9 items-center justify-center rounded-full ${fundoBotao}`}
        >
          <Plus size={16} color={theme.ink} />
        </Pressable>
      </View>
    </View>
  );
}
