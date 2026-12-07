import { ObjectId } from "mongodb";
import { collection } from "@/lib/db";
import { privateImage } from "@/lib/media";
import { currentAdmin, limited } from "@/lib/security";
import { recordAudit, securityWarning } from "@/lib/audit";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  try {
    const actor = await currentAdmin();
    if (!actor) {
      securityWarning("private_image_access_denied");
      return new Response("Unauthorized", { status: 401, headers });
    }
    if (await limited("admin-private-image", 60, 15, actor))
      return new Response("Too many requests. Try again later.", { status: 429, headers });
    const { id } = await params;
    if (!ObjectId.isValid(id)) return new Response("Not found", { status: 404, headers });
    const row = await (
      await collection("repairs")
    ).findOne({ _id: new ObjectId(id) }, { projection: { attachment: 1 } });
    if (!row?.attachment) return new Response("Not found", { status: 404, headers });
    const location = privateImage(row.attachment);
    if (location) {
      await recordAudit(actor, "Viewed private repair image", id);
      return new Response(null, { status: 302, headers: { ...headers, Location: location } });
    }
  } catch {
    securityWarning("private_image_unavailable");
  }
  return new Response("Photo unavailable", { status: 503, headers });
}
