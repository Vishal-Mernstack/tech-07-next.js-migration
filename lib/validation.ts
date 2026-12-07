import { z } from "zod";
import {
  availability,
  conditions,
  contactMethods,
  defaultSettings,
  deviceTypes,
  enquiryStatuses,
  repairStatuses,
} from "./content.ts";

const required = (max: number) => z.string().trim().min(1, "Enter a value.").max(max);
const optional = (max: number) => z.string().trim().max(max);
const email = z.email().max(254);
export const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ()-]{10,22}$/)
  .refine((value) => {
    const length = value.replace(/\D/g, "").length;
    return length >= 10 && length <= 15;
  }, "Enter a valid phone number.");
export const slug = required(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const money = z
  .number()
  .min(0)
  .max(100000000)
  .refine(
    (value) => Math.abs(Math.round(value * 100) - value * 100) < 0.00001,
    "Use at most two decimal places.",
  )
  .nullable();
const label = required(100);
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(500)]);
export const mediaUrl = z
  .string()
  .max(600)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.origin === "https://ik.imagekit.io" &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash &&
        url.pathname.split("/").includes("catalogue")
      );
    } catch {
      return false;
    }
  }, "Choose an uploaded public ImageKit image.");

export const productSchema = z
  .object({
    name: required(150),
    sku: required(70).regex(/^[A-Z0-9_-]+$/),
    slug,
    brand: label,
    category: label,
    description: required(5000),
    images: z.array(mediaUrl).max(12),
    specifications: z.array(z.object({ label, value: required(240) })).max(50),
    variants: z
      .array(
        z
          .object({ ram: optional(40), storage: optional(40), colour: optional(60) })
          .refine(
            (value) => value.ram || value.storage || value.colour,
            "Enter RAM, storage or colour.",
          ),
      )
      .max(50),
    originalPrice: money,
    price: money,
    stock: z.number().int().min(0).max(1000000).nullable(),
    condition: z.enum(conditions).nullable(),
    availability: z.enum(availability),
    featured: z.boolean(),
    published: z.boolean(),
    sample: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.originalPrice !== null && value.price !== null && value.price > value.originalPrice) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "Selling price must be at or below the original price.",
      });
    }
    if (
      (value.stock === 0 && value.availability === "In Stock") ||
      ((value.stock ?? 0) > 0 && value.availability === "Out of Stock")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["availability"],
        message: "Stock quantity and availability must agree.",
      });
    }
  });

const contact = {
  name: required(100),
  phone,
  email: z.union([z.literal(""), email]),
  message: required(2500),
  consent: z.literal(true),
};
export const enquirySchema = z.object(contact);
export const repairSchema = enquirySchema
  .extend({
    device: z.enum(deviceTypes),
    brand: required(100),
    model: required(100),
    date: z.iso.date(),
    contactMethod: z.enum(contactMethods),
    service: z.union([z.literal(""), slug]),
  })
  .refine((value) => value.contactMethod !== "Email" || value.email !== "", {
    path: ["email"],
    message: "Enter an email address for email contact.",
  });
export const repairUpdateSchema = z.object({
  status: z.enum(repairStatuses),
  note: optional(2000),
  estimate: money,
});
export const enquiryUpdateSchema = z.object({ status: z.enum(enquiryStatuses) });
export const loginSchema = z.object({
  email: email.toLowerCase(),
  password: z.string().min(1).max(256),
});
export const taxonomySchema = z.object({ name: label });
export const serviceSchema = z.object({
  title: required(130),
  slug,
  description: required(5000),
  icon: z.enum([
    "screen",
    "battery",
    "charging",
    "camera",
    "audio",
    "software",
    "water",
    "board",
    "laptop",
  ]),
  image: z.union([z.literal(""), mediaUrl]),
  devices: z.array(z.enum(deviceTypes)).min(1).max(deviceTypes.length),
  startingPrice: money,
  turnaround: optional(100),
  active: z.boolean(),
  order: z.number().int().min(0).max(1000),
});
export const settingsSchema = z.object({
  name: required(100),
  logo: z.union([z.literal(""), mediaUrl]),
  phone,
  secondaryPhone: phone,
  whatsapp: phone,
  address: required(250),
  hours: optional(250),
  headline: required(120),
  intro: required(350),
  promo: optional(160),
  footer: optional(300),
  instagram: optionalUrl,
  facebook: optionalUrl,
  seoTitle: required(130),
  seoDescription: required(300),
}) satisfies z.ZodType<typeof defaultSettings>;

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1).max(256),
    next: z.string().min(15).max(256),
    confirm: z.string().min(15).max(256),
  })
  .refine((v) => v.next === v.confirm && v.current !== v.next, {
    path: ["confirm"],
    message: "New passwords must match and differ from the current password.",
  });
