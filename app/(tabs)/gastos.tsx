import { useState } from "react";
import { View } from "react-native";
import { MonthSwitcher } from "../../components/MonthSwitcher";
import { PessoaFilter } from "../../components/PessoaFilter";
import { Screen } from "../../components/Screen";
import { BillRow, TxRow } from "../../components/rows";
import { Bar, Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { brl } from "../../lib/format";
import { Pessoa, useStore } from "../../lib/store";

type Aba = "cartoes" | "contas";

export default function Gastos() {
  const s = useStore();
  const [aba, setAba] = useState<Aba>("cartoes");
  const [pessoa, setPessoa] = useState<Pessoa>("casal");
  const [cartao, setCartao] = useState<string>("todos");

  const daPessoa = <T extends { payer: string }>(l: T[]) =>
    pessoa === "casal" ? l : l.filter((x) => x.payer === pessoa);

  const lista = daPessoa(cartao === "todos" ? s.items : s.items.filter((t) => t.card === cartao));
  const contas = daPessoa(s.bills);
  const cartoes = s.porCartao.filter((c) => pessoa === "casal" || c.card.owner === pessoa);
  const totalCartoes = cartoes.reduce((x, c) => x + c.total, 0);
  const pagas = contas.filter((b) => b.paid).length;
  const totalContas = contas.reduce((x, b) => x + b.amount, 0);

  return (
    <Screen title="Gastos">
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
          <SectionHeader title="Por cartão" />
          {cartoes.map(({ card, total, count }) => (
            <Card key={card.id} className="mb-2">
              <View className="flex-row items-center justify-between">
                <Txt w="semibold">
                  {card.nome} · final {card.final}
                </Txt>
                <Txt w="bold">{brl(total)}</Txt>
              </View>
              <View className="mt-3">
                <Bar value={totalCartoes ? total / totalCartoes : 0} />
              </View>
              <Txt tone="muted" className="mt-2 text-xs">
                {count} lançamentos · de {s.nomes[card.owner]}
              </Txt>
            </Card>
          ))}

          <SectionHeader title={`Lançamentos · ${brl(lista.reduce((x, t) => x + t.amount, 0))}`} />
          <View className="mb-3 flex-row flex-wrap gap-2">
            <Chip label="Todos" active={cartao === "todos"} onPress={() => setCartao("todos")} />
            {s.cards.map((c) => (
              <Chip key={c.id} label={c.nome} active={cartao === c.id} onPress={() => setCartao(c.id)} />
            ))}
          </View>
          {lista.map((t) => (
            <TxRow key={t.id} t={t} />
          ))}
          {lista.length === 0 ? (
            <Txt tone="muted" className="py-6 text-center">
              Nada por aqui neste mês.
            </Txt>
          ) : null}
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
            Toque numa conta para marcar como paga. Cadastre novas em Ajustes.
          </Txt>
          {contas.map((b) => (
            <BillRow key={b.id} b={b} />
          ))}
        </>
      )}
    </Screen>
  );
}
