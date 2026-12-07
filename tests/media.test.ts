import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { privateImage, uploadImage } from "../lib/media.ts";

test("ImageKit uses separate public and private folders, and signs private delivery", async (t) => {
  const originalEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
  const originalKey = process.env.IMAGEKIT_PRIVATE_KEY;
  process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/tech07-qa";
  process.env.IMAGEKIT_PRIVATE_KEY = "qa-only-imagekit-key";
  t.after(() => {
    if (originalEndpoint === undefined) delete process.env.IMAGEKIT_URL_ENDPOINT;
    else process.env.IMAGEKIT_URL_ENDPOINT = originalEndpoint;
    if (originalKey === undefined) delete process.env.IMAGEKIT_PRIVATE_KEY;
    else process.env.IMAGEKIT_PRIVATE_KEY = originalKey;
  });

  const calls: FormData[] = [];
  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL, options?: RequestInit) => {
    assert.equal(url, "https://upload.imagekit.io/api/v1/files/upload");
    assert.match(new Headers(options?.headers).get("authorization") || "", /^Basic /);
    assert.ok(options?.body instanceof FormData);
    calls.push(options.body);
    const file = options.body.get("file");
    assert.ok(file instanceof File);
    assert.equal(file.type, "image/webp");
    return Response.json({
      fileId: "simulated-image",
      url:
        String(process.env.IMAGEKIT_URL_ENDPOINT) +
        String(options.body.get("folder")) +
        "/photo.webp",
    });
  });
  const raster = await sharp({
    create: { width: 8, height: 8, channels: 4, background: { r: 245, g: 197, b: 24, alpha: 0.5 } },
  })
    .png()
    .toBuffer();
  const photo = new File([new Uint8Array(raster)], "photo.png", { type: "image/png" });
  await uploadImage(photo);
  const repair = await uploadImage(photo, true);
  assert.deepEqual(
    calls.map((body) => [body.get("folder"), body.get("isPrivateFile")]),
    [
      ["/tech07/catalogue", "false"],
      ["/tech07/repair-private", "true"],
    ],
  );
  const signed = new URL(privateImage(repair.url));
  assert.equal(signed.pathname, "/tech07-qa/tech07/repair-private/photo.webp");
  assert.ok(signed.searchParams.has("ik-s"));
  assert.ok(Number(signed.searchParams.get("ik-t")) > Math.floor(Date.now() / 1000));
  assert.equal(privateImage("https://ik.imagekit.io/tech07-qa/tech07/catalogue/photo.webp"), "");
  assert.equal(
    privateImage("https://ik.imagekit.io/tech07-qa/tech07/repair-private/../catalogue/photo.webp"),
    "",
  );
  assert.equal(
    privateImage(
      "https://ik.imagekit.io/tech07-qa/tech07/repair-private/photo.webp?unexpected=true",
    ),
    "",
  );
  await assert.rejects(
    uploadImage(new File([new Uint8Array(raster)], "bad.webp", { type: "image/webp" })),
    /could not be read/,
  );
  await assert.rejects(
    uploadImage(new File(["not a photo"], "bad.png", { type: "image/png" })),
    /could not be read/,
  );
});
