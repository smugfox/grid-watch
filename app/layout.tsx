import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

const DESCRIPTION =
  "How close California's power grid is to running short, live from CAISO's data, with replays of past emergencies. Not an official CAISO product.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gridwatch.mrkitsune.com"),
  title: "Grid Watch",
  description: DESCRIPTION,
  openGraph: { title: "Grid Watch", description: DESCRIPTION, siteName: "Grid Watch", type: "website" },
  twitter: { card: "summary_large_image", title: "Grid Watch", description: DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
