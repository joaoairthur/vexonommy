import { useState } from "react";
import { Pressable, View } from "react-native";
import { useAuth } from "../lib/auth";
import { Button, Field } from "./form";
import { Txt } from "./ui";

type Etapa = "entrar" | "criar" | "esqueci";

/** Login com e-mail e senha, sem Google. A senha nunca passa pelo app: vai direto ao Supabase Auth. */
export function LoginEmail() {
  const { entrarComEmail, criarContaComEmail, esqueciSenha } = useAuth();
  const [etapa, setEtapa] = useState<Etapa>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function enviar() {
    setErro(null);
    setAviso(null);
    if (!emailOk) return setErro("Digite um e-mail válido.");
    setCarregando(true);
    try {
      if (etapa === "entrar") {
        setErro(await entrarComEmail(email, senha));
      } else if (etapa === "criar") {
        if (!nome.trim()) return setErro("Diga como podemos te chamar.");
        const r = await criarContaComEmail(nome, email, senha);
        if (r === "CONFIRME") {
          setAviso(`Se o e-mail ${email.trim()} puder ser usado, enviamos um link de confirmação. Abra o link e depois entre.`);
          setEtapa("entrar");
          setSenha("");
        } else setErro(r);
      } else {
        await esqueciSenha(email);
        // mesma mensagem tenha conta ou não
        setAviso("Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha.");
        setEtapa("entrar");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <View className="mt-4 rounded-card bg-surface p-4">
      <Txt w="semibold" className="mb-3">
        {etapa === "entrar" ? "Entrar com e-mail" : etapa === "criar" ? "Criar conta com e-mail" : "Esqueci a senha"}
      </Txt>
      {etapa === "criar" ? (
        <Field label="Seu nome" value={nome} onChangeText={setNome} autoComplete="name" maxLength={60} />
      ) : null}
      <Field
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        maxLength={120}
      />
      {etapa !== "esqueci" ? (
        <Field
          label={etapa === "criar" ? "Senha (10+ caracteres, maiúscula, minúscula e número)" : "Senha"}
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={etapa === "criar" ? "new-password" : "current-password"}
          textContentType={etapa === "criar" ? "newPassword" : "password"}
          maxLength={72}
          onSubmitEditing={enviar}
        />
      ) : null}
      {erro ? (
        <Txt tone="expense" className="mb-3 text-xs">
          {erro}
        </Txt>
      ) : null}
      {aviso ? (
        <Txt tone="income" className="mb-3 text-xs">
          {aviso}
        </Txt>
      ) : null}
      <Button
        label={etapa === "entrar" ? "Entrar" : etapa === "criar" ? "Criar conta" : "Enviar link"}
        onPress={enviar}
        loading={carregando}
      />
      <View className="mt-3 flex-row justify-between">
        {etapa === "entrar" ? (
          <>
            <Pressable onPress={() => setEtapa("criar")} accessibilityRole="button">
              <Txt tone="primary" className="text-xs">
                Criar conta
              </Txt>
            </Pressable>
            <Pressable onPress={() => setEtapa("esqueci")} accessibilityRole="button">
              <Txt tone="muted" className="text-xs">
                Esqueci a senha
              </Txt>
            </Pressable>
          </>
        ) : (
          <Pressable onPress={() => setEtapa("entrar")} accessibilityRole="button">
            <Txt tone="primary" className="text-xs">
              Já tenho conta
            </Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Aparece quando a pessoa abre o link de "esqueci a senha". */
export function NovaSenha() {
  const { trocarSenha } = useAuth();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  return (
    <View className="flex-1 justify-center bg-bg px-6">
      <Txt w="bold" className="mb-2 text-2xl">
        Crie uma nova senha
      </Txt>
      <Txt tone="muted" className="mb-5 text-sm">
        Use 10+ caracteres, com letra maiúscula, minúscula e número, e que você não use em outro lugar.
      </Txt>
      <Field
        label="Nova senha"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={72}
      />
      {erro ? (
        <Txt tone="expense" className="mb-3 text-xs">
          {erro}
        </Txt>
      ) : null}
      <Button
        label="Salvar senha"
        loading={carregando}
        onPress={async () => {
          setCarregando(true);
          setErro(await trocarSenha(senha));
          setCarregando(false);
        }}
      />
    </View>
  );
}
