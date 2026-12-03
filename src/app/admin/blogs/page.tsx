'use client';

import { useState, useMemo } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  orderBy,
  query,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useFirestore, useCollection, useStorage } from '@/firebase';
import {
  BLOG_CATEGORIES,
  STARTER_BLOGS,
  slugifyBlogTitle,
} from '@/lib/blogs-data';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Search,
  Sparkles,
  Loader2,
  UploadCloud,
  Globe,
  BookOpen,
  CheckCircle2,
  EyeOff,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BlogFormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  tagsText: string;
  author: string;
  readTime: string;
  published: boolean;
  publishedAt: string;
  metaTitle: string;
  metaDescription: string;
  focusKeywords: string;
}

const EMPTY_FORM: BlogFormState = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: 'https://rohanwakkar.sirv.com/Banners/main-home-banner-website-design-home-page.png',
  category: 'Personalised Gifts',
  tagsText: 'gift.studio, personalized gifts, GiftArtStudio',
  author: 'GiftArtStudio Editorial',
  readTime: '4 min read',
  published: true,
  publishedAt: new Date().toISOString().split('T')[0],
  metaTitle: '',
  metaDescription: '',
  focusKeywords: '',
};

export default function AdminBlogsPage() {
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();

  const blogsQuery = useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'blogs'), orderBy('publishedAt', 'desc'));
  }, [db]);

  const { data: blogs, loading } = useCollection<any>(blogsQuery);

  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<BlogFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const filteredBlogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (blogs || []).filter((b: any) => {
      if (!q) return true;
      return (
        (b.title || '').toLowerCase().includes(q) ||
        (b.slug || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q)
      );
    });
  }, [blogs, searchTerm]);

  const openCreateModal = () => {
    setEditingId(null);
    setSlugTouched(false);
    setForm({
      ...EMPTY_FORM,
      publishedAt: new Date().toISOString().split('T')[0],
    });
    setIsDialogOpen(true);
  };

  const openEditModal = (blog: any) => {
    setEditingId(blog.id);
    setSlugTouched(true);
    setForm({
      title: blog.title || '',
      slug: blog.slug || '',
      excerpt: blog.excerpt || '',
      content: blog.content || '',
      coverImage: blog.coverImage || EMPTY_FORM.coverImage,
      category: blog.category || 'Personalised Gifts',
      tagsText: Array.isArray(blog.tags) ? blog.tags.join(', ') : '',
      author: blog.author || 'GiftArtStudio Editorial',
      readTime: blog.readTime || '4 min read',
      published: blog.published !== false,
      publishedAt: blog.publishedAt || new Date().toISOString().split('T')[0],
      metaTitle: blog.metaTitle || '',
      metaDescription: blog.metaDescription || '',
      focusKeywords: blog.focusKeywords || '',
    });
    setIsDialogOpen(true);
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !storage) return;
    setIsUploadingImg(true);
    try {
      const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const storageRef = ref(storage, `blogs/${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setForm((prev) => ({ ...prev, coverImage: url }));
      toast({ title: 'Cover Image Uploaded', description: 'Ready to publish!' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: err?.message || 'Could not upload cover image.',
      });
    } finally {
      setIsUploadingImg(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    const cleanTitle = form.title.trim();
    const cleanSlug = slugifyBlogTitle(form.slug || cleanTitle);
    if (!cleanTitle || !cleanSlug || !form.content.trim()) {
      toast({
        variant: 'destructive',
        title: 'Required Fields',
        description: 'Title, URL slug, and article content are required.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const tags = form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: cleanTitle,
        slug: cleanSlug,
        excerpt: form.excerpt.trim() || form.content.slice(0, 155).replace(/[#*`]/g, ''),
        content: form.content.trim(),
        coverImage: form.coverImage.trim() || EMPTY_FORM.coverImage,
        category: form.category || 'Personalised Gifts',
        tags,
        author: form.author.trim() || 'GiftArtStudio Editorial',
        readTime: form.readTime.trim() || '4 min read',
        published: form.published,
        publishedAt: form.publishedAt || new Date().toISOString().split('T')[0],
        metaTitle: form.metaTitle.trim() || cleanTitle,
        metaDescription:
          form.metaDescription.trim() ||
          form.excerpt.trim() ||
          form.content.slice(0, 155).replace(/[#*`]/g, ''),
        focusKeywords: form.focusKeywords.trim() || tags.join(', '),
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'blogs', editingId), payload);
        toast({ title: 'Blog Updated!', description: `"${cleanTitle}" saved successfully.` });
      } else {
        await addDoc(collection(db, 'blogs'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        toast({ title: 'Blog Published!', description: `"${cleanTitle}" is now saved.` });
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Save Error',
        description: err?.message || 'Failed to save blog article.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!db) return;
    if (!confirm(`Delete blog "${title}" permanently?`)) return;
    try {
      await deleteDoc(doc(db, 'blogs', id));
      toast({ title: 'Blog Deleted', description: 'Removed from database.' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Delete Failed',
        description: err?.message || 'Could not delete article.',
      });
    }
  };

  const handleTogglePublish = async (blog: any) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'blogs', blog.id), {
        published: !blog.published,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: !blog.published ? 'Article Published' : 'Moved to Draft',
        description: blog.title,
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Update Error', description: err?.message });
    }
  };

  const handleImportStarters = async () => {
    if (!db) return;
    setIsImporting(true);
    try {
      const existingSlugs = new Set((blogs || []).map((b: any) => b.slug));
      let added = 0;
      for (const starter of STARTER_BLOGS) {
        if (!existingSlugs.has(starter.slug)) {
          await addDoc(collection(db, 'blogs'), {
            ...starter,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          added++;
        }
      }
      toast({
        title: added > 0 ? `Imported ${added} SEO Guides` : 'All Starter Guides Already Imported',
        description: 'You can now customize or edit any guide directly here.',
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Import Error', description: err?.message });
    } finally {
      setIsImporting(false);
    }
  };

  const serpTitle = (form.metaTitle || form.title || 'Article Title Here').slice(0, 65);
  const serpDesc = (form.metaDescription || form.excerpt || 'Your compelling SEO meta description will appear in Google search results...').slice(0, 160);
  const serpSlug = form.slug || slugifyBlogTitle(form.title || 'sample-gift-guide');

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-headline font-black text-slate-900 uppercase tracking-tight">
            Blog &amp; Content SEO Studio
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            Publish SEO-optimized gift guides &amp; articles directly to{' '}
            <a href="/blog" target="_blank" className="text-purple-700 font-bold hover:underline">
              /blog
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={isImporting}
            onClick={handleImportStarters}
            className="rounded-xl border-purple-200 text-purple-700 hover:bg-purple-50 h-11 font-bold text-xs gap-1.5"
          >
            {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Import Starter SEO Guides
          </Button>
          <Button
            type="button"
            onClick={openCreateModal}
            className="rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white h-11 px-5 font-black text-xs uppercase tracking-wider gap-1.5 shadow-lg shadow-purple-500/20"
          >
            <Plus className="w-4 h-4" /> New Blog Post
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search blog posts by title, slug, or category..."
          className="pl-10 h-11 rounded-xl bg-white border-slate-200"
        />
      </div>

      {/* Articles List */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-white border border-slate-100" />
          ))}
        </div>
      ) : filteredBlogs.length === 0 ? (
        <Card className="rounded-3xl border-dashed border-2 border-purple-200 bg-white p-12 text-center space-y-4">
          <BookOpen className="w-12 h-12 text-purple-300 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-black text-slate-900">No Custom Blog Posts in Firestore Yet</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your storefront already serves 5 built-in SEO starter guides at /blog. Click &quot;New Blog Post&quot; or import the starter guides to edit them here.
            </p>
          </div>
          <Button onClick={openCreateModal} className="rounded-xl bg-[#7c3aed] text-white text-xs font-bold">
            Create First Blog Post
          </Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBlogs.map((blog: any) => (
            <Card key={blog.id} className="rounded-3xl border border-slate-200/80 bg-white overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col">
              <div className="aspect-[16/9] bg-purple-50 relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={blog.coverImage} alt={blog.title} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleTogglePublish(blog)}
                  className={cn(
                    'absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm',
                    blog.published
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-400 text-slate-900'
                  )}
                >
                  {blog.published ? <CheckCircle2 className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {blog.published ? 'Published' : 'Draft'}
                </button>
              </div>
              <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600">{blog.category}</span>
                  <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug">{blog.title}</h3>
                  <p className="text-[11px] font-mono text-slate-400 truncate">/blog/read?slug={blog.slug}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(blog)}
                      className="rounded-lg h-8 px-2.5 text-xs font-bold gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(blog.id, blog.title)}
                      className="rounded-lg h-8 w-8 p-0 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <a
                    href={`/blog/read?slug=${encodeURIComponent(blog.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-headline font-black text-slate-900">
              {editingId ? 'Edit Blog Article' : 'Write New SEO Blog Article'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-6 pt-2">
            <Tabs defaultValue="content">
              <TabsList className="grid grid-cols-2 rounded-xl bg-purple-50 p-1 mb-5">
                <TabsTrigger value="content" className="rounded-lg font-bold text-xs">
                  Article Content
                </TabsTrigger>
                <TabsTrigger value="seo" className="rounded-lg font-bold text-xs gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Google SEO &amp; Preview
                </TabsTrigger>
              </TabsList>

              <TabsContent value="content" className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Article Title *</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title: val,
                        slug: slugTouched ? prev.slug : slugifyBlogTitle(val),
                      }));
                    }}
                    placeholder="e.g., Best Personalized Christmas Gifts in India (2026)"
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">URL Slug *</Label>
                    <Input
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm({ ...form, slug: slugifyBlogTitle(e.target.value) });
                      }}
                      placeholder="best-personalized-christmas-gifts"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Category</Label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm bg-white"
                    >
                      {BLOG_CATEGORIES.filter((c) => c !== 'All Guides').map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Author</Label>
                    <Input
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Read Time</Label>
                    <Input
                      value={form.readTime}
                      onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Publish Date</Label>
                    <Input
                      type="date"
                      value={form.publishedAt}
                      onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Cover Image URL or Upload</Label>
                  <div className="flex gap-2">
                    <Input
                      value={form.coverImage}
                      onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                      placeholder="https://..."
                    />
                    <label className="inline-flex items-center gap-1.5 px-4 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold cursor-pointer hover:bg-purple-100 shrink-0">
                      {isUploadingImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                      Upload
                      <input type="file" accept="image/*" onChange={handleUploadCover} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Short Excerpt (Summary)</Label>
                  <Textarea
                    value={form.excerpt}
                    onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                    rows={2}
                    placeholder="2-sentence hook summarizing this gift guide..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Article Content * (Supports ## Headings, - Bullets, **Bold**, [Links](/path))</Label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    rows={9}
                    required
                    placeholder="## Why Personalised Gifts Stand Out..."
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4 items-center pt-1">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Tags (Comma-separated)</Label>
                    <Input
                      value={form.tagsText}
                      onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/70 mt-4 sm:mt-0">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Publish Live</p>
                      <p className="text-[11px] text-slate-500">Visible on /blog &amp; Google</p>
                    </div>
                    <Switch
                      checked={form.published}
                      onCheckedChange={(v) => setForm({ ...form, published: v })}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="seo" className="space-y-5">
                {/* Live Google SERP Preview */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-1.5">
                  <p className="text-[10px] font-black uppercase tracking-widest text-purple-600 mb-2">
                    Live Google Search Result Preview
                  </p>
                  <p className="text-xs text-slate-600">
                    https://giftartstudio.com › blog › {serpSlug}
                  </p>
                  <p className="text-lg font-medium text-[#1a0dab] leading-snug">
                    {serpTitle}
                  </p>
                  <p className="text-xs text-[#4d5156] leading-relaxed">
                    {serpDesc}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <Label>SEO Meta Title (Recommended: 50–60 chars)</Label>
                    <span className={cn((form.metaTitle || form.title).length > 65 ? 'text-rose-500' : 'text-emerald-600')}>
                      {(form.metaTitle || form.title).length} chars
                    </span>
                  </div>
                  <Input
                    value={form.metaTitle}
                    onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                    placeholder={form.title || 'Custom title for Google Search'}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <Label>SEO Meta Description (Recommended: 120–160 chars)</Label>
                    <span className={cn((form.metaDescription || form.excerpt).length > 165 ? 'text-rose-500' : 'text-emerald-600')}>
                      {(form.metaDescription || form.excerpt).length} chars
                    </span>
                  </div>
                  <Textarea
                    value={form.metaDescription}
                    onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                    rows={3}
                    placeholder={form.excerpt || 'Meta description shown under title in Google'}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Focus SEO Keywords</Label>
                  <Input
                    value={form.focusKeywords}
                    onChange={(e) => setForm({ ...form, focusKeywords: e.target.value })}
                    placeholder="gift.studio, personalized gifts near me, custom gifts India"
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold px-6"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {editingId ? 'Save Changes' : 'Publish Blog'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
