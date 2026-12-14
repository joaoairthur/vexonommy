import { Children, cloneElement, isValidElement, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { temMouse } from "../lib/layout";
import { Txt } from "./ui";

const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
const FECHADA = 22; // quanto de cada cartão aparece com a carteira fechada
const RESPIRO = 12; // espaço entre o cartão em destaque e o seguinte

/**
 * Carteira 3D: os cartões ficam empilhados e se abrem em leque.
 * Aberta, cada cartão mostra o nome e o valor no topo; o cartão sob o mouse
 * se abre inteiro e os de baixo descem para dar espaço.
 * Computador: abre ao passar o mouse. Celular: o primeiro toque abre, o seguinte escolhe o cartão.
 */
export function Carteira({ children, altura }: { children: ReactNode; /** altura de um cartão */ altura: number }) {
  const itens = Children.toArray(children).filter(isValidElement) as ReactElement<{ valorNoTopo?: boolean }>[];
  const n = itens.length;
  const [aberta, setAberta] = useState(false);
  const [realce, setRealce] = useState<number | null>(null);
  const passo = Math.round(altura * 0.42); // topo do cartão com nome e valor

  const t = useRef(new Animated.Value(0)).current; // 0 fechada, 1 aberta (inclinação)
  const ys = useMemo(() => Array.from({ length: n }, () => new Animated.Value(0)), [n]);
  const alt = useRef(new Animated.Value(0)).current;

  // posição de cada cartão a partir do topo da carteira
  const alvos = useMemo(() => {
    if (!aberta) {
      // inclinado 52°, o cartão encolhe pelo centro: compensamos para o topo visível ficar em i * FECHADA
      const tops = itens.map((_, i) => i * FECHADA - altura * 0.19);
      return { tops, total: (n - 1) * FECHADA + altura * 0.62 + 12 };
    }
    let y = 0;
    const tops: number[] = [];
    for (let i = 0; i < n; i++) {
      tops.push(y);
      y += i === realce ? altura + RESPIRO : passo;
    }
    return { tops, total: tops[n - 1] + altura + 12 };
  }, [aberta, realce, n, altura, passo]); // eslint-disable-line react-hooks/exhaustive-deps

  const primeira = useRef(true);
  useEffect(() => {
    const dur = primeira.current ? 0 : 450;
    primeira.current = false;
    Animated.parallel([
      Animated.timing(t, { toValue: aberta ? 1 : 0, duration: dur, easing: EASE, useNativeDriver: false }),
      Animated.timing(alt, { toValue: alvos.total, duration: dur, easing: EASE, useNativeDriver: false }),
      ...ys.map((v, i) => Animated.timing(v, { toValue: alvos.tops[i], duration: dur, easing: EASE, useNativeDriver: false })),
    ]).start();
  }, [alvos, aberta, t, alt, ys]);

  if (n === 0) return null;
  return (
    <View
      onMouseEnter={temMouse ? () => setAberta(true) : undefined}
      onMouseLeave={
        temMouse
          ? () => {
              setAberta(false);
              setRealce(null);
            }
          : undefined
      }
      // respiro para o cartão inclinado não encostar nas bordas
      style={{ paddingVertical: 6 }}
    >
      <Animated.View style={{ height: alt }}>
        {itens.map((item, i) => (
          <Animated.View
            key={item.key ?? i}
            onMouseEnter={temMouse ? () => setRealce(i) : undefined}
            pointerEvents={aberta || temMouse ? "auto" : "none"}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              zIndex: i,
              transform: [
                { translateY: ys[i] },
                { perspective: 900 },
                { rotateX: t.interpolate({ inputRange: [0, 1], outputRange: ["52deg", "0deg"] }) },
                { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1 - (n - 1 - i) * 0.03, 1] }) },
              ],
            }}
          >
            {/* aberta: nome e valor no topo de cada cartão (o da frente já mostra tudo) */}
            {cloneElement(item, { valorNoTopo: aberta && i !== realce && i < n - 1 })}
          </Animated.View>
        ))}
        {!temMouse && !aberta ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir carteira com ${n} cartões`}
            onPress={() => setAberta(true)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: n + 1 }}
          />
        ) : null}
      </Animated.View>
      {!temMouse && aberta ? (
        <Pressable accessibilityRole="button" onPress={() => setAberta(false)} className="mt-2 self-start py-2">
          <Txt w="medium" tone="primary" className="text-sm">
            Recolher cartões
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}
