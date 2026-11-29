import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./tailwind.css";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { SiteBackground } from "@/components/layout/SiteBackground";
import { ToastContainer } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: "VariPath — Missense Variant Research Prototype",
  description:
    "Academic prototype using a Random Forest baseline to explore selected ClinVar missense variants. Not clinically validated.",
  keywords: [
    "genomics",
    "pathogenicity",
    "missense variant",
    "TP53",
    "BRCA1",
    "bioinformatics",
    "machine learning",
    "VTU BCS586"
  ]
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans min-h-screen flex flex-col antialiased selection:bg-sky-500/20 selection:text-sky-950"
      >
        <SiteBackground />
        <Navbar />
        <main className="flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col">
          {children}
        </main>
        <ToastContainer />
        <Analytics />
      </body>
    </html>
  );
}
