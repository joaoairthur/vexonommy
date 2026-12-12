import { useEffect, useState } from "react";
import { TextInput, View } from "react-native";
import { conviteGuardado, limparConvite } from "../lib/convite";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import { Button } from "./form";
import { Card, Txt } from "./ui";

/**
 * Para quem criou um espaço sozinho e depois recebeu o convite da outra pessoa:
 * entra no espaço dela levando junto cartões, compras, contas e reserva.
 */
export function EntrarEmOutroEspaco() {
  const s = useStore();
  const { theme } = useTheme();
  const [codigo, setCodigo] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);

  // se a pessoa abriu o link de convite, o código já vem preenchido
  useEffect(() => {
    conviteGuardado()
      .then((c) => {
        if (c && c !== s.inviteCode) setCodigo(c);
      })
      .catch(() => {});
  }, [s.inviteCode]);

  const limpo = codigo.trim().toUpperCase();
  const valido = /^[A-Z0-9]{6}$/.test(limpo);

  async function entrar() {
    if (!valido) return setErro("O código tem 6 letras ou números, por exemplo 2ECFE1.");
    if (limpo === s.inviteCode) return setErro("Esse é o código do seu próprio espaço.");
    if (!confirmar) return setConfirmar(true);
    setCarregando(true);
    setErro(null);
    try {
      const e = await s.joinCouple(limpo);
      if (e) {
        setErro(e);
        setConfirmar(false);
        return;
      }
      await limparConvite();
      setFeito(true);
    } finally {
      setCarregando(false);
    }
  }

  if (feito) {
    return (
      <Card>
        <Txt w="semibold">Pronto, vocês estão no mesmo espaço.</Txt>
        <Txt tone="muted" className="mt-1 text-sm">
          Seus cartões, compras, contas e reserva vieram junto.
        </Txt>
      </Card>
    );
  }

  return (
    <Card>
      <Txt w="semibold">Recebeu um convite?</Txt>
      <Txt tone="muted" className="mt-1 text-xs">
        Se a outra pessoa já criou o espaço de vocês, digite o código dela para entrar. Seus cartões, compras,
        contas e reserva vão junto, marcados como seus.
      </Txt>
      <TextInput
        value={codigo}
        onChangeText={(t) => (setCodigo(t.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6)), setErro(null), setConfirmar(false))}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={6}
        placeholder="Código do convite"
        placeholderTextColor={theme.muted}
        accessibilityLabel="Código do convite da outra pessoa"
        className="mt-3 rounded-2xl bg-surface-2 px-4 py-3.5 font-inter-bold text-lg tracking-widest text-ink"
      />
      {erro ? (
        <Txt tone="expense" className="mt-2 text-xs" accessibilityLiveRegion="polite">
          {erro}
        </Txt>
      ) : null}
      {confirmar ? (
        <Txt className="mt-3 text-sm" accessibilityLiveRegion="polite">
          Você vai sair do seu espaço atual e entrar no espaço {limpo}, levando seus dados junto. Toque de novo para
          confirmar.
        </Txt>
      ) : null}
      <View className="mt-3">
        <Button
          label={confirmar ? "Confirmar e entrar" : "Entrar no espaço"}
          onPress={entrar}
          loading={carregando}
          disabled={!valido}
        />
      </View>
    </Card>
  );
}
