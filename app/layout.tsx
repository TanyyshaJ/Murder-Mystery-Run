import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth-italic.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/special-elite/400.css";
import "./globals.css";
import { BRAND } from "@/lib/config";

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: `${BRAND.name} — the murder mystery you solve on the run`,
  description: "Host a live murder mystery for your run club. Teams run laps to unlock evidence, then name the killer.",
  openGraph: { title: BRAND.name, description: BRAND.tagline, type: "website" },
  twitter: { card: "summary" },
};
export const viewport: Viewport = { themeColor: "#0a0b0d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="fog" aria-hidden />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
