import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState, type ReactNode } from "react";
import { temMouse } from "../lib/layout";
import { Platform, Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

const web = Platform.OS === "web";
const mouse = temMouse;

/** Transição suave do transform (só na web; no celular o toque já é instantâneo). */
const transicao = (rapida: boolean) =>
  (web
    ? {
        transitionProperty: "transform",
        transitionDuration: rapida ? "120ms" : "650ms",
        transitionTimingFunction: "cubic-bezier(.2,.8,.2,1)",
      }
    : null) as StyleProp<ViewStyle>;

/**
 * Cartão que inclina em 3D e ganha um brilho que segue o mouse.
 * No celular, o toque afunda o cartão um pouco.
 */
export function Inclinavel({
  children,
  raio = 20,
  max = 14,
  style,
  ...resto
}: { children: ReactNode; raio?: number; max?: number; style?: StyleProp<ViewStyle> } & Omit<PressableProps, "style" | "children">) {
  const ref = useRef<any>(null); // na web é o elemento do DOM
  const [p, setP] = useState({ x: 0.5, y: 0.5, ativo: false, apertado: false });
  const rx = p.ativo ? (0.5 - p.y) * max : p.apertado ? 6 : 0;
  const ry = p.ativo ? (p.x - 0.5) * max * 1.3 : 0;
  const g = Math.min(0.85, Math.max(0.15, (p.x + p.y) / 2));

  const mover = (e: { nativeEvent: { clientX?: number; clientY?: number } }) => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!mouse || !el?.getBoundingClientRect || e.nativeEvent.clientX == null) return;
    const r = el.getBoundingClientRect();
    setP({ x: (e.nativeEvent.clientX - r.left) / r.width, y: (e.nativeEvent.clientY! - r.top) / r.height, ativo: true, apertado: false });
  };

  return (
    <Pressable
      ref={ref}
      {...resto}
      onPointerMove={mouse ? mover : undefined}
      onHoverOut={() => setP({ x: 0.5, y: 0.5, ativo: false, apertado: false })}
      onPressIn={(e) => {
        if (!mouse) setP((s) => ({ ...s, apertado: true }));
        resto.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!mouse) setP((s) => ({ ...s, apertado: false }));
        resto.onPressOut?.(e);
      }}
      style={[
        style,
        {
          transform: [
            { perspective: 800 },
            { rotateX: `${rx.toFixed(2)}deg` },
            { rotateY: `${ry.toFixed(2)}deg` },
            { scale: p.apertado ? 0.97 : p.ativo ? 1.03 : 1 },
          ],
        },
        transicao(p.ativo),
      ]}
    >
      {children}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.34)", "rgba(255,255,255,0)"]}
        locations={[Math.max(0, g - 0.3), g, Math.min(1, g + 0.3)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: raio, opacity: p.ativo || p.apertado ? 1 : 0 }}
      />
    </Pressable>
  );
}
