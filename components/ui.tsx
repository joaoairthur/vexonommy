import { ReactNode } from "react";
import { Pressable, Text, TextProps, View } from "react-native";
import { useTheme } from "../lib/theme";
import { useStore } from "../lib/store";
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
  const { claro } = useTheme();
  return (
    <View
      className={`items-center justify-center rounded-full ${who === "eu" ? "bg-eu" : "bg-esposa"}`}
      style={{ width: size, height: size }}
    >
      {/* claro: cores da pessoa são escuras -> letra branca; escuro: cores vivas -> letra escura */}
      <Txt w="bold" tone={claro ? "onPrimary" : "dark"} style={{ fontSize: size * 0.42 }}>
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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={active ? `${label}, selecionado` : label}
      accessibilityState={{ selected: !!active }}
      className={`rounded-full px-4 py-2 ${active ? "bg-primary" : "bg-surface-2"}`}
    >
      <Txt w="semibold" tone={active ? "onPrimary" : "muted"} className="text-xs">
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
  return (
    <View className="mb-3 mt-6 flex-row items-center justify-between">
      <Txt w="semibold" className="text-lg">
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
