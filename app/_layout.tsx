import type React from "react";
import "../global.css";
import {
  GoogleSans_400Regular,
  GoogleSans_500Medium,
  GoogleSans_600SemiBold,
  GoogleSans_700Bold,
  useFonts,
} from "@expo-google-fonts/google-sans";
import { Stack, useRouter, useSegments } from "expo-router";
import { NovaSenha } from "../components/LoginEmail";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, Image, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../lib/auth";
import { capturarConviteDaUrl } from "../lib/convite";
import { useDesktop } from "../lib/layout";

// guarda o código do link de convite antes do login com o Google
capturarConviteDaUrl();
import { StoreProvider, useStore } from "../lib/store";
import { ThemeProvider, useTheme } from "../lib/theme";

/** Leva para login, criação do casal ou app, conforme o estado. */
function Portao() {
  const { status, recuperando } = useAuth();
  const { ready, needsCouple } = useStore();
  const segments = useSegments();
  const router = useRouter();
  const raiz = segments[0] as string | undefined;

  useEffect(() => {
    if (status === "loading") return;
    // 404 e /_sitemap aparecem para todo mundo, logado ou não
    if (raiz === "+not-found" || raiz === "_sitemap") return;
    if (status === "signedOut") {
      if (raiz !== "login") router.replace("/login");
      return;
    }
    if (!ready) return;
    if (needsCouple) {
      if (raiz !== "casal") router.replace("/casal");
      return;
    }
    if (raiz === "login" || raiz === "casal" || raiz === "auth") router.replace("/");
  }, [status, ready, needsCouple, raiz, router]);

  const naoEncontrado = raiz === "+not-found" || raiz === "_sitemap";
  const carregando = !naoEncontrado && (status === "loading" || (status === "signedIn" && !ready));
  if (recuperando) return <NovaSenha />;
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ animation: "fade" }} />
        <Stack.Screen name="casal" options={{ animation: "fade" }} />
        <Stack.Screen name="ajustes" options={{ presentation: "modal" }} />
        <Stack.Screen name="+not-found" />
        <Stack.Screen name="_sitemap" />
      </Stack>
      {carregando ? (
        <View className="absolute inset-0 items-center justify-center bg-bg">
          <Image source={require("../assets/mascot.png")} style={{ width: 150, height: 150 }} resizeMode="contain" />
          <ActivityIndicator className="mt-6" color="#C99BFF" />
        </View>
      ) : null}
    </>
  );
}

/** Desktop/tablet: o app fica numa coluna central com largura de celular (barra de abas inclusa). */
function Coluna({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const { theme, claro } = useTheme();
  const desktop = useDesktop();
  const raiz = useSegments()[0] as string | undefined;
  // no computador, o app logado usa a tela toda (barra lateral); criação do espaço segue em coluna
  const telaToda = desktop && (raiz === "(tabs)" || raiz === "ajustes" || raiz === "login" || raiz === undefined);
  const largo = width > 640;
  if (!largo) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: claro ? "#E9E7F0" : "#000000", alignItems: "center" }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: telaToda ? undefined : 480,
          backgroundColor: theme.bg,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: claro ? "#DDDAE7" : "#1E1C28",
          overflow: "hidden",
        }}
      >
        {children}
      </View>
    </View>
  );
}

function BarraStatus() {
  const { claro } = useTheme();
  return <StatusBar style={claro ? "dark" : "light"} />;
}

export default function RootLayout() {
  const [loaded] = useFonts({ GoogleSans_400Regular, GoogleSans_500Medium, GoogleSans_600SemiBold, GoogleSans_700Bold });
  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <StoreProvider>
            <BarraStatus />
            <Coluna>
              <Portao />
            </Coluna>
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
