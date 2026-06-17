import type {Metadata} from 'next';
import './globals.css';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { AuthProvider } from '@/context/auth-context';
import { Navbar } from '@/components/navbar';
import { Toaster } from '@/components/ui/sonner';

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: 'SEO Genius | AI SEO Analyzer & Content Generator',
  description: 'A modern AI-powered tool for comprehensive SEO analysis, meta tags generation, and blog content creation using Google Gemini.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={cn("dark font-sans", geist.variable)}>
      <body suppressHydrationWarning className="min-h-screen bg-background font-sans antialiased text-foreground">
        <AuthProvider>
          <Navbar />
          <main className="flex-1 bg-gradient-to-b from-background to-[#020817] min-h-[calc(100vh-4rem)]">
            {children}
          </main>
          <Toaster theme="dark" />
        </AuthProvider>
      </body>
    </html>
  );
}

