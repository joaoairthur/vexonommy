import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

/** Joguinho da 404: o gato do vexonommy voa entre colunas e pega moedas. */

const ALTURA = 440;
const GRAVIDADE = 1500; // px/s²
const PULO = -470; // px/s
const VEL = 165; // px/s das colunas
const VAO = 158; // espaço entre as colunas de cima e de baixo
const LARG_COL = 58;
const DIST_COL = 230;
const RAIO = 16; // raio de colisão do gato
const CHAVE_RECORDE = "vexonommy:recorde-404";

type Fase = "pronto" | "jogando" | "fim";

interface Coluna {
  x: number;
  /** centro do vão */
  y: number;
  passou: boolean;
  moeda: boolean;
}

function novaColuna(x: number): Coluna {
  const margem = 70;
  const y = margem + VAO / 2 + Math.random() * (ALTURA - 2 * margem - VAO);
  return { x, y, passou: false, moeda: true };
}

export function FlappyGato({ largura }: { largura: number }) {
  const [, desenhar] = useState(0);
  const [fase, setFase] = useState<Fase>("pronto");
  const [recorde, setRecorde] = useState(0);
  const estado = useRef({ y: ALTURA / 2, v: 0, pontos: 0, colunas: [] as Coluna[], t: 0, fimEm: 0 });
  const faseRef = useRef<Fase>("pronto");
  const gatoX = Math.round(largura * 0.28);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE_RECORDE)
      .then((v) => v && setRecorde(Number(v) || 0))
      .catch(() => {});
  }, []);

  const reiniciar = useCallback(() => {
    estado.current = {
      y: ALTURA / 2,
      v: 0,
      pontos: 0,
      colunas: [novaColuna(largura + 80), novaColuna(largura + 80 + DIST_COL)],
      t: 0,
      fimEm: 0,
    };
  }, [largura]);

  const terminar = useCallback(() => {
    faseRef.current = "fim";
    estado.current.fimEm = Date.now();
    setFase("fim");
    const p = estado.current.pontos;
    setRecorde((r) => {
      if (p > r) {
        AsyncStorage.setItem(CHAVE_RECORDE, String(p)).catch(() => {});
        return p;
      }
      return r;
    });
  }, []);

  const pular = useCallback(() => {
    const f = faseRef.current;
    if (f === "fim") {
      if (Date.now() - estado.current.fimEm < 450) return; // evita reiniciar sem querer
      reiniciar();
      faseRef.current = "pronto";
      setFase("pronto");
      desenhar((n) => n + 1);
      return;
    }
    if (f === "pronto") {
      reiniciar();
      faseRef.current = "jogando";
      setFase("jogando");
    }
    estado.current.v = PULO;
  }, [reiniciar]);

  // barra de espaço / seta para cima no computador
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const tecla = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        pular();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [pular]);

  // laço do jogo
  useEffect(() => {
    let raf = 0;
    let antes = 0;
    const passo = (agora: number) => {
      const dt = antes ? Math.min(0.033, (agora - antes) / 1000) : 0;
      antes = agora;
      const s = estado.current;
      s.t += dt;
      if (faseRef.current === "jogando") {
        s.v += GRAVIDADE * dt;
        s.y += s.v * dt;
        for (const c of s.colunas) {
          c.x -= VEL * dt;
          // pegar a moeda no meio do vão
          if (c.moeda && Math.abs(c.x + LARG_COL / 2 - gatoX) < RAIO + 10 && Math.abs(c.y - s.y) < RAIO + 12) {
            c.moeda = false;
            s.pontos += 1;
          }
          if (!c.passou && c.x + LARG_COL < gatoX - RAIO) c.passou = true;
          // colisão com as colunas
          const dentroX = gatoX + RAIO - 4 > c.x && gatoX - RAIO + 4 < c.x + LARG_COL;
          const foraDoVao = s.y - RAIO + 4 < c.y - VAO / 2 || s.y + RAIO - 4 > c.y + VAO / 2;
          if (dentroX && foraDoVao) terminar();
        }
        if (s.colunas[0] && s.colunas[0].x < -LARG_COL - 10) {
          s.colunas.shift();
          const ultima = s.colunas[s.colunas.length - 1];
          s.colunas.push(novaColuna((ultima?.x ?? largura) + DIST_COL));
        }
        // o teto só segura o gato; o chão encerra a rodada
        if (s.y - RAIO < 0) {
          s.y = RAIO;
          s.v = Math.max(0, s.v);
        }
        if (s.y + RAIO > ALTURA) terminar();
      } else if (faseRef.current === "pronto") {
        s.y = ALTURA / 2 + Math.sin(s.t * 3) * 8; // flutua esperando o toque
      }
      desenhar((n) => (n + 1) % 1e6);
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [gatoX, largura, terminar]);

  const s = estado.current;
  const giro = fase === "jogando" ? Math.max(-25, Math.min(70, s.v / 9)) : 0;

  return (
    <Pressable
      onPressIn={pular}
      accessibilityRole="button"
      accessibilityLabel="Jogo: toque para o gato voar"
      style={{ width: largura, height: ALTURA, borderRadius: 28, overflow: "hidden" }}
    >
      <Svg width={largura} height={ALTURA}>
        <Defs>
          <LinearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#140d1f" />
            <Stop offset="1" stopColor="#060608" />
          </LinearGradient>
          <LinearGradient id="neon" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#B57BFF" />
            <Stop offset="0.55" stopColor="#E062B8" />
            <Stop offset="1" stopColor="#FF9A4D" />
          </LinearGradient>
          <LinearGradient id="col" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#7C3AED" />
            <Stop offset="1" stopColor="#C2259B" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={largura} height={ALTURA} fill="url(#ceu)" />

        {/* estrelinhas que passam devagar */}
        {Array.from({ length: 18 }, (_, i) => {
          const x = ((i * 97 - s.t * 18 * (1 + (i % 3))) % (largura + 20) + largura + 20) % (largura + 20) - 10;
          return <Circle key={i} cx={x} cy={(i * 53) % ALTURA} r={i % 4 === 0 ? 1.6 : 1} fill="#fff" opacity={0.25} />;
        })}

        {/* colunas e moedas */}
        {s.colunas.map((c, i) => (
          <G key={i}>
            <Rect x={c.x} y={-20} width={LARG_COL} height={c.y - VAO / 2 + 20} rx={14} fill="url(#col)" opacity={0.9} />
            <Rect x={c.x} y={c.y + VAO / 2} width={LARG_COL} height={ALTURA - c.y - VAO / 2 + 20} rx={14} fill="url(#col)" opacity={0.9} />
            <Rect x={c.x + 6} y={-20} width={6} height={c.y - VAO / 2 + 8} rx={3} fill="#fff" opacity={0.18} />
            <Rect x={c.x + 6} y={c.y + VAO / 2 + 12} width={6} height={ALTURA} rx={3} fill="#fff" opacity={0.18} />
            {c.moeda ? (
              <G transform={`translate(${c.x + LARG_COL / 2} ${c.y + Math.sin(s.t * 4 + i) * 4})`}>
                <Circle r={11} fill="none" stroke="#FFB15C" strokeWidth={3} />
                <Path d="M-3 -6 Q-6 0 -3 6" stroke="#FFB15C" strokeWidth={2} fill="none" strokeLinecap="round" />
              </G>
            ) : null}
          </G>
        ))}

        {/* o gato */}
        <G transform={`translate(${gatoX} ${s.y}) rotate(${giro}) scale(1.55) translate(-12 -12)`}>
          <Path
            d="M5.2 9.2 4.6 3.6 9 6.6c2-.6 4-.6 6 0l4.4-3 -.6 5.6c.9 1.4 1.2 3 .9 4.6C19.1 18 16 20.5 12 20.5S4.9 18 4.3 13.8c-.3-1.6 0-3.2.9-4.6Z"
            fill="#060608"
            stroke="url(#neon)"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx={9} cy={12.6} r={1.2} fill="#B57BFF" />
          <Circle cx={15} cy={12.6} r={1.2} fill="#FF9A4D" />
          <Path d="M11.2 15.3h1.6L12 16.2Z" fill="#E062B8" />
          <Path d="M1.8 14.2 4.4 14.6M22.2 14.2l-2.6.4" stroke="url(#neon)" strokeWidth={1.4} strokeLinecap="round" />
        </G>

        {/* placar */}
        <SvgText x={largura / 2} y={58} fill="#fff" fontSize={44} fontFamily="GoogleSans_700Bold" textAnchor="middle" opacity={fase === "pronto" ? 0 : 1}>
          {s.pontos}
        </SvgText>
        <SvgText x={largura - 18} y={30} fill="#9894AA" fontSize={12} fontFamily="GoogleSans_500Medium" textAnchor="end">
          {`recorde ${recorde}`}
        </SvgText>

        {fase === "pronto" ? (
          <SvgText x={largura / 2} y={ALTURA - 46} fill="#C99BFF" fontSize={15} fontFamily="GoogleSans_600SemiBold" textAnchor="middle">
            {Platform.OS === "web" ? "Toque ou aperte espaço para voar" : "Toque para voar"}
          </SvgText>
        ) : null}
        {fase === "fim" ? (
          <G>
            <Rect x={largura / 2 - 130} y={ALTURA / 2 - 62} width={260} height={124} rx={22} fill="#131219" opacity={0.94} />
            <SvgText x={largura / 2} y={ALTURA / 2 - 22} fill="#fff" fontSize={20} fontFamily="GoogleSans_700Bold" textAnchor="middle">
              {s.pontos >= recorde && s.pontos > 0 ? "Novo recorde!" : "Ops, bateu!"}
            </SvgText>
            <SvgText x={largura / 2} y={ALTURA / 2 + 6} fill="#9894AA" fontSize={14} fontFamily="GoogleSans_500Medium" textAnchor="middle">
              {`${s.pontos} ${s.pontos === 1 ? "moeda" : "moedas"} · recorde ${recorde}`}
            </SvgText>
            <SvgText x={largura / 2} y={ALTURA / 2 + 36} fill="#C99BFF" fontSize={14} fontFamily="GoogleSans_600SemiBold" textAnchor="middle">
              Toque para jogar de novo
            </SvgText>
          </G>
        ) : null}
      </Svg>
      <View pointerEvents="none" style={{ position: "absolute", inset: 0, borderRadius: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" }} />
    </Pressable>
  );
}
