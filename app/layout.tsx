import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth-italic.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/courier-prime/400-italic.css";
import "@fontsource/special-elite/400.css";
import "./globals.css";

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "STRIDE TRIBE — Murder Mystery Run",
  description: "Run the laps, unlock the case. Register your team or open Game Master HQ for the live murder mystery run.",
  authors: [{ name: "STRIDE TRIBE" }],
  openGraph: {
    title: "STRIDE TRIBE — Murder Mystery Run",
    description: "Run the laps, unlock the case. Register your team or open Game Master HQ for the live murder mystery run.",
    type: "website",
    images: ["/stride-tribe-logo.jpg"],
  },
  twitter: { card: "summary" },
};

export const viewport: Viewport = {
  themeColor: "#08131a",
  width: "device-width",
  initialScale: 1,
};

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
