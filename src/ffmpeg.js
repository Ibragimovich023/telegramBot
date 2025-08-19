import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";

ffmpeg.setFfmpegPath(ffmpegPath);

export async function normalizeVideo(input, output) {
  return new Promise((resolve, reject) => {
    ffmpeg(input)
      .outputOptions([
        "-c:v libx264",   
        "-c:a copy"       
      ])
      .save(output)
      .on("end", resolve)
      .on("error", reject);
  });
}

export async function toSquareVideo(input, output, { size = 640, maxDurationSec = 60 } = {}) {
  return new Promise((resolve, reject) => {
    ffmpeg(input)
      .outputOptions([
        "-t " + maxDurationSec, 
        "-c:v libx264",
        "-c:a copy"           
      ])
      .videoFilters([
        `scale=${size}:${size}:force_original_aspect_ratio=decrease`,
        `pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:black`
      ])
      .save(output)
      .on("end", resolve)
      .on("error", reject);
  });
}
