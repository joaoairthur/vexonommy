import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Image, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../components/form";
import { Txt } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useTheme } from "../lib/theme";

const LOGO = require("../assets/logo.png");

function GoogleG() {
  return (
    <View className="h-6 w-6 items-center justify-center rounded-full bg-bg">
      <Txt w="bold" tone="onPrimary" className="text-sm">
        G
      </Txt>
    </View>
  );
}

export default function Login() {
  const { theme } = useTheme();
  const { mode, signInWithGoogle, signInDemo, error } = useAuth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [entrando, setEntrando] = useState(false);
  const [demo, setDemo] = useState(mode === "demo");
  const logoH = Math.min(height * 0.42, 340);

  async function google() {
    setEntrando(true);
    await signInWithGoogle();
    setEntrando(false);
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <LinearGradient
        colors={[`${theme.hero[0]}55`, `${theme.hero[2]}22`, "transparent"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: height * 0.6 }}
      />
      <View className="flex-1 items-center justify-center px-6">
        <Image
          source={LOGO}
          accessibilityLabel="vexonommy"
          style={{ height: logoH, width: logoH * 0.755 }}
          resizeMode="contain"
        />
        <Txt w="semibold" className="mt-6 text-center text-2xl">
          O dinheiro de vocês,{"\n"}num só lugar
        </Txt>
        <Txt tone="muted" className="mt-2 text-center text-sm">
          Cartões, contas fixas, reserva de emergência e quem gastou o quê.
        </Txt>
      </View>

      <View className="px-6">
        {mode === "supabase" ? (
          <Button label="Continuar com Google" variant="light" onPress={google} loading={entrando} icon={<GoogleG />} />
        ) : null}

        {demo ? (
          <>
            {mode === "demo" ? (
              <Txt tone="muted" className="mb-3 text-center text-xs">
                Modo demonstração: o login com Google aparece quando o Supabase estiver configurado.
              </Txt>
            ) : (
              <View className="h-3" />
            )}
            <Button label="Ver como João Arthur" variant={mode === "demo" ? "primary" : "ghost"} onPress={() => signInDemo("eu")} />
            <View className="h-3" />
            <Button label="Ver como Amanda" variant="ghost" onPress={() => signInDemo("esposa")} />
          </>
        ) : (
          <Pressable onPress={() => setDemo(true)} className="mt-4 items-center py-2">
            <Txt tone="muted" className="text-sm">
              Só quero conhecer · <Txt tone="primary" className="text-sm">ver demonstração</Txt>
            </Txt>
          </Pressable>
        )}

        {error ? (
          <Txt tone="expense" className="mt-3 text-center text-sm">
            {error}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}
