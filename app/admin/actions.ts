"use server";

import { MongoBulkWriteError, MongoServerError, ObjectId, type Document } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { collection, taxonomies, type Repair } from "@/lib/db";
import { slugify } from "@/lib/content";
import {
  enquiryUpdateSchema,
  productSchema,
  repairUpdateSchema,
  serviceSchema,
  settingsSchema,
  taxonomySchema,
  passwordChangeSchema,
} from "@/lib/validation";
import { closeSession, limited, requireAdmin, verifyOrigin } from "@/lib/security";
import { recordAudit as record, securityWarning } from "@/lib/audit";
import { passwordHash, verifyPassword } from "@/lib/password";
import { files, field, formNumber, formValues } from "@/lib/form-data";
import { parseProducts } from "@/lib/csv";
import { removeImage, uploadImage } from "@/lib/media";
import type { FormState } from "@/lib/form-state";

class InputError extends Error {}
function id(value: string) {
  if (!ObjectId.isValid(value)) throw new InputError("Invalid record.");
  return new ObjectId(value);
}

async function change(
  run: (
    actor: string,
  ) => Promise<{ action: string; target: string; message: string; redirectTo?: string }>,
): Promise<FormState> {
  const actor = await requireAdmin();
  if (!(await verifyOrigin())) return { error: "Reload the form and try again." };
  let result;
  try {
    result = await run(actor);
    await record(actor, result.action, result.target);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return { error: (issue.path.join(" ") || "Form") + " — " + issue.message };
    }
    if (error instanceof InputError) return { error: error.message };
    if (error instanceof MongoServerError && error.code === 11000)
      return { error: "A record already uses this SKU, slug or name." };
    console.error(
      "Administrator operation failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return { error: "Unable to save changes. Try again." };
  }
  revalidatePath("/", "layout");
  if (result.redirectTo) redirect(result.redirectTo);
  return { success: result.message };
}

async function publicMedia(file: File) {
  let uploaded;
  try {
    uploaded = await uploadImage(file);
  } catch (error) {
    throw new InputError(error instanceof Error ? error.message : "Image upload failed.");
  }
  try {
    await (
      await collection("media")
    ).insertOne({ ...uploaded, name: file.name.slice(0, 150), createdAt: new Date() });
  } catch (error) {
    await removeImage(uploaded.fileId).catch(() =>
      console.error("Failed to clean up public media"),
    );
    throw error;
  }
  return uploaded.url;
}

export async function saveProduct(productId: string, _: FormState, data: FormData) {
  return change(async (actor) => {
    const now = new Date();
    const raw = formValues(data);
    const readJson = (key: string) => {
      try {
        return JSON.parse(field(data, key).trim() || "[]");
      } catch {
        throw new InputError("Enter valid JSON for " + key + ".");
      }
    };
    const value = productSchema.parse({
      ...raw,
      name: field(data, "name"),
      sku: field(data, "sku").trim().toUpperCase(),
      slug: field(data, "slug").trim() || slugify(field(data, "name")),
      images: field(data, "images")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      specifications: readJson("specifications"),
      variants: readJson("variants"),
      originalPrice: formNumber(data, "originalPrice"),
      price: formNumber(data, "price"),
      stock: formNumber(data, "stock"),
      condition: raw.condition || null,
      featured: raw.featured === "on",
      published: raw.published === "on",
      sample: raw.sample === "on",
    });
    const reference = productId ? id(productId) : new ObjectId();
    const rows = await collection("products");
    const current = productId ? await rows.findOne({ _id: reference }) : null;
    if (productId && !current) throw new InputError("Product was not found.");
    if (current && field(data, "revision") !== current.updatedAt.toISOString())
      throw new InputError("The product changed while you were editing. Reload and try again.");
    const terms = await taxonomies();
    if (!terms.brands.includes(value.brand) || !terms.categories.includes(value.category))
      throw new InputError("Choose an existing brand and category.");
    const uploads = files(data, "uploads");
    if (uploads.length + value.images.length > 12)
      throw new InputError("Select at most 12 images.");
    if (
      value.images.length &&
      (await (await collection("media")).countDocuments({ url: { $in: value.images } })) !==
        new Set(value.images).size
    ) {
      throw new InputError("Choose images from the media library.");
    }
    for (const file of uploads) {
      const url = await publicMedia(file);
      value.images.push(url);
      await record(actor, "Uploaded catalogue image", url);
    }
    if (current) {
      const result = await rows.updateOne(
        { _id: reference, updatedAt: current.updatedAt },
        {
          $set: { ...value, published: current.archived ? false : value.published, updatedAt: now },
        },
      );
      if (!result.matchedCount)
        throw new InputError("The product changed while you were editing. Reload and try again.");
    } else
      await rows.insertOne({
        _id: reference,
        ...value,
        archived: false,
        createdAt: now,
        updatedAt: now,
      });
    return {
      action: current ? "Updated product" : "Created product",
      target: reference.toHexString(),
      message: "Product saved.",
      redirectTo: current ? undefined : "/admin/products/" + reference + "/edit?created=1",
    };
  });
}

export async function archiveProduct(productId: string, archive: boolean) {
  return change(async () => {
    const result = await (
      await collection("products")
    ).updateOne(
      { _id: id(productId), archived: !archive },
      { $set: { archived: archive, published: false, updatedAt: new Date() } },
    );
    if (!result.matchedCount)
      throw new InputError("The product was already changed. Reload the page.");
    return {
      action: archive ? "Archived product" : "Restored product",
      target: productId,
      message: archive ? "Product archived." : "Product restored as a draft.",
    };
  });
}

export async function importProducts(_: FormState, data: FormData) {
  return change(async (actor) => {
    const [file] = files(data, "csv");
    if (!file || file.size > 500_000) throw new InputError("Choose a CSV file under 500 KB.");
    let products;
    try {
      products = parseProducts(await file.text());
    } catch (error) {
      throw new InputError(error instanceof Error ? error.message : "Invalid CSV.");
    }
    const terms = await taxonomies();
    const rows = await collection("products");
    const now = new Date();
    const invalid = products.find(
      (row) => !terms.brands.includes(row.brand) || !terms.categories.includes(row.category),
    );
    if (invalid) throw new InputError("Unknown brand or category for " + invalid.sku + ".");
    const urls = [...new Set(products.flatMap((product) => product.images))];
    if (
      urls.length &&
      (await (await collection("media")).countDocuments({ url: { $in: urls } })) !== urls.length
    )
      throw new InputError("Every CSV image must exist in the media library.");
    if (
      await rows.findOne({
        $or: [
          { sku: { $in: products.map((row) => row.sku) } },
          { slug: { $in: products.map((row) => row.slug) } },
        ],
      })
    ) {
      throw new InputError("An imported SKU or slug already exists.");
    }
    try {
      await rows.insertMany(
        products.map((row) => ({ ...row, archived: false, createdAt: now, updatedAt: now })),
      );
    } catch (error) {
      if (error instanceof MongoBulkWriteError && error.result.insertedCount > 0) {
        const count = error.result.insertedCount;
        await record(actor, "Partially imported CSV", String(count));
        revalidatePath("/", "layout");
        throw new InputError(
          count +
            " products were imported before the operation stopped. Check the catalogue before retrying.",
        );
      }
      throw error;
    }
    return {
      action: "Imported CSV",
      target: String(products.length),
      message: products.length + " products imported.",
    };
  });
}

export async function saveTaxonomy(kind: "brands" | "categories", _: FormState, data: FormData) {
  return change(async () => {
    if (kind !== "brands" && kind !== "categories")
      throw new InputError("Unknown catalogue group.");
    const value = taxonomySchema.parse(formValues(data));
    const rows = await collection(kind);
    const now = new Date();
    await rows.insertOne({ ...value, createdAt: now, updatedAt: now });
    return {
      action: kind === "brands" ? "Added brand" : "Added category",
      target: value.name,
      message: "Saved.",
    };
  });
}

export async function saveService(serviceId: string, _: FormState, data: FormData) {
  return change(async () => {
    const value = serviceSchema.parse({
      ...formValues(data),
      slug: field(data, "slug").trim() || slugify(field(data, "title")),
      devices: data.getAll("devices"),
      active: data.get("active") === "on",
      startingPrice: formNumber(data, "startingPrice"),
      order: formNumber(data, "order") ?? 0,
    });
    if (value.image && !(await (await collection("media")).findOne({ url: value.image })))
      throw new InputError("Choose an image from the media library.");
    const rows = await collection("services");
    const now = new Date();
    const reference = serviceId ? id(serviceId) : new ObjectId();
    if (serviceId) {
      const result = await rows.updateOne(
        { _id: reference },
        { $set: { ...value, updatedAt: now } },
      );
      if (!result.matchedCount) throw new InputError("Service was not found.");
    } else await rows.insertOne({ _id: reference, ...value, createdAt: now, updatedAt: now });
    return {
      action: serviceId ? "Updated service" : "Created service",
      target: value.slug,
      message: "Service saved.",
    };
  });
}

export async function updateRepair(repairId: string, _: FormState, data: FormData) {
  return change(async (actor) => {
    const value = repairUpdateSchema.parse({
      ...formValues(data),
      estimate: formNumber(data, "estimate"),
    });
    const rows = await collection("repairs");
    const current = await rows.findOne({ _id: id(repairId) });
    if (!current) throw new InputError("Repair request was not found.");
    if (field(data, "revision") !== current.updatedAt.toISOString())
      throw new InputError("The repair request changed. Reload and try again.");
    const now = new Date();
    const set: Partial<Repair> = { status: value.status, estimate: value.estimate, updatedAt: now };
    if (value.status === "Completed" && !current.completedAt) set.completedAt = now;
    const push: Document = {};
    if (current.status !== value.status) push.history = { status: value.status, actor, at: now };
    if (value.note) push.notes = { text: value.note, actor, at: now };
    const result = await rows.updateOne(
      { _id: current._id, updatedAt: current.updatedAt },
      { $set: set, ...(Object.keys(push).length ? { $push: push } : {}) },
    );
    if (!result.matchedCount)
      throw new InputError("The repair request changed. Reload and try again.");
    return { action: "Updated repair", target: current.reference, message: "Repair updated." };
  });
}

export async function updateEnquiry(enquiryId: string, _: FormState, data: FormData) {
  return change(async () => {
    const value = enquiryUpdateSchema.parse(formValues(data));
    const result = await (
      await collection("enquiries")
    ).updateOne({ _id: id(enquiryId) }, { $set: { ...value, updatedAt: new Date() } });
    if (!result.matchedCount) throw new InputError("Enquiry was not found.");
    return { action: "Updated enquiry", target: enquiryId, message: "Enquiry updated." };
  });
}

export async function saveSettings(_: FormState, data: FormData) {
  return change(async () => {
    const values = settingsSchema.parse(formValues(data));
    if (values.logo && !(await (await collection("media")).findOne({ url: values.logo })))
      throw new InputError("Choose a logo from the media library.");
    const now = new Date();
    await (
      await collection("settings")
    ).updateOne(
      { key: "public" },
      { $set: { values, updatedAt: now }, $setOnInsert: { key: "public", createdAt: now } },
      { upsert: true },
    );
    return { action: "Updated website settings", target: "public", message: "Settings saved." };
  });
}

export async function addMedia(_: FormState, data: FormData) {
  return change(async (actor) => {
    const uploads = files(data, "uploads");
    if (!uploads.length || uploads.length > 12)
      throw new InputError("Select between one and 12 images.");
    for (const file of uploads) {
      const url = await publicMedia(file);
      await record(actor, "Uploaded catalogue image", url);
    }
    return {
      action: "Updated media library",
      target: String(uploads.length),
      message: uploads.length + " images uploaded.",
    };
  });
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  if (!(await verifyOrigin())) return { error: "Reload the form and try again." };
  try {
    if (await limited("admin-password-change", 5, 15, actor)) {
      securityWarning("password_change_throttled");
      return { error: "Too many attempts. Try again later." };
    }
    const parsed = passwordChangeSchema.safeParse(formValues(data));
    if (!parsed.success)
      return {
        error:
          "Use matching new passwords of at least 15 characters, different from your current password.",
      };
    const profiles = await collection("profiles");
    const admin = await profiles.findOne({ email: actor, active: true, role: "admin" });
    if (!admin || !(await verifyPassword(parsed.data.current, admin.passwordHash))) {
      await record(actor, "Failed password change", "Authentication");
      return { error: "Current password is incorrect." };
    }
    const update = await profiles.updateOne(
      { _id: admin._id, active: true, role: "admin", passwordHash: admin.passwordHash },
      { $set: { passwordHash: await passwordHash(parsed.data.next), updatedAt: new Date() } },
    );
    if (!update.matchedCount) return { error: "Your account was changed. Sign in again." };
    // Sessions are bound to credential hashes, so even if cleanup fails they cannot authorize requests.
    try {
      await (await collection("sessions")).deleteMany({ email: actor });
    } catch {
      securityWarning("session_cleanup_failed");
    }
    await closeSession().catch(() => securityWarning("session_close_failed"));
    await record(actor, "Changed administrator password", "Authentication");
  } catch {
    securityWarning("password_change_unavailable");
    return { error: "Unable to change password. Try again." };
  }
  redirect("/admin/login?changed=1");
}
