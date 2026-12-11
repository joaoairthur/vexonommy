import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { Camera, PencilLine, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { Button } from "../../components/form";
import { Screen } from "../../components/Screen";
import { useAuth } from "../../lib/auth";
import { lerCaixinhasComIA, type ArquivoVisual } from "../../lib/lerFaturaIA";
import { Avatar, Bar, Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { brl, shortDate } from "../../lib/format";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import type { Who } from "../../lib/types";

const VALORES = [100, 250, 500, 1000];

interface CaixinhaRevisao {
  id: string;
  banco: string | null;
  nome: string;
  saldo: number;
  who: Who;
  incluir: boolean;
}

/** "1.234,56" ou "1234.56" -> número */
function lerValor(txt: string) {
  const limpo = txt.replace(/[^\d,.-]/g, "");
  const n = limpo.includes(",") ? Number(limpo.replace(/\./g, "").replace(",", ".")) : Number(limpo);
  return Number.isFinite(n) ? n : NaN;
}

/** Atualizar a reserva pelo print das caixinhas (mesmo esquema das faturas: lê, revisa, confirma). */
function AtualizarPelasCaixinhas() {
  const { mode } = useAuth();
  const { nomes, me, ajustarReserva } = useStore();
  const { theme } = useTheme();
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [lista, setLista] = useState<CaixinhaRevisao[] | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState<string | null>(null);

  const escolher = async () => {
    setErro(null);
    setFeito(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, quality: 0.8 });
    if (r.canceled || !r.assets.length) return;
    setLendo(true);
    try {
      let achadas;
      if (mode === "demo") {
        // demonstração: valores de exemplo, nada é enviado
        await new Promise((ok) => setTimeout(ok, 700));
        achadas = [
          { banco: "Nubank", nome: "Reserva", saldo: 6480.12 },
          { banco: "PicPay", nome: "Cofrinho emergência", saldo: 3925.4 },
        ];
      } else {
        const arquivos: ArquivoVisual[] = r.assets.map((a) => ({
          uri: a.uri,
          tipo: "imagem",
          file: (a as { file?: Blob }).file,
          largura: a.width,
          altura: a.height,
        }));
        achadas = await lerCaixinhasComIA(arquivos);
      }
      if (!achadas.length) {
        setErro("Não encontrei caixinhas nesses prints. Tente um print da tela onde aparece o saldo de cada caixinha.");
        return;
      }
      setLista(achadas.map((c, i) => ({ id: `${Date.now()}-${i}`, ...c, who: me, incluir: true })));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui ler os prints agora.");
    } finally {
      setLendo(false);
    }
  };

  const mudar = (id: string, m: Partial<CaixinhaRevisao>) =>
    setLista((l) => (l ? l.map((c) => (c.id === id ? { ...c, ...m } : c)) : l));

  const totais = { eu: 0, esposa: 0 } as Record<Who, number>;
  for (const c of lista ?? []) if (c.incluir && Number.isFinite(c.saldo)) totais[c.who] += c.saldo;

  const confirmar = async () => {
    if (!lista) return;
    setSalvando(true);
    try {
      // só atualiza quem tem alguma caixinha marcada
      const pessoas = (["eu", "esposa"] as const).filter((w) => lista.some((c) => c.incluir && c.who === w));
      for (const w of pessoas) await ajustarReserva(w, Math.round(totais[w] * 100) / 100, "Atualizado pelas caixinhas");
      setLista(null);
      setFeito("Reserva atualizada com o saldo das caixinhas.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <Txt w="semibold">Atualizar pelas caixinhas</Txt>
      <Txt tone="muted" className="mt-1 text-xs">
        Mande um print das caixinhas ou cofrinhos do banco. A gente lê o saldo de cada uma, você confere e confirma. O
        total de cada pessoa passa a ser o que está nas caixinhas dela.
      </Txt>

      {!lista ? (
        <Pressable
          onPress={escolher}
          disabled={lendo}
          accessibilityRole="button"
          className="mt-3 flex-row items-center justify-center rounded-2xl bg-surface-2 py-3"
        >
          {lendo ? <ActivityIndicator color={theme.primary} /> : <Camera size={18} color={theme.ink} />}
          <Txt w="semibold" className="ml-2">
            {lendo ? "Lendo os prints…" : "Subir print das caixinhas"}
          </Txt>
        </Pressable>
      ) : (
        <View className="mt-3">
          {lista.map((c) => (
            <View key={c.id} className={`mb-2 rounded-2xl bg-surface-2 p-3 ${c.incluir ? "" : "opacity-50"}`}>
              <View className="flex-row items-center">
                <View className="flex-1">
                  <Txt w="semibold" numberOfLines={1}>
                    {c.nome}
                  </Txt>
                  {c.banco ? (
                    <Txt tone="muted" className="text-xs">
                      {c.banco}
                    </Txt>
                  ) : null}
                </View>
                <TextInput
                  defaultValue={c.saldo.toFixed(2).replace(".", ",")}
                  keyboardType="decimal-pad"
                  onChangeText={(t) => mudar(c.id, { saldo: lerValor(t) })}
                  accessibilityLabel={`Saldo de ${c.nome}`}
                  className="w-28 rounded-xl bg-surface px-3 py-2 text-right font-inter-semibold text-ink"
                />
                <Pressable
                  onPress={() => mudar(c.id, { incluir: !c.incluir })}
                  accessibilityLabel={c.incluir ? "Não usar esta caixinha" : "Usar esta caixinha"}
                  className="ml-2 p-1"
                >
                  <Trash2 size={18} color={c.incluir ? theme.muted : theme.primary} />
                </Pressable>
              </View>
              <View className="mt-2 flex-row gap-2">
                {(["eu", "esposa"] as const).map((w) => (
                  <Chip key={w} label={nomes[w]} active={c.who === w} onPress={() => mudar(c.id, { who: w })} />
                ))}
              </View>
            </View>
          ))}
          <View className="mt-1 flex-row justify-between">
            {(["eu", "esposa"] as const).map((w) =>
              lista.some((c) => c.incluir && c.who === w) ? (
                <Txt key={w} tone="muted" className="text-xs">
                  {nomes[w]} fica com {brl(totais[w])}
                </Txt>
              ) : null,
            )}
          </View>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <Button label="Cancelar" variant="ghost" onPress={() => setLista(null)} />
            </View>
            <View className="flex-1">
              <Button
                label="Confirmar"
                loading={salvando}
                disabled={!lista.some((c) => c.incluir) || lista.some((c) => c.incluir && !Number.isFinite(c.saldo))}
                onPress={confirmar}
              />
            </View>
          </View>
        </View>
      )}
      {erro ? (
        <Txt tone="expense" className="mt-2 text-xs">
          {erro}
        </Txt>
      ) : null}
      {feito ? (
        <Txt tone="income" className="mt-2 text-xs">
          {feito}
        </Txt>
      ) : null}
      <Txt tone="muted" className="mt-3 text-[11px]">
        O print vai só para a IA ler e não fica guardado no vexonommy.
      </Txt>
    </Card>
  );
}

/** Digitar o saldo atual de cada pessoa (grátis, não depende da IA). */
function SaldoManual({ who, atual, onFechar }: { who: Who; atual: number; onFechar: () => void }) {
  const { nomes, ajustarReserva } = useStore();
  const [txt, setTxt] = useState(atual.toFixed(2).replace(".", ","));
  const [salvando, setSalvando] = useState(false);
  const valor = lerValor(txt);
  return (
    <View className="mt-3">
      <Txt tone="muted" className="mb-1.5 text-[11px]">
        Saldo atual de {nomes[who]}
      </Txt>
      <TextInput
        value={txt}
        onChangeText={setTxt}
        keyboardType="decimal-pad"
        autoFocus
        accessibilityLabel={`Saldo atual de ${nomes[who]}`}
        className="rounded-xl bg-surface-2 px-3 py-2.5 font-inter-semibold text-base text-ink"
      />
      <View className="mt-2 flex-row gap-2">
        <Pressable onPress={onFechar} className="flex-1 items-center rounded-xl bg-surface-2 py-2">
          <Txt w="semibold" tone="muted" className="text-sm">
            Cancelar
          </Txt>
        </Pressable>
        <Pressable
          disabled={!Number.isFinite(valor) || valor < 0 || salvando}
          onPress={async () => {
            setSalvando(true);
            await ajustarReserva(who, Math.round(valor * 100) / 100, "Saldo atualizado à mão");
            setSalvando(false);
            onFechar();
          }}
          className={`flex-1 items-center rounded-xl bg-primary py-2 ${!Number.isFinite(valor) || valor < 0 ? "opacity-50" : ""}`}
        >
          <Txt w="semibold" tone="onPrimary" className="text-sm">
            Salvar
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

export default function Reserva() {
  const { theme } = useTheme();
  const { reserva, addAporte, nomes, me } = useStore();
  const [quem, setQuem] = useState<Who>(me);
  const [editando, setEditando] = useState<Who | null>(null);
  const falta = Math.max(0, reserva.meta - reserva.saldo);

  return (
    <Screen title="Reserva de emergência">
      <LinearGradient colors={theme.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ borderRadius: 36, padding: 20 }}>
        <Txt tone="onPrimary" className="text-sm opacity-80">
          Guardado por vocês
        </Txt>
        <Txt w="bold" tone="onPrimary" className="mt-1 text-4xl" numberOfLines={1} adjustsFontSizeToFit>
          {brl(reserva.saldo)}
        </Txt>
        <View className="mt-4">
          <Bar value={reserva.progresso} className="bg-white" />
        </View>
        <View className="mt-2 flex-row justify-between">
          <Txt tone="onPrimary" className="text-xs opacity-80">
            {Math.round(reserva.progresso * 100)}% da meta de {brl(reserva.meta)}
          </Txt>
          <Txt tone="onPrimary" className="text-xs opacity-80">
            {falta > 0 ? `faltam ${brl(falta)}` : "meta atingida"}
          </Txt>
        </View>
        <View className="mt-4 rounded-2xl bg-black/25 p-3">
          <Txt tone="onPrimary" className="text-xs opacity-80">
            Cobre os gastos do mês por
          </Txt>
          <Txt w="semibold" tone="onPrimary" className="mt-0.5 text-lg">
            {reserva.meses.toFixed(1).replace(".", ",")} meses
          </Txt>
        </View>
      </LinearGradient>

      <SectionHeader title="Quanto cada um guardou" />
      <View className="flex-row gap-3">
        {(["eu", "esposa"] as const).map((w) => (
          <Card key={w} className="flex-1">
            <View className="flex-row items-center">
              <Avatar who={w} size={26} />
              <Txt w="medium" className="ml-2 text-sm" numberOfLines={1}>
                {nomes[w]}
              </Txt>
            </View>
            <Txt w="bold" className="mt-2 text-xl" numberOfLines={1} adjustsFontSizeToFit>
              {brl(reserva.porPessoa[w])}
            </Txt>
            {editando === w ? (
              <SaldoManual who={w} atual={reserva.porPessoa[w]} onFechar={() => setEditando(null)} />
            ) : (
              <Pressable
                onPress={() => setEditando(w)}
                accessibilityRole="button"
                className="mt-2 flex-row items-center self-start"
              >
                <PencilLine size={13} color={theme.primary} />
                <Txt tone="primary" w="medium" className="ml-1 text-xs">
                  Atualizar saldo
                </Txt>
              </Pressable>
            )}
          </Card>
        ))}
      </View>

      <View className="mt-4">
        <AtualizarPelasCaixinhas />
      </View>

      <SectionHeader title="Guardar agora" />
      <View className="mb-3 flex-row gap-2">
        {(["eu", "esposa"] as const).map((w) => (
          <Chip key={w} label={nomes[w]} active={quem === w} onPress={() => setQuem(w)} />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-2">
        {VALORES.map((v) => (
          <Pressable
            key={v}
            onPress={() => addAporte(v, quem)}
            accessibilityRole="button"
            accessibilityLabel={`Guardar ${brl(v)}`}
            className="rounded-full bg-surface-2 px-5 py-3"
          >
            <Txt w="semibold">+ {brl(v)}</Txt>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Histórico" />
      {reserva.aportes.map((a) => (
        <View key={a.id} className="mb-2 flex-row items-center rounded-card bg-surface p-3">
          <Avatar who={a.who} size={36} />
          <View className="ml-3 flex-1">
            <Txt w="semibold">{nomes[a.who]}</Txt>
            <Txt tone="muted" className="text-xs">
              {shortDate(a.date)}
              {a.tipo === "ajuste" ? ` · ${a.nota ?? "Saldo atualizado"}` : ""}
            </Txt>
          </View>
          <Txt w="semibold" tone={a.amount < 0 ? "expense" : "income"}>
            {a.amount < 0 ? "−" : "+"} {brl(Math.abs(a.amount))}
          </Txt>
        </View>
      ))}
      {reserva.aportes.length === 0 ? (
        <Txt tone="muted" className="py-4 text-center">
          Nenhum valor guardado ainda.
        </Txt>
      ) : null}
    </Screen>
  );
}
