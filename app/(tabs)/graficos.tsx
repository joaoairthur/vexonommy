import { ArrowDown, ArrowUp } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { Bars3D, Pie3D } from "../../components/Charts3D";
import { CategoryIcon } from "../../components/CategoryIcon";
import { MonthSwitcher } from "../../components/MonthSwitcher";
import { PessoaFilter } from "../../components/PessoaFilter";
import { Screen } from "../../components/Screen";
import { Card, SectionHeader, Txt, Valor } from "../../components/ui";
import { brl, brlCurto, monthLabel, monthShort, shiftMonth } from "../../lib/format";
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
  const [mesSel, setMesSel] = useState(5);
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

  const doMesSel = s.despesas(meses[mesSel]).filter((d) => pessoa === "casal" || d.payer === pessoa);
  const porPessoaMesSel: Record<Who, number> = { eu: 0, esposa: 0 };
  for (const d of doMesSel) porPessoaMesSel[d.payer] += d.amount;
  const totalMesSel = porPessoaMesSel.eu + porPessoaMesSel.esposa;

  return (
    <Screen title="Gráficos" sobre="Como vocês gastam" tela="graficos">
      <View className="rounded-3xl bg-surface p-3">
        <MonthSwitcher onDark={false} />
      </View>
      {theme.pastel ? <ResumoPastel meses={meses} pessoa={pessoa} /> : null}
      <View className="mt-3">
        <PessoaFilter value={pessoa} onChange={(p) => (setPessoa(p), setSel(null))} />
      </View>

      <SectionHeader title="Para onde foi o dinheiro" />
      <Card className="items-center px-0 pb-2">
        <Pie3D
          width={Math.min(largura - 8, 460)}
          data={cats.map((c) => ({ key: c.category, value: c.value, color: CATEGORY_COLOR[c.category] }))}
          selected={sel}
          onSelect={(k) => setSel(sel === k ? null : (k as Category))}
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
        ) : (
          <Txt tone="muted" className="pb-2 text-xs">
            Arraste para girar · toque numa fatia para destacar
          </Txt>
        )}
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
        <Bars3D groups={evolucao} minWidth={largura} format={brlCurto} selected={mesSel} onSelect={setMesSel} />
        <View className="mx-4 mt-1 rounded-2xl bg-surface-2 p-3">
          <View className="flex-row justify-between">
            <Txt w="semibold">{monthLabel(meses[mesSel])}</Txt>
            <Txt w="semibold">{brl(totalMesSel)}</Txt>
          </View>
          {pessoa === "casal" && totalMesSel > 0 ? (
            <>
              <View className="mt-2.5 h-2.5 flex-row overflow-hidden rounded-full bg-surface">
                {(["eu", "esposa"] as Who[]).map((w) => (
                  <View key={w} style={{ width: `${(porPessoaMesSel[w] / totalMesSel) * 100}%`, backgroundColor: COR_PESSOA[w] }} />
                ))}
              </View>
              <View className="mt-2 flex-row justify-between">
                {(["eu", "esposa"] as Who[]).map((w) => (
                  <Txt key={w} tone="muted" className="text-xs">
                    {s.nomes[w]} · {brl(porPessoaMesSel[w])}
                  </Txt>
                ))}
              </View>
            </>
          ) : (
            <Txt tone="muted" className="mt-1 text-xs">
              Toque numa barra para ver o mês
            </Txt>
          )}
        </View>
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

/** Tema pastel: cartão preto com o total do mês, a variação e as barras dos últimos 6 meses. */
function ResumoPastel({ meses, pessoa }: { meses: string[]; pessoa: Pessoa }) {
  const s = useStore();
  const totais = meses.map((m) =>
    s
      .despesas(m)
      .filter((d) => pessoa === "casal" || d.payer === pessoa)
      .reduce((x, d) => x + d.amount, 0),
  );
  const atual = totais[5];
  const antes = totais[4];
  const variacao = antes > 0 ? ((atual - antes) / antes) * 100 : null;
  const maior = Math.max(...totais, 1);
  const caiu = variacao !== null && variacao <= 0;
  const Seta = caiu ? ArrowDown : ArrowUp;
  const { theme } = useTheme();
  // fundo amarelo do tema (como o cartão do Início); contrastes: texto ≥ 4,6:1, barras ≥ 3:1
  const tinta = "#111111";
  const suave = "rgba(17,17,17,0.62)";
  const corVar = caiu ? "#0F5A2A" : "#9F1239";
  return (
    <View className="mt-3 rounded-[28px] p-5" style={{ backgroundColor: theme.pastel?.destaque }}>
      <Txt className="text-sm" style={{ color: suave }}>
        Gasto em {monthLabel(meses[5]).toLowerCase()}
      </Txt>
      <Valor n={atual} className="mt-1 text-[40px] leading-[48px]" cor={tinta} apagado={suave} />
      {variacao !== null ? (
        <View className="mt-1 flex-row items-center">
          <Seta size={14} color={corVar} />
          <Txt w="semibold" className="ml-1 text-sm" style={{ color: corVar }}>
            {Math.abs(variacao).toFixed(0)}%
          </Txt>
          <Txt className="ml-1 text-sm" style={{ color: suave }}>
            vs mês anterior
          </Txt>
        </View>
      ) : null}
      <View className="mt-5 flex-row items-end justify-between" style={{ height: 110 }}>
        {totais.map((v, i) => (
          <View key={meses[i]} className="flex-1 items-center">
            <View
              style={{
                width: 18,
                height: Math.max(10, (v / maior) * 88),
                borderRadius: 9,
                backgroundColor: i === 5 ? tinta : "#7B78DB", // lavanda: 3,1:1 sobre o amarelo
              }}
            />
            <Txt className="mt-1.5 text-[11px]" style={{ color: i === 5 ? tinta : suave }}>
              {monthShort(meses[i])}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
