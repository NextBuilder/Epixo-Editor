import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SocialLinks } from "@/components/profile/social-links";
import { SOCIAL } from "@/lib/format";
import { RevealObserver } from "@/components/motion/motion";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Epixo · Design screens for any display", template: "%s · Epixo" },
  description: "Design LVGL screens on a canvas that runs LVGL itself. LCD, OLED, AMOLED and e-paper, from tiny modules to large monitors. Exports checked against real LVGL, and you can connect your own AI app.",
  openGraph: { siteName: "Epixo", type: "website", images: [{ url: "/og-image.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/brand/epixo-icon-192.png", type: "image/png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F5F5F7" }, { media: "(prefers-color-scheme: dark)", color: "#000000" }],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint: the appearance the maker chose (shared with the editor) and the motion flag.
const boot = "try{var t=localStorage.getItem('epixo.theme');if(t=='light'||t=='dark')document.documentElement.dataset.theme=t}catch(e){}document.documentElement.classList.add('html-m')";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script src="/errors.js" defer />
      </head>
      <body className="flex min-h-dvh flex-col">
        <RevealObserver />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter social={<SocialLinks socials={SOCIAL} rel="noopener" size={30} />} />
      </body>
    </html>
  );
}
