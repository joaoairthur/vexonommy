import { useRouter } from "expo-router";
import { Image, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlappyGato } from "./FlappyGato";
import { Button } from "./form";
import { Txt } from "./ui";

/** Página de endereço inexistente, com o joguinho do gato. */
export function Pagina404() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const largura = Math.min(width - 32, 480);

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerStyle={{ alignItems: "center", paddingTop: insets.top + 28, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}
    >
      <View className="w-full max-w-[480px] items-center">
        <Image source={require("../assets/mascot.png")} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityLabel="vexonommy" />
        <Txt w="bold" className="mt-3 text-6xl tracking-tight">
          404
        </Txt>
        <Txt w="semibold" className="mt-1 text-center text-xl">
          Essa página fugiu do gato.
        </Txt>
        <Txt tone="muted" className="mt-2 text-center text-sm">
          O endereço não existe ou mudou de lugar. Enquanto isso, ajude o gato a pegar umas moedas.
        </Txt>
      </View>

      <View className="mt-6">
        <FlappyGato largura={largura} />
      </View>

      <View className="mt-6 w-full max-w-[480px]">
        <Button label="Voltar para o início" onPress={() => router.replace("/")} />
      </View>
    </ScrollView>
  );
}
