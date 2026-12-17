import { useId, type ReactNode } from "react";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";

/**
 * Gatinho fofo, com volume suave (estilo "massinha"), brincando com moedas.
 * Feito só com SVG, sem imagens. É decorativo: fica escondido dos leitores de tela.
 */

const PELO = { claro: "#FFE1C2", medio: "#FFB57A", escuro: "#E98A4C" };
const BARRIGA = "#FFF3E6";
const ORELHA = "#FF9DB0";
const OLHO = "#2B1E2E";
const BOCHECHA = "#FF8FA3";
const OURO = { claro: "#FFF1A8", medio: "#FFC93C", escuro: "#E0961B", borda: "#C97C12" };

function useIds() {
  const b = useId().replace(/[^a-zA-Z0-9]/g, "");
  return { pelo: `g${b}p`, cabeca: `g${b}c`, moeda: `g${b}m`, borda: `g${b}b`, sombra: `g${b}s`, rabo: `g${b}r` };
}

function Defs3D({ ids }: { ids: ReturnType<typeof useIds> }) {
  return (
    <Defs>
      <RadialGradient id={ids.pelo} cx="0.4" cy="0.3" r="0.8" fx="0.35" fy="0.25">
        <Stop offset="0" stopColor={PELO.claro} />
        <Stop offset="0.55" stopColor={PELO.medio} />
        <Stop offset="1" stopColor={PELO.escuro} />
      </RadialGradient>
      <RadialGradient id={ids.cabeca} cx="0.42" cy="0.32" r="0.75" fx="0.38" fy="0.25">
        <Stop offset="0" stopColor={PELO.claro} />
        <Stop offset="0.6" stopColor={PELO.medio} />
        <Stop offset="1" stopColor={PELO.escuro} />
      </RadialGradient>
      <LinearGradient id={ids.rabo} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={PELO.medio} />
        <Stop offset="1" stopColor={PELO.escuro} />
      </LinearGradient>
      <RadialGradient id={ids.moeda} cx="0.38" cy="0.32" r="0.8">
        <Stop offset="0" stopColor={OURO.claro} />
        <Stop offset="0.55" stopColor={OURO.medio} />
        <Stop offset="1" stopColor={OURO.escuro} />
      </RadialGradient>
      <LinearGradient id={ids.borda} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={OURO.borda} />
        <Stop offset="0.5" stopColor={OURO.medio} />
        <Stop offset="1" stopColor={OURO.borda} />
      </LinearGradient>
      <RadialGradient id={ids.sombra} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor="#3B2A5C" stopOpacity={0.28} />
        <Stop offset="1" stopColor="#3B2A5C" stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

/** Moeda vista de frente, com espessura e um "$" em relevo. */
function Moeda({ cx, cy, r, ids, giro = 0 }: { cx: number; cy: number; r: number; ids: ReturnType<typeof useIds>; giro?: number }) {
  return (
    <G rotation={giro} origin={`${cx}, ${cy}`}>
      <Ellipse cx={cx + r * 0.16} cy={cy} rx={r * 0.92} ry={r} fill={`url(#${ids.borda})`} />
      <Ellipse cx={cx} cy={cy} rx={r * 0.92} ry={r} fill={`url(#${ids.moeda})`} />
      <Ellipse cx={cx} cy={cy} rx={r * 0.68} ry={r * 0.74} fill="none" stroke={OURO.borda} strokeOpacity={0.45} strokeWidth={r * 0.08} />
      <Path
        d={`M${cx + r * 0.2} ${cy - r * 0.28} C${cx + r * 0.05} ${cy - r * 0.42} ${cx - r * 0.3} ${cy - r * 0.36} ${cx - r * 0.26} ${cy - r * 0.12} C${cx - r * 0.22} ${cy + r * 0.08} ${cx + r * 0.26} ${cy - r * 0.02} ${cx + r * 0.26} ${cy + r * 0.18} C${cx + r * 0.26} ${cy + r * 0.42} ${cx - r * 0.12} ${cy + r * 0.44} ${cx - r * 0.24} ${cy + r * 0.28} M${cx} ${cy - r * 0.52} L${cx} ${cy + r * 0.52}`}
        stroke={OURO.borda}
        strokeWidth={r * 0.1}
        strokeLinecap="round"
        fill="none"
      />
      <Ellipse cx={cx - r * 0.36} cy={cy - r * 0.46} rx={r * 0.2} ry={r * 0.1} fill="#fff" opacity={0.7} rotation={-35} origin={`${cx - r * 0.36}, ${cy - r * 0.46}`} />
    </G>
  );
}

/** Moeda deitada (para pilhas). */
function MoedaDeitada({ cx, cy, rx, ids }: { cx: number; cy: number; rx: number; ids: ReturnType<typeof useIds> }) {
  const ry = rx * 0.36;
  const alt = rx * 0.32;
  return (
    <G>
      <Path d={`M${cx - rx} ${cy} L${cx - rx} ${cy + alt} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + alt} L${cx + rx} ${cy} Z`} fill={`url(#${ids.borda})`} />
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${ids.moeda})`} />
      <Ellipse cx={cx} cy={cy} rx={rx * 0.7} ry={ry * 0.7} fill="none" stroke={OURO.borda} strokeOpacity={0.45} strokeWidth={2.5} />
    </G>
  );
}

function Brilho({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <Path
      d={`M${x} ${y - 8 * s} Q${x + 1.2 * s} ${y - 1.2 * s} ${x + 8 * s} ${y} Q${x + 1.2 * s} ${y + 1.2 * s} ${x} ${y + 8 * s} Q${x - 1.2 * s} ${y + 1.2 * s} ${x - 8 * s} ${y} Q${x - 1.2 * s} ${y - 1.2 * s} ${x} ${y - 8 * s} Z`}
      fill="#fff"
      opacity={0.9}
    />
  );
}

/** Cabeça do gato: orelhas, olhos brilhantes, bochechas e boquinha. */
function Cabeca({ cx, cy, r, ids, olhar = 0 }: { cx: number; cy: number; r: number; ids: ReturnType<typeof useIds>; olhar?: number }) {
  const ex = r * 0.36;
  const ey = cy + r * 0.05;
  const o = olhar * r * 0.06;
  return (
    <G>
      {/* orelhas */}
      <Path d={`M${cx - r * 0.85} ${cy - r * 0.2} Q${cx - r * 0.95} ${cy - r * 1.15} ${cx - r * 0.25} ${cy - r * 0.8} Z`} fill={`url(#${ids.cabeca})`} />
      <Path d={`M${cx + r * 0.85} ${cy - r * 0.2} Q${cx + r * 0.95} ${cy - r * 1.15} ${cx + r * 0.25} ${cy - r * 0.8} Z`} fill={`url(#${ids.cabeca})`} />
      <Path d={`M${cx - r * 0.72} ${cy - r * 0.35} Q${cx - r * 0.8} ${cy - r * 0.95} ${cx - r * 0.38} ${cy - r * 0.74} Z`} fill={ORELHA} />
      <Path d={`M${cx + r * 0.72} ${cy - r * 0.35} Q${cx + r * 0.8} ${cy - r * 0.95} ${cx + r * 0.38} ${cy - r * 0.74} Z`} fill={ORELHA} />
      {/* rosto */}
      <Ellipse cx={cx} cy={cy} rx={r} ry={r * 0.86} fill={`url(#${ids.cabeca})`} />
      <Ellipse cx={cx} cy={cy + r * 0.32} rx={r * 0.52} ry={r * 0.36} fill={BARRIGA} opacity={0.85} />
      {/* listrinhas na testa */}
      <Path d={`M${cx - r * 0.18} ${cy - r * 0.8} L${cx - r * 0.12} ${cy - r * 0.5} M${cx} ${cy - r * 0.84} L${cx} ${cy - r * 0.52} M${cx + r * 0.18} ${cy - r * 0.8} L${cx + r * 0.12} ${cy - r * 0.5}`} stroke={PELO.escuro} strokeWidth={r * 0.07} strokeLinecap="round" opacity={0.6} />
      {/* olhos */}
      {[-1, 1].map((l) => (
        <G key={l}>
          <Ellipse cx={cx + l * ex + o} cy={ey} rx={r * 0.13} ry={r * 0.17} fill={OLHO} />
          <Circle cx={cx + l * ex + o - r * 0.04} cy={ey - r * 0.06} r={r * 0.055} fill="#fff" />
          <Circle cx={cx + l * ex + o + r * 0.04} cy={ey + r * 0.06} r={r * 0.025} fill="#fff" />
        </G>
      ))}
      {/* bochechas */}
      <Ellipse cx={cx - r * 0.62} cy={cy + r * 0.3} rx={r * 0.16} ry={r * 0.1} fill={BOCHECHA} opacity={0.55} />
      <Ellipse cx={cx + r * 0.62} cy={cy + r * 0.3} rx={r * 0.16} ry={r * 0.1} fill={BOCHECHA} opacity={0.55} />
      {/* nariz e boca */}
      <Path d={`M${cx - r * 0.07} ${cy + r * 0.2} L${cx + r * 0.07} ${cy + r * 0.2} L${cx} ${cy + r * 0.28} Z`} fill={ORELHA} />
      <Path
        d={`M${cx - r * 0.14} ${cy + r * 0.34} Q${cx - r * 0.07} ${cy + r * 0.42} ${cx} ${cy + r * 0.3} Q${cx + r * 0.07} ${cy + r * 0.42} ${cx + r * 0.14} ${cy + r * 0.34}`}
        stroke={OLHO}
        strokeWidth={r * 0.04}
        strokeLinecap="round"
        fill="none"
      />
      {/* brilho do volume */}
      <Ellipse cx={cx - r * 0.45} cy={cy - r * 0.42} rx={r * 0.2} ry={r * 0.1} fill="#fff" opacity={0.35} rotation={-25} origin={`${cx - r * 0.45}, ${cy - r * 0.42}`} />
    </G>
  );
}

/** Patinha com feijõezinhos. */
function Pata({ cx, cy, r, ids, giro = 0, feijoes = false }: { cx: number; cy: number; r: number; ids: ReturnType<typeof useIds>; giro?: number; feijoes?: boolean }) {
  return (
    <G rotation={giro} origin={`${cx}, ${cy}`}>
      <Ellipse cx={cx} cy={cy} rx={r} ry={r * 0.8} fill={`url(#${ids.pelo})`} />
      {feijoes ? (
        <>
          <Ellipse cx={cx} cy={cy + r * 0.15} rx={r * 0.32} ry={r * 0.25} fill={ORELHA} />
          {[-0.45, 0, 0.45].map((d) => (
            <Circle key={d} cx={cx + d * r} cy={cy - r * 0.35} r={r * 0.14} fill={ORELHA} />
          ))}
        </>
      ) : (
        <Path d={`M${cx - r * 0.3} ${cy + r * 0.5} L${cx - r * 0.3} ${cy + r * 0.2} M${cx + r * 0.3} ${cy + r * 0.5} L${cx + r * 0.3} ${cy + r * 0.2}`} stroke={PELO.escuro} strokeWidth={r * 0.1} strokeLinecap="round" opacity={0.5} />
      )}
    </G>
  );
}

function Base({ size, ids, children }: { size: number; ids: ReturnType<typeof useIds>; children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Defs3D ids={ids} />
      {children}
    </Svg>
  );
}

/** Início: gatinho sentado dando um tapinha numa moeda no ar. */
export function Ilustracao3DInicio({ size = 170 }: { size?: number }) {
  const ids = useIds();
  return (
    <Base size={size} ids={ids}>
      <Ellipse cx={95} cy={186} rx={70} ry={12} fill={`url(#${ids.sombra})`} />
      {/* rabo */}
      <Path d="M58 170 C20 168 18 128 40 118" stroke={`url(#${ids.rabo})`} strokeWidth={16} strokeLinecap="round" fill="none" />
      {/* corpo */}
      <Ellipse cx={88} cy={148} rx={46} ry={38} fill={`url(#${ids.pelo})`} />
      <Ellipse cx={92} cy={156} rx={26} ry={24} fill={BARRIGA} opacity={0.9} />
      <Pata cx={72} cy={180} r={13} ids={ids} />
      <Pata cx={108} cy={181} r={13} ids={ids} />
      <Cabeca cx={88} cy={92} r={44} ids={ids} olhar={1} />
      {/* bracinho levantado, com a patinha tocando a moeda */}
      <Path d="M114 136 Q136 128 146 110" stroke={PELO.medio} strokeWidth={20} strokeLinecap="round" fill="none" />
      <Pata cx={148} cy={106} r={13} ids={ids} giro={-30} feijoes />
      <Moeda cx={172} cy={76} r={21} ids={ids} giro={18} />
      <Brilho x={190} y={44} s={0.8} />
      <Brilho x={146} y={52} s={0.55} />
    </Base>
  );
}

/** Reserva: gatinho abraçando uma moeda grande, sentado numa pilha de moedas. */
export function Ilustracao3DReserva({ size = 150 }: { size?: number }) {
  const ids = useIds();
  return (
    <Base size={size} ids={ids}>
      <Ellipse cx={100} cy={188} rx={74} ry={11} fill={`url(#${ids.sombra})`} />
      {[0, 1, 2].map((i) => (
        <MoedaDeitada key={i} cx={100 + (i % 2) * 4} cy={170 - i * 15} rx={58} ids={ids} />
      ))}
      <Path d="M140 120 C176 118 178 84 158 74" stroke={`url(#${ids.rabo})`} strokeWidth={14} strokeLinecap="round" fill="none" />
      <Ellipse cx={100} cy={112} rx={42} ry={30} fill={`url(#${ids.pelo})`} />
      <Cabeca cx={100} cy={62} r={40} ids={ids} />
      <Moeda cx={100} cy={116} r={24} ids={ids} />
      <Pata cx={76} cy={114} r={12} ids={ids} giro={20} />
      <Pata cx={124} cy={114} r={12} ids={ids} giro={-20} />
      <Brilho x={160} y={28} s={0.8} />
    </Base>
  );
}

/** Bloco pequeno: gatinho espiando com uma moeda. */
export function Ilustracao3DEsfera({ size = 96 }: { size?: number }) {
  const ids = useIds();
  return (
    <Base size={size} ids={ids}>
      <Cabeca cx={92} cy={120} r={62} ids={ids} olhar={-1} />
      <Moeda cx={160} cy={150} r={30} ids={ids} giro={-12} />
      <Pata cx={138} cy={172} r={17} ids={ids} giro={-15} feijoes />
    </Base>
  );
}
