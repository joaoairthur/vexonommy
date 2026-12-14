import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, Platform, ScrollView, View } from "react-native";
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { useTheme } from "../lib/theme";

// ---------- utilidades de cor ----------
function mix(hex: string, alvo: number, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (alvo - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const darken = (hex: string, t: number) => mix(hex, 0, t);
const lighten = (hex: string, t: number) => mix(hex, 255, t);

/** Anima de 0 a 1 sempre que `key` muda. */
function useGrow(key: string, ms = 700) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    const inicio = Date.now();
    const passo = () => {
      const p = Math.min(1, (Date.now() - inicio) / ms);
      setT(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    setT(0);
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return t;
}

// ---------- Pizza 3D (rosca) ----------
export interface Fatia {
  key: string;
  value: number;
  color: string;
}

export function Pie3D({
  data,
  width,
  selected,
  onSelect,
  children,
}: {
  data: Fatia[];
  width: number;
  selected?: string | null;
  /** toque numa fatia */
  onSelect?: (key: string) => void;
  /** conteúdo no centro da rosca */
  children?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const total = data.reduce((s, d) => s + d.value, 0);
  const t = useGrow(data.map((d) => `${d.key}${d.value}`).join("|"));

  // arrastar para os lados gira a rosca
  const [giro, setGiro] = useState(0);
  const giroRef = useRef(0);
  giroRef.current = giro;
  const inicio = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          inicio.current = giroRef.current;
        },
        onPanResponderMove: (_, g) => setGiro(inicio.current + g.dx / 90),
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const depth = 22;
  const rx = width / 2 - 14;
  const ry = rx * 0.56;
  const cx = width / 2;
  const cy = ry + 14;
  const height = cy + ry + depth + 16;
  const hr = rx * 0.5;
  const hry = ry * 0.5;

  // ângulos (gira junto com a animação)
  let a = -Math.PI / 2 + giro;
  const fatias = data
    .filter((d) => d.value > 0)
    .map((d) => {
      const sweep = total ? (d.value / total) * Math.PI * 2 * t : 0;
      const f = { ...d, a0: a, a1: a + sweep };
      a += sweep;
      return f;
    });

  const wedge = (a0: number, a1: number, ox: number, oy: number) => {
    const p = (ang: number) => `${cx + ox + rx * Math.cos(ang)},${cy + oy + ry * Math.sin(ang)}`;
    if (a1 - a0 >= Math.PI * 2 - 1e-4) {
      const m = a0 + Math.PI;
      return `M${p(a0)} A${rx},${ry} 0 1 1 ${p(m)} A${rx},${ry} 0 1 1 ${p(a0)} Z`;
    }
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${cx + ox},${cy + oy} L${p(a0)} A${rx},${ry} 0 ${large} 1 ${p(a1)} Z`;
  };

  const offset = (f: { key: string; a0: number; a1: number }) => {
    if (f.key !== selected) return [0, 0];
    const mid = (f.a0 + f.a1) / 2;
    return [Math.cos(mid) * 10, Math.sin(mid) * 10 * 0.56];
  };

  const camadas = [];
  for (let k = depth; k >= 1; k -= 2) camadas.push(k);

  return (
    <View
      style={[{ width, height }, Platform.OS === "web" ? ({ cursor: "grab", userSelect: "none" } as object) : null]}
      {...pan.panHandlers}
    >
      <Svg width={width} height={height}>
        <Defs>
          {fatias.map((f) => (
            <LinearGradient key={f.key} id={`top-${f.key}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighten(f.color, 0.28)} />
              <Stop offset="1" stopColor={f.color} />
            </LinearGradient>
          ))}
          <ClipPath id="furo">
            <Ellipse cx={cx} cy={cy} rx={hr} ry={hry} />
          </ClipPath>
        </Defs>

        {/* sombra no chão */}
        <Ellipse cx={cx} cy={cy + depth + 6} rx={rx * 0.96} ry={ry * 0.9} fill="#000" opacity={0.35} />

        {total === 0 ? (
          <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={theme.surface} />
        ) : null}

        {/* laterais: várias camadas escuras empilhadas dão a profundidade */}
        {camadas.map((k) =>
          fatias.map((f) => {
            const [ox, oy] = offset(f);
            return (
              <Path
                key={`${f.key}-${k}`}
                d={wedge(f.a0, f.a1, ox, oy + k)}
                fill={darken(f.color, k === depth ? 0.6 : 0.45)}
              />
            );
          }),
        )}

        {/* tampo */}
        {fatias.map((f) => {
          const [ox, oy] = offset(f);
          return (
            <Path
              key={`top-${f.key}`}
              d={wedge(f.a0, f.a1, ox, oy)}
              fill={`url(#top-${f.key})`}
              stroke={darken(f.color, 0.25)}
              strokeWidth={0.6}
              opacity={selected && selected !== f.key ? 0.55 : 1}
              onPress={onSelect ? () => onSelect(f.key) : undefined}
            />
          );
        })}

        {/* furo da rosca com parede interna */}
        <G clipPath="url(#furo)">
          <Rect x={0} y={0} width={width} height={height} fill={darken(theme.surface, 0.3)} />
          <Ellipse cx={cx} cy={cy + depth} rx={hr} ry={hry} fill={theme.surface} />
        </G>
      </Svg>
      {children ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: cx - hr,
            top: cy - hry,
            width: hr * 2,
            height: hry * 2 + depth * 0.6,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}

// ---------- Barras 3D ----------
export interface Grupo {
  label: string;
  bars: { value: number; color: string }[];
}

export function Bars3D({
  groups,
  height = 220,
  minWidth,
  format,
  selected,
  onSelect,
}: {
  groups: Grupo[];
  /** grupo em destaque: sobe e fica mais claro */
  selected?: number | null;
  onSelect?: (index: number) => void;
  height?: number;
  /** largura mínima do gráfico; se o conteúdo for maior, rola na horizontal */
  minWidth: number;
  format: (n: number) => string;
}) {
  const { theme } = useTheme();
  const t = useGrow(groups.map((g) => g.label + g.bars.map((b) => b.value).join(",")).join("|"));

  const porGrupo = Math.max(...groups.map((g) => g.bars.length), 1);
  const bw = porGrupo > 1 ? 18 : 26;
  const gap = 5;
  const dx = 9;
  const dy = -6;
  const groupW = Math.max(56, porGrupo * bw + (porGrupo - 1) * gap + dx + 22);
  const width = Math.max(minWidth, groups.length * groupW + 24);
  const base = height - 36;
  const topo = 30;
  const max = Math.max(...groups.flatMap((g) => g.bars.map((b) => b.value)), 1);
  const escala = (v: number) => ((base - topo) * v * t) / max;

  const grafico = (
    <Svg width={width} height={height}>
      <Defs>
        {groups.flatMap((g, gi) =>
          g.bars.map((b, bi) => (
            <LinearGradient key={`${gi}-${bi}`} id={`bar-${gi}-${bi}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighten(b.color, 0.2)} />
              <Stop offset="1" stopColor={darken(b.color, 0.15)} />
            </LinearGradient>
          )),
        )}
      </Defs>

      {/* chão em perspectiva */}
      <Polygon
        points={`8,${base} ${width - 8},${base} ${width - 8 + dx},${base + dy} ${8 + dx},${base + dy}`}
        fill={theme.surface}
      />
      {[0.25, 0.5, 0.75, 1].map((p) => {
        const y = base - (base - topo) * p;
        return (
          <Line
            key={p}
            x1={8 + dx}
            x2={width - 8}
            y1={y + dy}
            y2={y + dy}
            stroke={theme.muted}
            strokeOpacity={0.15}
            strokeDasharray="3 5"
          />
        );
      })}

      {groups.map((g, gi) => {
        const larguraBarras = g.bars.length * bw + (g.bars.length - 1) * gap;
        const x0 = 16 + gi * groupW + (groupW - larguraBarras - dx) / 2;
        const soma = g.bars.reduce((s, b) => s + b.value, 0);
        const maisAlta = Math.max(...g.bars.map((b) => escala(b.value)), 0);
        const ativo = selected === gi;
        const apagado = selected != null && !ativo;
        const sobe = ativo ? -8 : 0;
        return (
          <G key={g.label + gi} opacity={apagado ? 0.5 : 1}>
            {g.bars.map((b, bi) => {
              const h = Math.max(escala(b.value), b.value > 0 ? 2 : 0);
              const x = x0 + bi * (bw + gap);
              const y = base - h + sobe;
              const cor = ativo ? lighten(b.color, 0.12) : b.color;
              return (
                <G key={bi}>
                  {/* lateral */}
                  <Polygon
                    points={`${x + bw},${y} ${x + bw + dx},${y + dy} ${x + bw + dx},${base + sobe + dy} ${x + bw},${base + sobe}`}
                    fill={darken(cor, 0.45)}
                  />
                  {/* frente */}
                  <Rect x={x} y={y} width={bw} height={h} fill={ativo ? cor : `url(#bar-${gi}-${bi})`} />
                  {/* topo */}
                  <Polygon
                    points={`${x},${y} ${x + dx},${y + dy} ${x + bw + dx},${y + dy} ${x + bw},${y}`}
                    fill={lighten(cor, 0.35)}
                  />
                </G>
              );
            })}
            {soma > 0 ? (
              <SvgText
                x={x0 + (larguraBarras + dx) / 2}
                y={base - maisAlta + dy - 6 + sobe}
                fill={theme.ink}
                fontSize={10}
                fontFamily="GoogleSans_600SemiBold"
                textAnchor="middle"
              >
                {format(soma)}
              </SvgText>
            ) : null}
            <SvgText
              x={x0 + (larguraBarras + dx) / 2}
              y={base + 22}
              fill={ativo ? theme.ink : theme.muted}
              fontSize={10.5}
              fontFamily="GoogleSans_500Medium"
              textAnchor="middle"
            >
              {g.label.length > 10 ? `${g.label.slice(0, 9)}…` : g.label}
            </SvgText>
            {onSelect ? (
              <Rect
                x={16 + gi * groupW}
                y={0}
                width={groupW}
                height={height}
                fill="#000"
                fillOpacity={0.001}
                onPress={() => onSelect(gi)}
              />
            ) : null}
          </G>
        );
      })}
    </Svg>
  );

  if (width <= minWidth) return grafico;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // rolável pelo teclado também (Tab + setas)
      focusable
      role="group"
      accessibilityLabel="Gráfico de barras por mês, role para os lados"
    >
      {grafico}
    </ScrollView>
  );
}
