import { createContext, ReactNode, useContext, useState } from "react";
import { View } from "react-native";
import { vars } from "nativewind";
import type { Who } from "./types";

export type ThemeName = "neon" | "violeta";

type Vars = Record<`--${string}`, string>;

export interface Theme {
  label: string;
  /** variáveis RGB consumidas pelos tokens do tailwind.config.js */
  vars: Vars;
  /** degradê do cartão principal (roxo → laranja, como o mascote) */
  hero: [string, string, string];
  /** cores em hex para ícones, SVG e gradientes (que não aceitam classes) */
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  bg: string;
  surface: string;
  soft: string;
  pessoa: Record<Who, string>;
}

export const themes: Record<ThemeName, Theme> = {
  neon: {
    label: "Neon",
    vars: {
      "--bg": "6 6 8",
      "--surface": "19 18 25",
      "--surface-2": "31 29 41",
      "--line": "48 45 62",
      "--primary": "168 85 247",
      "--primary-soft": "201 155 255",
      "--primary-deep": "88 28 135",
      "--ink": "255 255 255",
      "--muted": "152 148 170",
      "--eu": "181 123 255",
      "--esposa": "255 154 77",
    },
    hero: ["#7C3AED", "#C2259B", "#F2711C"],
    primary: "#A855F7",
    accent: "#FF8A3D",
    ink: "#FFFFFF",
    muted: "#9894AA",
    bg: "#060608",
    surface: "#131219",
    soft: "#C99BFF",
    pessoa: { eu: "#B57BFF", esposa: "#FF9A4D" },
  },
  violeta: {
    label: "Violeta",
    vars: {
      "--bg": "6 6 10",
      "--surface": "20 20 27",
      "--surface-2": "32 32 42",
      "--line": "44 44 58",
      "--primary": "124 58 237",
      "--primary-soft": "167 139 250",
      "--primary-deep": "76 29 149",
      "--ink": "255 255 255",
      "--muted": "148 148 166",
      "--eu": "167 139 250",
      "--esposa": "244 114 182",
    },
    hero: ["#A78BFA", "#7C3AED", "#4C1D95"],
    primary: "#7C3AED",
    accent: "#F472B6",
    ink: "#FFFFFF",
    muted: "#9494A6",
    bg: "#06060A",
    surface: "#14141B",
    soft: "#A78BFA",
    pessoa: { eu: "#A78BFA", esposa: "#F472B6" },
  },
};

interface ThemeCtx {
  name: ThemeName;
  setName: (n: ThemeName) => void;
  theme: Theme;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<ThemeName>("neon");
  const theme = themes[name];
  return (
    <Ctx.Provider value={{ name, setName, theme }}>
      <View className="flex-1 bg-bg" style={vars(theme.vars)}>
        {children}
      </View>
    </Ctx.Provider>
  );
}

export function useTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTheme fora do ThemeProvider");
  return v;
}
