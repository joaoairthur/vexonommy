import { Image } from "react-native";

/**
 * Gatinho 3D brincando com a moeda (modelo enviado pelo Jones, fundo removido).
 * É decorativo: fica escondido dos leitores de tela.
 */
const GATO = require("../assets/gato-moeda.webp");
const ROSTO = require("../assets/gato-rosto.webp");

function Foto({ fonte, size, proporcao }: { fonte: number; size: number; proporcao: number }) {
  return (
    <Image
      source={fonte}
      style={{ width: size, height: size * proporcao }}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}

/** Início: gatinho dando um tapinha na moeda. */
export function Ilustracao3DInicio({ size = 170 }: { size?: number }) {
  return <Foto fonte={GATO} size={size} proporcao={615 / 600} />;
}

/** Reserva: o mesmo gatinho, menor. */
export function Ilustracao3DReserva({ size = 150 }: { size?: number }) {
  return <Foto fonte={GATO} size={size} proporcao={615 / 600} />;
}

/** Bloco pequeno: o rostinho espiando. */
export function Ilustracao3DEsfera({ size = 96 }: { size?: number }) {
  return <Foto fonte={ROSTO} size={size} proporcao={301 / 320} />;
}
