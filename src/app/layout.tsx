import type { Metadata, Viewport } from "next";
import { Inter, Rajdhani } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { SocketProvider } from "@/lib/socket";
import { MaintenanceBanner } from "@/components/shell/maintenance-banner";
import { VisitTracker } from "@/components/analytics/visit-tracker";
import { SOCIAL_URLS } from "@/lib/social";
import { jsonLd, SITE_ALT_NAMES, SITE_DESCRIPTION, SITE_DISAMBIGUATION, SITE_KEYWORDS, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Rajdhani({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} · ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  category: "games",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_IN", url: "/", title: `${SITE_NAME} · ${SITE_TAGLINE}`, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${SITE_NAME} · ${SITE_TAGLINE}`, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

const SITE_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, alternateName: SITE_ALT_NAMES, url: SITE_URL, logo: `${SITE_URL}/opengraph-image`,
      description: `${SITE_DESCRIPTION} ${SITE_DISAMBIGUATION}`, slogan: "Find a match. Prove the score. Climb India.",
      areaServed: { "@type": "Country", name: "India" }, foundingLocation: { "@type": "Country", name: "India" },
      knowsAbout: ["eFootball", "eFootball tournaments", "esports", "ELO rating", "mobile esports in India"],
      audience: { "@type": "Audience", audienceType: "eFootball players and tournament organizers in India" },
      ...(SOCIAL_URLS.length ? { sameAs: SOCIAL_URLS } : {}),
    },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, alternateName: SITE_ALT_NAMES, url: SITE_URL, inLanguage: "en-IN", description: SITE_DESCRIPTION, publisher: { "@id": `${SITE_URL}/#org` } },
  ],
};

export const viewport: Viewport = { themeColor: "#08090a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(SITE_LD)} />
        <Suspense fallback={<BootScreen />}>
          <AuthProvider>
            <MaintenanceBanner />
            <VisitTracker />
            <SocketProvider>{children}</SocketProvider>
          </AuthProvider>
        </Suspense>
        <Toaster theme="dark" position="top-right" toastOptions={{ style: { background: "#151917", border: "1px solid #2e3633", color: "#f3f6f4" } }} />
      </body>
    </html>
  );
}

function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center" aria-busy="true" aria-label="Loading">
      <span className="size-8 animate-spin rounded-full border-2 border-line border-t-accent" />
    </div>
  );
}
