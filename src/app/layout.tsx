import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { Providers } from "@/components/providers";
import { Header } from "@/components/header";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "CarEdge Car Search",
  description:
    "Search thousands of new and used vehicles. Compare prices, filter by make, model, body type, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        <ClerkProvider appearance={clerkAppearance}>
          <Providers>
            <Header />
            <main className="flex h-screen flex-col pt-16">{children}</main>
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
