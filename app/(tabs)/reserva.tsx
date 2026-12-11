import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Screen } from "../../components/Screen";
import { Avatar, Bar, Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { brl, shortDate } from "../../lib/format";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import type { Who } from "../../lib/types";

const VALORES = [100, 250, 500, 1000];

export default function Reserva() {
  const { theme } = useTheme();
  const { reserva, addAporte, nomes, me } = useStore();
  const [quem, setQuem] = useState<Who>(me);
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
          </Card>
        ))}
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
            </Txt>
          </View>
          <Txt w="semibold" tone="income">
            + {brl(a.amount)}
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
