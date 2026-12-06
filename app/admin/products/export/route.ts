import { collection } from "@/lib/db";
import { exportProducts } from "@/lib/csv";
import { currentAdmin } from "@/lib/security";

export async function GET() {
  if (!(await currentAdmin())) return new Response("Unauthorized", { status: 401 });
  const products = await (
    await collection("products")
  )
    .find({ archived: false })
    .sort({ sku: 1 })
    .toArray();
  return new Response(exportProducts(products), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tech07-products.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
