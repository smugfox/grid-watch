import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grid Watch",
  description: "Live console for California's power grid. Not an official CAISO product.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
