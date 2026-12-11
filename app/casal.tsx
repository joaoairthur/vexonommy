import { Heart, Users } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button, Field } from "../components/form";
import { Screen } from "../components/Screen";
import { Card, Txt } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

/** Primeiro acesso: criar o casal ou entrar com o código do parceiro. */
export default function Casal() {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const { createCouple, joinCouple } = useStore();
  const [codigo, setCodigo] = useState("");
  const [carregando, setCarregando] = useState<"criar" | "entrar" | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function rodar(tipo: "criar" | "entrar") {
    setErro(null);
    setCarregando(tipo);
    const e = tipo === "criar" ? await createCouple() : await joinCouple(codigo);
    setCarregando(null);
    if (e) setErro(e);
  }

  return (
    <Screen title={`Olá, ${user?.nome ?? ""}`}>
      <Txt tone="muted" className="mb-6 text-base">
        Para começar, crie o seu espaço ou entre no espaço de alguém com o código de convite.
      </Txt>

      <Card className="mb-4 p-5">
        <Heart size={26} color={theme.soft} />
        <Txt w="semibold" className="mt-3 text-lg">
          Criar meu espaço
        </Txt>
        <Txt tone="muted" className="mb-4 mt-1 text-sm">
          Você recebe um código para convidar quem vai dividir as finanças com você.
        </Txt>
        <Button label="Criar" onPress={() => rodar("criar")} loading={carregando === "criar"} />
      </Card>

      <Card className="p-5">
        <Users size={26} color={theme.soft} />
        <Txt w="semibold" className="mt-3 text-lg">
          Tenho um código
        </Txt>
        <View className="mt-3">
          <Field
            label="Código de convite"
            value={codigo}
            onChangeText={setCodigo}
            autoCapitalize="characters"
            placeholder="Ex.: A1B2C3"
            maxLength={6}
          />
        </View>
        <Button
          label="Entrar no espaço"
          variant="ghost"
          onPress={() => rodar("entrar")}
          disabled={codigo.trim().length < 6}
          loading={carregando === "entrar"}
        />
      </Card>

      {erro ? (
        <Txt tone="expense" className="mt-4 text-center">
          {erro}
        </Txt>
      ) : null}

      <View className="mt-8">
        <Button label="Sair" variant="ghost" onPress={signOut} />
      </View>
    </Screen>
  );
}
