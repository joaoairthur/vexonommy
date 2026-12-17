import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { useTheme } from "../lib/theme";

interface Moeda {
  id: number;
  x: number;
  t: Animated.Value;
}

/**
 * Pote de vidro da reserva: o líquido sobe até o progresso da meta
 * e, a cada `gatilho` novo, caem moedas girando.
 */
export function Pote({
  progresso,
  gatilho,
  quantas = 3,
  largura = 120,
  altura = 170,
}: {
  progresso: number;
  /** mude este número para soltar moedas */
  gatilho: number;
  quantas?: number;
  largura?: number;
  altura?: number;
}) {
  const { theme } = useTheme();
  const interno = altura - 14;
  const nivel = useRef(new Animated.Value(0)).current;
  const onda = useRef(new Animated.Value(0)).current;
  const [moedas, setMoedas] = useState<Moeda[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    Animated.timing(nivel, {
      toValue: Math.max(0.04, Math.min(1, progresso)) * interno,
      duration: 900,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: false,
    }).start();
  }, [progresso, interno, nivel]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(onda, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(onda, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [onda]);

  useEffect(() => {
    if (!gatilho) return;
    const novas: Moeda[] = Array.from({ length: quantas }, (_, i) => ({
      id: ++seq.current,
      x: 14 + Math.random() * (largura - 50),
      t: new Animated.Value(0),
    }));
    setMoedas((m) => m.concat(novas));
    novas.forEach((m, i) =>
      Animated.timing(m.t, { toValue: 1, duration: 950, delay: i * 120, easing: Easing.in(Easing.quad), useNativeDriver: false }).start(
        () => setMoedas((lista) => lista.filter((x) => x.id !== m.id)),
      ),
    );
  }, [gatilho]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ width: largura, height: altura + 10 }} accessibilityRole="image" accessibilityLabel={`Pote da reserva, ${Math.round(progresso * 100)}% da meta`}>
      {/* tampa */}
      <View
        style={{
          position: "absolute",
          left: largura * 0.15,
          top: 0,
          width: largura * 0.7,
          height: 16,
          borderRadius: 8,
          backgroundColor: theme.claro ? "#CFCBDA" : "#3A3648",
          zIndex: 2,
        }}
      />
      {/* vidro */}
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 9,
          width: largura,
          height: altura,
          borderRadius: 30,
          borderBottomLeftRadius: 44,
          borderBottomRightRadius: 44,
          borderWidth: 2,
          borderColor: theme.claro ? "rgba(22,20,31,0.16)" : "rgba(255,255,255,0.16)",
          backgroundColor: theme.claro ? "rgba(22,20,31,0.03)" : "rgba(255,255,255,0.03)",
          overflow: "hidden",
        }}
      >
        <Animated.View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: nivel }}>
          <LinearGradient colors={theme.label === "Pastel" ? ["#F7EF4F", "#EFE23A", "#D9C61F"] : [theme.hero[1], theme.hero[0], "#4C1D95"]} style={{ flex: 1 }} />
          {/* superfície do líquido, levemente ondulando */}
          <Animated.View
            style={{
              position: "absolute",
              left: -4,
              right: -4,
              top: -7,
              height: 14,
              borderRadius: 7,
              backgroundColor: theme.label === "Pastel" ? "#FFF8A0" : theme.accent,
              opacity: 0.85,
              transform: [
                { translateY: onda.interpolate({ inputRange: [0, 1], outputRange: [0, 2] }) },
                { scaleX: onda.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) },
              ],
            }}
          />
        </Animated.View>
        {moedas.map((m) => (
          <Animated.View
            key={m.id}
            style={{
              position: "absolute",
              left: m.x,
              top: 0,
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: "#F5B42A",
              borderWidth: 2,
              borderColor: "#B7791F",
              opacity: m.t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { perspective: 400 },
                { translateY: m.t.interpolate({ inputRange: [0, 1], outputRange: [-20, interno - 30] }) },
                { rotateY: m.t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] }) },
              ],
            }}
          >
            <View style={{ position: "absolute", left: 4, top: 3, width: 9, height: 9, borderRadius: 5, backgroundColor: "#FFF3B0" }} />
          </Animated.View>
        ))}
        {/* reflexo do vidro */}
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0)"]}
          style={{ position: "absolute", left: 10, top: 14, width: 10, height: altura * 0.6, borderRadius: 5 }}
        />
      </View>
    </View>
  );
}
