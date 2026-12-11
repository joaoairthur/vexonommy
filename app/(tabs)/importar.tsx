import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Check, ImagePlus } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, View } from "react-native";
import { CategoryIcon } from "../../components/CategoryIcon";
import { Screen } from "../../components/Screen";
import { Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { extrairLancamentos } from "../../lib/extract";
import { brl, monthLabel, shortDate } from "../../lib/format";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import { CATEGORIES, type Draft } from "../../lib/types";

export default function Importar() {
  const { theme } = useTheme();
  const { month, addMany, cards, me } = useStore();
  const router = useRouter();
  const [uris, setUris] = useState<string[]>([]);
  const [cardId, setCardId] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Draft[] | null>(null);
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const cartao = cards.find((c) => c.id === cardId) ?? cards[0];

  async function escolher() {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!r.canceled) {
      setUris((prev) => [...prev, ...r.assets.map((a) => a.uri)]);
      setRascunho(null);
    }
  }

  async function ler() {
    setLendo(true);
    try {
      setRascunho(await extrairLancamentos(uris, cartao?.id ?? "", cartao?.owner ?? me, month));
    } finally {
      setLendo(false);
    }
  }

  const atualizar = (id: string, mudanca: Partial<Draft>) =>
    setRascunho((r) => r && r.map((d) => (d.id === id ? { ...d, ...mudanca } : d)));

  async function confirmar() {
    if (!rascunho) return;
    setSalvando(true);
    await addMany(rascunho.filter((d) => d.selected).map(({ selected: _s, ...t }) => t));
    setSalvando(false);
    setUris([]);
    setRascunho(null);
    router.navigate("/gastos");
  }

  const marcados = rascunho?.filter((d) => d.selected) ?? [];

  return (
    <Screen title="Importar fatura">
      <Txt tone="muted" className="mb-4">
        Escolha os prints da fatura de {monthLabel(month).toLowerCase()}. A leitura separa data, estabelecimento, valor e
        finalidade para você revisar.
      </Txt>

      <Txt w="semibold" className="mb-2">
        1. De qual cartão?
      </Txt>
      {cards.length ? (
        <View className="flex-row flex-wrap gap-2">
          {cards.map((c) => (
            <Chip
              key={c.id}
              label={`${c.nome} ${c.final}`}
              active={cartao?.id === c.id}
              onPress={() => setCardId(c.id)}
            />
          ))}
        </View>
      ) : (
        <Pressable onPress={() => router.push("/ajustes")}>
          <Txt tone="primary" w="semibold">
            Cadastre um cartão em Ajustes
          </Txt>
        </Pressable>
      )}

      <Txt w="semibold" className="mb-2 mt-6">
        2. Prints da fatura
      </Txt>
      <Pressable
        onPress={escolher}
        accessibilityRole="button"
        className="items-center rounded-card border border-dashed border-line bg-surface py-8"
      >
        <ImagePlus size={28} color={theme.soft} />
        <Txt w="medium" className="mt-2">
          {uris.length ? "Adicionar mais prints" : "Escolher prints da galeria"}
        </Txt>
      </Pressable>

      {uris.length > 0 ? (
        <View className="mt-3 flex-row flex-wrap gap-2">
          {uris.map((u) => (
            <Image key={u} source={{ uri: u }} className="h-24 w-16 rounded-xl bg-surface-2" />
          ))}
        </View>
      ) : null}

      <Pressable
        onPress={ler}
        disabled={uris.length === 0 || lendo}
        accessibilityRole="button"
        className={`mt-5 flex-row items-center justify-center rounded-full py-4 ${uris.length === 0 ? "bg-surface-2" : "bg-primary"}`}
      >
        {lendo ? <ActivityIndicator color="#fff" /> : null}
        <Txt w="semibold" tone={uris.length === 0 ? "muted" : "onPrimary"} className={lendo ? "ml-2" : ""}>
          {lendo ? "Lendo fatura..." : "Ler fatura"}
        </Txt>
      </Pressable>

      {rascunho ? (
        <>
          <SectionHeader title={`3. Revise · ${marcados.length} de ${rascunho.length}`} />
          <Txt tone="muted" className="mb-2 text-xs">
            Toque no círculo para incluir ou tirar. Toque na finalidade para trocar.
          </Txt>
          {rascunho.map((d) => (
            <View key={d.id} className="mb-2 rounded-card bg-surface p-3">
              <View className="flex-row items-center">
                <Pressable
                  onPress={() => atualizar(d.id, { selected: !d.selected })}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: d.selected }}
                  className={`h-6 w-6 items-center justify-center rounded-full ${d.selected ? "bg-primary" : "bg-surface-2"}`}
                >
                  {d.selected ? <Check size={14} color="#fff" /> : null}
                </Pressable>
                <View className="ml-3">
                  <CategoryIcon category={d.category} size={38} />
                </View>
                <View className="ml-3 mr-2 flex-1">
                  <Txt w="semibold" numberOfLines={1}>
                    {d.title}
                  </Txt>
                  <Pressable onPress={() => setEditando(editando === d.id ? null : d.id)}>
                    <Txt tone="primary" className="mt-0.5 text-xs">
                      {shortDate(d.date)} · {d.category} ▾
                    </Txt>
                  </Pressable>
                </View>
                <Txt w="semibold" tone="expense">
                  {brl(d.amount)}
                </Txt>
              </View>
              {editando === d.id ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
                  <View className="flex-row gap-2">
                    {CATEGORIES.map((c) => (
                      <Chip
                        key={c}
                        label={c}
                        active={d.category === c}
                        onPress={() => (atualizar(d.id, { category: c }), setEditando(null))}
                      />
                    ))}
                  </View>
                </ScrollView>
              ) : null}
            </View>
          ))}
          <Card className="mt-1">
            <Txt tone="muted" className="text-xs">
              Esta versão usa lançamentos de exemplo. A leitura real por IA entra no próximo passo.
            </Txt>
          </Card>
          <Pressable
            onPress={confirmar}
            disabled={marcados.length === 0 || salvando}
            accessibilityRole="button"
            className={`mt-4 flex-row items-center justify-center rounded-full py-4 ${marcados.length ? "bg-primary" : "bg-surface-2"}`}
          >
            {salvando ? <ActivityIndicator color="#fff" /> : null}
            <Txt w="semibold" tone={marcados.length ? "onPrimary" : "muted"} className={salvando ? "ml-2" : ""}>
              Adicionar {marcados.length} lançamentos
            </Txt>
          </Pressable>
        </>
      ) : null}
    </Screen>
  );
}
