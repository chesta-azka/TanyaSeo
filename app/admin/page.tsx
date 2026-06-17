'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, Wand2, Plus, Users, Activity, FileText } from 'lucide-react';
import { db } from '@/lib/firebase/client';
import { collection, query, orderBy, limit, getDocs, onSnapshot, serverTimestamp, addDoc, doc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  
  const [blogTitle, setBlogTitle] = useState('');
  const [blogKeywords, setBlogKeywords] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (!loading && (!user || !userData?.isAdmin)) {
      router.push('/');
    }
  }, [user, userData, loading, router]);

  useEffect(() => {
    if (!userData?.isAdmin) return;

    // Fetch users
    const fetchUsers = async () => {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50));
      const snap = await getDocs(q);
      setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchUsers();

    // Listen to logs
    const logsQuery = query(collection(db, 'generations_log'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(logsQuery, (snap) => {
      setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubscribe();
  }, [userData?.isAdmin]);

  const handleGenerateBlog = async () => {
    if (!blogTitle || !blogKeywords) {
      toast.error('Title and keywords are required to generate content.');
      return;
    }
    
    setIsGenerating(true);
    try {
      const token = await user?.getIdToken();
      const res = await fetch('/api/blog/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: blogTitle, keywords: blogKeywords })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBlogContent(data.result);
      toast.success('Blog draft generated! Please review and publish.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate blog.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!blogTitle || !blogContent) {
      toast.error('Title and content are required.');
      return;
    }
    setIsPublishing(true);
    try {
      const slug = blogTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await addDoc(collection(db, 'blogs'), {
        title: blogTitle,
        slug,
        keywords: blogKeywords,
        content: blogContent,
        createdAt: serverTimestamp(),
      });
      toast.success('Blog published successfully!');
      setBlogTitle('');
      setBlogKeywords('');
      setBlogContent('');
    } catch (err: any) {
      toast.error('Failed to publish blog.');
    } finally {
      setIsPublishing(false);
    }
  };

  // Toggle user premium status
  const togglePremium = async (userId: string, currentStatus: boolean) => {
     try {
       await setDoc(doc(db, 'users', userId), {
         isPremium: !currentStatus
       }, { merge: true });
       setUsers(users.map(u => u.id === userId ? { ...u, isPremium: !currentStatus } : u));
       toast.success('User updated.');
     } catch(e) {
       toast.error('Failed to update user.');
     }
  };


  if (loading || !userData?.isAdmin) {
    return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary" /> Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">Manage users, view activity, and create SEO optimized content.</p>
        </div>
      </div>

      <Tabs defaultValue="blog" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 border border-border/50">
          <TabsTrigger value="blog" className="data-[state=active]:bg-background data-[state=active]:text-foreground"><FileText className="w-4 h-4 mr-2"/>AI Blog Creator</TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-background"><Users className="w-4 h-4 mr-2"/>Users ({users.length})</TabsTrigger>
          <TabsTrigger value="logs" className="data-[state=active]:bg-background"><Activity className="w-4 h-4 mr-2"/>Live Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="blog" className="space-y-4">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Create New Blog Post</CardTitle>
              <CardDescription>Use AI to generate high-quality, SEO-optimized blog content instantly.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Blog Title</label>
                  <Input 
                    value={blogTitle} 
                    onChange={e => setBlogTitle(e.target.value)} 
                    placeholder="e.g. 10 Best SEO Strategies for 2026"
                    className="bg-background/50 border-input"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Target Keywords (Comma separated)</label>
                  <Input 
                    value={blogKeywords} 
                    onChange={e => setBlogKeywords(e.target.value)} 
                    placeholder="seo strategies, organic traffic, google ranking"
                    className="bg-background/50 border-input"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button 
                  onClick={handleGenerateBlog} 
                  disabled={isGenerating || !blogTitle}
                  className="bg-secondary hover:bg-secondary/80 text-secondary-foreground neon-glow-cyan"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  Write with AI
                </Button>
              </div>

              <div className="space-y-2 pt-4 border-t border-border/50">
                <label className="text-sm font-medium">Content Editor (Markdown)</label>
                <Textarea 
                  value={blogContent} 
                  onChange={e => setBlogContent(e.target.value)}
                  className="min-h-[400px] font-mono text-sm bg-background/50"
                  placeholder="Content will appear here..."
                />
              </div>

              <Button 
                onClick={handlePublish}
                disabled={isPublishing || !blogContent || !blogTitle}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                {isPublishing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                Publish Post
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-border/50">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead>Email</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Generations (Period)</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(u => (
                      <TableRow key={u.id} className="border-border/50">
                        <TableCell className="font-medium text-foreground">{u.email}</TableCell>
                        <TableCell>
                          {u.isPremium ? <Badge variant="default" className="bg-primary hover:bg-primary text-primary-foreground">Premium</Badge> : <Badge variant="outline">Free</Badge>}
                        </TableCell>
                        <TableCell>{u.generationsCount || 0}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => togglePremium(u.id, u.isPremium)}>
                            Toggle Premium
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Global Live Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-border/50">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead>Time</TableHead>
                      <TableHead>User / Guest</TableHead>
                      <TableHead>Query</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id} className="border-border/50">
                        <TableCell className="whitespace-nowrap text-muted-foreground">{log.timestamp?.toDate().toLocaleString() || 'Just now'}</TableCell>
                        <TableCell className="font-medium">{log.email || 'Guest'}</TableCell>
                        <TableCell className="max-w-[400px] truncate">{log.query}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}

// Temporary icon to avoid importing separately inside the file
function Shield(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </svg>
  )
}
