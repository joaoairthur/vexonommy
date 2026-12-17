import { LinearGradient } from "expo-linear-gradient";
import { PencilLine } from "lucide-react-native";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Pote } from "../../components/Pote";
import { Ilustracao3DReserva } from "../../components/Ilustracao3D";
import { Screen } from "../../components/Screen";
import { Avatar, Bar, Card, Chip, SectionHeader, Txt, Valor } from "../../components/ui";
import { brl, monthLabel, shortDate, parseValor } from "../../lib/format";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import type { Who } from "../../lib/types";

const VALORES = [100, 250, 500, 1000];

/** "1.234,56" ou "1234.56" -> número */
const lerValor = parseValor;

/** Digitar o saldo atual de cada pessoa . */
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
        className="rounded-xl bg-surface-2 px-3 py-2.5 font-sans-semibold text-base text-ink"
      />
      <View className="mt-2 flex-row gap-2">
        <Pressable
        accessibilityRole="button" onPress={onFechar} className="flex-1 items-center rounded-xl bg-surface-2 py-2">
          <Txt w="semibold" tone="muted" className="text-sm">
            Cancelar
          </Txt>
        </Pressable>
        <Pressable
        accessibilityRole="button"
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
  const [moedas, setMoedas] = useState({ gatilho: 0, quantas: 1 });
  const falta = Math.max(0, reserva.meta - reserva.saldo);
  // diagramação nova: cartão laranja com texto escuro; nos outros temas, degradê com texto branco
  const tom = theme.pastel ? "dark" : "onPrimary";
  const caixa = theme.pastel ? "bg-white/60" : "bg-black/25";

  return (
    <Screen title="Reserva" sobre="Reserva de emergência" tela="reserva">
      <View style={{ paddingTop: theme.pastel ? 0 : 76 }}>
      <LinearGradient colors={theme.pastel ? [theme.pastel.blocos[1], theme.pastel.blocos[1], "#FFB347"] : theme.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ borderRadius: 36, padding: 20 }}>
        {theme.pastel ? (
          <View pointerEvents="box-none" style={{ position: "absolute", right: -6, top: -22 }}>
            <Ilustracao3DReserva size={130} />
          </View>
        ) : null}
        <Txt tone={tom} className="text-sm opacity-95">
          Guardado por vocês
        </Txt>
        {theme.pastel ? (
          <View style={{ maxWidth: "64%" }}><Valor n={reserva.saldo} className="mt-1 text-[32px] leading-[40px]" cor="#111111" apagado="rgba(17,17,17,0.72)" /></View>
        ) : (
          <Txt w="bold" tone={tom} className="mt-1 text-4xl" numberOfLines={1} adjustsFontSizeToFit>
            {brl(reserva.saldo)}
          </Txt>
        )}
        <View className="mt-6">
          <Bar value={reserva.progresso} className={theme.pastel ? "bg-neutral-900" : "bg-white"} />
        </View>
        <View className="mt-2 flex-row justify-between">
          <Txt tone={tom} className="text-xs opacity-95">
            {Math.round(reserva.progresso * 100)}% da meta de {brl(reserva.meta)}
          </Txt>
          <Txt tone={tom} className="text-xs opacity-95">
            {falta > 0 ? `faltam ${brl(falta)}` : "meta atingida"}
          </Txt>
        </View>
        <View className={`mt-4 rounded-2xl p-3 ${caixa}`}>
          <Txt tone={tom} className="text-xs opacity-95">
            Cobre os gastos do mês por
          </Txt>
          <Txt w="semibold" tone={tom} className="mt-0.5 text-lg">
            {reserva.meses.toFixed(1).replace(".", ",")} meses
          </Txt>
        </View>
        {reserva.metaMes && reserva.porMes ? (
          <View className={`mt-2 rounded-2xl p-3 ${caixa}`}>
            <Txt tone={tom} className="text-xs opacity-95">
              Para chegar na meta até {monthLabel(reserva.metaMes).toLowerCase()}
            </Txt>
            <Txt w="semibold" tone={tom} className="mt-0.5 text-lg">
              {brl(reserva.porMes)} por mês
            </Txt>
          </View>
        ) : null}
      </LinearGradient>
      {theme.pastel ? null : (
        <View pointerEvents="box-none" style={{ position: "absolute", right: 18, top: 0 }}>
          <Ilustracao3DReserva size={96} />
        </View>
      )}
      </View>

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

      <SectionHeader title="Guardar agora" />
      <Card className="flex-row items-center">
        <Pote progresso={reserva.progresso} gatilho={moedas.gatilho} quantas={moedas.quantas} />
        <View className="ml-4 flex-1">
          <View className="mb-3 flex-row flex-wrap gap-2">
            {(["eu", "esposa"] as const).map((w) => (
              <Chip key={w} label={nomes[w]} active={quem === w} onPress={() => setQuem(w)} />
            ))}
          </View>
          <View className="flex-row flex-wrap gap-2">
            {VALORES.map((v) => (
              <Pressable
                key={v}
                onPress={() => {
                  setMoedas((m) => ({ gatilho: m.gatilho + 1, quantas: v >= 1000 ? 4 : v >= 500 ? 3 : v >= 250 ? 2 : 1 }));
                  addAporte(v, quem);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Guardar ${brl(v)}`}
                className="rounded-full bg-surface-2 px-4 py-3"
              >
                <Txt w="semibold" className="text-sm">
                  + {brl(v)}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </Card>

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
