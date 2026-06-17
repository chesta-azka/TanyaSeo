'use client';

import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { LogOut, user as UserIcon, Shield } from 'lucide-react';

export function Navbar() {
  const { user, userData, signIn, logOut } = useAuth();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 md:px-8 mx-auto">
        <div className="flex gap-6 md:gap-10">
          <Link href="/" className="flex items-center space-x-2">
            <span className="inline-block font-bold text-xl text-primary drop-shadow-[0_0_10px_rgba(16,185,129,0.8)]">SEO</span>
            <span className="inline-block font-bold text-xl text-foreground">Genius</span>
          </Link>
          <div className="hidden md:flex gap-6">
            <Link href="/" className="flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Analyzer</Link>
            <Link href="/blog" className="flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Blog</Link>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {userData?.isAdmin && (
            <Link href="/admin">
              <Button variant="ghost" size="sm" className="text-secondary hover:text-secondary hover:bg-secondary/10">
                <Shield className="w-4 h-4 mr-2" /> Admin
              </Button>
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col text-right">
                <span className="text-sm font-medium text-foreground">{user.displayName}</span>
                <span className="text-xs text-muted-foreground">
                  {userData?.isPremium ? 'Premium' : `${5 - (userData?.generationsCount || 0)} free left`}
                </span>
              </div>
              <Button variant="outline" size="icon" onClick={logOut} className="border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 border-opacity-20 hover:border-opacity-100 transition-all">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button onClick={signIn} className="bg-primary hover:bg-primary/80 text-primary-foreground shadow-[0_0_15px_rgba(16,185,129,0.4)]">
              Sign In
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
