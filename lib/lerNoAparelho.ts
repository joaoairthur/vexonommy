// Lê o texto de prints (OCR) e de PDFs no próprio aparelho, sem IA e sem enviar o arquivo para lugar nenhum.
// Os arquivos do OCR (Tesseract) e do PDF.js ficam no próprio site, em /ocr e /pdf.
import { Platform } from "react-native";

type Tesseract = {
  createWorker: (
    lang: string,
    oem: number,
    opts: Record<string, unknown>,
  ) => Promise<{
    recognize: (img: unknown) => Promise<{ data: { text: string } }>;
    setParameters: (p: Record<string, string>) => Promise<unknown>;
    terminate: () => Promise<void>;
  }>;
};

declare global {
  interface Window {
    Tesseract?: Tesseract;
    pdfjsLib?: {
      GlobalWorkerOptions: { workerSrc: string };
      getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<PdfDoc> };
    };
  }
}
interface PdfDoc {
  numPages: number;
  getPage: (n: number) => Promise<{
    getTextContent: () => Promise<{ items: { str: string; transform: number[] }[] }>;
  }>;
}

export const podeLerNoAparelho = Platform.OS === "web";

function carregarScript(src: string, modulo = false) {
  return new Promise<void>((ok, erro) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src;
    s.dataset.src = src;
    if (modulo) s.type = "module";
    s.onload = () => ok();
    s.onerror = () => erro(new Error("Não consegui carregar o leitor. Verifique a internet e tente de novo."));
    document.head.appendChild(s);
  });
}

async function arquivoParaBlob(uri: string, file?: Blob) {
  if (file) return file;
  return await (await fetch(uri)).blob();
}

/** Aumenta e deixa em tons de cinza: o OCR acerta muito mais em texto pequeno de print de celular. */
async function prepararParaOcr(blob: Blob): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(blob);
  const escala = img.width < 1600 ? Math.min(3, 1600 / img.width) : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * escala);
  c.height = Math.round(img.height * escala);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const px = ctx.getImageData(0, 0, c.width, c.height);
  const d = px.data;
  // tons de cinza; se o fundo for escuro (modo escuro do app do banco), inverte para texto escuro no claro
  let soma = 0;
  for (let i = 0; i < d.length; i += 4) soma += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const escuro = soma / (d.length / 4) < 110;
  for (let i = 0; i < d.length; i += 4) {
    let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (escuro) g = 255 - g;
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(px, 0, 0);
  return c;
}

let workerPromessa: ReturnType<Tesseract["createWorker"]> | null = null;

async function obterWorker() {
  await carregarScript("/ocr/tesseract.min.js");
  if (!window.Tesseract) throw new Error("Leitor de prints indisponível neste navegador.");
  if (!workerPromessa) {
    workerPromessa = window.Tesseract.createWorker("por", 1, {
      workerPath: "/ocr/worker.min.js",
      corePath: "/ocr/",
      langPath: "/ocr/",
      workerBlobURL: false, // respeita a política de segurança do site (sem workers de blob)
      gzip: true,
    }).then(async (w) => {
      await w.setParameters({ preserve_interword_spaces: "1" });
      return w;
    });
  }
  return workerPromessa;
}

/** Texto de um print, lido no aparelho. */
export async function lerTextoDoPrint(uri: string, file?: Blob): Promise<string> {
  const [w, canvas] = await Promise.all([obterWorker(), arquivoParaBlob(uri, file).then(prepararParaOcr)]);
  const r = await w.recognize(canvas);
  return r.data.text;
}

/** Texto de um PDF com texto (fatura baixada do banco). PDF escaneado (só imagem) volta vazio. */
export async function lerTextoDoPdf(uri: string, file?: Blob): Promise<string> {
  await carregarScript("/pdf/carregar.mjs", true);
  for (let i = 0; i < 50 && !window.pdfjsLib; i++) await new Promise((r) => setTimeout(r, 100));
  const pdfjs = window.pdfjsLib;
  if (!pdfjs) throw new Error("Leitor de PDF indisponível neste navegador.");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs";
  const dados = await (await arquivoParaBlob(uri, file)).arrayBuffer();
  const doc = await pdfjs.getDocument({ data: dados }).promise;
  const linhas: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 30); n++) {
    const pag = await doc.getPage(n);
    const { items } = await pag.getTextContent();
    // agrupa os pedaços de texto pela altura na página para remontar as linhas
    const porY = new Map<number, { x: number; s: string }[]>();
    for (const it of items) {
      if (!it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      porY.set(y, [...(porY.get(y) ?? []), { x: it.transform[4], s: it.str }]);
    }
    [...porY.entries()]
      .sort((a, b) => b[0] - a[0])
      .forEach(([, partes]) => linhas.push(partes.sort((a, b) => a.x - b.x).map((p) => p.s).join(" ")));
  }
  return linhas.join("\n");
}
