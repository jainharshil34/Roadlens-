import type { Metadata } from "next";
import { Poppins, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { ClientProviders } from "@/components/providers/ClientProviders";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  title: "RoadLens AI — Civic Infrastructure Accountability",
  description: "Detect recurring patterns in public road failures, analyze contractor risk, and audit budget efficiency indices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${poppins.variable} ${sourceSerif.variable} font-sans bg-[#050505] text-[#f5f5f7] antialiased`}
      >
        {/* Animated Gradient Mesh Drifting Blobs */}
        <div className="bg-mesh-container">
          <div className="bg-mesh-blob blob-1" />
          <div className="bg-mesh-blob blob-2" />
          <div className="bg-mesh-blob blob-3" />
          <div className="bg-mesh-blob blob-4" />
        </div>

        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
