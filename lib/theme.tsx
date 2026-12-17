import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Platform, useColorScheme, View } from "react-native";
import { vars } from "nativewind";
import type { Who } from "./types";

export type ThemeName = "pastel" | "neon" | "violeta";
/** telas que ganham um fundo próprio no tema pastel */
export type Tela = "inicio" | "gastos" | "graficos" | "reserva" | "importar";
/** claro, escuro ou seguir o aparelho */
export type Modo = "sistema" | "claro" | "escuro";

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
  /** true no modo claro */
  claro?: boolean;
  /** diagramação nova (vem do Pastel, hoje usada em todos os temas): fundos por tela e blocos coloridos com texto escuro */
  pastel?: {
    telas: Record<Tela, string>;
    /** amarelo do cartão principal */
    destaque: string;
    /** cores de fundo dos blocos (lavanda, pêssego, menta, azul) */
    blocos: [string, string, string, string];
  };
}

/** "126 34 206" -> "#7E22CE" (hex aceita sufixo de transparência, ex. #7E22CE33) */
/** Diagramação nova (a do Pastel) com as cores de cada tema: fundo único e blocos claros com texto escuro. */
const diagramacao = (fundo: string, blocos: [string, string, string, string]) => ({
  telas: { inicio: fundo, gastos: fundo, graficos: fundo, reserva: fundo, importar: fundo },
  destaque: blocos[0],
  blocos,
});

const hex = (rgb: string) => "#" + rgb.split(" ").map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();

/** Versão clara de uma paleta: fundos claros, texto escuro, cores mais fortes para manter contraste ≥ 4,5:1. */
function versaoClara(t: Theme, primario: string, primarioTexto: string, eu: string, esposa: string): Theme {
  return {
    ...t,
    claro: true,
    vars: {
      ...t.vars,
      "--bg": "246 245 250",
      "--surface": "255 255 255",
      "--surface-2": "236 234 243",
      "--line": "221 218 231",
      "--ink": "22 20 31",
      "--muted": "92 88 110",
      "--primary": primario,
      "--primary-soft": primarioTexto,
      "--income": "22 101 52",
      "--expense": "190 18 60",
      "--eu": eu,
      "--esposa": esposa,
    },
    primary: hex(primario),
    ink: "#16141F",
    muted: "#5C586E",
    bg: "#F6F5FA",
    surface: "#FFFFFF",
    soft: hex(primarioTexto),
    pessoa: { eu: hex(eu), esposa: hex(esposa) },
    pastel: t.pastel ? diagramacao("#F6F5FA", t.pastel.blocos) : undefined,
  };
}

export const themes: Record<ThemeName, Theme> = {
  pastel: {
    label: "Pastel",
    // contraste conferido (WCAG 2.1): textos ≥ 4,5:1 em todos os fundos das telas e blocos; ícones e marcas ≥ 3:1
    claro: true,
    vars: {
      "--bg": "244 244 246",
      "--surface": "255 255 255",
      "--surface-2": "236 236 231",
      "--line": "222 222 216",
      "--primary": "17 17 17",
      "--primary-soft": "17 17 17",
      "--primary-deep": "0 0 0",
      "--ink": "17 17 17",
      "--muted": "74 74 69",
      "--income": "15 90 42",
      "--expense": "17 17 17",
      "--eu": "95 91 208",
      "--esposa": "168 90 8",
    },
    hero: ["#B9A4FF", "#B9A4FF", "#A48CF5"],
    primary: "#111111",
    accent: "#111111",
    ink: "#111111",
    muted: "#4A4A45",
    bg: "#F4F4F6",
    surface: "#FFFFFF",
    soft: "#111111",
    pessoa: { eu: "#5F5BD0", esposa: "#A85A08" },
    pastel: {
      telas: { inicio: "#F4F4F6", gastos: "#F4F4F6", graficos: "#F4F4F6", reserva: "#F4F4F6", importar: "#F4F4F6" },
      destaque: "#B9A4FF",
      blocos: ["#B9A4FF", "#FFBE5C", "#A9CBFF", "#F5A8EE"],
    },
  },
  neon: {
    label: "Neon",
    vars: {
      "--bg": "6 6 8",
      "--surface": "19 18 25",
      "--surface-2": "31 29 41",
      "--line": "48 45 62",
      "--primary": "147 51 234",
      "--primary-soft": "201 155 255",
      "--primary-deep": "88 28 135",
      "--ink": "255 255 255",
      "--muted": "152 148 170",
      "--income": "74 222 128",
      "--expense": "251 113 133",
      "--eu": "181 123 255",
      "--esposa": "255 154 77",
    },
    hero: ["#7C3AED", "#B0228C", "#C2410C"],
    primary: "#9333EA",
    accent: "#FF8A3D",
    ink: "#FFFFFF",
    muted: "#9894AA",
    bg: "#060608",
    surface: "#131219",
    soft: "#C99BFF",
    pessoa: { eu: "#B57BFF", esposa: "#FF9A4D" },
    pastel: diagramacao("#060608", ["#C9A2FF", "#FFB27A", "#9ED8FF", "#FF9ECF"]),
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
      "--income": "74 222 128",
      "--expense": "251 113 133",
      "--eu": "167 139 250",
      "--esposa": "244 114 182",
    },
    hero: ["#7C3AED", "#6D28D9", "#4C1D95"],
    primary: "#7C3AED",
    accent: "#F472B6",
    ink: "#FFFFFF",
    muted: "#9494A6",
    bg: "#06060A",
    surface: "#14141B",
    soft: "#A78BFA",
    pessoa: { eu: "#A78BFA", esposa: "#F472B6" },
    pastel: diagramacao("#06060A", ["#B9A7FA", "#F9A8D4", "#A5C8FC", "#C4F1D9"]),
  },
};

const claros: Record<ThemeName, Theme> = {
  pastel: themes.pastel,
  neon: versaoClara(themes.neon, "126 34 206", "126 34 206", "126 34 206", "178 58 10"),
  violeta: versaoClara(themes.violeta, "109 40 217", "91 33 182", "91 33 182", "190 24 93"),
};

const CHAVE = "vexonommy:tema";

interface ThemeCtx {
  name: ThemeName;
  setName: (n: ThemeName) => void;
  modo: Modo;
  setModo: (m: Modo) => void;
  /** se o tema em uso agora é o claro */
  claro: boolean;
  theme: Theme;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setNameState] = useState<ThemeName>("neon");
  const [modo, setModoState] = useState<Modo>("escuro");
  const doAparelho = useColorScheme(); // "light" | "dark" | null
  // o pastel é só claro
  const claro = name === "pastel" || modo === "claro" || (modo === "sistema" && doAparelho === "light");
  const theme = claro ? claros[name] : themes[name];

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then((v) => {
        if (!v) return;
        const p = JSON.parse(v);
        if (p.name in themes) setNameState(p.name);
        if (["sistema", "claro", "escuro"].includes(p.modo)) setModoState(p.modo);
      })
      .catch(() => {});
  }, []);

  const salvar = (n: ThemeName, m: Modo) => AsyncStorage.setItem(CHAVE, JSON.stringify({ name: n, modo: m })).catch(() => {});
  const setName = (n: ThemeName) => (setNameState(n), salvar(n, modo));
  const setModo = (m: Modo) => (setModoState(m), salvar(name, m));

  // web: fundo da página, barra do navegador e controles nativos acompanham o tema
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.documentElement.style.colorScheme = claro ? "light" : "dark";
    document.body.style.backgroundColor = theme.bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.bg);
  }, [claro, theme.bg]);

  return (
    <Ctx.Provider value={{ name, setName, modo, setModo, claro, theme }}>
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
