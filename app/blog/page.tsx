'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Loader2, ArrowRight, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function BlogIndex() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const q = query(collection(db, 'blogs'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        setBlogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchBlogs();
  }, []);

  return (
    <div className="container mx-auto px-4 py-12 md:py-24 max-w-5xl">
      <div className="text-center space-y-4 mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
          SEO & <span className="text-primary">Content Strategy</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Learn how to rank higher, write better content, and drive massive organic traffic to your website.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : blogs.length === 0 ? (
        <div className="text-center text-muted-foreground p-12 glass-card rounded-2xl border-border/50">
          No blog posts found. Check back later!
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blogs.map(blog => (
            <Link href={`/blog/${blog.slug}`} key={blog.id} className="group block h-full">
              <Card className="glass-card h-full rounded-2xl hover:border-primary/50 transition-all hover:translate-y-[-4px] overflow-hidden flex flex-col">
                <CardHeader>
                  <CardTitle className="text-xl leading-tight group-hover:text-primary transition-colors">
                    {blog.title}
                  </CardTitle>
                  <CardDescription className="flex items-center mt-2 text-xs">
                    <Calendar className="w-3 h-3 mr-1" />
                    {blog.createdAt?.toDate() ? format(blog.createdAt.toDate(), 'MMM d, yyyy') : 'Recently'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex justify-between items-center text-sm font-medium text-secondary">
                  <span>Read Article</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
