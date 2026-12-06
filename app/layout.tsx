import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./styles.css";
import { siteUrl } from "@/lib/links";
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "TECH 07", template: "%s | TECH 07" },
  applicationName: "TECH 07",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
