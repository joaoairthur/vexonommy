import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { Copy, LogOut, Plus, Trash2, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import { CategoryIcon } from "../components/CategoryIcon";
import { Button, Field } from "../components/form";
import { Screen } from "../components/Screen";
import { Avatar, Card, Chip, SectionHeader, Txt } from "../components/ui";
import { useAuth } from "../lib/auth";
import { brl, parseValor } from "../lib/format";
import { useStore } from "../lib/store";
import { themes, ThemeName, useTheme } from "../lib/theme";
import { CATEGORIES, type Category, type Who } from "../lib/types";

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

function NovoCartao({ onDone }: { onDone: () => void }) {
  const { addCard, me } = useStore();
  const [nome, setNome] = useState("");
  const [final, setFinal] = useState("");
  const [dono, setDono] = useState<Who>(me);
  const ok = nome.trim() && /^\d{4}$/.test(final);
  return (
    <Card className="mb-3">
      <Field label="Banco ou nome do cartão" value={nome} onChangeText={setNome} placeholder="Ex.: Nubank" />
      <Field label="Últimos 4 dígitos" value={final} onChangeText={setFinal} keyboardType="number-pad" maxLength={4} placeholder="1234" />
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        De quem é
      </Txt>
      <SeletorPessoa value={dono} onChange={setDono} />
      <Button
        label="Salvar cartão"
        disabled={!ok}
        onPress={async () => {
          await addCard({ nome: nome.trim(), final, owner: dono });
          onDone();
        }}
      />
    </Card>
  );
}

function NovaConta({ onDone }: { onDone: () => void }) {
  const { addBill, me } = useStore();
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("");
  const [cat, setCat] = useState<Category>("Moradia");
  const [quem, setQuem] = useState<Who>(me);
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
      <Button
        label="Salvar conta fixa"
        disabled={!ok}
        onPress={async () => {
          await addBill({ nome: nome.trim(), amount: v, dueDay: d, category: cat, payer: quem });
          onDone();
        }}
      />
    </Card>
  );
}

export default function Ajustes() {
  const router = useRouter();
  const { name, setName } = useTheme();
  const { user, signOut, mode } = useAuth();
  const s = useStore();
  const [form, setForm] = useState<"cartao" | "conta" | null>(null);
  const [copiado, setCopiado] = useState(false);
  const { theme } = useTheme();

  async function copiar() {
    if (!s.inviteCode) return;
    await Clipboard.setStringAsync(s.inviteCode);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <Screen>
      <View className="mb-2 flex-row items-center justify-between">
        <Txt w="bold" className="text-3xl">
          Ajustes
        </Txt>
        <Pressable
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

      <SectionHeader title="Convidar para o espaço" />
      <Card>
        <Txt tone="muted" className="text-sm">
          {s.parceiroAtivo
            ? `${s.nomes.eu} e ${s.nomes.esposa} já estão conectados.`
            : "Envie este código. A pessoa entra com a conta Google dela e digita o código para ver tudo junto com você."}
        </Txt>
        <View className="mt-3 flex-row items-center">
          <Txt w="bold" className="flex-1 text-3xl tracking-[6px]">
            {s.inviteCode ?? "------"}
          </Txt>
          <Pressable onPress={copiar} className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-surface-2">
            <Copy size={18} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() =>
              s.inviteCode &&
              Share.share({ message: `Entre no meu espaço no vexonommy com o código ${s.inviteCode}` })
            }
            className="rounded-full bg-primary px-4 py-3"
          >
            <Txt w="semibold" tone="onPrimary" className="text-sm">
              Enviar
            </Txt>
          </Pressable>
        </View>
        {copiado ? (
          <Txt tone="income" className="mt-2 text-xs">
            Código copiado
          </Txt>
        ) : null}
      </Card>

      <SectionHeader
        title="Cartões"
        action={form === "cartao" ? "Cancelar" : "+ Adicionar"}
        onAction={() => setForm(form === "cartao" ? null : "cartao")}
      />
      {form === "cartao" ? <NovoCartao onDone={() => setForm(null)} /> : null}
      {s.cards.map((c) => (
        <View key={c.id} className="mb-2 flex-row items-center rounded-card bg-surface p-3">
          <Avatar who={c.owner} size={36} />
          <View className="ml-3 flex-1">
            <Txt w="semibold">
              {c.nome} · final {c.final}
            </Txt>
            <Txt tone="muted" className="text-xs">
              Cartão de {s.nomes[c.owner]}
            </Txt>
          </View>
          <Pressable onPress={() => s.removeCard(c.id)} accessibilityLabel={`Remover ${c.nome}`} className="p-2">
            <Trash2 size={18} color={theme.muted} />
          </Pressable>
        </View>
      ))}

      <SectionHeader
        title="Contas fixas"
        action={form === "conta" ? "Cancelar" : "+ Adicionar"}
        onAction={() => setForm(form === "conta" ? null : "conta")}
      />
      {form === "conta" ? <NovaConta onDone={() => setForm(null)} /> : null}
      {s.bills.map((b) => (
        <View key={b.id} className="mb-2 flex-row items-center rounded-card bg-surface p-3">
          <CategoryIcon category={b.category} size={40} />
          <View className="ml-3 flex-1">
            <Txt w="semibold">{b.nome}</Txt>
            <Txt tone="muted" className="text-xs">
              {brl(b.amount)} · dia {b.dueDay} · {s.nomes[b.payer]}
            </Txt>
          </View>
          <Pressable onPress={() => s.removeBill(b.id)} accessibilityLabel={`Remover ${b.nome}`} className="p-2">
            <Trash2 size={18} color={theme.muted} />
          </Pressable>
        </View>
      ))}
      {s.bills.length === 0 && form !== "conta" ? (
        <Pressable onPress={() => setForm("conta")} className="flex-row items-center rounded-card bg-surface p-4">
          <Plus size={18} color={theme.soft} />
          <Txt tone="primary" className="ml-2">
            Adicione aluguel, luz, financiamento...
          </Txt>
        </Pressable>
      ) : null}

      <SectionHeader title="Meta da reserva" />
      <Card>
        <Txt w="bold" className="text-2xl">
          {brl(s.reserva.meta)}
        </Txt>
        <View className="mt-3 flex-row flex-wrap gap-2">
          {[15000, 30000, 50000, 80000].map((m) => (
            <Chip key={m} label={brl(m)} active={s.reserva.meta === m} onPress={() => s.setMeta(m)} />
          ))}
        </View>
        <Txt tone="muted" className="mt-3 text-xs">
          Uma referência comum é guardar de 3 a 6 meses dos gastos de vocês.
        </Txt>
      </Card>

      <SectionHeader title="Aparência" />
      <View className="flex-row gap-2">
        {(Object.keys(themes) as ThemeName[]).map((n) => (
          <Chip key={n} label={themes[n].label} active={name === n} onPress={() => setName(n)} />
        ))}
      </View>

      <View className="mt-8">
        <Button label="Sair da conta" variant="ghost" icon={<LogOut size={18} color="#fff" />} onPress={signOut} />
      </View>
    </Screen>
  );
}
