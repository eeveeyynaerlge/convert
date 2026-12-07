
import { Formats, Category } from "../Formats";
import { FormatHandler } from "../FormatHandler";
import { blobToCanvas, canvasToBlob } from "../common/canvas";
import { createCanvas } from "../common/canvas";

export default class BRUHHandler implements FormatHandler {
  supportedFormats = [
    Formats.PNG.builder("png").lossless().fromTo(),
    Formats.BRUH.builder("bruh").lossless().fromTo(),
  ];

  async convert(
    blob: Blob,
    from: string,
    to: string
  ): Promise<Blob> {
    if (from === "png" && to === "bruh") {
      const canvas = await blobToCanvas(blob);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      const { width, height } = canvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;

      let output = "";
      const header = new Uint8Array(8);
      const view = new DataView(header.buffer);
      view.setUint32(0, width, true);
      view.setUint32(4, height, true);

      for (let i = 0; i < 8; i++) {
        output += String.fromCharCode(header[i]);
      }

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          output += pixels[i].toString(16).padStart(2, "0");
          output += pixels[i + 1].toString(16).padStart(2, "0");
          output += pixels[i + 2].toString(16).padStart(2, "0");
        }
        if (y < height - 1) output += "\n";
      }

      return new Blob([output], { type: "image/x-bruhiff" });
    }

    if (from === "bruh" && to === "png") {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      if (bytes.length < 8) throw new Error("Invalid BRUH file");

      const view = new DataView(buffer);
      const width = view.getUint32(0, true);
      const height = view.getUint32(4, true);

      if (!width || !height || width * height > 100_000_000) {
        throw new Error("Invalid BRUH dimensions");
      }

      const data = new TextDecoder().decode(bytes.subarray(8));
      const rows = data.trim().split(/\s*\n\s*/);

      if (rows.length !== height) {
        throw new Error("Invalid BRUH row count");
      }

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      const imageData = ctx.createImageData(width, height);

      for (let y = 0; y < height; y++) {
        const row = rows[y].replace(/\s/g, "");
        if (row.length !== width * 6) {
          throw new Error("Invalid BRUH row length");
        }

        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const hex = row.slice(x * 6, x * 6 + 6);

          if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
            throw new Error("Invalid BRUH pixel data");
          }

          imageData.data[i] = parseInt(hex.slice(0, 2), 16);
          imageData.data[i + 1] = parseInt(hex.slice(2, 4), 16);
          imageData.data[i + 2] = parseInt(hex.slice(4, 6), 16);
          imageData.data[i + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      return canvasToBlob(canvas, "image/png");
    }

    throw new Error(`Unsupported conversion: ${from} to ${to}`);
  }
}
