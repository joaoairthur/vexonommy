import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { Check, Copy, Send } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useAuth } from "../lib/auth";
import { compartilharConvite, linkConvite } from "../lib/convite";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";
import { Txt } from "./ui";

/** Cartão com código e link de convite para a segunda pessoa do espaço. */
export function ConviteCard({ destaque: _destaque = false }: { destaque?: boolean }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { inviteCode } = useStore();
  const [aviso, setAviso] = useState<string | null>(null);

  if (!inviteCode) return null;

  function avisar(t: string) {
    setAviso(t);
    setTimeout(() => setAviso(null), 2200);
  }

  async function enviar() {
    const r = await compartilharConvite(inviteCode!, user?.nome ?? "Alguém");
    if (r === "copiado") avisar("Link copiado. Cole no WhatsApp para enviar.");
  }

  async function copiarCodigo() {
    await Clipboard.setStringAsync(inviteCode!);
    avisar("Código copiado");
  }

  const conteudo = (
    <>
      <Txt w="semibold" tone="onPrimary" className="text-lg">
        Convide quem vai dividir com você
      </Txt>
      <Txt tone="onPrimary" className="mt-1 text-sm opacity-95">
        Mande o link. A pessoa entra com a conta Google dela e já cai no seu espaço.
      </Txt>

      <View className="mt-4 flex-row items-center rounded-2xl bg-black/30 px-4 py-3">
        <View className="flex-1">
          <Txt tone="onPrimary" className="text-[11px] opacity-95">
            Código do espaço
          </Txt>
          <Txt w="bold" tone="onPrimary" className="text-2xl tracking-[6px]">
            {inviteCode}
          </Txt>
        </View>
        <Pressable
        accessibilityRole="button"
          onPress={copiarCodigo}
          accessibilityLabel="Copiar código"
          className="h-11 w-11 items-center justify-center rounded-full bg-white/15"
        >
          <Copy size={18} color="#fff" />
        </Pressable>
      </View>

      <Pressable
        onPress={enviar}
        accessibilityRole="button"
        className="mt-3 flex-row items-center justify-center rounded-full bg-white py-3.5"
      >
        <Send size={18} color="#16141F" />
        <Txt w="semibold" tone="dark" className="ml-2">
          Enviar link de convite
        </Txt>
      </Pressable>

      <Txt tone="onPrimary" className="mt-2 text-center text-[11px] opacity-95" numberOfLines={1}>
        {linkConvite(inviteCode)}
      </Txt>

      {aviso ? (
        <View className="mt-2 flex-row items-center justify-center">
          <Check size={14} color="#fff" />
          <Txt tone="onPrimary" className="ml-1 text-xs">
            {aviso}
          </Txt>
        </View>
      ) : null}
    </>
  );

  return (
    <LinearGradient
      colors={theme.pastel ? ["#111111", "#222222"] : [theme.hero[0], theme.hero[1]]}
      // texto branco sempre sobre o degradê: contraste garantido no modo claro e no escuro
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 28, padding: 18 }}
    >
      {conteudo}
    </LinearGradient>
  );
}
