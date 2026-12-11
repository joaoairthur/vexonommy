// carrega o PDF.js (servido pelo próprio site) e deixa disponível para o app ler PDFs no aparelho
import * as pdfjsLib from "/pdf/pdf.min.mjs";
window.pdfjsLib = pdfjsLib;
