import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { StoreProvider } from "@/store/store-provider";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Blog Platform", template: "%s · Blog Platform" },
  description: "Write and share posts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <StoreProvider>
          <SiteHeader />
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
