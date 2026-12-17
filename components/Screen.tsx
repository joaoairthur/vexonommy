import { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LARGURA_CONTEUDO, useDesktop } from "../lib/layout";
import { Tela, useTheme } from "../lib/theme";
import { Txt } from "./ui";

/** Fundo da tela: no tema pastel cada aba tem a sua cor. */
export function useFundoTela(tela?: Tela) {
  const { theme } = useTheme();
  return (tela && theme.pastel?.telas[tela]) || theme.bg;
}

export function Screen({
  title,
  sobre,
  tela,
  children,
  larga,
}: {
  title?: string;
  /** texto pequeno acima do título (tema pastel) */
  sobre?: string;
  tela?: Tela;
  children: ReactNode;
  larga?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const desktop = useDesktop();
  const { theme } = useTheme();
  const fundo = useFundoTela(tela);
  const pastel = !!theme.pastel;
  return (
    <ScrollView
      className="flex-1 bg-bg"
      style={{ backgroundColor: fundo }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 20,
        paddingBottom: pastel && !desktop ? 120 : 40,
        ...(desktop ? { width: "100%", maxWidth: larga ? 1120 : LARGURA_CONTEUDO, alignSelf: "center", paddingTop: 32 } : null),
      }}
      showsVerticalScrollIndicator={false}
    >
      {title ? (
        pastel ? (
          <View className="mb-4 mt-2">
            {sobre ? (
              <Txt tone="muted" className="text-sm">
                {sobre}
              </Txt>
            ) : null}
            <Txt w="bold" className="text-[40px] leading-[44px]" style={{ letterSpacing: -1.5 }}>
              {title}
            </Txt>
          </View>
        ) : (
          <Txt w="bold" className="mb-2 text-3xl">
            {title}
          </Txt>
        )
      ) : null}
      <View>{children}</View>
    </ScrollView>
  );
}
