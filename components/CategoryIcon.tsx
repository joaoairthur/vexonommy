import {
  Bike,
  CarFront,
  CarTaxiFront,
  Fuel,
  House,
  PawPrint,
  Pill,
  Popcorn,
  Receipt,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Sofa,
  Utensils,
  Zap,
} from "lucide-react-native";
import { View } from "react-native";
import { CATEGORY_COLOR, type Category } from "../lib/types";

export const CATEGORY_ICON = {
  Supermercado: ShoppingCart,
  Combustível: Fuel,
  iFood: Bike,
  Restaurante: Utensils,
  Transporte: CarTaxiFront,
  Farmácia: Pill,
  Assinaturas: Repeat,
  Lazer: Popcorn,
  Compras: ShoppingBag,
  Pets: PawPrint,
  Casa: Sofa,
  Moradia: House,
  Contas: Zap,
  Veículo: CarFront,
  Outros: Receipt,
} satisfies Record<Category, unknown>;

/** Ícone da finalidade num quadrado com a cor da categoria. */
export function CategoryIcon({ category, size = 48 }: { category: Category; size?: number }) {
  const Icon = CATEGORY_ICON[category] ?? Receipt;
  const cor = CATEGORY_COLOR[category] ?? "#94A3B8";
  return (
    <View
      className="items-center justify-center rounded-2xl"
      style={{ width: size, height: size, backgroundColor: `${cor}26` }}
    >
      <Icon size={size * 0.44} color={cor} />
    </View>
  );
}
