'use client';

import { useEffect, useState, use } from 'react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { Loader2, ArrowLeft, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import Markdown, { Components } from 'react-markdown';
import Link from 'next/link';

export default function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const q = query(collection(db, 'blogs'), where('slug', '==', resolvedParams.slug), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setBlog({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();
  }, [resolvedParams.slug]);

  const mdxComponents: Components = {
    h1: ({children}) => <h1 className="text-3xl md:text-4xl font-bold text-foreground mt-8 mb-4 tracking-tight">{children}</h1>,
    h2: ({children}) => <h2 className="text-2xl font-bold text-primary mt-8 mb-4">{children}</h2>,
    h3: ({children}) => <h3 className="text-xl font-semibold text-secondary mt-6 mb-3">{children}</h3>,
    p: ({children}) => <p className="text-slate-300 mb-6 leading-relaxed text-lg">{children}</p>,
    ul: ({children}) => <ul className="list-disc pl-6 mb-6 space-y-2 text-slate-300 text-lg">{children}</ul>,
    ol: ({children}) => <ol className="list-decimal pl-6 mb-6 space-y-2 text-slate-300 text-lg">{children}</ol>,
    li: ({children}) => <li>{children}</li>,
    blockquote: ({children}) => <blockquote className="border-l-4 border-primary pl-4 italic text-slate-400 mb-6">{children}</blockquote>,
    code: ({children}) => <code className="bg-muted text-secondary px-1.5 py-0.5 rounded text-sm">{children}</code>,
    a: ({href, children}) => <a href={href} className="text-primary hover:underline">{children}</a>
  };

  if (loading) {
    return <div className="flex h-[50vh] justify-center items-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!blog) {
    return (
      <div className="container mx-auto px-4 py-24 text-center max-w-3xl">
        <h1 className="text-3xl font-bold mb-4">Blog Post Not Found</h1>
        <Link href="/blog" className="text-primary hover:underline">← Back to Blog</Link>
      </div>
    );
  }

  return (
    <article className="container mx-auto px-4 py-12 md:py-24 max-w-3xl">
      <Link href="/blog" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-8">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to all articles
      </Link>
      
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6 text-foreground leading-tight">
          {blog.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground border-b border-border/50 pb-8">
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-2 text-primary" />
            {blog.createdAt?.toDate() ? format(blog.createdAt.toDate(), 'MMMM d, yyyy') : 'Recently'}
          </div>
          {blog.keywords && (
            <div className="flex flex-wrap gap-2 ml-auto">
              {blog.keywords.split(',').map((kw: string, i: number) => (
                 <span key={i} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs uppercase tracking-wider font-semibold border border-primary/20">
                   {kw.trim()}
                 </span>
              ))}
            </div>
          )}
        </div>
      </header>
      
      <div className="prose prose-invert prose-lg max-w-none">
        <Markdown components={mdxComponents}>{blog.content}</Markdown>
      </div>
    </article>
  );
}
