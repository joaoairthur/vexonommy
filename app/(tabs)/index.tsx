import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Handshake, Receipt, ScanLine, Settings } from "lucide-react-native";
import type { ReactNode } from "react";
import { IconeGato } from "../../components/IconeGato";
import { Image, Pressable, ScrollView, View } from "react-native";
import { CartaoTile, SemCartaoTile } from "../../components/Cartao";
import { InstalarApp } from "../../components/InstalarApp";
import { Carteira } from "../../components/Carteira";
import { ConviteCard } from "../../components/ConviteCard";
import { MonthSwitcher } from "../../components/MonthSwitcher";
import { Screen } from "../../components/Screen";
import { BillRow, TxRow } from "../../components/rows";
import { Avatar, Bar, Card, SectionHeader, Txt, Valor } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { brl } from "../../lib/format";
import { useDesktop } from "../../lib/layout";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";

const LARGURA_CARTAO = 280;
const LARGURA_CARTAO_CELULAR = 250;

export default function Inicio() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const s = useStore();
  const router = useRouter();
  const desktop = useDesktop();
  const tiles = (largura: number) => [
    ...s.porCartao.map(({ card, total, count }) => (
      <CartaoTile
        key={card.id}
        card={card}
        total={total}
        count={count}
        largura={largura}
        onPress={() => router.navigate({ pathname: "/gastos", params: { cartao: card.id } })}
      />
    )),
    ...(s.semCartao.length
      ? [
          <SemCartaoTile
            key="sem-cartao"
            largura={largura}
            total={s.semCartao.reduce((x, t) => x + t.amount, 0)}
            count={s.semCartao.length}
            onPress={() => router.navigate({ pathname: "/gastos", params: { cartao: "__sem__" } })}
          />,
        ]
      : []),
  ];
  const pendentes = s.bills.filter((b) => !b.paid);
  const maior = Math.max(s.porPessoa.eu, s.porPessoa.esposa, 1);

  const pastel = theme.pastel;
  const outro = s.nomes[s.me === "eu" ? "esposa" : "eu"];

  return (
    <Screen larga tela="inicio">
      {desktop || pastel ? null : (
        <View className="mb-4 flex-row items-center">
          {/* fundo preto redondo: o traço neon do gatinho aparece bem no modo claro e no escuro */}
          <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: "#0B0A10" }}>
            <Image source={require("../../assets/mascot.png")} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityLabel="vexonommy" />
          </View>
          <Txt w="bold" className="ml-2 flex-1 text-xl">
            vexonommy
          </Txt>
          <Pressable
          accessibilityRole="button"
            onPress={() => router.push("/ajustes")}
            accessibilityLabel="Ajustes"
            className="h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Settings size={20} color={theme.ink} />
          </Pressable>
        </View>
      )}

      <View className={desktop ? "flex-row items-start gap-8" : ""}>
        <View className={desktop ? "flex-1" : ""}>
          {pastel ? (
            <View className="mb-4">
              <View className="mb-5 flex-row items-center">
                {desktop ? null : (
                  <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: "#0B0A10" }}>
                    <Image source={require("../../assets/mascot.png")} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityLabel="vexonommy" />
                  </View>
                )}
                <View className="flex-1" />
                {desktop ? null : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/ajustes")}
                    accessibilityLabel="Ajustes"
                    className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-surface-2"
                  >
                    <Settings size={20} color={theme.ink} />
                  </Pressable>
                )}
                <Avatar who={s.me} size={44} />
              </View>
              <Txt tone="muted" className="text-sm">
                Olá, {user?.nome}
                {s.parceiroAtivo ? ` · você e ${outro}` : ""}
              </Txt>
              <Txt w="bold" className="text-[40px] leading-[44px]" style={{ letterSpacing: -1.5 }}>
                Resumo do mês
              </Txt>
            </View>
          ) : (
          <View className="mb-4 flex-row items-center">
            <Avatar who={s.me} size={44} />
            <View className="ml-3 flex-1">
              <Txt w="semibold" className="text-lg">
                Olá, {user?.nome}
              </Txt>
              <Txt tone="muted" className="text-xs">
                {s.parceiroAtivo
                  ? `Você e ${s.nomes[s.me === "eu" ? "esposa" : "eu"]}`
                  : "Esperando a segunda pessoa entrar no espaço"}
              </Txt>
            </View>
          </View>
          )}

          <InstalarApp dispensavel />
          {!s.parceiroAtivo ? (
            <View className="mb-4">
              <ConviteCard destaque />
            </View>
          ) : null}

          {pastel ? (
            <HeroPastel />
          ) : (
          <>
          <LinearGradient colors={theme.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ borderRadius: 36, padding: 20 }}>
            <MonthSwitcher />
            <View className="items-center py-6">
              <Txt tone="onPrimary" className="text-sm opacity-80">
                Gasto total de vocês
              </Txt>
              <Txt w="bold" tone="onPrimary" className="mt-1 text-5xl" numberOfLines={1} adjustsFontSizeToFit>
                {brl(s.total)}
              </Txt>
              <Txt tone="onPrimary" className="mt-2 text-xs opacity-80">
                Cartões {brl(s.totalCartoes)} · Contas fixas {brl(s.totalContas)}
              </Txt>
            </View>

            <View className="flex-row gap-3">
              {(["eu", "esposa"] as const).map((who) => (
                <View key={who} className="flex-1 rounded-2xl bg-black/25 p-3">
                  <View className="flex-row items-center">
                    <Avatar who={who} size={26} />
                    <Txt w="medium" tone="onPrimary" className="ml-2 text-xs" numberOfLines={1}>
                      {s.nomes[who]}
                    </Txt>
                  </View>
                  <Txt w="semibold" tone="onPrimary" className="mt-2 text-lg" numberOfLines={1} adjustsFontSizeToFit>
                    {brl(s.porPessoa[who])}
                  </Txt>
                  <View className="mt-2">
                    <Bar value={s.porPessoa[who] / maior} className="bg-white" />
                  </View>
                </View>
              ))}
            </View>

            <View className="mt-3 rounded-2xl bg-black/25 p-3">
              <Txt tone="onPrimary" className="text-xs opacity-80">
                Acerto do mês, pela divisão de cada compra
              </Txt>
              <Txt w="semibold" tone="onPrimary" className="mt-0.5">
                {s.acerto
                  ? `${s.nomes[s.acerto.de]} repassa ${brl(s.acerto.valor)} para ${s.nomes[s.acerto.para]}`
                  : "Tudo certo, ninguém deve nada"}
              </Txt>
            </View>
          </LinearGradient>

          <Pressable
            onPress={() => router.navigate("/importar")}
            accessibilityRole="button"
            className="mt-4 flex-row items-center justify-center rounded-full bg-primary py-4"
          >
            <ScanLine size={20} color="#fff" />
            <Txt w="semibold" tone="onPrimary" className="ml-2">
              Importar print da fatura
            </Txt>
          </Pressable>
          </>
          )}
        </View>
        <View className={desktop ? "flex-1" : ""}>
          {s.bills.length ? (
            <>
              <SectionHeader
                title={pendentes.length ? `Contas a pagar · ${brl(s.contasPendentes)}` : "Contas fixas pagas"}
                action="Ver todas"
                onAction={() => router.navigate("/gastos")}
              />
              {(pendentes.length ? pendentes : s.bills).slice(0, 3).map((b) => (
                <BillRow key={b.id} b={b} editavel />
              ))}
            </>
          ) : null}

          {s.porCartao.length ? (
            <>
              <SectionHeader title="Cartões" action="Ver por cartão" onAction={() => router.navigate("/gastos")} />
              {desktop ? (
                <Carteira altura={LARGURA_CARTAO * 0.6 + 4}>{tiles(LARGURA_CARTAO)}</Carteira>
              ) : (
                // celular: deslizar para os lados, um cartão por vez, com o próximo aparecendo na borda
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={LARGURA_CARTAO_CELULAR + 12}
                  snapToAlignment="start"
                  decelerationRate="fast"
                  style={{ marginHorizontal: -20 }}
                  contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 10, gap: 12 }}
                >
                  {tiles(LARGURA_CARTAO_CELULAR)}
                </ScrollView>
              )}
            </>
          ) : (
            <Card className="mt-6">
              <Txt w="semibold">Comece cadastrando seus cartões e contas fixas</Txt>
              <Txt tone="muted" className="mt-1 text-sm">
                Em Ajustes você adiciona os cartões de cada um e contas como aluguel, luz e financiamento.
              </Txt>
              <Pressable
            accessibilityRole="button" onPress={() => router.push("/ajustes")} className="mt-3">
                <Txt w="semibold" tone="primary">
                  Abrir Ajustes
                </Txt>
              </Pressable>
            </Card>
          )}

          <SectionHeader
                title={`Lançamentos · ${brl(s.totalCartoes)}`}
                action={s.items.length > 4 ? `Ver todos (${s.items.length})` : "Ver todos"}
                onAction={() => router.navigate("/gastos")}
              />
          {s.items.slice(0, 4).map((t) => (
            <TxRow key={t.id} t={t} />
          ))}
          {s.items.length === 0 ? (
            <Txt tone="muted" className="py-4 text-center">
              Nenhum lançamento neste mês. Importe um print da fatura.
            </Txt>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

/** Botão redondo preto com rótulo embaixo, como nos cartões de saldo. */
function Acao({ rotulo, icone, onPress }: { rotulo: string; icone: ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={onPress} className="items-center active:opacity-80">
      <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: "#111" }}>
        {icone}
      </View>
      <Txt w="medium" className="mt-1.5 text-xs" style={{ color: "#111" }}>
        {rotulo}
      </Txt>
    </Pressable>
  );
}

/** Bloco colorido da grade do Início (tema pastel). */
function Bloco({
  cor,
  icone,
  titulo,
  valor,
  detalhe,
  onPress,
}: {
  cor: string;
  icone: ReactNode;
  titulo: string;
  valor?: string;
  detalhe?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="flex-1 rounded-[24px] p-4 active:opacity-90"
      style={{ backgroundColor: cor, minHeight: 136 }}
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: "rgba(255,255,255,0.6)" }}>
        {icone}
      </View>
      <View className="flex-1" />
      <Txt w="medium" className="mt-3 text-sm" style={{ color: "#111" }} numberOfLines={2}>
        {titulo}
      </Txt>
      {valor ? (
        <Txt w="bold" className="text-lg" style={{ color: "#111" }} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Txt>
      ) : null}
      {detalhe ? (
        <Txt className="text-xs" style={{ color: "#111", opacity: 0.6 }} numberOfLines={2}>
          {detalhe}
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** Cartão principal no tema pastel: amarelo, valor grande com centavos apagados e ações redondas. */
function HeroPastel() {
  const { theme } = useTheme();
  const s = useStore();
  const router = useRouter();
  const p = theme.pastel!;
  const tinta = "#111";
  const [lavanda, pessego, menta, azul] = p.blocos;
  const pendentes = s.bills.filter((b) => !b.paid).length;
  return (
    <View>
      <View className="rounded-[32px] p-5" style={{ backgroundColor: p.destaque }}>
        <View className="rounded-full p-1" style={{ backgroundColor: "rgba(0,0,0,0.06)" }}>
          <MonthSwitcher onDark={false} fundoBotao="bg-white/70" />
        </View>
        <View className="items-center pb-5 pt-6">
          <Txt className="text-sm" style={{ color: tinta, opacity: 0.65 }}>
            Gasto total de vocês
          </Txt>
          <Valor n={s.total} className="mt-1 text-[52px] leading-[60px]" cor={tinta} apagado="rgba(17,17,17,0.38)" />
          <Txt className="mt-1 text-xs" style={{ color: tinta, opacity: 0.65 }}>
            Cartões {brl(s.totalCartoes)} · Contas fixas {brl(s.totalContas)}
          </Txt>
        </View>
        <View className="flex-row justify-center gap-8">
          <Acao rotulo="Importar" icone={<ScanLine size={22} color={p.destaque} />} onPress={() => router.navigate("/importar")} />
          <Acao rotulo="Gastos" icone={<Receipt size={22} color={p.destaque} />} onPress={() => router.navigate("/gastos")} />
          <Acao rotulo="Reserva" icone={<IconeGato size={23} color={p.destaque} />} onPress={() => router.navigate("/reserva")} />
        </View>
      </View>

      <View className="mt-3 flex-row gap-3">
        {(["eu", "esposa"] as const).map((who, i) => (
          <Bloco
            key={who}
            cor={i === 0 ? lavanda : pessego}
            icone={<Avatar who={who} size={28} />}
            titulo={`Gasto de ${s.nomes[who]}`}
            valor={brl(s.porPessoa[who])}
          />
        ))}
      </View>
      <View className="mt-3 flex-row gap-3">
        <Bloco
          cor={menta}
          icone={<Handshake size={20} color={tinta} />}
          titulo="Acerto do mês"
          detalhe={
            s.acerto
              ? `${s.nomes[s.acerto.de]} repassa ${brl(s.acerto.valor)} para ${s.nomes[s.acerto.para]}`
              : "Tudo certo, ninguém deve nada"
          }
        />
        <Bloco
          cor={azul}
          icone={<Receipt size={20} color={tinta} />}
          titulo={pendentes ? `Contas a pagar (${pendentes})` : "Contas fixas"}
          valor={brl(pendentes ? s.contasPendentes : s.totalContas)}
          onPress={() => router.navigate("/gastos")}
        />
      </View>
    </View>
  );
}
