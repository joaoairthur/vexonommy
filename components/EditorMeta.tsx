import { useEffect, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { brl, currentMonth, monthLabel } from "../lib/format";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import { Card, Chip, Txt } from "./ui";

const ATALHOS = [15000, 30000, 50000, 80000];

/** "50.000,00" ou "50000" -> 50000 */
function lerValor(txt: string) {
  const limpo = txt.replace(/[^\d,.]/g, "");
  if (!limpo) return NaN;
  const n = limpo.includes(",") ? Number(limpo.replace(/\./g, "").replace(",", ".")) : Number(limpo.replace(/\./g, ""));
  return Number.isFinite(n) ? n : NaN;
}

const paraTexto = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** digita só números e vira MM/AAAA */
function mascaraMes(txt: string) {
  const d = txt.replace(/\D/g, "").slice(0, 6);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}

/** "12/2027" -> "2027-12" (ou null se inválido) */
function lerMes(txt: string) {
  const m = /^(\d{2})\/(\d{4})$/.exec(txt);
  if (!m) return null;
  const mes = Number(m[1]);
  if (mes < 1 || mes > 12) return null;
  return `${m[2]}-${m[1]}`;
}

const mesParaTexto = (key: string | null) => (key ? `${key.slice(5, 7)}/${key.slice(0, 4)}` : "");

/** Meta da reserva: valor e prazo digitados pela pessoa, com atalhos. */
export function EditorMeta() {
  const { reserva, setMeta, setMetaMes } = useStore();
  const { theme } = useTheme();
  const [valor, setValor] = useState(paraTexto(reserva.meta));
  const [mes, setMes] = useState(mesParaTexto(reserva.metaMes));
  const [erroValor, setErroValor] = useState<string | null>(null);
  const [erroMes, setErroMes] = useState<string | null>(null);

  // se a outra pessoa mudar a meta, o campo acompanha
  useEffect(() => setValor(paraTexto(reserva.meta)), [reserva.meta]);
  useEffect(() => setMes(mesParaTexto(reserva.metaMes)), [reserva.metaMes]);

  function salvarValor() {
    const n = lerValor(valor);
    if (!Number.isFinite(n) || n <= 0) return setErroValor("Digite um valor maior que zero.");
    if (n > 100000000) return setErroValor("Valor alto demais.");
    setErroValor(null);
    const r = Math.round(n * 100) / 100;
    setValor(paraTexto(r));
    if (r !== reserva.meta) setMeta(r);
  }

  function salvarMes() {
    if (!mes) {
      setErroMes(null);
      if (reserva.metaMes) setMetaMes(null);
      return;
    }
    const k = lerMes(mes);
    if (!k) return setErroMes("Use mês e ano, por exemplo 12/2027.");
    if (k < currentMonth()) return setErroMes("Escolha este mês ou um mês futuro.");
    setErroMes(null);
    if (k !== reserva.metaMes) setMetaMes(k);
  }

  return (
    <Card>
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        Quanto vocês querem guardar
      </Txt>
      <View className={`flex-row items-center rounded-2xl bg-surface-2 px-4 ${erroValor ? "border border-expense" : ""}`}>
        <Txt w="bold" tone="muted" className="text-xl">
          R$
        </Txt>
        <TextInput
          value={valor}
          onChangeText={(t) => (setValor(t), setErroValor(null))}
          onBlur={salvarValor}
          onSubmitEditing={salvarValor}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={16}
          accessibilityLabel="Valor da meta da reserva, em reais"
          placeholder="0,00"
          placeholderTextColor={theme.muted}
          className="ml-2 flex-1 py-3 font-inter-bold text-2xl text-ink"
        />
      </View>
      {erroValor ? (
        <Txt tone="expense" className="mt-1.5 text-xs" accessibilityLiveRegion="polite">
          {erroValor}
        </Txt>
      ) : null}
      <View className="mt-3 flex-row flex-wrap gap-2">
        {ATALHOS.map((m) => (
          <Chip
            key={m}
            label={brl(m)}
            active={reserva.meta === m}
            onPress={() => {
              setErroValor(null);
              setValor(paraTexto(m));
              setMeta(m);
            }}
          />
        ))}
      </View>
      <Txt tone="muted" className="mt-3 text-xs">
        Uma referência comum é guardar de 3 a 6 meses dos gastos de vocês.
      </Txt>

      <Txt w="medium" tone="muted" className="mb-1.5 mt-5 text-xs">
        Até quando (mês e ano, opcional)
      </Txt>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={mes}
          onChangeText={(t) => (setMes(mascaraMes(t)), setErroMes(null))}
          onBlur={salvarMes}
          onSubmitEditing={salvarMes}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={7}
          placeholder="MM/AAAA"
          placeholderTextColor={theme.muted}
          accessibilityLabel="Mês e ano para atingir a meta, no formato mês barra ano"
          style={{ minWidth: 0 }}
          className={`flex-1 rounded-2xl bg-surface-2 px-4 py-3.5 font-inter-semibold text-base text-ink ${erroMes ? "border border-expense" : ""}`}
        />
        {reserva.metaMes ? (
          <Pressable
            onPress={() => {
              setMes("");
              setErroMes(null);
              setMetaMes(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Remover prazo da meta"
            className="rounded-2xl bg-surface-2 px-4 py-3.5"
          >
            <Txt w="semibold" className="text-sm">
              Sem prazo
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {erroMes ? (
        <Txt tone="expense" className="mt-1.5 text-xs" accessibilityLiveRegion="polite">
          {erroMes}
        </Txt>
      ) : null}

      {reserva.metaMes ? (
        <View className="mt-4 rounded-2xl bg-primary/15 p-3" accessibilityLiveRegion="polite">
          {reserva.porMes ? (
            <>
              <Txt className="text-sm">
                Para chegar em <Txt w="semibold">{brl(reserva.meta)}</Txt> até{" "}
                <Txt w="semibold">{monthLabel(reserva.metaMes).toLowerCase()}</Txt>, guardem
              </Txt>
              <Txt w="bold" tone="primary" className="mt-1 text-xl">
                {brl(reserva.porMes)} por mês
              </Txt>
              <Txt tone="muted" className="mt-1 text-xs">
                {reserva.mesesAtePrazo} {reserva.mesesAtePrazo === 1 ? "mês" : "meses"}, contando este. Faltam{" "}
                {brl(Math.max(0, reserva.meta - reserva.saldo))}.
              </Txt>
            </>
          ) : (
            <Txt w="semibold" className="text-sm">
              Meta atingida. Vocês já têm {brl(reserva.saldo)} guardados.
            </Txt>
          )}
        </View>
      ) : null}
    </Card>
  );
}
