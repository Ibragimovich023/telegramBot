import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export const __filename = fileURLToPath(import.meta.url);
export const __dirname = path.dirname(__filename);

export const TMP_DIR = path.join(process.cwd(), "tmp");

export async function ensureTmp() {
  await fs.promises.mkdir(TMP_DIR, { recursive: true });
}

export async function safeUnlink(p) {
  try {
    await fs.promises.unlink(p);
  } catch {}
}
