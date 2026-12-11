import { Pressable, View } from "react-native";
import type { Pessoa } from "../lib/store";
import { useStore } from "../lib/store";
import { Avatar, Txt } from "./ui";

/** Seletor "Juntos / pessoa 1 / pessoa 2" em formato de segmento. */
export function PessoaFilter({ value, onChange }: { value: Pessoa; onChange: (p: Pessoa) => void }) {
  const { nomes } = useStore();
  const opcoes: { key: Pessoa; label: string }[] = [
    { key: "casal", label: "Juntos" },
    { key: "eu", label: nomes.eu },
    { key: "esposa", label: nomes.esposa },
  ];
  return (
    <View className="flex-row rounded-full bg-surface p-1" accessibilityRole="tablist" accessibilityLabel="Filtrar por pessoa">
      {opcoes.map((o) => {
        const ativo = value === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativo }}
            aria-selected={ativo}
            className={`flex-1 flex-row items-center justify-center rounded-full py-2.5 ${ativo ? "bg-primary" : ""}`}
          >
            {o.key !== "casal" ? <Avatar who={o.key} size={18} /> : null}
            <Txt
              w="semibold"
              tone={ativo ? "onPrimary" : "muted"}
              className={`text-xs ${o.key !== "casal" ? "ml-1.5" : ""}`}
              numberOfLines={1}
            >
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
