import { Heart, Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Button, Field } from "../components/form";
import { Screen } from "../components/Screen";
import { Card, Txt } from "../components/ui";
import { useAuth } from "../lib/auth";
import { conviteGuardado, limparConvite } from "../lib/convite";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

/** Primeiro acesso: criar o próprio espaço ou entrar no de alguém pelo convite. */
export default function Casal() {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const { createCouple, joinCouple, refresh } = useStore();
  const [codigo, setCodigo] = useState("");
  const [convidado, setConvidado] = useState(false);
  const [carregando, setCarregando] = useState<"criar" | "entrar" | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // veio por um link de convite: já preenche o código
  useEffect(() => {
    conviteGuardado().then((c) => {
      if (c) {
        setCodigo(c);
        setConvidado(true);
      }
    });
  }, []);

  async function rodar(tipo: "criar" | "entrar") {
    setErro(null);
    setCarregando(tipo);
    const e = tipo === "criar" ? await createCouple() : await joinCouple(codigo);
    if (!e) {
      await limparConvite();
    } else if (e.includes("já participa")) {
      // o espaço já existe: só faltava carregar
      await refresh();
    } else {
      setErro(e);
    }
    setCarregando(null);
  }

  const cartaoEntrar = (
    <Card className="mb-4 p-5">
      <Users size={26} color={theme.soft} />
      <Txt w="semibold" className="mt-3 text-lg">
        {convidado ? "Você foi convidado(a)" : "Tenho um convite"}
      </Txt>
      <Txt tone="muted" className="mt-1 text-sm">
        {convidado
          ? "O código do convite já está preenchido. É só entrar."
          : "Digite o código que a outra pessoa mandou para você."}
      </Txt>
      <View className="mt-3">
        <Field
          label="Código do espaço"
          value={codigo}
          onChangeText={(t) => setCodigo(t.toUpperCase())}
          autoCapitalize="characters"
          placeholder="Ex.: A1B2C3"
          maxLength={6}
        />
      </View>
      <Button
        label="Entrar no espaço"
        variant={convidado ? "primary" : "ghost"}
        onPress={() => rodar("entrar")}
        disabled={codigo.trim().length < 6}
        loading={carregando === "entrar"}
      />
    </Card>
  );

  const cartaoCriar = (
    <Card className="mb-4 p-5">
      <Heart size={26} color={theme.soft} />
      <Txt w="semibold" className="mt-3 text-lg">
        Criar meu espaço
      </Txt>
      <Txt tone="muted" className="mb-4 mt-1 text-sm">
        Para quem está começando. Depois de criar, você recebe um link para convidar a outra pessoa. Se ela já criou o
        espaço de vocês, use o código dela acima em vez de criar outro.
      </Txt>
      <Button
        label="Criar meu espaço"
        variant={convidado ? "ghost" : "primary"}
        onPress={() => rodar("criar")}
        loading={carregando === "criar"}
      />
    </Card>
  );

  return (
    <Screen title={`Olá, ${user?.nome ?? ""}`}>
      <Txt tone="muted" className="mb-6 text-base">
        {convidado
          ? "Que bom ter você aqui! Entre no espaço para o qual você foi convidado(a)."
          : "A outra pessoa já criou o espaço de vocês? Entre com o código dela. Se não, crie o seu."}
      </Txt>

      {/* o convite vem sempre primeiro: no iPhone, o app instalado pode não receber o código do link */}
      {cartaoEntrar}
      {cartaoCriar}

      {erro ? (
        <Txt tone="expense" className="mt-2 text-center">
          {erro}
        </Txt>
      ) : null}

      <View className="mt-6">
        <Button label="Sair" variant="ghost" onPress={signOut} />
      </View>
    </Screen>
  );
}
