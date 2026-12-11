import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Check, FileSpreadsheet, FileText, ImagePlus, X } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, View } from "react-native";
import { CategoryIcon } from "../../components/CategoryIcon";
import { Screen } from "../../components/Screen";
import { Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { extrairLancamentos } from "../../lib/extract";
import { brl, monthLabel, shortDate } from "../../lib/format";
import { lerCSV, lerOFX, lerTexto, paraRascunhos, tipoDoArquivo, type TipoArquivo } from "../../lib/importar";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import { CATEGORIES, type Draft } from "../../lib/types";

interface Escolhido {
  id: string;
  nome: string;
  uri: string;
  tipo: TipoArquivo;
  /** só arquivos da pasta (Arquivos/Drive) */
  asset?: DocumentPicker.DocumentPickerAsset;
}

const ROTULO: Record<TipoArquivo, string> = {
  imagem: "Print",
  pdf: "PDF",
  ofx: "OFX",
  csv: "CSV",
  outro: "Arquivo",
};

export default function Importar() {
  const { theme } = useTheme();
  const { month, addMany, cards, me, all } = useStore();
  const router = useRouter();
  const [arquivos, setArquivos] = useState<Escolhido[]>([]);
  const [cardId, setCardId] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Draft[] | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const cartao = cards.find((c) => c.id === cardId) ?? cards[0];

  function adicionar(novos: Escolhido[]) {
    setArquivos((prev) => [...prev, ...novos]);
    setRascunho(null);
    setAvisos([]);
  }

  async function daGaleria() {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (r.canceled) return;
    adicionar(
      r.assets.map((a, i) => ({
        id: `${Date.now()}-g${i}`,
        nome: a.fileName ?? `print-${i + 1}.jpg`,
        uri: a.uri,
        tipo: "imagem" as const,
      })),
    );
  }

  async function dosArquivos() {
    const r = await DocumentPicker.getDocumentAsync({
      // OFX e CSV às vezes não têm tipo reconhecido no iPhone/Android: aceita tudo e filtra pelo nome
      type: "*/*",
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (r.canceled) return;
    const novos = r.assets.map((a, i) => ({
      id: `${Date.now()}-a${i}`,
      nome: a.name,
      uri: a.uri,
      tipo: tipoDoArquivo(a.name, a.mimeType),
      asset: a,
    }));
    const recusados = novos.filter((n) => n.tipo === "outro");
    adicionar(novos.filter((n) => n.tipo !== "outro"));
    if (recusados.length) {
      setAvisos([`Formato não suportado: ${recusados.map((r) => r.nome).join(", ")}. Use print, PDF, OFX ou CSV.`]);
    }
  }

  async function ler() {
    setLendo(true);
    const msgs: string[] = [];
    const lista: Draft[] = [];
    const payer = cartao?.owner ?? me;
    const card = cartao?.id ?? "";
    try {
      // OFX e CSV: leitura real, linha por linha
      for (const a of arquivos.filter((x) => x.tipo === "ofx" || x.tipo === "csv")) {
        try {
          const texto = await lerTexto(a.asset!);
          const brutos = a.tipo === "ofx" ? lerOFX(texto) : lerCSV(texto);
          if (!brutos.length) msgs.push(`${a.nome}: não encontrei gastos nesse arquivo.`);
          lista.push(...paraRascunhos(brutos, card, payer, all, a.id));
        } catch {
          msgs.push(`${a.nome}: não consegui ler o arquivo.`);
        }
      }
      // prints e PDF: leitura por IA ainda simulada
      const visuais = arquivos.filter((x) => x.tipo === "imagem" || x.tipo === "pdf");
      if (visuais.length) {
        lista.push(...(await extrairLancamentos(visuais.map((v) => v.uri), card, payer, month)));
        msgs.push("Prints e PDFs ainda trazem lançamentos de exemplo; a leitura por IA entra no próximo passo.");
      }
      const dups = lista.filter((d) => d.duplicado).length;
      if (dups) msgs.push(`${dups} lançamento(s) já existiam e ficaram desmarcados.`);
      setRascunho(lista.sort((a, b) => b.date.localeCompare(a.date)));
      setAvisos(msgs);
    } finally {
      setLendo(false);
    }
  }

  const atualizar = (id: string, mudanca: Partial<Draft>) =>
    setRascunho((r) => r && r.map((d) => (d.id === id ? { ...d, ...mudanca } : d)));

  async function confirmar() {
    if (!rascunho) return;
    setSalvando(true);
    await addMany(
      rascunho.filter((d) => d.selected).map(({ selected: _s, origem: _o, duplicado: _d, ...t }) => t),
    );
    setSalvando(false);
    setArquivos([]);
    setRascunho(null);
    setAvisos([]);
    router.navigate("/gastos");
  }

  const marcados = rascunho?.filter((d) => d.selected) ?? [];
  const totalMarcado = marcados.reduce((s, d) => s + d.amount, 0);

  return (
    <Screen title="Importar fatura">
      <Txt tone="muted" className="mb-4">
        Envie prints, PDF, OFX ou CSV da fatura. OFX e CSV são lidos na hora, com a finalidade já sugerida. Você revisa
        antes de salvar.
      </Txt>

      <Txt w="semibold" className="mb-2">
        1. De qual cartão?
      </Txt>
      {cards.length ? (
        <View className="flex-row flex-wrap gap-2">
          {cards.map((c) => (
            <Chip key={c.id} label={`${c.nome} ${c.final}`} active={cartao?.id === c.id} onPress={() => setCardId(c.id)} />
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
        2. Escolha os arquivos
      </Txt>
      <View className="flex-row gap-3">
        <Pressable
          onPress={daGaleria}
          accessibilityRole="button"
          className="flex-1 items-center rounded-card border border-dashed border-line bg-surface px-2 py-6"
        >
          <ImagePlus size={26} color={theme.soft} />
          <Txt w="medium" className="mt-2 text-center text-sm">
            Prints da galeria
          </Txt>
        </Pressable>
        <Pressable
          onPress={dosArquivos}
          accessibilityRole="button"
          className="flex-1 items-center rounded-card border border-dashed border-line bg-surface px-2 py-6"
        >
          <FileSpreadsheet size={26} color={theme.accent} />
          <Txt w="medium" className="mt-2 text-center text-sm">
            PDF, OFX ou CSV
          </Txt>
        </Pressable>
      </View>

      {arquivos.length > 0 ? (
        <View className="mt-3">
          {arquivos.map((a) => (
            <View key={a.id} className="mb-2 flex-row items-center rounded-2xl bg-surface p-2.5">
              {a.tipo === "imagem" ? (
                <Image source={{ uri: a.uri }} className="h-10 w-10 rounded-lg bg-surface-2" />
              ) : (
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-surface-2">
                  <FileText size={18} color={a.tipo === "pdf" ? theme.soft : theme.accent} />
                </View>
              )}
              <View className="ml-3 flex-1">
                <Txt w="medium" className="text-sm" numberOfLines={1}>
                  {a.nome}
                </Txt>
                <Txt tone="muted" className="text-[11px]">
                  {ROTULO[a.tipo]}
                  {a.tipo === "ofx" || a.tipo === "csv" ? " · leitura automática" : ""}
                </Txt>
              </View>
              <Pressable
                onPress={() => (setArquivos((p) => p.filter((x) => x.id !== a.id)), setRascunho(null))}
                accessibilityLabel={`Remover ${a.nome}`}
                className="p-2"
              >
                <X size={16} color={theme.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <Pressable
        onPress={ler}
        disabled={arquivos.length === 0 || lendo}
        accessibilityRole="button"
        className={`mt-4 flex-row items-center justify-center rounded-full py-4 ${arquivos.length === 0 ? "bg-surface-2" : "bg-primary"}`}
      >
        {lendo ? <ActivityIndicator color="#fff" /> : null}
        <Txt w="semibold" tone={arquivos.length === 0 ? "muted" : "onPrimary"} className={lendo ? "ml-2" : ""}>
          {lendo ? "Lendo..." : `Ler ${arquivos.length || ""} ${arquivos.length === 1 ? "arquivo" : "arquivos"}`.replace("  ", " ")}
        </Txt>
      </Pressable>

      {avisos.map((m) => (
        <Txt key={m} tone="muted" className="mt-3 text-xs">
          {m}
        </Txt>
      ))}

      {rascunho ? (
        <>
          <SectionHeader title={`3. Revise · ${marcados.length} de ${rascunho.length}`} />
          <Txt tone="muted" className="mb-2 text-xs">
            Toque no círculo para incluir ou tirar. Toque na finalidade para trocar.
          </Txt>
          {rascunho.map((d) => (
            <View key={d.id} className={`mb-2 rounded-card bg-surface p-3 ${d.selected ? "" : "opacity-60"}`}>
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
                      {shortDate(d.date)} · {d.category} ▾{d.duplicado ? "  · já importado" : ""}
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
          {rascunho.length === 0 ? (
            <Card>
              <Txt tone="muted" className="text-sm">
                Nenhum gasto encontrado. Confira se o arquivo é o extrato ou a fatura do cartão.
              </Txt>
            </Card>
          ) : null}
          <Pressable
            onPress={confirmar}
            disabled={marcados.length === 0 || salvando}
            accessibilityRole="button"
            className={`mt-4 flex-row items-center justify-center rounded-full py-4 ${marcados.length ? "bg-primary" : "bg-surface-2"}`}
          >
            {salvando ? <ActivityIndicator color="#fff" /> : null}
            <Txt w="semibold" tone={marcados.length ? "onPrimary" : "muted"} className={salvando ? "ml-2" : ""}>
              Adicionar {marcados.length} lançamentos · {brl(totalMarcado)}
            </Txt>
          </Pressable>
          <Txt tone="muted" className="mt-2 text-center text-[11px]">
            Os lançamentos entram no mês da data de cada um ({monthLabel(month)} está selecionado agora).
          </Txt>
        </>
      ) : null}
    </Screen>
  );
}
