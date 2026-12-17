import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Handshake, Receipt, ScanLine, Settings } from "lucide-react-native";
import type { ReactNode } from "react";
import { IconeGato } from "../../components/IconeGato";
import { Ilustracao3DEsfera, Ilustracao3DInicio } from "../../components/Ilustracao3D";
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
import { brl, currentMonth, monthLabel, monthShort, shiftMonth } from "../../lib/format";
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
            <View className="mb-5 flex-row items-center">
              <Avatar who={s.me} size={48} />
              <View className="flex-1 items-center px-2">
                <Txt w="semibold" className="text-base" numberOfLines={1}>
                  Olá, {(user?.nome ?? "").split(" ")[0]}
                </Txt>
                <Txt tone="muted" className="text-sm" numberOfLines={1}>
                  {s.parceiroAtivo ? `Você e ${outro}` : "Esperando a segunda pessoa"}
                </Txt>
              </View>
              {desktop ? (
                <View className="h-12 w-12" />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/ajustes")}
                  accessibilityLabel="Ajustes"
                  className="h-12 w-12 items-center justify-center rounded-full border border-ink/15 bg-surface"
                >
                  <Settings size={20} color={theme.ink} />
                </Pressable>
              )}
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
          {/* Neon e Violeta: o gatinho fica sentado na borda do cartão */}
          <View style={{ paddingTop: 86 }}>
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
          <View pointerEvents="box-none" style={{ position: "absolute", right: 18, top: 0 }}>
            <Ilustracao3DInicio size={104} />
          </View>
          </View>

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

/** Seletor de meses em pílulas, com o mês escolhido em preto e um ponto nos meses com lançamentos. */
function MesesPilulas() {
  const s = useStore();
  const atual = currentMonth();
  // janela de 7 meses em volta do escolhido, sem passar do mês atual
  const limite = s.month > atual ? s.month : atual;
  const tresDepois = shiftMonth(s.month, 3);
  const fim = tresDepois < limite ? tresDepois : limite;
  const meses = Array.from({ length: 7 }, (_, i) => shiftMonth(fim, i - 6));
  return (
    <View className="mt-4 flex-row gap-1.5" accessibilityRole="tablist" accessibilityLabel="Escolher o mês">
      {meses.map((m) => {
        const ativo = m === s.month;
        const temDados = s.despesas(m).length > 0;
        return (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativo }}
            accessibilityLabel={monthLabel(m)}
            onPress={() => s.setMonth(m)}
            className={`flex-1 items-center rounded-full py-2.5 ${ativo ? "bg-ink" : "border border-ink/20 bg-surface/60"}`}
          >
            {/* escolhido: fundo na cor do texto (preto no claro, branco no escuro) e texto na cor do fundo */}
            <View className={`mb-1 h-1.5 w-1.5 rounded-full ${temDados ? (ativo ? "bg-bg" : "bg-ink") : "bg-transparent"}`} />
            <Txt w={ativo ? "semibold" : "regular"} tone={ativo ? "bg" : "muted"} className="text-xs">
              {monthShort(m)}
            </Txt>
            <Txt w="semibold" tone={ativo ? "bg" : "ink"} className="text-sm">
              {m.slice(2, 4)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Etiqueta pequena no topo dos blocos. */
function Etiqueta({ texto }: { texto: string }) {
  return (
    <View className="self-start rounded-full px-3 py-1" style={{ backgroundColor: "rgba(255,255,255,0.55)" }}>
      <Txt w="medium" className="text-xs" style={{ color: TINTA }}>
        {texto}
      </Txt>
    </View>
  );
}

const TINTA = "#111111";
/** texto secundário sobre os blocos coloridos: ≥ 4,8:1 em todos eles */
const TINTA_SUAVE = "rgba(17,17,17,0.72)";

/** Início no tema pastel: cartão lavanda com ilustração 3D, meses em pílulas e grade colorida. */
function HeroPastel() {
  const { theme } = useTheme();
  const s = useStore();
  const router = useRouter();
  const p = theme.pastel!;
  const [lavanda, laranja, azul, rosa] = p.blocos;
  const pendentes = s.bills.filter((b) => !b.paid).length;
  const atalho = (rotulo: string, icone: ReactNode, rota: "/importar" | "/gastos" | "/reserva") => (
    <Pressable
      key={rota}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={() => router.navigate(rota)}
      className="items-center active:opacity-80"
    >
      <View className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.6)", borderWidth: 3, borderColor: "rgba(255,255,255,0.35)" }}>
        {icone}
      </View>
      <Txt w="medium" className="mt-1 text-[10px]" style={{ color: TINTA }}>
        {rotulo}
      </Txt>
    </Pressable>
  );
  return (
    <View>
      <View className="overflow-visible rounded-[32px] p-5" style={{ backgroundColor: lavanda, minHeight: 200 }}>
        <View style={{ maxWidth: "62%" }}>
          <Txt w="bold" className="text-[30px] leading-[32px]" style={{ color: TINTA, letterSpacing: -1 }}>
            Resumo do mês
          </Txt>
          <Txt className="mt-1 text-xs" style={{ color: TINTA_SUAVE }} numberOfLines={2}>
            {monthLabel(s.month)}
          </Txt>
          <Valor n={s.total} className="mt-3 text-[34px] leading-[40px]" cor={TINTA} apagado={TINTA_SUAVE} />
        </View>
        <View className="mt-3 flex-row items-center">
          {(["eu", "esposa"] as const).map((w, i) => (
            <View key={w} style={{ marginLeft: i ? -10 : 0, borderWidth: 2, borderColor: lavanda, borderRadius: 999 }}>
              <Avatar who={w} size={34} />
            </View>
          ))}
          <View className="-ml-2.5 h-[38px] items-center justify-center rounded-full px-3" style={{ backgroundColor: "#5F5BD0", borderWidth: 2, borderColor: lavanda }}>
            <Txt w="semibold" tone="onPrimary" className="text-xs">
              {s.items.length} lanç.
            </Txt>
          </View>
        </View>
        <View pointerEvents="box-none" style={{ position: "absolute", right: -18, top: -34 }}>
          <Ilustracao3DInicio size={172} />
        </View>
      </View>

      <MesesPilulas />

      <SectionHeader title="Seu mês" />
      <View className="flex-row gap-3">
        <View className="flex-1 rounded-[28px] p-4" style={{ backgroundColor: laranja }}>
          <Etiqueta texto="Divisão" />
          <Txt w="semibold" className="mt-3 text-xl" style={{ color: TINTA, letterSpacing: -0.4 }}>
            Quem gastou
          </Txt>
          {(["eu", "esposa"] as const).map((w) => (
            <View key={w} className="mt-2">
              <Txt className="text-xs" style={{ color: TINTA_SUAVE }} numberOfLines={1}>
                {s.nomes[w]}
              </Txt>
              <Txt w="bold" className="text-base" style={{ color: TINTA }} numberOfLines={1} adjustsFontSizeToFit>
                {brl(s.porPessoa[w])}
              </Txt>
            </View>
          ))}
          <View className="flex-1" />
          <View className="mt-4 flex-row items-center">
            {s.acerto ? <Avatar who={s.acerto.de} size={32} /> : <Handshake size={24} color={TINTA} />}
            <View className="ml-2 flex-1">
              <Txt className="text-[11px]" style={{ color: TINTA_SUAVE }}>
                Acerto do mês
              </Txt>
              <Txt w="semibold" className="text-xs" style={{ color: TINTA }} numberOfLines={2}>
                {s.acerto ? `${s.nomes[s.acerto.de]} repassa ${brl(s.acerto.valor)}` : "Ninguém deve nada"}
              </Txt>
            </View>
          </View>
        </View>

        <View className="flex-1 gap-3">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate("/gastos")}
            className="overflow-hidden rounded-[28px] p-4 active:opacity-90"
            style={{ backgroundColor: azul, minHeight: 178 }}
          >
            <Etiqueta texto={pendentes ? `${pendentes} pendente${pendentes > 1 ? "s" : ""}` : "Em dia"} />
            <Txt w="semibold" className="mt-3 text-xl" style={{ color: TINTA, letterSpacing: -0.4 }}>
              Contas
            </Txt>
            <Txt className="text-xs" style={{ color: TINTA_SUAVE }}>
              {pendentes ? "a pagar" : "fixas do mês"}
            </Txt>
            <Txt w="bold" className="mt-1 text-base" style={{ color: TINTA, maxWidth: "70%" }} numberOfLines={1} adjustsFontSizeToFit>
              {brl(pendentes ? s.contasPendentes : s.totalContas)}
            </Txt>
            <View pointerEvents="box-none" style={{ position: "absolute", right: -8, bottom: -8 }}>
              <Ilustracao3DEsfera size={68} />
            </View>
          </Pressable>
          <View className="flex-row justify-around rounded-[28px] px-1 py-4" style={{ backgroundColor: rosa }}>
            {atalho("Importar", <ScanLine size={20} color={TINTA} />, "/importar")}
            {atalho("Gastos", <Receipt size={20} color={TINTA} />, "/gastos")}
            {atalho("Reserva", <IconeGato size={21} color={TINTA} />, "/reserva")}
          </View>
        </View>
      </View>
    </View>
  );
}
