import { readFile } from "fs/promises";
import { join } from "path";
import { isCloudflareRuntime } from "./cloudflare-request-scope";

export async function getLogoDataUrl(): Promise<string | undefined> {
  try {
    if(isCloudflareRuntime()) {
      const {getCloudflareContext}=await import("@opennextjs/cloudflare");
      const {env}=getCloudflareContext();
      const assets=(env as unknown as {ASSETS?:{fetch(request:Request):Promise<Response>}}).ASSETS;
      if(!assets)return undefined;
      const result=await assets.fetch(new Request("https://assets.invalid/RaymondgraylogoNoTextNoBG.png"));
      if(!result.ok)return undefined;
      return `data:image/png;base64,${Buffer.from(await result.arrayBuffer()).toString("base64")}`;
    }
    const logoPath = join(process.cwd(), "public", "RaymondgraylogoNoTextNoBG.png");
    const data = await readFile(logoPath);
    return `data:image/png;base64,${data.toString("base64")}`;
  } catch {
    return undefined;
  }
}