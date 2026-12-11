import type { Session } from "@supabase/supabase-js";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { supabase } from "./supabase";
import type { Who } from "./types";

WebBrowser.maybeCompleteAuthSession();

export interface AuthUser {
  id: string;
  email: string;
  nome: string;
  foto?: string;
}

interface AuthCtx {
  status: "loading" | "signedOut" | "signedIn";
  /** "demo" quando o Supabase não está configurado */
  mode: "supabase" | "demo";
  user: AuthUser | null;
  /** no modo demo: quem está usando */
  demoWho: Who;
  signInWithGoogle: () => Promise<void>;
  signInDemo: (who: Who) => void;
  signOut: () => Promise<void>;
  error: string | null;
}

const Ctx = createContext<AuthCtx | null>(null);

/** "joão arthur oliveira" → "João"; e-mail → parte antes do @ */
function primeiroNome(texto: string) {
  const p = texto.split("@")[0].trim().split(/\s+/)[0] || "Você";
  return p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1).toLocaleLowerCase("pt-BR");
}

function toUser(s: Session | null): AuthUser | null {
  if (!s) return null;
  const m = s.user.user_metadata ?? {};
  return {
    id: s.user.id,
    email: s.user.email ?? "",
    nome: primeiroNome(m.full_name || m.name || s.user.email || "Você"),
    foto: m.avatar_url || m.picture,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // demonstração: dados locais, mesmo com o Supabase configurado
  const [demoAtivo, setDemoAtivo] = useState(false);
  const demoRef = useRef(false);
  const mode = supabase && !demoAtivo ? "supabase" : "demo";
  const [status, setStatus] = useState<AuthCtx["status"]>(supabase ? "loading" : "signedOut");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [demoWho, setDemoWho] = useState<Who>("eu");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (demoRef.current) return;
      setUser(toUser(data.session));
      setStatus(data.session ? "signedIn" : "signedOut");
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (demoRef.current) return;
      setUser(toUser(session));
      setStatus(session ? "signedIn" : "signedOut");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signInWithGoogle() {
    if (!supabase) return;
    setError(null);
    try {
      if (Platform.OS === "web") {
        // na web o Supabase redireciona a página e lê a sessão na volta
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin + window.location.pathname },
        });
        return;
      }
      const redirectTo = makeRedirectUri({ scheme: "vexonommy", path: "auth" });
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) throw error ?? new Error("Sem URL de login");
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== "success") return;
      const code = new URL(res.url).searchParams.get("code");
      if (!code) throw new Error("O Google não devolveu o código de acesso");
      const { error: e2 } = await supabase.auth.exchangeCodeForSession(code);
      if (e2) throw e2;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar com o Google");
    }
  }

  function signInDemo(who: Who) {
    demoRef.current = true;
    setDemoAtivo(true);
    setDemoWho(who);
    setUser({
      id: `demo-${who}`,
      email: who === "eu" ? "joao@exemplo.com" : "amanda@exemplo.com",
      nome: who === "eu" ? "João Arthur" : "Amanda",
    });
    setStatus("signedIn");
  }

  async function signOut() {
    if (demoRef.current) {
      demoRef.current = false;
      setDemoAtivo(false);
    } else if (supabase) await supabase.auth.signOut();
    setUser(null);
    setStatus("signedOut");
  }

  return (
    <Ctx.Provider
      value={{ status, mode, user, demoWho, signInWithGoogle, signInDemo, signOut, error }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth fora do AuthProvider");
  return v;
}
