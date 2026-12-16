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
  /** login com e-mail e senha; devolve uma mensagem para mostrar (ou null se entrou) */
  entrarComEmail: (email: string, senha: string) => Promise<string | null>;
  criarContaComEmail: (nome: string, email: string, senha: string) => Promise<string | null>;
  esqueciSenha: (email: string) => Promise<string | null>;
  trocarSenha: (senha: string) => Promise<string | null>;
  /** true quando a pessoa abriu o link de "esqueci a senha" */
  recuperando: boolean;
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
  const [recuperando, setRecuperando] = useState(false);

  const voltarPara = () =>
    Platform.OS === "web" ? window.location.origin + "/login" : makeRedirectUri({ scheme: "vexonommy", path: "login" });

  /** mensagens de erro sem revelar se um e-mail tem conta (evita descobrir contas alheias) */
  function traduzir(e: { message?: string; code?: string } | null): string | null {
    if (!e) return null;
    const c = e.code ?? "";
    const m = (e.message ?? "").toLowerCase();
    if (c === "invalid_credentials" || m.includes("invalid login")) return "E-mail ou senha incorretos.";
    if (c === "email_not_confirmed") return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
    if (c === "weak_password" || m.includes("password"))
      return "Senha fraca. Use 10+ caracteres, com letra maiúscula, minúscula e número, e que você não use em outro lugar.";
    if (c === "over_request_rate_limit" || c === "over_email_send_rate_limit" || m.includes("rate"))
      return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    return "Não deu certo agora. Tente de novo.";
  }

  const senhaValida = (s: string) => s.length >= 10 && /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s);

  async function entrarComEmail(email: string, senha: string) {
    if (!supabase) return "Login indisponível.";
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
    return traduzir(error);
  }

  async function criarContaComEmail(nome: string, email: string, senha: string) {
    if (!supabase) return "Login indisponível.";
    if (!senhaValida(senha)) return "A senha precisa ter 10+ caracteres, com letra maiúscula, minúscula e número.";
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password: senha,
      options: { data: { full_name: nome.trim().slice(0, 60) }, emailRedirectTo: voltarPara() },
    });
    if (error) return traduzir(error);
    // mesma resposta exista ou não a conta, para não revelar quem usa o app
    if (!data.session) return "CONFIRME";
    return null;
  }

  async function esqueciSenha(email: string) {
    if (!supabase) return "Login indisponível.";
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: voltarPara() });
    return error && !(error.code ?? "").includes("rate") ? null : traduzir(error);
  }

  async function trocarSenha(senha: string) {
    if (!supabase) return "Login indisponível.";
    if (!senhaValida(senha)) return "A senha precisa ter 10+ caracteres, com letra maiúscula, minúscula e número.";
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (!error) setRecuperando(false);
    return traduzir(error);
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (demoRef.current) return;
      setUser(toUser(data.session));
      setStatus(data.session ? "signedIn" : "signedOut");
    });
    const { data } = supabase.auth.onAuthStateChange((evento, session) => {
      if (demoRef.current) return;
      if (evento === "PASSWORD_RECOVERY") setRecuperando(true);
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
      value={{ status, mode, user, demoWho, signInWithGoogle, signInDemo, signOut, error, entrarComEmail, criarContaComEmail, esqueciSenha, trocarSenha, recuperando }}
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
