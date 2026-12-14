import { clarear, textoLegivel } from "../lib/contraste";
import { useTheme } from "../lib/theme";
import { LinearGradient } from "expo-linear-gradient";
import { Image, Pressable, View } from "react-native";
import { bancoDoNome, bancoPorId, BANCOS, type Banco } from "../lib/bancos";
import { brl } from "../lib/format";
import { useStore } from "../lib/store";
import type { Card } from "../lib/types";
import { Inclinavel } from "./Inclinavel";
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
  // a cor do texto é escolhida pelo contraste com o fundo real (cor do banco, ou o vidro claro sobre o degradê)
  const tinta = sobreCor ? textoLegivel(clarear(b.cor, 0.2), clarear(b.cor2, 0.2)) : textoLegivel(b.cor);
  return (
    <View
      accessibilityLabel={card?.nome ?? b.nome}
      style={{
        width: size,
        height: size,
        borderRadius: raio,
        backgroundColor: sobreCor ? "rgba(255,255,255,0.2)" : b.cor,
        borderWidth: sobreCor ? 1 : 0,
        borderColor: tinta === "#FFFFFF" ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.25)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Txt w="bold" style={{ color: tinta, fontSize: size * (sigla.length > 2 ? 0.3 : 0.4) }}>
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
  valorNoTopo,
}: {
  card: Card;
  total: number;
  count: number;
  ativo?: boolean;
  onPress?: () => void;
  largura?: number;
  /** mostra o total também ao lado do nome (na carteira, onde só o topo do cartão aparece) */
  valorNoTopo?: boolean;
}) {
  const { nomes } = useStore();
  const { theme } = useTheme();
  const b0 = bancoDoCartao(card);
  const tintaTile = textoLegivel(b0.cor, b0.cor2);
  const b = bancoDoCartao(card);
  return (
    <Inclinavel
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativo }}
      accessibilityLabel={`${card.nome}, ${brl(total)}`}
      raio={22}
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
          <Txt w="semibold" className="ml-2 flex-1" style={{ color: tintaTile }} numberOfLines={1}>
            {card.nome}
          </Txt>
          {valorNoTopo ? (
            <Txt w="bold" className="ml-2" style={{ color: tintaTile }} numberOfLines={1}>
              {brl(total)}
            </Txt>
          ) : null}
        </View>
        <View className="flex-1" />
        <Txt w="bold" className="text-xl" style={{ color: tintaTile }} numberOfLines={1} adjustsFontSizeToFit>
          {brl(total)}
        </Txt>
        <View className="mt-1 flex-row items-center justify-between">
          <Txt className="mr-2 flex-1 text-[11px]" style={{ color: tintaTile }} numberOfLines={1}>
            {card.final ? `•••• ${card.final}` : "sem final"} · {nomes[card.owner]}
          </Txt>
          <Txt className="text-[11px]" style={{ color: tintaTile, flexShrink: 0 }}>
            {count} lanç.
          </Txt>
        </View>
      </LinearGradient>
    </Inclinavel>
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
  valorNoTopo?: boolean;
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
