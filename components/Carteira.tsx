import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { temMouse } from "../lib/layout";
import { Txt } from "./ui";

const mouse = temMouse;

/**
 * Carteira 3D: os cartões ficam empilhados e se abrem em leque.
 * Computador: abre ao passar o mouse. Celular: o primeiro toque abre, o seguinte escolhe o cartão.
 */
export function Carteira({ children, altura }: { children: ReactNode; /** altura de um cartão */ altura: number }) {
  const itens = Children.toArray(children);
  const n = itens.length;
  const [aberta, setAberta] = useState(false);
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(t, {
      toValue: aberta ? 1 : 0,
      duration: 550,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: false,
    }).start();
  }, [aberta, t]);

  const passoFechada = 22;
  const passoAberta = altura * 0.62;
  const alturaTotal = t.interpolate({
    inputRange: [0, 1],
    outputRange: [altura * 0.62 + (n - 1) * passoFechada + 16, altura + (n - 1) * passoAberta + 8],
  });

  if (n === 0) return null;
  return (
    <View
      onMouseEnter={mouse ? () => setAberta(true) : undefined}
      onMouseLeave={mouse ? () => setAberta(false) : undefined}
    >
      <Animated.View style={{ height: alturaTotal }}>
        {itens.map((item, i) => {
          const atras = n - 1 - i;
          return (
            <Animated.View
              key={i}
              pointerEvents={aberta || mouse ? "auto" : "none"}
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                zIndex: i,
                transform: [
                  { perspective: 900 },
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-atras * passoFechada + altura * 0.19, -atras * passoAberta],
                    }),
                  },
                  { rotateX: t.interpolate({ inputRange: [0, 1], outputRange: ["52deg", "0deg"] }) },
                  { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1 - atras * 0.03, 1] }) },
                ],
              }}
            >
              {item}
            </Animated.View>
          );
        })}
        {!mouse && !aberta ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir carteira com ${n} cartões`}
            onPress={() => setAberta(true)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: n + 1 }}
          />
        ) : null}
      </Animated.View>
      {!mouse && aberta ? (
        <Pressable accessibilityRole="button" onPress={() => setAberta(false)} className="mt-2 self-start py-2">
          <Txt w="medium" tone="primary" className="text-sm">
            Recolher cartões
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}
