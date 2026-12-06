import { ObjectId } from "mongodb";
import { collection } from "@/lib/db";
import { privateImage } from "@/lib/media";
import { currentAdmin } from "@/lib/security";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!(await currentAdmin())) return new Response("Unauthorized", { status: 401, headers });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return new Response("Not found", { status: 404, headers });
  const row = await (
    await collection("repairs")
  ).findOne({ _id: new ObjectId(id) }, { projection: { attachment: 1 } });
  if (!row?.attachment) return new Response("Not found", { status: 404, headers });
  try {
    const location = privateImage(row.attachment);
    if (location)
      return new Response(null, { status: 302, headers: { ...headers, Location: location } });
  } catch {
    /* Keep media configuration and credentials out of the response. */
  }
  return new Response("Photo unavailable", { status: 503, headers });
}
