import type { DocumentPickerAsset } from "expo-document-picker";
import { File as ArquivoExpo } from "expo-file-system";
import { Platform } from "react-native";
export { lerCSV, lerOFX, paraRascunhos, sugerirCategoria } from "./extratos";

// ---------- tipo de arquivo ----------
export type TipoArquivo = "imagem" | "pdf" | "ofx" | "csv" | "outro";

export function tipoDoArquivo(nome: string, mime?: string | null): TipoArquivo {
  const ext = nome.toLowerCase().split(".").pop() ?? "";
  if (["ofx", "qfx"].includes(ext)) return "ofx";
  if (["csv", "txt"].includes(ext) || mime === "text/csv") return "csv";
  if (ext === "pdf" || mime === "application/pdf") return "pdf";
  if (["png", "jpg", "jpeg", "heic", "heif", "webp"].includes(ext) || mime?.startsWith("image/")) return "imagem";
  return "outro";
}

// ---------- leitura e decodificação ----------
async function bytesDo(asset: DocumentPickerAsset): Promise<Uint8Array> {
  if (Platform.OS === "web") {
    if (asset.file) return new Uint8Array(await asset.file.arrayBuffer());
    return new Uint8Array(await (await fetch(asset.uri)).arrayBuffer());
  }
  return await new ArquivoExpo(asset.uri).bytes();
}

/** UTF-8 quando válido; senão Windows-1252/Latin-1, comum em extratos de bancos brasileiros. */
function decodificar(b: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    let s = "";
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return s;
  }
}

export async function lerTexto(asset: DocumentPickerAsset) {
  return decodificar(await bytesDo(asset));
}

