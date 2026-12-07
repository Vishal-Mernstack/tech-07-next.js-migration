import { MongoClient, type Collection, type Db } from "mongodb";
import type { z } from "zod";
import { defaultSettings, seedProducts, seedServices, brands, categories } from "./content.ts";
import type {
  productSchema,
  serviceSchema,
  repairSchema,
  enquirySchema,
  repairUpdateSchema,
  enquiryUpdateSchema,
} from "./validation.ts";

type Dated = { createdAt: Date; updatedAt: Date };
export type Product = z.infer<typeof productSchema> & Dated & { archived: boolean };
export type Service = z.infer<typeof serviceSchema> & Dated;
export type Repair = z.infer<typeof repairSchema> &
  Dated & {
    reference: string;
    status: z.infer<typeof repairUpdateSchema>["status"];
    estimate: number | null;
    attachment?: string;
    completedAt?: Date;
    notes: { text: string; actor: string; at: Date }[];
    history: { status: z.infer<typeof repairUpdateSchema>["status"]; actor: string; at: Date }[];
  };
type Enquiry = z.infer<typeof enquirySchema> &
  Dated & { status: z.infer<typeof enquiryUpdateSchema>["status"] };
type Settings = typeof defaultSettings;
type Collections = {
  products: Product;
  services: Service;
  repairs: Repair;
  enquiries: Enquiry;
  brands: { name: string } & Dated;
  categories: { name: string } & Dated;
  settings: { key: "public"; values: Settings } & Dated;
  profiles: { email: string; passwordHash: string; role: "admin"; active: boolean } & Dated;
  sessions: {
    hash: string;
    email: string;
    expiresAt: Date;
    lastSeenAt?: Date;
    credentialVersion?: string;
  };
  limits: { key: string; count: number; expiresAt: Date };
  media: { url: string; fileId: string; name: string; createdAt: Date };
  audit: { actor: string; action: string; target: string; createdAt: Date };
};
const shared = globalThis as typeof globalThis & { tech07Client?: Promise<MongoClient> };
export function databaseName() {
  return process.env.MONGODB_DB || "tech07";
}
export async function database(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");
  shared.tech07Client ??= new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 })
    .connect()
    .catch((error) => {
      delete shared.tech07Client;
      throw error;
    });
  return (await shared.tech07Client).db(databaseName());
}
export async function collection<K extends keyof Collections>(
  name: K,
): Promise<Collection<Collections[K]>> {
  return (await database()).collection<Collections[K]>(name);
}
export const hasDatabase = () => Boolean(process.env.MONGODB_URI);
export async function settings(): Promise<Settings> {
  if (!hasDatabase()) return defaultSettings;
  const row = await (await collection("settings")).findOne({ key: "public" });
  return { ...defaultSettings, ...row?.values };
}

export const publicProducts = { published: true, archived: false };
export function previewProducts(): Product[] {
  const date = new Date(0);
  return seedProducts.map((data) => ({ ...data, createdAt: date, updatedAt: date }));
}
export async function activeServices(): Promise<Service[]> {
  if (!hasDatabase()) {
    const date = new Date(0);
    return seedServices.map((data) => ({
      ...data,
      devices: data.devices as Service["devices"],
      icon: data.icon as Service["icon"],
      createdAt: date,
      updatedAt: date,
    }));
  }
  return (await collection("services"))
    .find({ active: true })
    .sort({ order: 1, title: 1 })
    .toArray();
}
export async function taxonomies() {
  if (!hasDatabase()) return { brands, categories };
  const [brandRows, categoryRows] = await Promise.all([
    collection("brands").then((rows) => rows.find().sort({ name: 1 }).toArray()),
    collection("categories").then((rows) => rows.find().sort({ name: 1 }).toArray()),
  ]);
  return {
    brands: brandRows.map((row) => row.name),
    categories: categoryRows.map((row) => row.name),
  };
}
