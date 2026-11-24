import { readFile } from "fs/promises";
import { join } from "path";

export async function getLogoDataUrl(): Promise<string | undefined> {
  try {
    const logoPath = join(process.cwd(), "public", "RaymondgraylogoNoTextNoBG.png");
    const data = await readFile(logoPath);
    return `data:image/png;base64,${data.toString("base64")}`;
  } catch {
    return undefined;
  }
}