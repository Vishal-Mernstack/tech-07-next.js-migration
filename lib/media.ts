import { randomUUID } from "node:crypto";
import ImageKit from "@imagekit/nodejs";
import sharp from "sharp";
import { z } from "zod";

const imageResponse = z.object({ fileId: z.string().min(1), url: z.url() });
function credentials() {
  const key = process.env.IMAGEKIT_PRIVATE_KEY;
  const endpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "");
  if (!key || !endpoint || !/^https:\/\/ik\.imagekit\.io\/[\w-]+$/.test(endpoint)) {
    throw new Error("Image uploads are unavailable. Check ImageKit configuration.");
  }
  return { key, endpoint, authorization: "Basic " + Buffer.from(key + ":").toString("base64") };
}

export async function uploadImage(file: File, privateFile = false) {
  if (file.size > 3_500_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG or WebP image under 3.5 MB.");
  }
  const { authorization, endpoint } = credentials();
  let image: Buffer;
  try {
    image = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 24_000_000 })
      .rotate()
      .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new Error("The image could not be read. Choose a valid image.");
  }

  const data = new FormData();
  data.set("file", new Blob([new Uint8Array(image)], { type: "image/webp" }));
  data.set("fileName", randomUUID() + ".webp");
  data.set("folder", privateFile ? "/tech07/repair-private" : "/tech07/catalogue");
  data.set("isPrivateFile", String(privateFile));
  const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { authorization },
    body: data,
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("ImageKit could not upload the image. Try again.");
  const uploaded = imageResponse.parse(await response.json());
  if (
    !uploaded.url.startsWith(
      endpoint + "/tech07/" + (privateFile ? "repair-private" : "catalogue") + "/",
    )
  ) {
    await removeImage(uploaded.fileId);
    throw new Error("The returned image URL did not match the configured folder.");
  }
  return uploaded;
}

export async function removeImage(fileId: string) {
  const { authorization } = credentials();
  const response = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(fileId), {
    method: "DELETE",
    headers: { authorization },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok && response.status !== 404)
    throw new Error("ImageKit could not delete the image.");
}

export function privateImage(url: string) {
  const { key, endpoint } = credentials();
  if (!url.startsWith(endpoint + "/tech07/repair-private/")) return "";
  return new ImageKit({ privateKey: key }).helper.buildSrc({
    urlEndpoint: endpoint,
    src: url.slice(endpoint.length),
    signed: true,
    expiresIn: 120,
  });
}
