import { FileSpreadsheet, ImageIcon, ShieldCheck } from "lucide-react-native";
import { View } from "react-native";
import { useTheme } from "../lib/theme";
import { Txt } from "./ui";

/** Explica o que acontece com as faturas enviadas. Usado no login e na importação. */
export function SeusArquivos({ compacto = false }: { compacto?: boolean }) {
  const { theme } = useTheme();
  const itens = [
    {
      Icone: FileSpreadsheet,
      cor: theme.accent,
      titulo: "OFX e CSV não saem do seu celular",
      texto: "O arquivo é lido no próprio aparelho e não é enviado para nenhum servidor.",
    },
    {
      Icone: ImageIcon,
      cor: theme.soft,
      titulo: "Prints e PDF também não saem do celular",
      texto: "São lidos aqui no seu aparelho, sem IA, e não saem dele. Só os lançamentos que você confirmar são salvos.",
    },
    {
      Icone: ShieldCheck,
      cor: "#4ADE80",
      titulo: "Só fica salvo o que você confirma",
      texto: "Data, descrição, valor e finalidade dos lançamentos que você aprova na revisão. Nunca o número do cartão.",
    },
  ];
  return (
    <View className={`rounded-card bg-surface ${compacto ? "p-3" : "p-4"}`}>
      {!compacto ? (
        <Txt w="semibold" className="mb-3">
          O que acontece com as suas faturas
        </Txt>
      ) : null}
      {itens.map(({ Icone, cor, titulo, texto }, i) => (
        <View key={titulo} className={`flex-row ${i ? "mt-3" : ""}`}>
          <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-xl bg-surface-2">
            <Icone size={16} color={cor} />
          </View>
          <View className="flex-1">
            <Txt w="semibold" className="text-sm">
              {titulo}
            </Txt>
            <Txt tone="muted" className="mt-0.5 text-xs">
              {texto}
            </Txt>
          </View>
        </View>
      ))}
    </View>
  );
}
