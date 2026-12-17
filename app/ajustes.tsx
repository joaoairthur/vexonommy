import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { ImageUp, LogOut, Plus, Trash2, X, Moon, Smartphone, Sun } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { CartaoTile, SeloCartao, bancoDoCartao } from "../components/Cartao";
import { CategoryIcon } from "../components/CategoryIcon";
import { EditorMeta } from "../components/EditorMeta";
import { Divisao, textoDivisao } from "../components/Divisao";
import { EditarContaFixa } from "../components/EditarContaFixa";
import { InstalarApp } from "../components/InstalarApp";
import { ConviteCard } from "../components/ConviteCard";
import { EntrarEmOutroEspaco } from "../components/EntrarEmOutroEspaco";
import { Button, Field } from "../components/form";
import { Screen } from "../components/Screen";
import { Avatar, Card, Chip, SectionHeader, Txt } from "../components/ui";
import { useAuth } from "../lib/auth";
import { BANCOS, bancoPorId } from "../lib/bancos";
import { brl, parseValor } from "../lib/format";
import { useStore } from "../lib/store";
import { themes, ThemeName, useTheme } from "../lib/theme";
import { CATEGORIES, type BillView, type Card as Cartao, type Category, type Who } from "../lib/types";

function SeletorPessoa({ value, onChange }: { value: Who; onChange: (w: Who) => void }) {
  const { nomes } = useStore();
  return (
    <View className="mb-3 flex-row gap-2">
      {(["eu", "esposa"] as const).map((w) => (
        <Chip key={w} label={nomes[w]} active={value === w} onPress={() => onChange(w)} />
      ))}
    </View>
  );
}

/** Escolhe a imagem do cartão na galeria, recorta quadrada e reduz para 160px. */
async function escolherLogo(): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (r.canceled) return null;
  const ref = await ImageManipulator.manipulate(r.assets[0].uri).resize({ width: 160 }).renderAsync();
  const img = await ref.saveAsync({ format: SaveFormat.PNG, base64: true });
  return img.base64 ? `data:image/png;base64,${img.base64}` : null;
}

/** Cadastro e edição de cartão: banco, final, dono e imagem opcional. */
function EditorCartao({ card, onDone }: { card?: Cartao; onDone: () => void }) {
  const { addCard, updateCard, me } = useStore();
  const { theme } = useTheme();
  const [banco, setBanco] = useState<string>(card ? bancoDoCartao(card).id : "nubank");
  const [nome, setNome] = useState(card?.nome ?? "");
  const [final, setFinal] = useState(card?.final ?? "");
  const [dono, setDono] = useState<Who>(card?.owner ?? me);
  const [logo, setLogo] = useState<string | null>(card?.logo ?? null);
  const [salvando, setSalvando] = useState(false);
  const b = bancoPorId(banco)!;
  const nomeFinal = nome.trim() || (b.id === "outro" ? "" : b.nome);
  const ok = !!nomeFinal && (final === "" || /^\d{4}$/.test(final));
  const previa: Cartao = { id: card?.id ?? "previa", nome: nomeFinal || "Cartão", final, owner: dono, banco, logo };

  return (
    <Card className="mb-3">
      <View className="mb-4 items-center">
        <CartaoTile card={previa} total={0} count={0} largura={230} />
      </View>
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Banco
      </Txt>
      <View className="mb-3 flex-row flex-wrap gap-2">
        {BANCOS.map((x) => (
          <Pressable
        accessibilityRole="button"
            key={x.id}
            onPress={() => setBanco(x.id)}
            accessibilityLabel={banco === x.id ? `${x.nome}, selecionado` : x.nome}
            accessibilityState={{ selected: banco === x.id }}
            className={`flex-row items-center rounded-full py-1.5 pl-1.5 pr-3 ${banco === x.id ? "bg-primary" : "bg-surface-2"}`}
          >
            <SeloCartao banco={x} size={22} />
            <Txt w="medium" tone={banco === x.id ? "onPrimary" : "ink"} className="ml-1.5 text-xs">
              {x.nome}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Field
        label="Nome do cartão (opcional)"
        value={nome}
        onChangeText={setNome}
        placeholder={b.id === "outro" ? "Ex.: Cartão da loja" : `${b.nome} (padrão)`}
      />
      <Field
        label="Últimos 4 dígitos (opcional)"
        value={final}
        onChangeText={(t) => setFinal(t.replace(/\D/g, ""))}
        keyboardType="number-pad"
        maxLength={4}
        placeholder="1234"
      />
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        De quem é
      </Txt>
      <SeletorPessoa value={dono} onChange={setDono} />

      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Imagem do cartão (opcional)
      </Txt>
      <View className="mb-4 flex-row items-center gap-3">
        <SeloCartao card={previa} size={44} />
        <Pressable
        accessibilityRole="button"
          onPress={async () => {
            const l = await escolherLogo();
            if (l) setLogo(l);
          }}
          className="flex-row items-center rounded-full bg-surface-2 px-4 py-2.5"
        >
          <ImageUp size={16} color={theme.ink} />
          <Txt w="medium" className="ml-2 text-sm">
            {logo ? "Trocar imagem" : "Enviar imagem"}
          </Txt>
        </Pressable>
        {logo ? (
          <Pressable
        accessibilityRole="button" onPress={() => setLogo(null)} className="px-2 py-2.5">
            <Txt tone="muted" className="text-sm">
              Remover
            </Txt>
          </Pressable>
        ) : null}
      </View>

      <Button
        label={card ? "Salvar alterações" : "Salvar cartão"}
        disabled={!ok}
        loading={salvando}
        onPress={async () => {
          setSalvando(true);
          const dados = { nome: nomeFinal, final, owner: dono, banco, logo };
          if (card) await updateCard(card.id, dados);
          else await addCard(dados);
          setSalvando(false);
          onDone();
        }}
      />
    </Card>
  );
}

/** Conta fixa na lista: toque para mudar a divisão entre os dois. */
function ContaFixaLinha({ b }: { b: BillView }) {
  const s = useStore();
  const { theme } = useTheme();
  const [aberto, setAberto] = useState(false);
  const split = b.split ?? 50;
  return (
    <View className="mb-2 rounded-card bg-surface p-3">
      <View className="flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${b.nome}, ${textoDivisao(split, s.nomes)}. ${aberto ? "Fechar edição" : "Editar valor, dia e divisão"}`}
          accessibilityState={{ expanded: aberto }}
          onPress={() => setAberto((x) => !x)}
          className="flex-1 flex-row items-center"
        >
          <CategoryIcon category={b.category} size={40} />
          <View className="ml-3 flex-1">
            <Txt w="semibold">{b.nome}</Txt>
            <Txt tone="muted" className="text-xs">
              {brl(b.amount)} · dia {b.dueDay} · {s.nomes[b.payer]}
            </Txt>
            <Txt tone="primary" className="mt-0.5 text-[11px]">
              {textoDivisao(split, s.nomes)} · {aberto ? "fechar" : "toque para editar"}
            </Txt>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => s.removeBill(b.id)}
          accessibilityLabel={`Remover ${b.nome}`}
          className="p-2"
        >
          <Trash2 size={18} color={theme.muted} />
        </Pressable>
      </View>
      {aberto ? (
        <View className="mt-3">
          <EditarContaFixa b={b} />
        </View>
      ) : null}
    </View>
  );
}

function NovaConta({ onDone }: { onDone: () => void }) {
  const { addBill, me } = useStore();
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("");
  const [cat, setCat] = useState<Category>("Moradia");
  const [quem, setQuem] = useState<Who>(me);
  const [divisao, setDivisao] = useState(50);
  const v = parseValor(valor);
  const d = Number(dia);
  const ok = nome.trim() && v > 0 && d >= 1 && d <= 31;
  return (
    <Card className="mb-3">
      <Field label="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: Aluguel, Conta de luz" />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field label="Valor (R$)" value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="0,00" />
        </View>
        <View className="w-28">
          <Field label="Vence dia" value={dia} onChangeText={setDia} keyboardType="number-pad" maxLength={2} placeholder="10" />
        </View>
      </View>
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Finalidade
      </Txt>
      <View className="mb-3 flex-row flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </View>
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quem paga
      </Txt>
      <SeletorPessoa value={quem} onChange={setQuem} />
      <Txt w="medium" tone="muted" className="mb-1.5 mt-1 text-xs">
        Quanto é de cada um
      </Txt>
      <View className="mb-4">
        <Divisao sobreCartao valor={divisao} total={v > 0 ? v : 0} onChange={setDivisao} />
      </View>
      <Button
        label="Salvar conta fixa"
        disabled={!ok}
        onPress={async () => {
          await addBill({ nome: nome.trim(), amount: v, dueDay: d, category: cat, payer: quem, split: divisao });
          onDone();
        }}
      />
    </Card>
  );
}

export default function Ajustes() {
  const router = useRouter();
  const { name, setName, modo, setModo } = useTheme();
  const { user, signOut, mode } = useAuth();
  const s = useStore();
  const [form, setForm] = useState<"cartao" | "conta" | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const { theme } = useTheme();

  return (
    <Screen>
      <View className="mb-2 flex-row items-center justify-between">
        <Txt w="bold" className="text-3xl">
          Ajustes
        </Txt>
        <Pressable
        accessibilityRole="button"
          onPress={() => router.back()}
          accessibilityLabel="Fechar"
          className="h-10 w-10 items-center justify-center rounded-full bg-surface"
        >
          <X size={20} color={theme.ink} />
        </Pressable>
      </View>

      <Card className="mt-2 flex-row items-center">
        <Avatar who={s.me} size={48} />
        <View className="ml-3 flex-1">
          <Txt w="semibold">{user?.nome}</Txt>
          <Txt tone="muted" className="text-xs" numberOfLines={1}>
            {mode === "demo" ? "Modo demonstração" : user?.email}
          </Txt>
        </View>
      </Card>

      <SectionHeader title={s.parceiroAtivo ? "Seu espaço" : "Convidar para o espaço"} />
      {s.parceiroAtivo ? (
        <Card>
          <Txt tone="muted" className="text-sm">
            {s.nomes.eu} e {s.nomes.esposa} já estão conectados neste espaço.
          </Txt>
        </Card>
      ) : (
        <>
          <ConviteCard />
          {mode !== "demo" ? (
            <View className="mt-3">
              <EntrarEmOutroEspaco />
            </View>
          ) : null}
        </>
      )}

      <SectionHeader
        title="Cartões"
        action={form === "cartao" ? "Cancelar" : "+ Adicionar"}
        onAction={() => setForm(form === "cartao" ? null : "cartao")}
      />
      {form === "cartao" ? <EditorCartao onDone={() => setForm(null)} /> : null}
      {s.cards.map((c) =>
        editando === c.id ? (
          <EditorCartao key={c.id} card={c} onDone={() => setEditando(null)} />
        ) : (
          <View key={c.id} className="mb-2 flex-row items-center rounded-card bg-surface p-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar ${c.nome}`}
            onPress={() => setEditando(c.id)}
            className="flex-1 flex-row items-center"
          >
            <SeloCartao card={c} size={40} />
            <View className="ml-3 flex-1">
              <Txt w="semibold">
                {c.nome}
                {c.final ? ` · final ${c.final}` : ""}
              </Txt>
              <Txt tone="muted" className="text-xs">
                Cartão de {s.nomes[c.owner]} · toque para editar
              </Txt>
            </View>
          </Pressable>
            <Pressable
        accessibilityRole="button" onPress={() => s.removeCard(c.id)} accessibilityLabel={`Remover ${c.nome}`} className="p-2">
              <Trash2 size={18} color={theme.muted} />
            </Pressable>
          </View>
        ),
      )}

      <SectionHeader
        title="Contas fixas"
        action={form === "conta" ? "Cancelar" : "+ Adicionar"}
        onAction={() => setForm(form === "conta" ? null : "conta")}
      />
      {form === "conta" ? <NovaConta onDone={() => setForm(null)} /> : null}
      {s.bills.map((b) => (
        <ContaFixaLinha key={b.id} b={b} />
      ))}
      {s.bills.length === 0 && form !== "conta" ? (
        <Pressable
        accessibilityRole="button" onPress={() => setForm("conta")} className="flex-row items-center rounded-card bg-surface p-4">
          <Plus size={18} color={theme.soft} />
          <Txt tone="primary" className="ml-2">
            Adicione aluguel, luz, financiamento...
          </Txt>
        </Pressable>
      ) : null}

      <SectionHeader title="Meta da reserva" />
      <EditorMeta />

      <SectionHeader title="App no celular" />
      <InstalarApp />

      <SectionHeader title="Aparência" />
      <Card>
        {name !== "pastel" ? (
          <>
        <Txt w="semibold">Modo</Txt>
        <Txt tone="muted" className="mt-1 text-xs">
          "Do aparelho" segue o modo claro ou escuro do seu celular.
        </Txt>
        <View
          className="mt-3 flex-row rounded-full bg-surface-2 p-1"
          accessibilityRole="radiogroup"
          accessibilityLabel="Modo claro ou escuro"
        >
          {(
            [
              ["sistema", "Do aparelho", Smartphone],
              ["claro", "Claro", Sun],
              ["escuro", "Escuro", Moon],
            ] as const
          ).map(([m, rotulo, Icone]) => {
            const ativo = modo === m;
            return (
              <Pressable
                key={m}
                onPress={() => setModo(m)}
                accessibilityRole="radio"
                accessibilityState={{ selected: ativo, checked: ativo }}
                aria-checked={ativo}
                className={`flex-1 flex-row items-center justify-center rounded-full py-2.5 ${ativo ? "bg-primary" : ""}`}
              >
                <Icone size={15} color={ativo ? "#fff" : theme.ink} strokeWidth={ativo ? 2.5 : 1.8} />
                <Txt w={ativo ? "bold" : "medium"} tone={ativo ? "onPrimary" : "ink"} className="ml-1.5 text-xs">
                  {rotulo}
                </Txt>
              </Pressable>
            );
          })}
        </View>
          </>
        ) : null}
        <Txt w="semibold" className={name !== "pastel" ? "mt-4" : ""}>
          Cores
        </Txt>
        <View className="mt-2 flex-row gap-2">
          {(Object.keys(themes) as ThemeName[]).map((n) => (
            <Chip key={n} label={themes[n].label} active={name === n} onPress={() => setName(n)} />
          ))}
        </View>
      </Card>

      <View className="mt-8">
        <Button label="Sair da conta" variant="ghost" icon={<LogOut size={18} color={theme.ink} />} onPress={signOut} />
      </View>
    </Screen>
  );
}
