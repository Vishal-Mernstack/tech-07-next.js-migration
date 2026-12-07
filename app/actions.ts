"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { collection, hasDatabase } from "@/lib/db";
import { enquirySchema, loginSchema, repairSchema } from "@/lib/validation";
import { closeSession, currentAdmin, limited, openSession, verifyOrigin } from "@/lib/security";
import { files, formValues } from "@/lib/form-data";
import { removeImage, uploadImage } from "@/lib/media";
import { digits } from "@/lib/links";
import { recordAudit, securityWarning } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";

export async function submitRequest(
  kind: "repair" | "enquiry",
  _: FormState,
  data: FormData,
): Promise<FormState> {
  if (!(await verifyOrigin())) return { error: "Reload the form and try again." };
  if (!hasDatabase()) return { error: "Online submissions are unavailable. Please call the shop." };
  try {
    if (await limited(kind, 8, 15))
      return { error: "Too many attempts. Wait a few minutes and try again." };
    const fields = { ...formValues(data), consent: data.get("consent") === "on" };
    const now = new Date();
    if (kind === "repair") {
      const parsed = repairSchema.parse(fields);
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      if (parsed.date < today || Date.parse(parsed.date) > now.getTime() + 366 * 86_400_000)
        return { error: "Choose a preferred date within the next year." };
      if (
        parsed.service &&
        !(await (await collection("services")).findOne({ slug: parsed.service, active: true }))
      )
        return { error: "That service is unavailable. Select another service." };
      if (await limited("repair-phone", 4, 60, digits(parsed.phone)))
        return { error: "Too many requests for this number. Please call the shop." };
      const [file] = files(data, "image");
      let uploaded;
      if (file) {
        try {
          uploaded = await uploadImage(file, true);
        } catch (error) {
          return { error: error instanceof Error ? error.message : "Image upload failed." };
        }
      }
      const reference = "T07-" + randomUUID().toUpperCase();
      try {
        await (
          await collection("repairs")
        ).insertOne({
          ...parsed,
          reference,
          status: "New Request",
          estimate: null,
          notes: [],
          attachment: uploaded?.url,
          history: [{ status: "New Request", actor: "Customer", at: now }],
          createdAt: now,
          updatedAt: now,
        });
      } catch (error) {
        if (uploaded)
          await removeImage(uploaded.fileId).catch(() =>
            console.error("Failed to clean up a repair attachment"),
          );
        throw error;
      }
      return { success: "Repair request received. Keep your reference " + reference + "." };
    }
    if (kind !== "enquiry") return { error: "Invalid form." };
    const parsed = enquirySchema.parse(fields);
    if (await limited("enquiry-phone", 4, 60, digits(parsed.phone)))
      return { error: "Too many enquiries for this number. Please call the shop." };
    await (
      await collection("enquiries")
    ).insertOne({ ...parsed, status: "New", createdAt: now, updatedAt: now });
    return {
      success: "Enquiry received. The shop will contact you using the details you provided.",
    };
  } catch (error) {
    if (error instanceof z.ZodError)
      return {
        error: "Check " + (error.issues[0]?.path.join(" ") || "the form") + " and try again.",
      };
    console.error(
      "Customer submission failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return { error: "We could not save your request. Please try again or call the shop." };
  }
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  if (!(await verifyOrigin())) return { error: "Reload the form and try again." };
  if (!hasDatabase()) return { error: "Administrator sign-in is unavailable." };
  try {
    if (await limited("admin-login-ip", 12, 15)) {
      securityWarning("login_ip_throttled");
      return { error: "Too many sign-in attempts. Try again later." };
    }
    const parsed = loginSchema.safeParse(formValues(data));
    if (!parsed.success) return { error: "Invalid email or password." };
    const { email, password } = parsed.data;
    if (await limited("admin-login-account", 8, 15, email)) {
      securityWarning("login_account_throttled");
      return { error: "Too many sign-in attempts. Try again later." };
    }
    if (!(await openSession(email, password))) {
      await recordAudit("Unauthenticated", "Failed administrator sign-in", "Authentication");
      securityWarning("login_failed");
      return { error: "Invalid email or password." };
    }
    await recordAudit(email, "Administrator signed in", "Authentication");
  } catch (error) {
    console.error(
      "Administrator sign-in failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return { error: "Administrator sign-in is unavailable." };
  }
  redirect("/admin");
}

export async function logout() {
  if (!(await verifyOrigin())) redirect("/admin");
  const actor = await currentAdmin();
  await closeSession();
  if (actor) await recordAudit(actor, "Administrator signed out", "Authentication");
  redirect("/admin/login");
}
