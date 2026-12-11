import { useTheme } from "../lib/theme";
import { LinearGradient } from "expo-linear-gradient";
import { Image, Pressable, View } from "react-native";
import { bancoDoNome, bancoPorId, BANCOS, type Banco } from "../lib/bancos";
import { brl } from "../lib/format";
import { useStore } from "../lib/store";
import type { Card } from "../lib/types";
import { Txt } from "./ui";

const OUTRO = BANCOS[BANCOS.length - 1];

/** Banco do cartão: o salvo, ou o reconhecido pelo nome. */
export function bancoDoCartao(card?: Pick<Card, "banco" | "nome"> | null): Banco {
  if (!card) return OUTRO;
  return bancoPorId(card.banco) ?? bancoDoNome(card.nome) ?? OUTRO;
}

/** Selo quadrado do cartão: a imagem enviada pela pessoa ou a cor do banco com a inicial. */
export function SeloCartao({
  card,
  banco,
  size = 40,
  sobreCor = false,
}: {
  card?: Card | null;
  banco?: Banco;
  size?: number;
  /** dentro do mini cartão: fundo translúcido para não sumir na cor do banco */
  sobreCor?: boolean;
}) {
  const b = banco ?? bancoDoCartao(card);
  const raio = size * 0.28;
  if (card?.logo) {
    return (
      <Image
        source={{ uri: card.logo }}
        accessibilityLabel={card.nome}
        style={{ width: size, height: size, borderRadius: raio, backgroundColor: "#fff" }}
        resizeMode="cover"
      />
    );
  }
  const sigla = card && b.id === "outro" ? card.nome.slice(0, 2).toUpperCase() : b.sigla;
  return (
    <View
      accessibilityLabel={card?.nome ?? b.nome}
      style={{
        width: size,
        height: size,
        borderRadius: raio,
        backgroundColor: sobreCor ? "rgba(255,255,255,0.2)" : b.cor,
        borderWidth: sobreCor ? 1 : 0,
        borderColor: "rgba(255,255,255,0.35)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Txt w="bold" style={{ color: b.tinta, fontSize: size * (sigla.length > 2 ? 0.3 : 0.4) }}>
        {sigla}
      </Txt>
    </View>
  );
}

/** Mini cartão de crédito com o total do mês, para a vitrine de cartões. */
export function CartaoTile({
  card,
  total,
  count,
  ativo,
  onPress,
  largura = 200,
}: {
  card: Card;
  total: number;
  count: number;
  ativo?: boolean;
  onPress?: () => void;
  largura?: number;
}) {
  const { nomes } = useStore();
  const { theme } = useTheme();
  const b = bancoDoCartao(card);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativo }}
      accessibilityLabel={`${card.nome}, ${brl(total)}`}
      style={{
        width: largura,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: ativo ? theme.ink : "transparent",
      }}
    >
      <LinearGradient
        colors={[b.cor, b.cor2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 20, padding: 14, height: largura * 0.6 }}
      >
        <View className="flex-row items-center">
          <SeloCartao card={card} banco={b} size={32} sobreCor />
          <Txt w="semibold" className="ml-2 flex-1" style={{ color: b.tinta }} numberOfLines={1}>
            {card.nome}
          </Txt>
        </View>
        <View className="flex-1" />
        <Txt w="bold" className="text-xl" style={{ color: b.tinta }} numberOfLines={1} adjustsFontSizeToFit>
          {brl(total)}
        </Txt>
        <View className="mt-1 flex-row items-center justify-between">
          <Txt className="mr-2 flex-1 text-[11px]" style={{ color: b.tinta, opacity: 0.8 }} numberOfLines={1}>
            {card.final ? `•••• ${card.final}` : "sem final"} · {nomes[card.owner]}
          </Txt>
          <Txt className="text-[11px]" style={{ color: b.tinta, opacity: 0.8, flexShrink: 0 }}>
            {count} lanç.
          </Txt>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

/** Tile para lançamentos que ficaram sem cartão. */
export function SemCartaoTile({
  total,
  count,
  ativo,
  onPress,
  largura = 200,
}: {
  total: number;
  count: number;
  ativo?: boolean;
  onPress?: () => void;
  largura?: number;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativo }}
      style={{
        width: largura,
        height: largura * 0.6 + 4,
        borderRadius: 22,
        borderWidth: 2,
        borderStyle: "dashed",
        borderColor: ativo ? theme.ink : theme.muted,
        padding: 14,
      }}
    >
      <Txt w="semibold">Sem cartão</Txt>
      <Txt tone="muted" className="mt-1 text-[11px]">
        Toque para escolher o cartão desses lançamentos
      </Txt>
      <View className="flex-1" />
      <Txt w="bold" className="text-xl">
        {brl(total)}
      </Txt>
      <Txt tone="muted" className="mt-1 text-[11px]">
        {count} lanç.
      </Txt>
    </Pressable>
  );
}
