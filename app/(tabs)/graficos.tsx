import { useMemo, useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { Bars3D, Pie3D } from "../../components/Charts3D";
import { CategoryIcon } from "../../components/CategoryIcon";
import { MonthSwitcher } from "../../components/MonthSwitcher";
import { PessoaFilter } from "../../components/PessoaFilter";
import { Screen } from "../../components/Screen";
import { Card, SectionHeader, Txt } from "../../components/ui";
import { brl, brlCurto, monthShort, shiftMonth } from "../../lib/format";
import { LARGURA_CONTEUDO, LARGURA_LATERAL, useDesktop } from "../../lib/layout";
import { Pessoa, useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import { CATEGORY_COLOR, type Category, type Despesa, type Who } from "../../lib/types";

function porCategoria(lista: Despesa[]) {
  const m = new Map<Category, number>();
  for (const d of lista) m.set(d.category, (m.get(d.category) ?? 0) + d.amount);
  return [...m.entries()].map(([category, value]) => ({ category, value })).sort((a, b) => b.value - a.value);
}

export default function Graficos() {
  const s = useStore();
  const { theme } = useTheme();
  const COR_PESSOA = theme.pessoa;
  const { width } = useWindowDimensions();
  const [pessoa, setPessoa] = useState<Pessoa>("casal");
  const [sel, setSel] = useState<Category | null>(null);
  const desktop = useDesktop();
  const largura = (desktop ? Math.min(width - LARGURA_LATERAL, LARGURA_CONTEUDO) : Math.min(width, 520)) - 40;

  const doMes = s.despesas(s.month);
  const filtradas = pessoa === "casal" ? doMes : doMes.filter((d) => d.payer === pessoa);
  const cats = porCategoria(filtradas);
  const total = cats.reduce((x, c) => x + c.value, 0);
  const selecionada = cats.find((c) => c.category === sel);

  // comparação por pessoa nas 6 maiores finalidades do mês
  const comparacao = useMemo(() => {
    return porCategoria(doMes)
      .slice(0, 6)
      .map(({ category }) => ({
        label: category,
        bars: (["eu", "esposa"] as Who[]).map((w) => ({
          value: doMes.filter((d) => d.category === category && d.payer === w).reduce((x, d) => x + d.amount, 0),
          color: COR_PESSOA[w],
        })),
      }));
  }, [doMes, COR_PESSOA]);

  // últimos 6 meses
  const meses = Array.from({ length: 6 }, (_, i) => shiftMonth(s.month, i - 5));
  const evolucao = meses.map((m) => {
    const l = s.despesas(m);
    const pessoas: Who[] = pessoa === "casal" ? ["eu", "esposa"] : [pessoa];
    return {
      label: monthShort(m),
      bars: pessoas.map((w) => ({
        value: l.filter((d) => d.payer === w).reduce((x, d) => x + d.amount, 0),
        color: COR_PESSOA[w],
      })),
    };
  });

  return (
    <Screen title="Gráficos">
      <View className="rounded-3xl bg-surface p-3">
        <MonthSwitcher onDark={false} />
      </View>
      <View className="mt-3">
        <PessoaFilter value={pessoa} onChange={(p) => (setPessoa(p), setSel(null))} />
      </View>

      <SectionHeader title="Para onde foi o dinheiro" />
      <Card className="items-center px-0 pb-2">
        <Pie3D
          width={largura - 8}
          data={cats.map((c) => ({ key: c.category, value: c.value, color: CATEGORY_COLOR[c.category] }))}
          selected={sel}
        >
          <Txt tone="muted" className="text-[10px]" numberOfLines={1}>
            {selecionada ? selecionada.category : "Total"}
          </Txt>
          <Txt w="bold" className="text-sm" numberOfLines={1} adjustsFontSizeToFit>
            {brlCurto(selecionada ? selecionada.value : total)}
          </Txt>
        </Pie3D>
        {total === 0 ? (
          <Txt tone="muted" className="pb-3">
            Sem gastos neste mês.
          </Txt>
        ) : null}
      </Card>

      <View className="mt-3">
        {cats.map((c) => {
          const pct = total ? (c.value / total) * 100 : 0;
          const ativo = sel === c.category;
          return (
            <Pressable
        accessibilityRole="button"
              key={c.category}
              onPress={() => setSel(ativo ? null : c.category)}
              className={`mb-2 flex-row items-center rounded-card p-3 ${ativo ? "bg-surface-2" : "bg-surface"}`}
            >
              <CategoryIcon category={c.category} size={40} />
              <View className="ml-3 mr-2 flex-1">
                <View className="flex-row items-center justify-between">
                  <Txt w="semibold">{c.category}</Txt>
                  <Txt w="semibold">{brl(c.value)}</Txt>
                </View>
                <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <View
                    className="h-1.5 rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: CATEGORY_COLOR[c.category] }}
                  />
                </View>
              </View>
              <Txt tone="muted" className="w-10 text-right text-xs">
                {pct.toFixed(0)}%
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {pessoa === "casal" && comparacao.length ? (
        <>
          <SectionHeader title="Quem gastou em quê" />
          <Card className="px-0">
            <Legenda nomes={s.nomes} cores={COR_PESSOA} />
            <Bars3D groups={comparacao} minWidth={largura} format={brlCurto} />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Últimos 6 meses" />
      <Card className="px-0">
        {pessoa === "casal" ? <Legenda nomes={s.nomes} cores={COR_PESSOA} /> : null}
        <Bars3D groups={evolucao} minWidth={largura} format={brlCurto} />
      </Card>
    </Screen>
  );
}

function Legenda({ nomes, cores }: { nomes: Record<Who, string>; cores: Record<Who, string> }) {
  return (
    <View className="mb-1 flex-row gap-4 px-4">
      {(["eu", "esposa"] as Who[]).map((w) => (
        <View key={w} className="flex-row items-center">
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cores[w] }} />
          <Txt tone="muted" className="ml-1.5 text-xs">
            {nomes[w]}
          </Txt>
        </View>
      ))}
    </View>
  );
}
