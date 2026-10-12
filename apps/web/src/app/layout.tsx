import type { Metadata } from "next";
import { Gabarito, Karla } from "next/font/google";
import { Suspense } from "react";

import "../index.css";
import { PaperGrain } from "@tiebreak-app/ui/components/paper-grain";
import Header from "@/components/header";
import Providers from "@/components/providers";
import { SkipToContent } from "@/components/skip-to-content";

const gabarito = Gabarito({
  variable: "--font-gabarito",
  subsets: ["latin"],
});

const karla = Karla({
  variable: "--font-karla",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tiebreak — settle it with the crew",
  description:
    "Settle group decisions with one link, one vote each, and a live race.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${gabarito.variable} ${karla.variable} antialiased`}>
        <Providers>
          <SkipToContent />
          <div className="grid h-svh grid-rows-[auto_1fr]">
            <Suspense fallback={null}>
              <Header />
            </Suspense>
            {children}
          </div>
        </Providers>
        <PaperGrain />
      </body>
    </html>
  );
}
