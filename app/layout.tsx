import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Newsreader } from "next/font/google";
import "./globals.css";
import { BottomNav, Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CHANGES, PUBLISH, SOURCES, ensureData } from "@/lib/data";
import { freshnessNote, sourceShortLabel, staleSources } from "@/lib/freshness";
import { lastRankChange } from "@/lib/home-layout";
import { SITE, og } from "@/lib/site";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const newsreader = Newsreader({ variable: "--font-serif", subsets: ["latin"], display: "swap" });
const plex = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "SIscope · Independent AI Model Rankings", template: "%s · SIscope" },
  description: SITE.description,
  applicationName: "SIscope",
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" }, openGraph: og("/"),
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){try{var q=new URLSearchParams(location.search).get('theme');var t=q||localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}})()`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await ensureData();
  const late = staleSources(
    SOURCES.sources.map((s) => ({ id: s.id, name: sourceShortLabel(s.id, s.name) })),
    (id) => SOURCES.sources.find((s) => s.id === id)?.as_of,
    new Date(PUBLISH.last_success_at),
  );
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} ${plex.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only">
          Skip to content
        </a>
        <Header updated={freshnessNote(PUBLISH.last_success_at, lastRankChange(CHANGES.changes), late)} updatedAt={PUBLISH.last_success_at} />
        <main id="main">{children}</main>
        <Footer />
        <BottomNav />
      </body>
    </html>
  );
}
