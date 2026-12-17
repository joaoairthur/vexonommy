import { useId } from "react";
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

/**
 * Ilustrações em "3D" feitas só com SVG (degradês e sombras), sem imagens:
 * moedas empilhadas, anel, esfera e cápsula, nas cores do tema Pastel.
 * São decorativas: ficam escondidas dos leitores de tela.
 */

type Tons = { claro: string; medio: string; escuro: string };

const OURO: Tons = { claro: "#FFE58A", medio: "#FFB52E", escuro: "#D9781A" };
const LARANJA: Tons = { claro: "#FFC27A", medio: "#FF8A1F", escuro: "#C85A0C" };
const AMARELO: Tons = { claro: "#FFF6A6", medio: "#F7E13A", escuro: "#C9A80E" };
const GRAFITE: Tons = { claro: "#8C94A3", medio: "#4E5563", escuro: "#2A2F38" };
const LILAS: Tons = { claro: "#F1E9F2", medio: "#CDBFD1", escuro: "#9C8CA3" };
const AREIA: Tons = { claro: "#F7E6DA", medio: "#DCC3B2", escuro: "#A88C7A" };
const PETROLEO: Tons = { claro: "#8FC0BE", medio: "#3F7D7B", escuro: "#1F4A49" };

function Degrades({ id, tons }: { id: string; tons: Tons }) {
  return (
    <>
      <LinearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={tons.claro} />
        <Stop offset="0.55" stopColor={tons.medio} />
        <Stop offset="1" stopColor={tons.escuro} />
      </LinearGradient>
      <LinearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={tons.escuro} />
        <Stop offset="0.35" stopColor={tons.medio} />
        <Stop offset="0.7" stopColor={tons.claro} />
        <Stop offset="1" stopColor={tons.escuro} />
      </LinearGradient>
      <RadialGradient id={`${id}-r`} cx="0.35" cy="0.3" r="0.75" fx="0.3" fy="0.25">
        <Stop offset="0" stopColor={tons.claro} />
        <Stop offset="0.6" stopColor={tons.medio} />
        <Stop offset="1" stopColor={tons.escuro} />
      </RadialGradient>
    </>
  );
}

/** Sombra macia no "chão". */
function Sombra({ cx, cy, rx, id }: { cx: number; cy: number; rx: number; id: string }) {
  return <Ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.22} fill={`url(#${id}-sombra)`} />;
}

function Esfera({ cx, cy, r, id }: { cx: number; cy: number; r: number; id: string }) {
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={r} ry={r} fill={`url(#${id}-r)`} />
      <Ellipse cx={cx - r * 0.35} cy={cy - r * 0.4} rx={r * 0.28} ry={r * 0.18} fill="#fff" opacity={0.45} />
    </G>
  );
}

/** Moeda deitada: elipse de cima + lateral com espessura. */
function Moeda({ cx, cy, rx, alt, id }: { cx: number; cy: number; rx: number; alt: number; id: string }) {
  const ry = rx * 0.38;
  return (
    <G>
      <Path d={`M${cx - rx} ${cy} L${cx - rx} ${cy + alt} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + alt} L${cx + rx} ${cy} Z`} fill={`url(#${id}-h)`} />
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-l)`} />
      <Ellipse cx={cx} cy={cy} rx={rx * 0.72} ry={ry * 0.72} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={2} />
    </G>
  );
}

/** Anel (rosquinha) inclinado. */
function Anel({ cx, cy, r, id, rot = -20 }: { cx: number; cy: number; r: number; id: string; rot?: number }) {
  const ry = r * 0.62;
  const ri = r * 0.45;
  const riy = ry * 0.45;
  const d =
    `M${cx - r} ${cy} A${r} ${ry} 0 1 0 ${cx + r} ${cy} A${r} ${ry} 0 1 0 ${cx - r} ${cy} Z ` +
    `M${cx - ri} ${cy} A${ri} ${riy} 0 1 1 ${cx + ri} ${cy} A${ri} ${riy} 0 1 1 ${cx - ri} ${cy} Z`;
  return (
    <G rotation={rot} origin={`${cx}, ${cy}`}>
      <Path d={d} fillRule="evenodd" fill={`url(#${id}-l)`} />
      <Path d={`M${cx - r * 0.75} ${cy - ry * 0.55} A${r} ${ry} 0 0 1 ${cx + r * 0.2} ${cy - ry * 0.92}`} stroke="#fff" strokeOpacity={0.5} strokeWidth={r * 0.1} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Cápsula / tubo deitado, com a boca aparecendo. */
function Tubo({ x, y, w, h, id, rot = 0 }: { x: number; y: number; w: number; h: number; id: string; rot?: number }) {
  return (
    <G rotation={rot} origin={`${x + w / 2}, ${y + h / 2}`}>
      <Rect x={x} y={y} width={w} height={h} rx={h * 0.5} fill={`url(#${id}-l)`} />
      <Ellipse cx={x + w - h * 0.32} cy={y + h / 2} rx={h * 0.3} ry={h * 0.46} fill={`url(#${id}-r)`} />
      <Ellipse cx={x + w - h * 0.32} cy={y + h / 2} rx={h * 0.13} ry={h * 0.22} fill="#000" opacity={0.35} />
    </G>
  );
}

function useIds(n: number) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  return Array.from({ length: n }, (_, i) => `i3d${base}${i}`);
}

function Base({ size, children, defs }: { size: number; children: React.ReactNode; defs: React.ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Defs>{defs}</Defs>
      {children}
    </Svg>
  );
}

function DefSombra({ id }: { id: string }) {
  return (
    <RadialGradient id={`${id}-sombra`} cx="0.5" cy="0.5" r="0.5">
      <Stop offset="0" stopColor="#000" stopOpacity={0.28} />
      <Stop offset="1" stopColor="#000" stopOpacity={0} />
    </RadialGradient>
  );
}

/** Início: pilha de moedas, anel, esfera e tubo. */
export function Ilustracao3DInicio({ size = 170 }: { size?: number }) {
  const [a, b, c, d, e] = useIds(5);
  return (
    <Base
      size={size}
      defs={
        <>
          <Degrades id={a} tons={OURO} />
          <Degrades id={b} tons={AMARELO} />
          <Degrades id={c} tons={GRAFITE} />
          <Degrades id={d} tons={LILAS} />
          <DefSombra id={e} />
        </>
      }
    >
      <Sombra cx={110} cy={182} rx={70} id={e} />
      <Tubo x={40} y={48} w={92} h={50} id={c} rot={-8} />
      <Moeda cx={120} cy={150} rx={42} alt={16} id={a} />
      <Moeda cx={116} cy={132} rx={42} alt={16} id={a} />
      <Moeda cx={122} cy={114} rx={42} alt={16} id={a} />
      <Esfera cx={150} cy={66} r={30} id={d} />
      <Anel cx={52} cy={146} r={34} id={b} rot={-25} />
    </Base>
  );
}

/** Reserva: cofre de moedas altas com uma esfera. */
export function Ilustracao3DReserva({ size = 150 }: { size?: number }) {
  const [a, b, c] = useIds(3);
  return (
    <Base
      size={size}
      defs={
        <>
          <Degrades id={a} tons={LARANJA} />
          <Degrades id={b} tons={PETROLEO} />
          <DefSombra id={c} />
        </>
      }
    >
      <Sombra cx={100} cy={184} rx={72} id={c} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Moeda key={i} cx={86 + (i % 2) * 6} cy={164 - i * 20} rx={50} alt={20} id={a} />
      ))}
      <Esfera cx={158} cy={152} r={26} id={b} />
    </Base>
  );
}

/** Bloco pequeno: esfera com meia-cúpula, como um gráfico de pizza. */
export function Ilustracao3DEsfera({ size = 96 }: { size?: number }) {
  const [a, b, c] = useIds(3);
  return (
    <Base
      size={size}
      defs={
        <>
          <Degrades id={a} tons={AREIA} />
          <Degrades id={b} tons={PETROLEO} />
          <DefSombra id={c} />
        </>
      }
    >
      <Sombra cx={110} cy={186} rx={70} id={c} />
      <Path d="M40 150 A70 70 0 0 1 180 150 Z" fill={`url(#${a}-l)`} />
      <Ellipse cx={110} cy={150} rx={70} ry={14} fill={`url(#${a}-h)`} />
      <Esfera cx={120} cy={82} r={44} id={a} />
      <Esfera cx={56} cy={160} r={26} id={b} />
    </Base>
  );
}
