import Svg, { Circle, Path } from "react-native-svg";

/** Rosto do gato do vexonommy no estilo dos ícones da barra (traço 2, cantos arredondados). */
export function IconeGato({ size = 22, color = "#fff", strokeWidth = 2, fill = "none" }: { size?: number; color?: string; strokeWidth?: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path fill={fill} d="M5.2 9.2 4.6 3.6 9 6.6c2-.6 4-.6 6 0l4.4-3 -.6 5.6c.9 1.4 1.2 3 .9 4.6C19.1 18 16 20.5 12 20.5S4.9 18 4.3 13.8c-.3-1.6 0-3.2.9-4.6Z" />
      <Circle cx={9} cy={12.6} r={0.9} fill={color} stroke="none" />
      <Circle cx={15} cy={12.6} r={0.9} fill={color} stroke="none" />
      <Path d="M11.2 15.3h1.6L12 16.2Z" fill={color} strokeWidth={1.4} />
      <Path d="M1.8 14.2 4.4 14.6M2.2 16.8l2.4-.8M22.2 14.2l-2.6.4M21.8 16.8l-2.4-.8" />
    </Svg>
  );
}
