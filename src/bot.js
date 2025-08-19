import axios from "axios";
import fs from "fs";
import path from "path";
import { v4 as uuid } from "uuid";
import { Telegraf, Markup } from "telegraf";
import { TMP_DIR, ensureTmp, safeUnlink } from "./utils.js";
import { toSquareVideo, normalizeVideo } from "./ffmpeg.js";

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) throw new Error("BOT_TOKEN .env da yoq!");

export const bot = new Telegraf(BOT_TOKEN);

bot.start((ctx) => {
  return ctx.reply(
    "Salom! Men dumaloq video ↔ oddiy video konvertatsiya botman.\n" +
    "📹 Oddiy video yuboring — dumaloq video qaytaraman.\n" +
    "🔵 Dumaloq video yuboring — oddiy video qaytaraman.",
    Markup.inlineKeyboard([[Markup.button.callback("ℹ️ Yordam", "help")]])
  );
});

bot.action("help", (ctx) => {
  return ctx.editMessageText(
    "Qanday ishlaydi:\n" +
    "• Dumaloq video yuborsangiz — oddiy videoga aylantiraman.\n" +
    "• Oddiy video yuborsangiz — dumaloq videoga aylantiraman.\n\n" +
    "Video-note odatda kvadrat va ≤60 s boladi."
  );
});

async function downloadTelegramFile(fileId, outPath, bot) {
  const file = await bot.telegram.getFile(fileId);
  const fileUrl = `https://api.telegram.org/file/bot${bot.telegram.token}/${file.file_path}`;
  const res = await axios.get(fileUrl, { responseType: "stream" });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(outPath);
    res.data.pipe(ws);
    ws.on("finish", resolve);
    ws.on("error", reject);
  });
  return outPath;
}

bot.on("video_note", async (ctx) => {
  await ensureTmp();
  const id = uuid();
  const src = path.join(TMP_DIR, `${id}_src.mp4`);
  const out = path.join(TMP_DIR, `${id}_out.mp4`);

  try {
    const fileId = ctx.message.video_note.file_id;
    await ctx.reply("⏳ Dumaloq video qabul qilindi, oddiy video formatga ogiryapman...");
    await downloadTelegramFile(fileId, src, bot);
    await normalizeVideo(src, out);
    await ctx.replyWithVideo({ source: out }, { caption: "✅ Dumaloq video oddiy videoga aylantirildi." });
  } catch (e) {
    console.error(e);
    await ctx.reply("❌ Xatolik yuz berdi.");
  } finally {
    await safeUnlink(src);
    await safeUnlink(out);
  }
});

bot.on("video", async (ctx) => {
  await ensureTmp();
  const id = uuid();
  const src = path.join(TMP_DIR, `${id}_src.mp4`);
  const out = path.join(TMP_DIR, `${id}_note.mp4`);
  const maxDur = Number(process.env.MAX_VIDEO_NOTE_DURATION || 60);

  try {
    const fileId = ctx.message.video.file_id;
    await ctx.reply("⏳ Video qabul qilindi, dumaloq video tayyorlanyapti...");
    await downloadTelegramFile(fileId, src, bot);
    await toSquareVideo(src, out, { size: 640, maxDurationSec: maxDur });
    await ctx.replyWithVideoNote({ source: out });
  } catch (e) {
    console.error(e);
    await ctx.reply("❌ Xatolik yuz berdi.");
  } finally {
    await safeUnlink(src);
    await safeUnlink(out);
  }
});

bot.on("message", async (ctx) => {
  if (!ctx.message.video && !ctx.message.video_note) {
    await ctx.reply("📹 Menga video yoki dumaloq video yuboring.\n/help ni bosing — qisqa qo‘llanma.");
  }
});
