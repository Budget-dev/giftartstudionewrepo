"use client";

import { useMemo, useState, useEffect } from 'react';
import {
  Video,
  Plus,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Upload,
  Loader2,
  CheckCircle2,
  Play,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { useFirestore, useDoc, useStorage } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { DEFAULT_MAGICAL_REELS, MagicalReelItem } from '@/components/home/magical-media';
import { getOptimizedImageUrl } from '@/lib/image-optimizer';
import { uploadFileToFirebaseStorage } from '@/lib/firebase-storage';
import { cn } from '@/lib/utils';

export default function AdminReelsPage() {
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();

  const reelsDocRef = useMemo(() => {
    if (!db) return null;
    return doc(db, 'homepage_sections', 'magical_reels');
  }, [db]);

  const { data: cmsDoc, loading } = useDoc<{ title?: string; subtitle?: string; reels?: MagicalReelItem[] }>(reelsDocRef);

  const [reels, setReels] = useState<MagicalReelItem[]>(DEFAULT_MAGICAL_REELS);
  const [isSaving, setIsSaving] = useState(false);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [reelTitle, setReelTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [viewsLabel, setViewsLabel] = useState('1.5K');
  const [productUrl, setProductUrl] = useState('');
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (cmsDoc?.reels && Array.isArray(cmsDoc.reels) && cmsDoc.reels.length > 0) {
      setReels(cmsDoc.reels);
    }
  }, [cmsDoc]);

  const persistReels = async (nextReels: MagicalReelItem[], msg = 'Magical Reels updated!') => {
    if (!db) return;
    setIsSaving(true);
    try {
      await setDoc(
        doc(db, 'homepage_sections', 'magical_reels'),
        {
          title: 'Magical Reels',
          subtitle: 'See our products in action through the eyes of happy little hearts.',
          reels: nextReels,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setReels(nextReels);
      toast({ title: 'Saved!', description: msg });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Save Failed', description: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const openAddDialog = () => {
    setEditIndex(null);
    setReelTitle('');
    setVideoUrl('');
    setThumbnailUrl('');
    setViewsLabel('1.5K');
    setProductUrl('');
    setActive(true);
    setIsDialogOpen(true);
  };

  const openEditDialog = (idx: number) => {
    const item = reels[idx];
    setEditIndex(idx);
    setReelTitle(item.title || '');
    setVideoUrl(item.url || '');
    setThumbnailUrl(item.thumbnailUrl || '');
    setViewsLabel(item.viewsLabel || '1.2K');
    setProductUrl(item.productUrl || '');
    setActive(item.active !== false);
    setIsDialogOpen(true);
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await uploadFileToFirebaseStorage(storage, file, 'reels/thumbnails', {
        maxDimension: 720,
        quality: 0.82,
      });
      setThumbnailUrl(uploadedUrl);
      toast({ title: 'Thumbnail Uploaded to Firebase Storage' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Upload Error', description: err.message });
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: 'Video Too Large',
        description: 'Please pick a reel video under 30MB for fast mobile playback.'
      });
      e.target.value = '';
      return;
    }
    try {
      toast({ title: 'Uploading Video...', description: 'Uploading directly to Firebase Storage.' });
      const uploadedUrl = await uploadFileToFirebaseStorage(storage, file, 'reels/videos', {
        compress: false,
      });
      setVideoUrl(uploadedUrl);
      toast({ title: 'Video Uploaded to Firebase Storage' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Video Upload Failed', description: err.message });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelTitle.trim() || !videoUrl.trim() || !thumbnailUrl.trim()) {
      toast({ variant: 'destructive', title: 'Missing Fields', description: 'Title, Video URL, and Thumbnail Image are required.' });
      return;
    }

    const nextItem: MagicalReelItem = {
      id: editIndex !== null ? (reels[editIndex].id || `reel-${Date.now()}`) : `reel-${Date.now()}`,
      title: reelTitle.trim(),
      url: videoUrl.trim(),
      thumbnailUrl: thumbnailUrl.trim(),
      viewsLabel: viewsLabel.trim() || '1.2K',
      productUrl: productUrl.trim(),
      active
    };

    const nextReels = [...reels];
    if (editIndex !== null) {
      nextReels[editIndex] = nextItem;
    } else {
      nextReels.unshift(nextItem); // Put newest daily reel first!
    }

    await persistReels(nextReels, `Reel "${nextItem.title}" is now live on the homepage!`);
    setIsDialogOpen(false);
  };

  const handleToggleActive = async (idx: number) => {
    const next = [...reels];
    next[idx] = { ...next[idx], active: !(next[idx].active !== false) };
    await persistReels(next, next[idx].active ? 'Reel enabled.' : 'Reel paused.');
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= reels.length) return;
    const next = [...reels];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await persistReels(next, 'Reel order updated.');
  };

  const handleDelete = async (idx: number) => {
    if (!window.confirm(`Delete reel "${reels[idx].title}"?`)) return;
    const next = reels.filter((_, i) => i !== idx);
    await persistReels(next, 'Reel deleted.');
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-[10px] font-black uppercase tracking-wider">
            <Video className="w-3.5 h-3.5" />
            <span>Daily Video Showcase</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Magical Reels Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Upload, manage, and update daily product reels anytime. New reels appear at the front of the homepage Magical Reels section for both desktop &amp; mobile.
          </p>
        </div>

        <Button
          onClick={openAddDialog}
          className="bg-sky-600 hover:bg-sky-700 text-white rounded-2xl font-bold text-xs h-11 px-5 gap-2 shadow-md shadow-sky-500/20"
        >
          <Plus className="w-4 h-4" />
          Upload / Add Reel
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          {reels.map((reel, idx) => (
            <Card key={reel.id || idx} className={cn(
              "rounded-3xl overflow-hidden border bg-white shadow-sm flex flex-col",
              reel.active === false && "opacity-60"
            )}>
              <div className="relative aspect-[9/16] w-full bg-slate-900 overflow-hidden group">
                <img
                  src={getOptimizedImageUrl(reel.thumbnailUrl, 420, 80)}
                  alt={reel.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-black">
                    #{idx + 1}
                  </span>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[9px] font-black uppercase",
                    reel.active !== false ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                  )}>
                    {reel.active !== false ? 'Live' : 'Paused'}
                  </span>
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-11 h-11 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                    <Play className="w-4 h-4 text-sky-600 fill-sky-600 ml-0.5" />
                  </div>
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="font-black text-xs leading-tight line-clamp-2 uppercase">{reel.title}</p>
                </div>
              </div>

              <CardContent className="p-3 space-y-2">
                {reel.productUrl && (
                  <p className="text-[10px] text-purple-700 font-bold truncate flex items-center gap-1">
                    <ExternalLink className="w-3 h-3 shrink-0" /> {reel.productUrl}
                  </p>
                )}

                <div className="flex items-center justify-between gap-1 pt-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0 || isSaving}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30"
                      title="Move Left"
                    >
                      <ArrowUp className="w-3 h-3 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === reels.length - 1 || isSaving}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30"
                      title="Move Right"
                    >
                      <ArrowDown className="w-3 h-3 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(idx)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"
                      title={reel.active !== false ? 'Pause Reel' : 'Show Reel'}
                    >
                      {reel.active !== false ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => openEditDialog(idx)} className="h-7 px-2 rounded-lg text-[10px] font-bold">
                      <Edit className="w-3 h-3 mr-1" /> Edit
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(idx)} className="h-7 w-7 rounded-lg text-rose-500 hover:bg-rose-50">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Reel Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">
              {editIndex !== null ? 'Edit Magical Reel' : 'Upload / Add Daily Reel'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add a vertical (9:16) video reel and cover thumbnail for your homepage Magical Reels section.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveReel} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Reel Title *</Label>
              <Input
                required
                value={reelTitle}
                onChange={(e) => setReelTitle(e.target.value)}
                placeholder="e.g. Today's Custom Bottle Batch"
                className="rounded-xl h-10 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Video MP4 URL (or Upload Clip) *</Label>
              <div className="flex gap-2">
                <Input
                  required
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://...mp4"
                  className="flex-1 rounded-xl h-10 text-xs"
                />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input type="file" accept="video/*" className="hidden" onChange={handleUploadVideo} />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Cover Thumbnail Image (9:16) *</Label>
              <div className="flex gap-2">
                <Input
                  required
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://... or upload thumbnail →"
                  className="flex-1 rounded-xl h-10 text-xs"
                />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadThumbnail} />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Views Badge</Label>
                <Input
                  value={viewsLabel}
                  onChange={(e) => setViewsLabel(e.target.value)}
                  placeholder="e.g. 2.4K"
                  className="rounded-xl h-10 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Shop Product Link (Optional)</Label>
                <Input
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="/product/..."
                  className="rounded-xl h-10 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-bold text-slate-700">Live on Website</span>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving} className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold gap-1.5">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Save Reel
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
