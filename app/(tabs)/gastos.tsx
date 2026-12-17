import { Field } from "../../components/form";
import { useTheme } from "../../lib/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { CartaoTile, SeloCartao, SemCartaoTile } from "../../components/Cartao";
import { CategoryIcon } from "../../components/CategoryIcon";
import { Divisao } from "../../components/Divisao";
import { MonthSwitcher } from "../../components/MonthSwitcher";
import { PessoaFilter } from "../../components/PessoaFilter";
import { Screen } from "../../components/Screen";
import { useDesktop } from "../../lib/layout";
import { BillRow, TxRow } from "../../components/rows";
import { Bar, Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { brl, monthLabel, parseValor } from "../../lib/format";
import { Pessoa, useStore } from "../../lib/store";
import { CATEGORIES, CATEGORY_COLOR, type Category, type Transaction } from "../../lib/types";

type Aba = "cartoes" | "contas";
const SEM = "__sem__";

const paraTextoValor = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isoParaBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
function brParaIso(t: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[1]) < 1 || Number(m[1]) > 31) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}
function mascaraData(t: string) {
  const d = t.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** Ações de um lançamento aberto: editar nome, valor e data, divisão, cartão, finalidade ou excluir. */
function AcoesLancamento({ t, onFim, onMovida }: { t: Transaction; onFim: () => void; onMovida: (msg: string) => void }) {
  const s = useStore();
  const { theme } = useTheme();
  const [confirmar, setConfirmar] = useState(false);
  const [nome, setNome] = useState(t.title);
  const [valor, setValor] = useState(paraTextoValor(t.amount));
  const [data, setData] = useState(isoParaBR(t.date));
  const [erro, setErro] = useState<string | null>(null);

  function salvarNome() {
    const n = nome.trim().slice(0, 200);
    if (!n) return (setNome(t.title), setErro("A descrição não pode ficar vazia."));
    setErro(null);
    if (n !== t.title) s.updateTransactions([t.id], { title: n });
  }
  function salvarValor() {
    const v = parseValor(valor);
    if (!(v > 0)) return setErro("Digite um valor maior que zero.");
    setErro(null);
    const r = Math.round(v * 100) / 100;
    setValor(paraTextoValor(r));
    if (r !== t.amount) s.updateTransactions([t.id], { amount: r });
  }
  function salvarData() {
    const iso = brParaIso(data);
    if (!iso) return setErro("Data inválida. Use DD/MM/AAAA.");
    setErro(null);
    if (iso !== t.date) {
      s.updateTransactions([t.id], { date: iso });
      // mudou de mês: avisa, porque a compra sai da lista deste mês
      if (iso.slice(0, 7) !== s.month)
        onMovida(`"${nome.trim() || t.title}" foi para ${monthLabel(iso.slice(0, 7)).toLowerCase()}. Ela aparece nesse mês.`);
    }
  }

  return (
    <View>
      <Field
        sobreCinza
        label="Descrição (dê um nome que você reconheça)"
        value={nome}
        onChangeText={(x) => (setNome(x), setErro(null))}
        onBlur={salvarNome}
        onSubmitEditing={salvarNome}
        returnKeyType="done"
        maxLength={200}
      />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field
            sobreCinza
            label="Valor (R$)"
            value={valor}
            onChangeText={(x) => (setValor(x), setErro(null))}
            onBlur={salvarValor}
            onSubmitEditing={salvarValor}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={14}
          />
        </View>
        <View className="w-36">
          <Field
            sobreCinza
            label="Data"
            value={data}
            onChangeText={(x) => (setData(mascaraData(x)), setErro(null))}
            onBlur={salvarData}
            onSubmitEditing={salvarData}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={10}
            placeholder="DD/MM/AAAA"
          />
        </View>
      </View>
      {erro ? (
        <Txt tone="expense" className="-mt-2 mb-3 text-xs" accessibilityLiveRegion="polite">
          {erro}
        </Txt>
      ) : null}
      <Txt tone="muted" className="mb-1.5 text-[11px]">
        Divisão desta compra
      </Txt>
      <Divisao valor={t.split ?? 50} total={t.amount} onChange={(v) => s.updateTransactions([t.id], { split: v })} />
      <Txt tone="muted" className="mb-1.5 mt-3 text-[11px]">
        Cartão
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {s.cards.map((c) => (
            <Pressable
        accessibilityRole="button"
              key={c.id}
              accessibilityState={{ selected: t.card === c.id }}
              accessibilityLabel={t.card === c.id ? `${c.nome}, selecionado` : `Mover para ${c.nome}`}
              onPress={() => (s.updateTransactions([t.id], { card: c.id, payer: c.owner }), onFim())}
              className={`flex-row items-center rounded-full py-1.5 pl-1.5 pr-3 ${t.card === c.id ? "bg-primary" : "bg-surface"}`}
            >
              <SeloCartao card={c} size={22} />
              <Txt w="semibold" tone={t.card === c.id ? "onPrimary" : "ink"} className="ml-1.5 text-xs">
                {c.nome}
              </Txt>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <Txt tone="muted" className="mb-1.5 mt-3 text-[11px]">
        Finalidade
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={c}
              active={t.category === c}
              onPress={() => (s.updateTransactions([t.id], { category: c }), onFim())}
            />
          ))}
        </View>
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        onPress={() => (confirmar ? (s.deleteTransactions([t.id]), onFim()) : setConfirmar(true))}
        className={`mt-3 flex-row items-center justify-center rounded-full py-2.5 ${confirmar ? "bg-expense" : "bg-surface"}`}
      >
        <Trash2 size={16} color={confirmar ? "#fff" : theme.ink} />
        <Txt w="semibold" tone={confirmar ? "onPrimary" : "ink"} className="ml-2 text-sm">
          {confirmar ? "Toque de novo para excluir" : "Excluir lançamento"}
        </Txt>
      </Pressable>
    </View>
  );
}

export default function Gastos() {
  const desktop = useDesktop();
  const s = useStore();
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("cartoes");
  const [pessoa, setPessoa] = useState<Pessoa>("casal");
  const [cartao, setCartao] = useState<string>("todos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [movida, setMovida] = useState<string | null>(null);

  const daPessoa = <T extends { payer: string }>(l: T[]) =>
    pessoa === "casal" ? l : l.filter((x) => x.payer === pessoa);

  const doCartao = cartao === "todos" ? s.items : cartao === SEM ? s.semCartao : s.items.filter((t) => t.card === cartao);
  const lista = daPessoa(doCartao);
  const contas = daPessoa(s.bills);
  const cartoes = s.porCartao.filter((c) => pessoa === "casal" || c.card.owner === pessoa);
  const sem = daPessoa(s.semCartao);
  const pagas = contas.filter((b) => b.paid).length;
  const totalContas = contas.reduce((x, b) => x + b.amount, 0);
  const totalLista = lista.reduce((x, t) => x + t.amount, 0);

  const selecionado = s.cards.find((c) => c.id === cartao);

  // finalidades do cartão (ou de todos) no mês
  const porCat = new Map<Category, number>();
  for (const t of lista) porCat.set(t.category, (porCat.get(t.category) ?? 0) + t.amount);
  const cats = [...porCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const escolher = (id: string) => (setCartao(cartao === id ? "todos" : id), setAberto(null));

  // vindo do Início: abre já no cartão tocado
  const params = useLocalSearchParams<{ cartao?: string }>();
  useEffect(() => {
    if (!params.cartao) return;
    setAba("cartoes");
    setCartao(params.cartao);
    setAberto(null);
    router.setParams({ cartao: undefined });
  }, [params.cartao]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen title="Gastos" sobre="Para onde foi o dinheiro" tela="gastos">
      {movida ? (
        <Pressable
          onPress={() => setMovida(null)}
          accessibilityRole="button"
          accessibilityLabel={`${movida} Toque para fechar o aviso.`}
          accessibilityLiveRegion="polite"
          className="mb-3 rounded-2xl bg-primary/15 p-3"
        >
          <Txt className="text-sm">{movida}</Txt>
          <Txt tone="muted" className="mt-0.5 text-[11px]">
            Toque para fechar
          </Txt>
        </Pressable>
      ) : null}
      <View className="rounded-3xl bg-surface p-3">
        <MonthSwitcher onDark={false} />
      </View>
      <View className="mt-3">
        <PessoaFilter value={pessoa} onChange={setPessoa} />
      </View>

      <View className="mt-4 flex-row gap-2">
        <Chip label="Cartões" active={aba === "cartoes"} onPress={() => setAba("cartoes")} />
        <Chip label="Contas fixas" active={aba === "contas"} onPress={() => setAba("contas")} />
      </View>

      {aba === "cartoes" ? (
        <>
          <SectionHeader title="Seus cartões" action="+ Cartão" onAction={() => router.push("/ajustes")} />
          {/* respiro em volta: o cartão inclina e cresce um pouco ao passar o mouse, sem ser cortado */}
          <ScrollView
            horizontal={!desktop}
            showsHorizontalScrollIndicator={false}
            style={desktop ? { marginHorizontal: -8 } : { marginHorizontal: -20 }}
            contentContainerStyle={{ paddingVertical: 10 }}
          >
            <View className={desktop ? "flex-row flex-wrap gap-4 px-2" : "flex-row gap-3 px-5"}>
              {cartoes.map(({ card, total, count }) => (
                <CartaoTile
                  key={card.id}
                  card={card}
                  total={total}
                  count={count}
                  ativo={cartao === card.id}
                  onPress={() => escolher(card.id)}
                />
              ))}
              {sem.length ? (
                <SemCartaoTile
                  total={sem.reduce((x, t) => x + t.amount, 0)}
                  count={sem.length}
                  ativo={cartao === SEM}
                  onPress={() => escolher(SEM)}
                />
              ) : null}
              {cartoes.length === 0 && !sem.length ? (
                <Pressable
        accessibilityRole="button"
                  onPress={() => router.push("/ajustes")}
                  className="h-[124px] w-[200px] items-center justify-center rounded-[22px] border-2 border-dashed border-line"
                >
                  <Txt tone="primary" w="semibold">
                    + Cadastrar cartão
                  </Txt>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>

          {cartao === SEM && sem.length && s.cards.length ? (
            <Card className="mt-3">
              <Txt w="semibold">De qual cartão são estes {sem.length} lançamentos?</Txt>
              <Txt tone="muted" className="mb-3 mt-1 text-xs">
                Eles foram importados antes de existir um cartão. Escolha para mover todos de uma vez.
              </Txt>
              <View className="flex-row flex-wrap gap-2">
                {s.cards.map((c) => (
                  <Pressable
        accessibilityRole="button"
                    key={c.id}
                    onPress={() => {
                      s.updateTransactions(
                        sem.map((t) => t.id),
                        { card: c.id, payer: c.owner },
                      );
                      setCartao(c.id);
                    }}
                    className="flex-row items-center rounded-full bg-surface-2 py-1.5 pl-1.5 pr-3"
                  >
                    <SeloCartao card={c} size={24} />
                    <Txt w="semibold" className="ml-2 text-sm">
                      {c.nome}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            </Card>
          ) : null}

          {lista.length ? (
            <Card className="mt-3">
              <View className="mb-3 flex-row items-center">
                {selecionado ? <SeloCartao card={selecionado} size={28} /> : null}
                <Txt w="semibold" className={selecionado ? "ml-2" : ""}>
                  {selecionado ? `Para onde foi no ${selecionado.nome}` : cartao === SEM ? "Sem cartão" : "Todos os cartões"}
                </Txt>
              </View>
              {cats.map(([cat, v]) => (
                <View key={cat} className="mb-2.5 flex-row items-center">
                  <CategoryIcon category={cat} size={30} />
                  <View className="ml-2.5 flex-1">
                    <View className="flex-row justify-between">
                      <Txt className="text-sm">{cat}</Txt>
                      <Txt w="semibold" className="text-sm">
                        {brl(v)}
                      </Txt>
                    </View>
                    <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <View
                        className="h-1.5 rounded-full"
                        style={{ width: `${totalLista ? (v / totalLista) * 100 : 0}%`, backgroundColor: CATEGORY_COLOR[cat] }}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          <SectionHeader title={`Lançamentos · ${brl(totalLista)}`} />
          {lista.map((t) => (
            <TxRow
              key={t.id}
              t={t}
              aberto={aberto === t.id}
              onPress={() => setAberto(aberto === t.id ? null : t.id)}
            >
              <AcoesLancamento t={t} onFim={() => setAberto(null)} onMovida={(m) => (setAberto(null), setMovida(m))} />
            </TxRow>
          ))}
          {lista.length === 0 ? (
            <Txt tone="muted" className="py-6 text-center">
              Nada por aqui neste mês.
            </Txt>
          ) : (
            <Txt tone="muted" className="mt-1 text-center text-[11px]">
              Toque numa compra para mudar o nome, o valor, a data, a divisão, o cartão ou a finalidade, ou para excluir.
            </Txt>
          )}
        </>
      ) : (
        <>
          <SectionHeader title="Contas fixas do mês" />
          <Card className="mb-3">
            <Txt tone="muted" className="text-xs">
              {pagas} de {contas.length} pagas
            </Txt>
            <Txt w="bold" className="mt-1 text-2xl">
              {brl(totalContas)}
            </Txt>
            <View className="mt-3">
              <Bar value={contas.length ? pagas / contas.length : 0} className="bg-income" />
            </View>
          </Card>
          <Txt tone="muted" className="mb-2 text-xs">
            Toque na conta para marcar como paga, ou no lápis para mudar valor, dia e quanto é de cada um. Novas contas entram pela aba Adicionar.
          </Txt>
          {contas.map((b) => (
            <BillRow key={b.id} b={b} editavel />
          ))}
        </>
      )}
    </Screen>
  );
}
