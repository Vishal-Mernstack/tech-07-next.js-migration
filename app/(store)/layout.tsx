import { settings } from "@/lib/db";
import { StoreFrame } from "@/lib/store-ui";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  return <StoreFrame config={await settings()}>{children}</StoreFrame>;
}
