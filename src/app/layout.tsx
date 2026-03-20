import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { TRPCProvider } from "@/components/providers/trpc-provider";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "VideoForge AI — Create Viral Videos in Seconds",
  description:
    "AI-powered video generation for India's creator economy. Turn any idea into a viral short-form video in seconds with VideoForge AI.",
  keywords: ["AI video", "video generation", "short-form video", "YouTube Shorts", "Instagram Reels"],
  openGraph: {
    title: "VideoForge AI",
    description: "Create viral videos in seconds with AI",
    type: "website",
  },
};

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function ConditionalClerkProvider({ children }: { children: React.ReactNode }) {
  if (!clerkKey) return <>{children}</>;
  return <ClerkProvider publishableKey={clerkKey}>{children}</ClerkProvider>;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConditionalClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${inter.variable} font-sans antialiased`}>
          <TRPCProvider>
            {children}
            <Toaster richColors position="top-right" />
          </TRPCProvider>
        </body>
      </html>
    </ConditionalClerkProvider>
  );
}
