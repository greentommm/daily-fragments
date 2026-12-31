import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono, Playfair_Display } from "next/font/google";
import Navigation from "@/components/navigation/Navigation";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Daily Fragments",
  description:
    "A personal generative typography journal that transforms everyday thoughts into experimental typographic artworks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${ibmPlexMono.variable} ${playfairDisplay.variable}`}
    >
      <body className="min-h-screen bg-[#F5F4F0] text-[#171717] font-sans antialiased">
        <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 sm:px-8 md:px-12">
          <Navigation />
          <main className="flex-1 py-10 sm:py-14">{children}</main>
          <footer className="border-t border-[#D8D7D2] py-6 text-xs text-[#777777]">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>Daily Fragments — Generative Typography Journal</span>
              <span>
                Stored locally in your browser. Clearing browser storage may delete saved data.
              </span>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
