import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Playfair_Display,
} from "next/font/google";
import { getActiveNavMenu } from "@/lib/nav-menu";
import "./globals.css";
import { AddressesProvider } from "./components/addresses-provider";
import { BagProvider } from "./components/bag-provider";
import { NavMenuProvider } from "./components/nav-menu-provider";
import { OrdersProvider } from "./components/orders-provider";
import { RouteProgressBar } from "./components/route-progress-bar";
import { WhatsAppWidget } from "./components/whatsapp-widget";
import { WishlistProvider } from "./components/wishlist-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Aarki Fashions",
    template: "%s | Aarki Fashions",
  },
  description:
    "Handcrafted Antique, Zircon, Kundan, and 92.5 Silver fashion jewellery.",
};

async function CachedNavMenuProvider({ children }: { children: ReactNode }) {
  const navItems = await getActiveNavMenu();
  return <NavMenuProvider items={navItems}>{children}</NavMenuProvider>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} ${playfair.variable} h-full antialiased`}
    >
      {/* Browser extensions (e.g. ColorZilla) inject attributes onto body before hydration */}
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#FAF7F2] text-[#1C1917]"
      >
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <CachedNavMenuProvider>
          <AddressesProvider>
            <OrdersProvider>
              <BagProvider>
                <WishlistProvider>
                {children}
                <WhatsAppWidget />
              </WishlistProvider>
              </BagProvider>
            </OrdersProvider>
          </AddressesProvider>
        </CachedNavMenuProvider>
      </body>
    </html>
  );
}
