import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isCloudflareRuntime } from "./cloudflare-request-scope";
import type { PdfFontLoader } from "./receipt-pdf";

const supportedFonts = new Set([
  "/fonts/DM_Sans/DMSans-Pdf-Regular.ttf",
  "/fonts/DM_Sans/DMSans-Pdf-Bold.ttf",
  "/fonts/DM_Mono/DMMono-Regular.ttf",
  "/fonts/DM_Mono/DMMono-Medium.ttf",
]);

// Resolve only bundled fonts. Cloudflare uses the internal asset binding, not
// the public hostname, stage headers, or outbound requests.
export const loadServerPdfFont: PdfFontLoader = async path => {
  if (!supportedFonts.has(path)) return undefined;
  if (isCloudflareRuntime()) {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = getCloudflareContext();
    const assets = (env as unknown as {ASSETS?: {fetch(request: Request): Promise<Response>}}).ASSETS;
    if (!assets) return undefined;
    const response = await assets.fetch(new Request(`https://assets.invalid${path}`));
    return response.ok ? response.arrayBuffer() : undefined;
  }
  const data = await readFile(join(process.cwd(), "public", path.slice(1)));
  return new Uint8Array(data).buffer;
};
