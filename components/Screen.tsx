import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LARGURA_CONTEUDO, useDesktop } from "../lib/layout";
import { Txt } from "./ui";

export function Screen({ title, children, larga }: { title?: string; children: ReactNode; larga?: boolean }) {
  const insets = useSafeAreaInsets();
  const desktop = useDesktop();
  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 20,
        paddingBottom: 40,
        ...(desktop ? { width: "100%", maxWidth: larga ? 1120 : LARGURA_CONTEUDO, alignSelf: "center", paddingTop: 32 } : null),
      }}
      showsVerticalScrollIndicator={false}
    >
      {title ? (
        <Txt w="bold" className="mb-2 text-3xl">
          {title}
        </Txt>
      ) : null}
      <View>{children}</View>
    </ScrollView>
  );
}
