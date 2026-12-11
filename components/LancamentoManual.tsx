import * as ImagePicker from "expo-image-picker";
import { Camera, Check } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { brl, currentMonth, parseValor } from "../lib/format";
import { lerTextoDoPrint, podeLerNoAparelho } from "../lib/lerNoAparelho";
import { useStore } from "../lib/store";
import { interpretarTextoConta } from "../lib/textoConta";
import { useTheme } from "../lib/theme";
import { CATEGORIES, type Category, type Who } from "../lib/types";
import { Divisao } from "./Divisao";
import { Button, Field } from "./form";
import { Card, Chip, Txt } from "./ui";

type Tipo = "gasto" | "fixa";

const hojeISO = () => new Date().toISOString().slice(0, 10);
const paraBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
function deBR(t: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const [d, mes] = [Number(m[1]), Number(m[2])];
  if (mes < 1 || mes > 12 || d < 1 || d > 31) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}
function mascaraData(t: string) {
  const d = t.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
const paraTextoValor = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Lançar à mão: um gasto (compra, conta do mês, qualquer coisa) ou uma conta fixa,
 * com finalidade, quem pagou e quanto é de cada um. Dá para preencher pelo print da conta.
 */
export function LancamentoManual() {
  const s = useStore();
  const { theme } = useTheme();
  const [tipo, setTipo] = useState<Tipo>("gasto");
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(paraBR(hojeISO()));
  const [dia, setDia] = useState("");
  const [cat, setCat] = useState<Category>("Contas");
  const [quem, setQuem] = useState<Who>(s.me);
  const [cartao, setCartao] = useState<string>(""); // "" = sem cartão
  const [divisao, setDivisao] = useState(50);
  const [lendo, setLendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvo, setSalvo] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const v = parseValor(valor);
  const dataISO = deBR(data);
  const d = Number(dia);
  const ok = nome.trim().length > 0 && v > 0 && (tipo === "gasto" ? !!dataISO : d >= 1 && d <= 31);

  async function preencherPeloPrint() {
    setAviso(null);
    setSalvo(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.9 });
    if (r.canceled || !r.assets.length) return;
    if (!podeLerNoAparelho) return setAviso("A leitura de prints funciona no app pelo navegador ou instalado na tela inicial.");
    setLendo(true);
    try {
      const a = r.assets[0];
      const texto = await lerTextoDoPrint(a.uri, (a as { file?: Blob }).file);
      const c = interpretarTextoConta(texto);
      if (!c.valor && !c.vencimento) {
        setAviso("Não consegui achar valor nem vencimento nesse print. Preencha à mão abaixo.");
        return;
      }
      if (c.nome && !nome.trim()) setNome(c.nome);
      if (c.categoria) setCat(c.categoria);
      if (c.valor) setValor(paraTextoValor(c.valor));
      if (c.vencimento) {
        setData(paraBR(c.vencimento));
        setDia(String(Number(c.vencimento.slice(8, 10))));
      }
      setAviso(
        `Preenchido pelo print${c.valor ? `: ${brl(c.valor)}` : ""}${c.vencimento ? `, vence ${paraBR(c.vencimento)}` : ""}. Confira antes de salvar.`,
      );
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não consegui ler o print.");
    } finally {
      setLendo(false);
    }
  }

  async function salvar() {
    if (!ok) return;
    setSalvando(true);
    try {
      if (tipo === "gasto") {
        await s.addMany([
          { id: `manual-${Date.now()}`, title: nome.trim(), date: dataISO!, amount: Math.round(v * 100) / 100, category: cat, payer: quem, card: cartao, split: divisao },
        ]);
        const mesDoGasto = dataISO!.slice(0, 7);
        setSalvo(
          `${nome.trim()} (${brl(v)}) salvo${mesDoGasto !== s.month ? ` em ${paraBR(dataISO!).slice(3)}` : ""}.`,
        );
        if (mesDoGasto !== s.month && mesDoGasto <= currentMonth()) s.setMonth(mesDoGasto);
      } else {
        await s.addBill({ nome: nome.trim(), amount: Math.round(v * 100) / 100, dueDay: d, category: cat, payer: quem, split: divisao });
        setSalvo(`Conta fixa ${nome.trim()} (${brl(v)}, todo dia ${d}) salva.`);
      }
      setNome("");
      setValor("");
      setDivisao(50);
      setAviso(null);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Card>
      <View
        className="mb-3 flex-row rounded-full bg-surface-2 p-1"
        accessibilityRole="radiogroup"
        accessibilityLabel="Tipo de lançamento"
      >
        {(
          [
            ["gasto", "Gasto do mês"],
            ["fixa", "Conta fixa"],
          ] as const
        ).map(([t, rotulo]) => {
          const ativo = tipo === t;
          return (
            <Pressable
              key={t}
              onPress={() => (setTipo(t), setSalvo(null))}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativo, checked: ativo }}
              aria-checked={ativo}
              className={`flex-1 items-center rounded-full py-2.5 ${ativo ? "bg-primary" : ""}`}
            >
              <Txt w={ativo ? "bold" : "medium"} tone={ativo ? "onPrimary" : "ink"} className="text-sm">
                {rotulo}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt tone="muted" className="mb-3 text-xs">
        {tipo === "gasto"
          ? "Uma compra, a conta deste mês (luz, água) ou qualquer valor para dividir."
          : "Repete todo mês: aluguel, condomínio, financiamento."}
      </Txt>

      <Pressable
        onPress={preencherPeloPrint}
        disabled={lendo}
        accessibilityRole="button"
        className="mb-4 flex-row items-center justify-center rounded-2xl border border-dashed border-line bg-surface-2 py-3"
      >
        {lendo ? <ActivityIndicator color={theme.primary} /> : <Camera size={18} color={theme.soft} />}
        <Txt w="semibold" className="ml-2 text-sm">
          {lendo ? "Lendo o print..." : "Preencher pelo print da conta"}
        </Txt>
      </Pressable>
      {aviso ? (
        <Txt tone="muted" className="-mt-2 mb-3 text-xs" accessibilityLiveRegion="polite">
          {aviso}
        </Txt>
      ) : null}

      <Field
        label="Descrição"
        value={nome}
        onChangeText={setNome}
        placeholder={tipo === "gasto" ? "Ex.: Conta de luz, Mercado" : "Ex.: Aluguel"}
        maxLength={120}
      />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field label="Valor (R$)" value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="0,00" maxLength={14} />
        </View>
        <View className="w-36">
          {tipo === "gasto" ? (
            <Field
              label="Data"
              value={data}
              onChangeText={(t) => setData(mascaraData(t))}
              keyboardType="number-pad"
              placeholder="DD/MM/AAAA"
              maxLength={10}
            />
          ) : (
            <Field label="Vence dia" value={dia} onChangeText={setDia} keyboardType="number-pad" maxLength={2} placeholder="10" />
          )}
        </View>
      </View>
      {tipo === "gasto" && data.length === 10 && !dataISO ? (
        <Txt tone="expense" className="-mt-2 mb-3 text-xs">
          Data inválida. Use DD/MM/AAAA.
        </Txt>
      ) : null}

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Finalidade
      </Txt>
      <View className="mb-3 flex-row flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </View>

      {tipo === "gasto" ? (
        <>
          <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
            Cartão
          </Txt>
          <View className="mb-3 flex-row flex-wrap gap-2">
            <Chip label="Sem cartão" active={cartao === ""} onPress={() => setCartao("")} />
            {s.cards.map((c) => (
              <Chip
                key={c.id}
                label={c.final ? `${c.nome} ${c.final}` : c.nome}
                active={cartao === c.id}
                onPress={() => {
                  setCartao(c.id);
                  setQuem(c.owner);
                }}
              />
            ))}
          </View>
        </>
      ) : null}

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quem paga
      </Txt>
      <View className="mb-3 flex-row gap-2">
        {(["eu", "esposa"] as const).map((w) => (
          <Chip key={w} label={s.nomes[w]} active={quem === w} onPress={() => setQuem(w)} />
        ))}
      </View>

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quanto é de cada um
      </Txt>
      <View className="mb-4">
        <Divisao sobreCartao valor={divisao} total={v > 0 ? v : 0} onChange={setDivisao} />
      </View>

      <Button
        label={tipo === "gasto" ? "Salvar gasto" : "Salvar conta fixa"}
        disabled={!ok}
        loading={salvando}
        onPress={salvar}
      />
      {salvo ? (
        <View className="mt-3 flex-row items-center justify-center" accessibilityLiveRegion="polite">
          <Check size={16} color={theme.soft} />
          <Txt tone="primary" className="ml-1.5 text-sm">
            {salvo}
          </Txt>
        </View>
      ) : null}
    </Card>
  );
}
