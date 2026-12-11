import { ActivityIndicator, View } from "react-native";

/** Rota de retorno do login do Google; o Portao redireciona assim que a sessão chega. */
export default function AuthCallback() {
  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator size="large" color="#C99BFF" />
    </View>
  );
}
