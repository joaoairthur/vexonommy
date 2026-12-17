import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Check, FileSpreadsheet, FileText, ImagePlus, Plus, X } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, View } from "react-native";
import { SeloCartao } from "../../components/Cartao";
import { LancamentoManual } from "../../components/LancamentoManual";
import { SeusArquivos } from "../../components/SeusArquivos";
import { CategoryIcon } from "../../components/CategoryIcon";
import { Screen } from "../../components/Screen";
import { Card, Chip, SectionHeader, Txt } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { bancoDoNome, detectarBanco, finalDoArquivo, type Banco } from "../../lib/bancos";
import { lerTextoDoPdf, lerTextoDoPrint, podeLerNoAparelho } from "../../lib/lerNoAparelho";
import { interpretarTextoFatura, juntarSemRepetir, mesDaFatura } from "../../lib/textoFatura";
import type { Bruto } from "../../lib/extratos";

const NAO_E_GASTO_TEXTO = /pagamento (recebido|efetuado|de fatura)|estorno|reembolso/i;
import { brl, monthLabel, shortDate } from "../../lib/format";
import { lerCSV, lerOFX, lerTexto, paraRascunhos, tipoDoArquivo, type TipoArquivo } from "../../lib/importar";
import { useStore } from "../../lib/store";
import { useTheme } from "../../lib/theme";
import { CATEGORIES, type Card as Cartao, type Draft } from "../../lib/types";

interface Escolhido {
  id: string;
  nome: string;
  uri: string;
  tipo: TipoArquivo;
  asset?: DocumentPicker.DocumentPickerAsset;
  /** texto já lido (OFX/CSV) */
  texto?: string;
  banco?: Banco | null;
  final?: string | null;
  cardId?: string | null;
  /** para preparar o print antes da leitura no aparelho */
  largura?: number;
  altura?: number;
  file?: Blob;
}

const ROTULO: Record<TipoArquivo, string> = { imagem: "Print", pdf: "PDF", ofx: "OFX", csv: "CSV", outro: "Arquivo" };

/** Cartão já cadastrado que combina com o banco (e o final, se o arquivo trouxer). */
function cartaoQueCombina(cards: Cartao[], banco?: Banco | null, final?: string | null) {
  if (!banco) return null;
  const doBanco = cards.filter((c) => (c.banco ?? bancoDoNome(c.nome)?.id) === banco.id);
  return (final && doBanco.find((c) => c.final === final)) || doBanco[0] || null;
}

export default function Importar() {
  const { theme } = useTheme();
  const { mode } = useAuth();
  const { month, setMonth, addMany, addCard, cards, me, all, nomes } = useStore();
  const [aba, setAba] = useState<"fatura" | "manual">("fatura");
  const router = useRouter();
  const [arquivos, setArquivos] = useState<Escolhido[]>([]);
  const [rascunho, setRascunho] = useState<Draft[] | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [criando, setCriando] = useState<string | null>(null);
  const [etapa, setEtapa] = useState<string | null>(null);

  function adicionar(novos: Escolhido[]) {
    setArquivos((prev) => [...prev, ...novos]);
    setRascunho(null);
    setAvisos([]);
  }

  const mudarArquivo = (id: string, m: Partial<Escolhido>) =>
    setArquivos((p) => p.map((a) => (a.id === id ? { ...a, ...m } : a)));

  async function daGaleria() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, quality: 0.8 });
    if (r.canceled) return;
    adicionar(
      r.assets.map((a, i) => {
        const nome = a.fileName ?? `print-${i + 1}.jpg`;
        const banco = detectarBanco(nome);
        return {
          id: `${Date.now()}-g${i}`,
          nome,
          uri: a.uri,
          tipo: "imagem" as const,
          largura: a.width,
          altura: a.height,
          file: (a as { file?: Blob }).file,
          banco,
          cardId: cartaoQueCombina(cards, banco)?.id ?? cards[0]?.id ?? null,
        };
      }),
    );
  }

  async function dosArquivos() {
    const r = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: true, copyToCacheDirectory: true });
    if (r.canceled) return;
    const novos: Escolhido[] = [];
    const recusados: string[] = [];
    for (const [i, a] of r.assets.entries()) {
      const tipo = tipoDoArquivo(a.name, a.mimeType);
      if (tipo === "outro") {
        recusados.push(a.name);
        continue;
      }
      let texto: string | undefined;
      if (tipo === "ofx" || tipo === "csv") {
        try {
          texto = await lerTexto(a);
        } catch {
          texto = undefined;
        }
      }
      const banco = detectarBanco(a.name, tipo === "ofx" ? texto : undefined);
      const final = tipo === "ofx" ? finalDoArquivo(texto) : null;
      const combina = cartaoQueCombina(cards, banco, final);
      novos.push({
        id: `${Date.now()}-a${i}`,
        nome: a.name,
        uri: a.uri,
        tipo,
        asset: a,
        file: a.file,
        texto,
        banco,
        final,
        // banco reconhecido sem cartão: deixa sem cartão para oferecer criar
        cardId: combina?.id ?? (banco ? null : cards[0]?.id ?? null),
      });
    }
    adicionar(novos);
    if (recusados.length) setAvisos([`Formato não suportado: ${recusados.join(", ")}. Use print, PDF, OFX ou CSV.`]);
  }

  async function criarCartao(a: Escolhido) {
    if (!a.banco) return;
    setCriando(a.id);
    const id = await addCard({ nome: a.banco.nome, final: a.final ?? "", owner: me, banco: a.banco.id });
    setCriando(null);
    if (!id) return;
    // usa o cartão novo neste arquivo e nos outros do mesmo banco que estão sem cartão
    setArquivos((p) => p.map((x) => (x.id === a.id || (!x.cardId && x.banco?.id === a.banco?.id) ? { ...x, cardId: id } : x)));
  }

  async function ler() {
    setLendo(true);
    const msgs: string[] = [];
    const lista: Draft[] = [];
    try {
      for (const a of arquivos) {
        const card = cards.find((c) => c.id === a.cardId);
        const payer = card?.owner ?? me;
        if (a.tipo === "ofx" || a.tipo === "csv") {
          try {
            const texto = a.texto ?? (await lerTexto(a.asset!));
            const brutos = a.tipo === "ofx" ? lerOFX(texto) : lerCSV(texto);
            if (!brutos.length) msgs.push(`${a.nome}: não encontrei gastos nesse arquivo.`);
            lista.push(...paraRascunhos(brutos, card?.id ?? "", payer, all, a.id));
          } catch {
            msgs.push(`${a.nome}: não consegui ler o arquivo.`);
          }
        }
      }
      const visuais = arquivos.filter((x) => x.tipo === "imagem" || x.tipo === "pdf");
      if (visuais.length) {
        // lidos no próprio aparelho (OCR para prints, texto para PDF), sem IA e sem enviar o arquivo
        const grupos = new Map<string, Escolhido[]>();
        for (const v of visuais) {
          const k = v.cardId ?? "";
          grupos.set(k, [...(grupos.get(k) ?? []), v]);
        }
        for (const [cardId, grupo] of grupos) {
          const card = cards.find((c) => c.id === cardId);
          const porArquivo: Bruto[][] = [];
          for (const [i, g] of grupo.entries()) {
            setEtapa(
              grupo.length > 1 ? `Lendo arquivo ${i + 1} de ${grupo.length}...` : g.tipo === "pdf" ? "Lendo o PDF..." : "Lendo o print...",
            );
            try {
              if (!podeLerNoAparelho) throw new Error("Por enquanto a leitura de prints funciona no app pelo navegador ou instalado na tela inicial.");
              const texto = g.tipo === "pdf" ? await lerTextoDoPdf(g.uri, g.file) : await lerTextoDoPrint(g.uri, g.file);
              // o mês vem do vencimento escrito na fatura; sem vencimento, o mês aberto no app
              const mesFatura = mesDaFatura(texto, month);
              const achados = interpretarTextoFatura(texto, mesFatura, { exigirData: g.tipo === "pdf" });
              if (achados.length && mesFatura !== month)
                msgs.push(`${g.nome}: fatura de ${monthLabel(mesFatura).toLowerCase()}. Os lançamentos vão para esse mês.`);
              if (!achados.length)
                msgs.push(
                  g.tipo === "pdf"
                    ? `${g.nome}: não achei compras no texto do PDF. Se for um PDF escaneado, mande um print da lista.`
                    : `${g.nome}: não consegui separar compras. Tente um print mais nítido, só da lista de compras.`,
                );
              porArquivo.push(achados);
            } catch (e) {
              msgs.push(`${g.nome}: ${e instanceof Error ? e.message : "não consegui ler."}`);
            }
          }
          const gastos = juntarSemRepetir(porArquivo).filter((b) => !NAO_E_GASTO_TEXTO.test(b.title));
          if (gastos.length) {
            lista.push(...paraRascunhos(gastos, card?.id ?? "", card?.owner ?? me, all, `print-${grupo[0].id}`));
            msgs.push(`${gastos.length} compra(s) separada(s). Confira valores e datas antes de salvar: a leitura de imagem pode errar.`);
          }
        }
        setEtapa(null);
      }
      const dups = lista.filter((d) => d.duplicado).length;
      if (dups) msgs.push(`${dups} lançamento(s) já existiam e ficaram desmarcados.`);
      setRascunho(lista.sort((a, b) => b.date.localeCompare(a.date)));
      setAvisos(msgs);
    } finally {
      setLendo(false);
    }
  }

  const atualizar = (id: string, m: Partial<Draft>) => setRascunho((r) => r && r.map((d) => (d.id === id ? { ...d, ...m } : d)));

  async function confirmar() {
    if (!rascunho) return;
    setSalvando(true);
    const escolhidos = rascunho.filter((d) => d.selected);
    // fatura entra sem dividir: 100% de quem cadastrou. A divisão é escolhida depois, compra a compra, em Gastos.
    const soDeQuemCadastrou = me === "eu" ? 100 : 0;
    await addMany(escolhidos.map(({ selected: _s, origem: _o, duplicado: _d, ...t }) => ({ ...t, split: soDeQuemCadastrou })));
    setSalvando(false);
    setArquivos([]);
    setRascunho(null);
    setAvisos([]);
    // abre Gastos no mês da fatura (o mês com mais compras importadas), para as compras aparecerem na hora
    const porMes = new Map<string, number>();
    for (const d of escolhidos) porMes.set(d.date.slice(0, 7), (porMes.get(d.date.slice(0, 7)) ?? 0) + 1);
    const mesFatura = [...porMes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (mesFatura && mesFatura !== month) setMonth(mesFatura);
    router.navigate("/gastos");
  }

  const marcados = rascunho?.filter((d) => d.selected) ?? [];
  const totalMarcado = marcados.reduce((s, d) => s + d.amount, 0);
  const semCartao = arquivos.filter((a) => !a.cardId && (a.tipo === "ofx" || a.tipo === "csv")).length;

  return (
    <Screen title="Adicionar" sobre="Fatura ou lançamento" tela="importar">
      <View
        className="mb-4 flex-row rounded-full bg-surface p-1"
        accessibilityRole="tablist"
        accessibilityLabel="Como adicionar"
      >
        {(
          [
            ["fatura", "Fatura ou extrato"],
            ["manual", "Digitar valor"],
          ] as const
        ).map(([k, rotulo]) => {
          const ativo = aba === k;
          return (
            <Pressable
              key={k}
              onPress={() => setAba(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativo }}
              aria-selected={ativo}
              className={`flex-1 items-center rounded-full py-2.5 ${ativo ? "bg-primary" : ""}`}
            >
              <Txt w={ativo ? "bold" : "medium"} tone={ativo ? "onPrimary" : "ink"} className="text-sm">
                {rotulo}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      {aba === "manual" ? (
        <LancamentoManual />
      ) : (
      <>
      <Txt tone="muted" className="mb-4">
        Envie a fatura de cada cartão: prints, PDF, OFX ou CSV. Tudo é lido aqui no seu aparelho, sem IA. O app
        reconhece o banco, separa por cartão e sugere a finalidade. Você revisa antes de salvar.
      </Txt>
      <View className="mb-4">
        <SeusArquivos compacto />
      </View>

      <View className="flex-row gap-3">
        <Pressable
          onPress={dosArquivos}
          accessibilityRole="button"
          className="flex-1 items-center rounded-card border border-dashed border-line bg-surface px-2 py-6"
        >
          <FileSpreadsheet size={26} color={theme.accent} />
          <Txt w="medium" className="mt-2 text-center text-sm">
            OFX, CSV ou PDF
          </Txt>
        </Pressable>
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
      </View>

      {arquivos.map((a) => {
        const card = cards.find((c) => c.id === a.cardId);
        return (
          <View key={a.id} className="mt-3 rounded-card bg-surface p-3">
            <View className="flex-row items-center">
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
                <Txt tone="muted" className="text-[11px]" numberOfLines={1}>
                  {ROTULO[a.tipo]}
                  {a.banco ? ` · ${a.banco.nome} reconhecido` : ""}
                  {a.final ? ` · final ${a.final}` : ""}
                </Txt>
              </View>
              <Pressable
        accessibilityRole="button"
                onPress={() => (setArquivos((p) => p.filter((x) => x.id !== a.id)), setRascunho(null))}
                accessibilityLabel={`Remover ${a.nome}`}
                className="p-2"
              >
                <X size={16} color={theme.muted} />
              </Pressable>
            </View>

            <Txt tone="muted" className="mb-1.5 mt-3 text-[11px]">
              {card ? `Cartão: ${card.nome} · de ${nomes[card.owner]}` : "De qual cartão é esta fatura?"}
            </Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {!card && a.banco ? (
                  <Pressable
        accessibilityRole="button"
                    onPress={() => criarCartao(a)}
                    disabled={criando === a.id}
                    className="flex-row items-center rounded-full border border-dashed border-primary py-1.5 pl-1.5 pr-3"
                  >
                    <SeloCartao banco={a.banco} size={22} />
                    {criando === a.id ? (
                      <ActivityIndicator className="ml-2" color="#fff" size="small" />
                    ) : (
                      <Plus size={14} color="#fff" style={{ marginLeft: 6 }} />
                    )}
                    <Txt w="semibold" className="ml-1 text-xs">
                      Criar cartão {a.banco.nome}
                      {a.final ? ` ${a.final}` : ""}
                    </Txt>
                  </Pressable>
                ) : null}
                {cards.map((c) => (
                  <Pressable
        accessibilityRole="button"
                    key={c.id}
                    accessibilityState={{ selected: a.cardId === c.id }}
                    accessibilityLabel={a.cardId === c.id ? `${c.nome}, selecionado` : c.nome}
                    onPress={() => (mudarArquivo(a.id, { cardId: c.id }), setRascunho(null))}
                    className={`flex-row items-center rounded-full py-1.5 pl-1.5 pr-3 ${a.cardId === c.id ? "bg-primary" : "bg-surface-2"}`}
                  >
                    <SeloCartao card={c} size={22} />
                    <Txt w="semibold" tone={a.cardId === c.id ? "onPrimary" : "ink"} className="ml-1.5 text-xs">
                      {c.nome}
                      {c.final ? ` ${c.final}` : ""}
                    </Txt>
                  </Pressable>
                ))}
                {!cards.length && !a.banco ? (
                  <Pressable
        accessibilityRole="button" onPress={() => router.push("/ajustes")} className="rounded-full bg-surface-2 px-3 py-2">
                    <Txt tone="primary" w="semibold" className="text-xs">
                      + Cadastrar cartão
                    </Txt>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>
          </View>
        );
      })}

      {arquivos.length ? (
        <>
          <Pressable
            onPress={ler}
            disabled={lendo}
            accessibilityRole="button"
            className="mt-4 flex-row items-center justify-center rounded-full bg-primary py-4"
          >
            {lendo ? <ActivityIndicator color="#fff" /> : null}
            <Txt w="semibold" tone="onPrimary" className={lendo ? "ml-2" : ""}>
              {lendo ? etapa ?? "Lendo..." : `Ler ${arquivos.length} ${arquivos.length === 1 ? "arquivo" : "arquivos"}`}
            </Txt>
          </Pressable>
          {semCartao ? (
            <Txt tone="muted" className="mt-2 text-center text-[11px]">
              {semCartao} arquivo(s) sem cartão: os lançamentos ficam em "Sem cartão" e você escolhe depois.
            </Txt>
          ) : null}
        </>
      ) : null}

      {avisos.map((m) => (
        <Txt key={m} tone="muted" className="mt-3 text-xs">
          {m}
        </Txt>
      ))}

      {rascunho ? (
        <>
          <SectionHeader title={`Revise · ${marcados.length} de ${rascunho.length}`} />
          <Txt tone="muted" className="mb-2 text-xs">
            Toque no círculo para incluir ou tirar. Toque na finalidade para trocar. Tudo entra como 100% de {nomes[me]}; para dividir uma compra, abra ela em Gastos.
          </Txt>
          {rascunho.map((d) => {
            const card = cards.find((c) => c.id === d.card);
            return (
              <View key={d.id} className={`mb-2 rounded-card bg-surface p-3 ${d.selected ? "" : "opacity-80"}`}>
                <View className="flex-row items-center">
                  <Pressable
                    onPress={() => atualizar(d.id, { selected: !d.selected })}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: d.selected }}
                    aria-checked={d.selected}
                    accessibilityLabel={`Incluir ${d.title}`}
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
                    <Pressable
        accessibilityRole="button" onPress={() => setEditando(editando === d.id ? null : d.id)}>
                      <Txt tone="primary" className="mt-0.5 text-xs" numberOfLines={1}>
                        {shortDate(d.date)} · {d.category} ▾{d.duplicado ? "  · já importado" : ""}
                      </Txt>
                    </Pressable>
                  </View>
                  <View className="items-end">
                    <Txt w="semibold" tone="expense">
                      {brl(d.amount)}
                    </Txt>
                    {card ? (
                      <View className="mt-1">
                        <SeloCartao card={card} size={18} />
                      </View>
                    ) : null}
                  </View>
                </View>
                {editando === d.id ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
                    <View className="flex-row gap-2">
                      {CATEGORIES.map((c) => (
                        <Chip key={c} label={c} active={d.category === c} onPress={() => (atualizar(d.id, { category: c }), setEditando(null))} />
                      ))}
                    </View>
                  </ScrollView>
                ) : null}
              </View>
            );
          })}
          {rascunho.length === 0 ? (
            <Card>
              <Txt tone="muted" className="text-sm">
                Nenhum gasto para revisar.
              </Txt>
            </Card>
          ) : (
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
          )}
        </>
      ) : null}
      </>
      )}
    </Screen>
  );
}
