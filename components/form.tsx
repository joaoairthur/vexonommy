import { ActivityIndicator, Pressable, TextInput, TextInputProps, View } from "react-native";
import { useTheme } from "../lib/theme";
import { Txt } from "./ui";

export function Field({
  label,
  sobreCinza = false,
  ...rest
}: TextInputProps & {
  label: string;
  /** campo dentro de um fundo cinza (surface-2): usa fundo claro para o campo aparecer */
  sobreCinza?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <View className="mb-3">
      <Txt w="medium" tone="muted" className="mb-1.5 text-xs">
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.muted}
        className={`rounded-2xl px-4 py-3.5 font-inter text-base text-ink ${sobreCinza ? "border border-line bg-surface" : "bg-surface-2"}`}
        {...rest}
      />
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  loading,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "light" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const bg = disabled
    ? "bg-surface-2"
    : variant === "primary"
      ? "bg-primary"
      : variant === "light"
        ? "border border-line bg-white"
        : "bg-surface-2";
  const tone = disabled ? "muted" : variant === "light" ? "dark" : variant === "ghost" ? "ink" : "onPrimary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      className={`flex-row items-center justify-center rounded-full py-4 ${bg}`}
    >
      {loading ? <ActivityIndicator color={variant === "light" ? "#000" : variant === "ghost" ? theme.ink : "#fff"} /> : icon}
      <Txt w="semibold" tone={tone} className={loading || icon ? "ml-2" : ""}>
        {label}
      </Txt>
    </Pressable>
  );
}
