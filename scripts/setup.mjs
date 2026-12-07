import { MongoClient } from "mongodb";
import { defaultSettings, seedProducts, seedServices, brands, categories } from "../lib/content.ts";
import { passwordHash } from "../lib/password.ts";
import { loginSchema, productSchema, serviceSchema } from "../lib/validation.ts";

if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI before running setup.");
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
const db = client.db(process.env.MONGODB_DB || "tech07");
const now = new Date();
const dated = { createdAt: now, updatedAt: now };
try {
  const unique = (name, key) => db.collection(name).createIndex({ [key]: 1 }, { unique: true });
  await Promise.all([
    unique("products", "sku"),
    unique("products", "slug"),
    unique("services", "slug"),
    unique("brands", "name"),
    unique("categories", "name"),
    unique("profiles", "email"),
    unique("settings", "key"),
    unique("repairs", "reference"),
    unique("sessions", "hash"),
    unique("limits", "key"),
    unique("media", "fileId"),
    unique("media", "url"),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("limits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("products").createIndex({ published: 1, archived: 1, createdAt: -1 }),
    db.collection("products").createIndex({ brand: 1, category: 1, archived: 1 }),
    db.collection("repairs").createIndex({ status: 1, createdAt: -1 }),
    db.collection("enquiries").createIndex({ status: 1, createdAt: -1 }),
    db.collection("audit").createIndex({ createdAt: -1 }),
  ]);
  const mode = process.argv[2];
  if (mode === "seed") {
    const upsert = (name, query, value) =>
      db
        .collection(name)
        .updateOne(query, { $setOnInsert: { ...value, ...dated } }, { upsert: true });
    for (const [name, values] of [
      ["brands", brands],
      ["categories", categories],
    ]) {
      for (const value of values) await upsert(name, { name: value }, { name: value });
    }
    for (const { archived, ...input } of seedProducts) {
      const value = productSchema.parse(input);
      await upsert("products", { sku: value.sku }, { ...value, archived });
    }
    for (const input of seedServices) {
      const value = serviceSchema.parse(input);
      await upsert("services", { slug: value.slug }, value);
    }
    await upsert("settings", { key: "public" }, { key: "public", values: defaultSettings });
    console.log("Seed completed. Existing records were preserved.");
  } else if (mode === "admin") {
    const { email, password } = loginSchema.parse({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    if (password.length < 15) throw new Error("Use a unique password of at least 15 characters.");
    const result = await db.collection("profiles").updateOne(
      { email },
      {
        $setOnInsert: {
          email,
          passwordHash: await passwordHash(password),
          role: "admin",
          active: true,
          ...dated,
        },
      },
      { upsert: true },
    );
    console.log(
      result.upsertedCount
        ? "Administrator created."
        : "Administrator already exists. Existing credentials were preserved.",
    );
  } else console.log("MongoDB indexes are current.");
} finally {
  await client.close();
}
