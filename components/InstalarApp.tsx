import AsyncStorage from "@react-native-async-storage/async-storage";
import { CircleCheck, Download, Share, SquarePlus, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useTheme } from "../lib/theme";
import { Card, Txt } from "./ui";

/** Evento que o Chrome/Android dispara quando o site pode ser instalado. */
interface PedidoInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// capturado o quanto antes: o evento chega uma vez só, logo que a página abre
let pedidoGuardado: PedidoInstalacao | null = null;
const ouvintes = new Set<() => void>();
if (Platform.OS === "web" && typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pedidoGuardado = e as PedidoInstalacao;
    ouvintes.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    pedidoGuardado = null;
    ouvintes.forEach((f) => f());
  });
}

const CHAVE_FECHADO = "vexonommy:instalar-fechado";

function jaInstalado() {
  if (Platform.OS !== "web" || typeof window === "undefined") return true; // app nativo: nada a instalar
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function ehIphone() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

/**
 * Cartão para instalar o vexonommy na tela inicial do celular.
 * - Android/Chrome: botão que abre a instalação.
 * - iPhone/iPad: passo a passo do Safari (Compartilhar → Adicionar à Tela de Início).
 * Some quando o app já está instalado. Com `dispensavel`, a pessoa pode fechar e ele não volta.
 */
export function InstalarApp({ dispensavel = false }: { dispensavel?: boolean }) {
  const { theme } = useTheme();
  const [, atualizar] = useState(0);
  const [fechado, setFechado] = useState(dispensavel); // espera ler o AsyncStorage antes de mostrar
  const [instalado, setInstalado] = useState(jaInstalado);

  useEffect(() => {
    const f = () => {
      atualizar((n) => n + 1);
      setInstalado(jaInstalado());
    };
    ouvintes.add(f);
    if (dispensavel)
      AsyncStorage.getItem(CHAVE_FECHADO)
        .then((v) => setFechado(v === "1"))
        .catch(() => setFechado(false));
    return () => {
      ouvintes.delete(f);
    };
  }, [dispensavel]);

  // em Ajustes: confirma que já está instalado em vez de deixar a seção vazia
  if (instalado && !dispensavel && Platform.OS === "web") {
    return (
      <Card className="mb-4">
        <View className="flex-row items-center">
          <CircleCheck size={20} color={theme.soft} />
          <View className="ml-3 flex-1">
            <Txt w="semibold">Instalado neste aparelho</Txt>
            <Txt tone="muted" className="mt-0.5 text-xs">
              Você está usando o vexonommy pela tela inicial. Para instalar em outro celular, abra o site nele.
            </Txt>
          </View>
        </View>
      </Card>
    );
  }
  if (instalado || fechado) return null;
  const iphone = ehIphone();
  // navegador de computador sem suporte a instalação: não mostra nada no Início
  if (!iphone && !pedidoGuardado && dispensavel) return null;

  const instalar = async () => {
    if (!pedidoGuardado) return;
    await pedidoGuardado.prompt();
    const r = await pedidoGuardado.userChoice;
    if (r.outcome === "accepted") setInstalado(true);
    pedidoGuardado = null;
    atualizar((n) => n + 1);
  };

  return (
    <Card className="mb-4">
      <View className="flex-row items-start">
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/20">
          <Download size={20} color={theme.soft} />
        </View>
        <View className="ml-3 flex-1">
          <Txt w="semibold">Instale o vexonommy no celular</Txt>
          <Txt tone="muted" className="mt-0.5 text-xs">
            Abre direto da tela inicial, em tela cheia, sem precisar entrar no site.
          </Txt>
        </View>
        {dispensavel ? (
          <Pressable
            onPress={() => {
              setFechado(true);
              AsyncStorage.setItem(CHAVE_FECHADO, "1").catch(() => {});
            }}
            accessibilityRole="button"
            accessibilityLabel="Fechar aviso de instalação"
            hitSlop={10}
            className="p-1"
          >
            <X size={18} color={theme.muted} />
          </Pressable>
        ) : null}
      </View>

      {pedidoGuardado ? (
        <Pressable
          onPress={instalar}
          accessibilityRole="button"
          className="mt-3 flex-row items-center justify-center rounded-full bg-primary py-3"
        >
          <Download size={16} color="#fff" />
          <Txt w="semibold" tone="onPrimary" className="ml-2">
            Instalar app
          </Txt>
        </Pressable>
      ) : iphone ? (
        <View className="mt-3 rounded-2xl bg-surface-2 p-3">
          <View className="flex-row items-center">
            <Txt w="bold" tone="primary" className="w-5">
              1
            </Txt>
            <Txt className="flex-1 text-sm">
              No Safari, toque em <Txt w="semibold">Compartilhar</Txt>
            </Txt>
            <Share size={18} color={theme.ink} />
          </View>
          <View className="mt-2.5 flex-row items-center">
            <Txt w="bold" tone="primary" className="w-5">
              2
            </Txt>
            <Txt className="flex-1 text-sm">
              Escolha <Txt w="semibold">Adicionar à Tela de Início</Txt>
            </Txt>
            <SquarePlus size={18} color={theme.ink} />
          </View>
          <View className="mt-2.5 flex-row items-center">
            <Txt w="bold" tone="primary" className="w-5">
              3
            </Txt>
            <Txt className="flex-1 text-sm">
              Toque em <Txt w="semibold">Adicionar</Txt>. Pronto, o gatinho aparece na sua tela.
            </Txt>
          </View>
        </View>
      ) : (
        <Txt tone="muted" className="mt-3 text-xs">
          Abra este site no celular (Chrome no Android ou Safari no iPhone) para instalar. No Chrome do computador, use o
          ícone de instalar na barra de endereço.
        </Txt>
      )}
    </Card>
  );
}
