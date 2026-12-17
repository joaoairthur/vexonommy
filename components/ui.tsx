import { ReactNode } from "react";
import { Pressable, Text, TextProps, View } from "react-native";
import { useTheme } from "../lib/theme";
import { useStore } from "../lib/store";
import { brl } from "../lib/format";
import type { Who } from "../lib/types";

const family = {
  regular: "font-sans",
  medium: "font-sans-medium",
  semibold: "font-sans-semibold",
  bold: "font-sans-bold",
} as const;

const tones = {
  ink: "text-ink",
  muted: "text-muted",
  primary: "text-primary-soft",
  income: "text-income",
  expense: "text-expense",
  onPrimary: "text-white",
  dark: "text-neutral-900",
  /** cor do fundo da tela (texto sobre um fundo na cor do texto) */
  bg: "text-bg",
} as const;

interface TxtProps extends TextProps {
  w?: keyof typeof family;
  tone?: keyof typeof tones;
  className?: string;
}

/** Texto com a família Google Sans e cores semânticas do design system. */
export function Txt({ w = "regular", tone = "ink", className = "", ...rest }: TxtProps) {
  return <Text {...rest} className={`${family[w]} ${tones[tone]} ${className}`} />;
}

export function Avatar({ who, size = 44 }: { who: Who; size?: number }) {
  const { nomes } = useStore();
  const { claro, theme } = useTheme();
  // pastel: cores das pessoas são escuras o bastante para letra branca (≥ 4,5:1)
  const letraEscura = !claro;
  return (
    <View
      className={`items-center justify-center rounded-full ${who === "eu" ? "bg-eu" : "bg-esposa"}`}
      style={{ width: size, height: size }}
    >
      {/* claro: cores da pessoa são escuras -> letra branca; escuro: cores vivas -> letra escura */}
      <Txt w="bold" tone={letraEscura ? "dark" : "onPrimary"} style={{ fontSize: size * 0.42 }}>
        {(nomes[who] || "?").charAt(0).toUpperCase()}
      </Txt>
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const pastel = !!theme.pastel;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={active ? `${label}, selecionado` : label}
      accessibilityState={{ selected: !!active }}
      className={`rounded-full px-4 py-2 ${active ? "bg-primary" : pastel ? "border border-ink/80" : "bg-surface-2"}`}
    >
      <Txt w="semibold" tone={active ? "onPrimary" : pastel ? "ink" : "muted"} className="text-xs">
        {label}
      </Txt>
    </Pressable>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-card bg-surface p-4 ${className}`}>{children}</View>;
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  const { theme } = useTheme();
  const pastel = !!theme.pastel;
  return (
    <View className="mb-3 mt-6 flex-row items-center justify-between">
      <Txt w={pastel ? "bold" : "semibold"} className={pastel ? "flex-1 text-xl" : "text-lg"} style={pastel ? { letterSpacing: -0.5 } : undefined}>
        {title}
      </Txt>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="link">
          <Txt w="medium" tone="primary" className="text-sm">
            {action}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Barra de proporção usada nos resumos por pessoa e por cartão. */
export function Bar({ value, className = "bg-primary" }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View className="h-2 overflow-hidden rounded-full bg-surface-2">
      <View className={`h-2 rounded-full ${className}`} style={{ width: `${pct}%` }} />
    </View>
  );
}

/** Valor em reais com "R$" e centavos apagados, e o número inteiro em destaque. */
export function Valor({
  n,
  className = "text-5xl",
  cor,
  apagado,
}: {
  n: number;
  className?: string;
  /** cor do número (padrão: ink) */
  cor?: string;
  /** cor do R$ e dos centavos */
  apagado?: string;
}) {
  const { theme } = useTheme();
  const txt = brl(n).replace(/\u00a0/g, " ");
  const m = txt.match(/^(-?R\$\s?)(.*?)(,\d{2})$/);
  const forte = cor ?? theme.ink;
  const fraco = apagado ?? `${forte}66`;
  if (!m) return <Txt w="bold" className={className} style={{ color: forte }}>{txt}</Txt>;
  return (
    <Txt w="bold" className={className} style={{ color: forte, letterSpacing: -1 }} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={txt}>
      <Text style={{ color: fraco }}>{m[1].trim()}</Text>
      {m[2]}
      <Text style={{ color: fraco }}>{m[3]}</Text>
    </Txt>
  );
}
