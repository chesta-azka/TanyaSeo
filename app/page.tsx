'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Copy, Check, Clock, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import Markdown, { Components } from 'react-markdown';
import { auth } from '@/lib/firebase/client';

export default function Home() {
  const { user, userData, signIn } = useAuth();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [countdown, setCountdown] = useState<string | null>(null);

  useEffect(() => {
    if (!userData || userData.isPremium || userData.generationsCount < 5) return;

    if (userData.lastGenerationTimestamp) {
      const interval = setInterval(() => {
        const nextReset = new Date(userData.lastGenerationTimestamp!.getTime() + 4 * 60 * 60 * 1000);
        const now = new Date();
        const diff = nextReset.getTime() - now.getTime();

        if (diff <= 0) {
          setCountdown(null);
          // Page refresh or force re-eval could happen here
          clearInterval(interval);
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const secs = Math.floor((diff % (1000 * 60)) / 1000);
          setCountdown(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [userData]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult('');
    
    try {
      const token = user ? await user.getIdToken() : undefined;
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/seo', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === "LIMIT_REACHED") {
          toast.error(data.message, { duration: 6000 });
          if (data.isGuest && !user) {
             signIn();
          }
        } else {
          toast.error(data.error || "Failed to analyze.");
        }
        return;
      }

      setResult(data.result);
      toast.success("SEO analysis completed!");
    } catch (err) {
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    toast.success("Copied to clipboard!");
  };

  const isLimitReached = !userData?.isPremium && ((user ? userData?.generationsCount : 0) || 0) >= 5 && user;

  const mdxComponents: Components = {
    h1: ({children}) => <h1 className="text-2xl font-bold text-primary mt-6 mb-4">{children}</h1>,
    h2: ({children}) => <h2 className="text-xl font-semibold text-secondary mt-5 mb-3">{children}</h2>,
    h3: ({children}) => <h3 className="text-lg font-medium text-foreground mt-4 mb-2">{children}</h3>,
    p: ({children}) => <p className="text-muted-foreground mb-4 leading-relaxed">{children}</p>,
    ul: ({children}) => <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">{children}</ul>,
    ol: ({children}) => <ol className="list-decimal pl-6 mb-4 space-y-2 text-muted-foreground">{children}</ol>,
    li: ({children}) => <li>{children}</li>,
    code: ({children}) => <code className="bg-muted text-secondary px-1.5 py-0.5 rounded text-sm">{children}</code>
  };

  return (
    <div className="container mx-auto px-4 py-12 md:py-24 max-w-5xl flex flex-col items-center">
      <div className="text-center space-y-4 mb-12">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
          Analyze <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">SEO</span> In Seconds
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Type your topic or business idea below and let our AI generate the perfect meta tags, keyword strategy, and content outlines.
        </p>
      </div>

      <Card className="w-full max-w-3xl glass-card rounded-2xl border-border/50">
        <CardContent className="p-6 md:p-8">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What do you want to optimize for SEO today?"
                className="pl-12 h-14 bg-background/50 border-input hover:border-primary/50 focus-visible:ring-primary text-lg"
                disabled={loading || isLimitReached}
              />
            </div>
            <Button 
              type="submit" 
              className="h-14 px-8 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground neon-glow transition-all disabled:opacity-50"
              disabled={loading || !query.trim() || isLimitReached}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze'}
            </Button>
          </form>

          {isLimitReached && countdown && (
            <div className="mt-6 flex items-center justify-center p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive-foreground">
              <Clock className="w-5 h-5 mr-3 text-destructive" />
              <span className="font-medium">You've reached your free limit. Next reset in: <span className="font-mono text-destructive">{countdown}</span></span>
            </div>
          )}
          {!user && (
            <div className="mt-4 text-center text-sm text-muted-foreground flex justify-center items-center">
              <KeyRound className="w-4 h-4 mr-1"/> Guest access: 1 free generation. <button onClick={signIn} className="ml-1 text-primary hover:underline font-medium">Log in for more.</button>
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card className="w-full mt-12 glass-card rounded-2xl border-border/50 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 bg-muted/20">
            <div>
              <CardTitle className="text-2xl text-foreground font-semibold flex items-center gap-2">
                <span className="text-primary">✦</span> Analysis Results
              </CardTitle>
              <CardDescription>Generated strategy for: "{query}"</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleCopy} className="border-border hover:bg-primary/10 hover:text-primary">
              <Copy className="w-4 h-4 mr-2" />
              Copy All
            </Button>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
             <div className="prose prose-invert max-w-none">
              <Markdown components={mdxComponents}>{result}</Markdown>
             </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
