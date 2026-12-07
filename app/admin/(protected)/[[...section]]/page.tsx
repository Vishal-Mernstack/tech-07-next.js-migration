import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/security";
import { queryValue, type Query } from "@/lib/catalogue";
import { Security } from "../security";
import { Dashboard } from "../dashboard";
import { ProductEditor, Products } from "../products";
import { Activity, Enquiries, Repairs } from "../requests";
import { Media, Services, Settings, Taxonomy } from "../configuration";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<Query>;
}) {
  await requireAdmin();
  const [{ section = [] }, query] = await Promise.all([params, searchParams]);
  switch (section.length) {
    case 0:
      return <Dashboard />;
    case 1: {
      switch (section[0]) {
        case "products":
          return <Products query={query} />;
        case "brands":
          return <Taxonomy kind="brands" />;
        case "categories":
          return <Taxonomy kind="categories" />;
        case "services":
          return <Services />;
        case "repairs":
          return <Repairs query={query} />;
        case "enquiries":
          return <Enquiries query={query} />;
        case "media":
          return <Media />;
        case "settings":
          return <Settings />;
        case "security":
          return <Security />;
        case "activity":
          return <Activity query={query} />;
      }
      break;
    }
    case 2:
      if (section[0] === "products" && section[1] === "new") return <ProductEditor />;
      break;
    case 3:
      if (section[0] === "products" && section[2] === "edit")
        return (
          <ProductEditor productId={section[1]} created={queryValue(query, "created") === "1"} />
        );
      break;
  }
  notFound();
}
