import "dotenv/config";
import express from "express";
import { bot } from "./bot.js";

const app = express();
app.use(express.json());

bot.launch().then(() => {
  console.log("🤖 Bot long-polling bilan ishga tushdi");
});

app.get("/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

const DOMAIN = process.env.WEBHOOK_DOMAIN;
const PATH = process.env.WEBHOOK_PATH || "/tg-webhook";

async function maybeSetupWebhook() {
  if (!DOMAIN) return;
  try {
    await bot.telegram.setWebhook(`${DOMAIN}${PATH}`);
    app.use(bot.webhookCallback(PATH));
    console.log("🌐 Webhook ornatildi:", `${DOMAIN}${PATH}`);
  } catch (e) {
    console.error("Webhook xatosi:", e);
  }
}
maybeSetupWebhook();

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`server running on port: ${PORT}`);
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
