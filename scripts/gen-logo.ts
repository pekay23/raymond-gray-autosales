import { readFileSync, writeFileSync } from "fs";

const data = readFileSync("C:\\Projects\\raymond-gray-autosales\\public\\RaymondgraylogoNoTextNoBG.png");
const base64 = data.toString("base64");
const content = 'export const LOGO_BASE64 = "data:image/png;base64,' + base64 + '";';
writeFileSync("C:\\Projects\\raymond-gray-autosales\\lib\\logo-base64.ts", content);
console.log("Written logo-base64.ts, size:", content.length);