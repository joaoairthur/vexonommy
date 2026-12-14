import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Image, Linking, Platform, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../components/form";
import { SeusArquivos } from "../components/SeusArquivos";
import { Txt } from "../components/ui";
import { LoginEmail } from "../components/LoginEmail";
import { useAuth } from "../lib/auth";
import { useDesktop } from "../lib/layout";
import { useTheme } from "../lib/theme";

const LOGO = require("../assets/logo.png");

const SITE = "https://vexonommy.vercel.app";

/** Na web abre a página do próprio site; no app nativo, abre no navegador. */
function abrir(caminho: string) {
  if (Platform.OS === "web") window.location.assign(caminho);
  else Linking.openURL(SITE + caminho);
}

const RECURSOS: [string, string][] = [
  ["Cartões de cada um", "Separe os gastos por cartão e por pessoa, com total do mês de cada fatura."],
  ["Contas fixas", "Aluguel, luz, internet e financiamento com vencimento e marcação de paga."],
  ["Importar a fatura", "Envie os prints da fatura, revise os lançamentos e escolha a finalidade."],
  ["Gráficos por finalidade", "Supermercado, combustível, iFood e mais, em gráficos 3D por mês e por pessoa."],
  ["Reserva de emergência", "Meta, quanto cada um guardou e quantos meses de gastos ela cobre."],
  ["Espaço a dois", "Convide uma pessoa com um código e vejam tudo juntos, em tempo real."],
];

function GoogleG() {
  return (
    <View className="h-6 w-6 items-center justify-center rounded-full bg-neutral-900">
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
  const logoH = Math.min(height * 0.3, 260);
  const desktop = useDesktop();

  async function google() {
    setEntrando(true);
    await signInWithGoogle();
    setEntrando(false);
  }

  const marca = (
    <View className={desktop ? "items-start" : "items-center"}>
      <Image
        source={LOGO}
        accessibilityLabel="vexonommy"
        style={{ height: desktop ? 180 : logoH, width: desktop ? 180 : logoH, marginLeft: desktop ? -16 : 0 }}
        resizeMode="contain"
      />
      <Txt w="bold" className={`mt-2 tracking-tight ${desktop ? "text-5xl" : "text-center text-4xl"}`}>
        vexonommy
      </Txt>
      <Txt w="semibold" className={`mt-5 ${desktop ? "text-3xl" : "text-center text-2xl"}`}>
        O dinheiro de vocês,{"\n"}num só lugar
      </Txt>
      <Txt tone="muted" className={`mb-8 mt-2 ${desktop ? "max-w-md text-base" : "text-center text-sm"}`}>
        App gratuito para organizar as finanças de duas pessoas: cartões, contas fixas, reserva de emergência e
        quem gastou o quê.
      </Txt>
    </View>
  );

  const acesso = (
    <>
      {mode === "supabase" ? (
        <>
          <Button label="Continuar com Google" variant="light" onPress={google} loading={entrando} icon={<GoogleG />} />
          <LoginEmail />
        </>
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
        <Pressable accessibilityRole="button" onPress={() => setDemo(true)} className="mt-4 items-center py-2">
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
    </>
  );

  const recursos = (
    <>
      <Txt w="semibold" className={`mb-3 text-lg ${desktop ? "mt-2" : "mt-12"}`}>
        O que o vexonommy faz
      </Txt>
      <View className={desktop ? "flex-row flex-wrap gap-3" : ""}>
        {RECURSOS.map(([titulo, texto]) => (
          <View
            key={titulo}
            className={`rounded-card bg-surface p-4 ${desktop ? "" : "mb-2"}`}
            style={desktop ? { width: "48%", flexGrow: 1 } : undefined}
          >
            <Txt w="semibold">{titulo}</Txt>
            <Txt tone="muted" className="mt-1 text-sm">
              {texto}
            </Txt>
          </View>
        ))}
      </View>
    </>
  );

  const privacidade = (
    <>
      <View className="mt-4">
        <SeusArquivos />
      </View>
      <Txt tone="muted" className="mt-3 text-xs">
        Entrando com o Google, usamos só seu nome, e-mail e foto para identificar você. Não acessamos Gmail, Drive
        nem contatos.
      </Txt>
    </>
  );

  const links = (
    <View className="mt-8 flex-row justify-center gap-6">
      <Pressable onPress={() => abrir("/privacidade.html")} accessibilityRole="link">
        <Txt tone="primary" className="text-sm">
          Política de Privacidade
        </Txt>
      </Pressable>
      <Pressable onPress={() => abrir("/termos.html")} accessibilityRole="link">
        <Txt tone="primary" className="text-sm">
          Termos de Uso
        </Txt>
      </Pressable>
    </View>
  );

  return (
    <View className="flex-1 bg-bg">
      <LinearGradient
        colors={[`${theme.hero[0]}55`, `${theme.hero[2]}22`, "transparent"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: height * 0.6 }}
      />
      {desktop ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 48, paddingHorizontal: 48 }}>
          <View className="w-full flex-row items-start gap-16 self-center" style={{ maxWidth: 1120 }}>
            <View className="flex-1">
              {marca}
              {recursos}
            </View>
            <View style={{ width: 420 }}>
              <View className="rounded-hero border border-line bg-surface p-8">
                <Txt w="bold" className="mb-1 text-2xl">
                  Entrar
                </Txt>
                <Txt tone="muted" className="mb-6 text-sm">
                  Use sua conta Google ou seu e-mail.
                </Txt>
                {acesso}
              </View>
              {privacidade}
              {links}
            </View>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32, paddingHorizontal: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {marca}
          {acesso}
          {recursos}
          {privacidade}
          {links}
        </ScrollView>
      )}
    </View>
  );
}
