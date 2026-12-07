import { collection } from "@/lib/db";
import { exportProducts } from "@/lib/csv";
import { currentAdmin, limited } from "@/lib/security";
import { recordAudit, securityWarning } from "@/lib/audit";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const maxProducts = 10_000;

export async function GET() {
  try {
    const actor = await currentAdmin();
    if (!actor) {
      securityWarning("export_access_denied");
      return new Response("Unauthorized", { status: 401, headers });
    }
    if (await limited("admin-export", 10, 15, actor))
      return new Response("Too many exports. Try again later.", { status: 429, headers });
    const products = await (
      await collection("products")
    )
      .find({ archived: false })
      .sort({ sku: 1 })
      .limit(maxProducts + 1)
      .toArray();
    if (products.length > maxProducts)
      return new Response("Catalogue exceeds the export limit. Contact support.", {
        status: 413,
        headers,
      });
    await recordAudit(actor, "Exported catalogue", String(products.length));
    return new Response(exportProducts(products), {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="tech07-products.csv"',
      },
    });
  } catch {
    securityWarning("export_unavailable");
    return new Response("Export unavailable", { status: 503, headers });
  }
}
