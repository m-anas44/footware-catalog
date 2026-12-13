import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const roboto = Roboto({
  weight: ["300", "400", "500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-roboto",
});

function resolveMetadataBase(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();

  const rawUrl =
    configuredUrl && !configuredUrl.includes("localhost")
      ? configuredUrl
      : vercelProdUrl
        ? `https://${vercelProdUrl}`
        : vercelUrl
          ? `https://${vercelUrl}`
          : configuredUrl || "http://localhost:3000";

  const normalized =
    rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
      ? rawUrl
      : `https://${rawUrl}`;

  return new URL(normalized);
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "A Collection | Ladies Footwear",
    template: "%s | A Collection",
  },
  description: "Discover our collection of ladies' footwear.",
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "A Collection",
    title: "A Collection | Ladies Footwear",
    description: "Discover our collection of ladies' footwear.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1672,
        height: 941,
        type: "image/png",
        alt: "A Collection | Ladies Footwear",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "A Collection | Ladies Footwear",
    description: "Discover our collection of ladies' footwear.",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${roboto.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {children}
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
