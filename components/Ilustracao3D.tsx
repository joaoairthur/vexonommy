import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { Txt } from "./ui";

/**
 * Gatinho 3D brincando com a moeda (modelo enviado pelo Jones, fundo removido).
 * Flutua de leve; ao tocar (ou passar o mouse, no computador) ele pula,
 * solta moedinhas e diz "miau". Respeita "reduzir movimento" do aparelho.
 */
const GATO = require("../assets/gato-moeda.webp");
const ROSTO = require("../assets/gato-rosto.webp");
const nativo = Platform.OS !== "web";
const FRASES = ["miau!", "+1 moedinha", "prrr…", "miau miau!", "guarda pra mim?"];

/** Moedinha dourada que voa ao tocar no gato. */
function Moedinha({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id="moedinha" cx="0.38" cy="0.32" r="0.8">
          <Stop offset="0" stopColor="#FFF1A8" />
          <Stop offset="0.55" stopColor="#FFC93C" />
          <Stop offset="1" stopColor="#E0961B" />
        </RadialGradient>
      </Defs>
      <Circle cx={21} cy={20} r={18} fill="#C97C12" />
      <Circle cx={19} cy={20} r={18} fill="url(#moedinha)" />
      <Circle cx={19} cy={20} r={12.5} fill="none" stroke="#C97C12" strokeOpacity={0.5} strokeWidth={1.6} />
      {/* patinha em relevo, como na moeda do modelo */}
      <Ellipse cx={19} cy={23} rx={5} ry={4} fill="#C97C12" opacity={0.7} />
      {[13.5, 17.2, 20.8, 24.5].map((x, i) => (
        <Circle key={x} cx={x} cy={i === 0 || i === 3 ? 17 : 14.5} r={1.9} fill="#C97C12" opacity={0.7} />
      ))}
      <Path d="M10 12 Q12 9 15 8.5" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

type Particula = { id: number; t: Animated.Value; dx: number; giro: number };

/** Gatinho interativo. */
export function GatoInterativo({ size = 170, rosto = false }: { size?: number; rosto?: boolean }) {
  const flutua = useRef(new Animated.Value(0)).current;
  const pulo = useRef(new Animated.Value(0)).current;
  const fala = useRef(new Animated.Value(0)).current;
  const [particulas, setParticulas] = useState<Particula[]>([]);
  const [frase, setFrase] = useState(FRASES[0]);
  const [calmo, setCalmo] = useState(false);
  const ocupado = useRef(false);
  const seq = useRef(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setCalmo).catch(() => {});
  }, []);

  // respiração / flutuação contínua
  useEffect(() => {
    if (calmo) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flutua, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: nativo }),
        Animated.timing(flutua, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: nativo }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [calmo, flutua]);

  function brincar() {
    if (ocupado.current) return;
    ocupado.current = true;
    setFrase(FRASES[seq.current % FRASES.length]);
    const novas: Particula[] = [0, 1, 2].map((i) => ({
      id: ++seq.current,
      t: new Animated.Value(0),
      dx: (i - 1) * size * 0.18 + (Math.random() - 0.5) * size * 0.08,
      giro: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360),
    }));
    setParticulas((p) => [...p, ...novas]);
    pulo.setValue(0);
    fala.setValue(0);
    Animated.parallel([
      calmo
        ? Animated.timing(pulo, { toValue: 2, duration: 1, useNativeDriver: nativo })
        : Animated.sequence([
            Animated.timing(pulo, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: nativo }),
            Animated.spring(pulo, { toValue: 2, friction: 4, tension: 120, useNativeDriver: nativo }),
          ]),
      Animated.sequence([
        Animated.timing(fala, { toValue: 1, duration: 160, useNativeDriver: nativo }),
        Animated.delay(900),
        Animated.timing(fala, { toValue: 0, duration: 260, useNativeDriver: nativo }),
      ]),
      ...novas.map((p, i) =>
        Animated.sequence([
          Animated.delay(i * 70),
          Animated.timing(p.t, { toValue: 1, duration: calmo ? 400 : 900, easing: Easing.out(Easing.cubic), useNativeDriver: nativo }),
        ]),
      ),
    ]).start(() => {
      ocupado.current = false;
      setParticulas((p) => p.filter((x) => !novas.includes(x)));
    });
  }

  // pulo: 0 → 1 sobe e estica; 1 → 2 volta com mola
  const subida = pulo.interpolate({ inputRange: [0, 1, 2], outputRange: [0, -size * 0.14, 0] });
  const esticaY = pulo.interpolate({ inputRange: [0, 0.3, 1, 1.5, 2], outputRange: [1, 0.92, 1.06, 0.96, 1] });
  const esticaX = pulo.interpolate({ inputRange: [0, 0.3, 1, 1.5, 2], outputRange: [1, 1.06, 0.96, 1.03, 1] });
  const inclina = pulo.interpolate({ inputRange: [0, 1, 2], outputRange: ["0deg", "-6deg", "0deg"] });
  const boia = flutua.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.025] });

  const proporcao = rosto ? 301 / 320 : 615 / 600;
  const moeda = Math.max(18, size * 0.16);

  return (
    <Pressable
      onPress={brincar}
      onHoverIn={brincar}
      accessibilityRole="button"
      accessibilityLabel="Gatinho brincando com uma moeda. Toque para brincar"
      style={{ width: size, height: size * proporcao }}
    >
      <Animated.View
        style={{
          width: size,
          height: size * proporcao,
          transform: [{ translateY: Animated.add(boia, subida) }, { rotate: inclina }, { scaleX: esticaX }, { scaleY: esticaY }],
        }}
      >
        <Image source={rosto ? ROSTO : GATO} style={{ width: size, height: size * proporcao }} resizeMode="contain" accessible={false} />
      </Animated.View>

      {particulas.map((p) => (
        <Animated.View
          key={p.id}
          pointerEvents="none"
          style={{
            position: "absolute",
            // saem da moeda do gatinho (embaixo, à esquerda)
            left: size * (rosto ? 0.6 : 0.22) - moeda / 2,
            top: size * proporcao * (rosto ? 0.6 : 0.72) - moeda / 2,
            opacity: p.t.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: p.t.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
              { translateY: p.t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -size * 0.5, -size * 0.38] }) },
              { rotate: p.t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.giro}deg`] }) },
              { scale: p.t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1, 0.8] }) },
            ],
          }}
        >
          <Moedinha size={moeda} />
        </Animated.View>
      ))}

      {/* balão do "miau" */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: rosto ? -size * 0.25 : size * 0.3,
          left: rosto ? 0 : -size * 0.2,
          opacity: fala,
          transform: [{ translateY: fala.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }, { scale: fala.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
        }}
      >
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}>
          <Txt w="semibold" className="text-xs" style={{ color: "#111111" }} numberOfLines={1}>
            {frase}
          </Txt>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Início: gatinho dando um tapinha na moeda. */
export function Ilustracao3DInicio({ size = 170 }: { size?: number }) {
  return <GatoInterativo size={size} />;
}

/** Reserva: o mesmo gatinho, menor. */
export function Ilustracao3DReserva({ size = 150 }: { size?: number }) {
  return <GatoInterativo size={size} />;
}

/** Bloco pequeno: o rostinho espiando. */
export function Ilustracao3DEsfera({ size = 96 }: { size?: number }) {
  return <GatoInterativo size={size} rosto />;
}
