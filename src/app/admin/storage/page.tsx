'use client';

import { useState, useCallback } from 'react';
import {
  HardDrive,
  RefreshCw,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Database,
  ArrowRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useFirestore, useStorage } from '@/firebase';
import { collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import {
  isMediaDataUri,
  uploadDataUriToFirebaseStorage,
  uploadFileToFirebaseStorage,
} from '@/lib/firebase-storage';
import { useToast } from '@/hooks/use-toast';

interface CollectionScanTarget {
  collectionName: string;
  label: string;
  storageFolder: string;
}

const SCAN_TARGETS: CollectionScanTarget[] = [
  { collectionName: 'products', label: 'Products (Gallery, Colors, Designs)', storageFolder: 'products/migrated' },
  { collectionName: 'banners', label: 'Banners (Desktop & Mobile)', storageFolder: 'banners/migrated' },
  { collectionName: 'artworks', label: 'Art Gallery Artworks', storageFolder: 'artworks/migrated' },
  { collectionName: 'artists', label: 'Artist Profiles & Samples', storageFolder: 'artworks/artists' },
  { collectionName: 'homepage_sections', label: 'Homepage Sections (Categories, Reels)', storageFolder: 'categories/migrated' },
  { collectionName: 'mobile_homepage_sections', label: 'Mobile Homepage Sections', storageFolder: 'categories/mobile' },
  { collectionName: 'purchase_popups', label: 'Purchase Popups', storageFolder: 'popups/migrated' },
  { collectionName: 'settings', label: 'Store Settings', storageFolder: 'settings/migrated' },
];

interface PendingDocItem {
  collectionName: string;
  docId: string;
  storageFolder: string;
  data: Record<string, any>;
  embeddedCount: number;
}

interface CollectionStat {
  collectionName: string;
  label: string;
  totalDocs: number;
  docsWithEmbeddedMedia: number;
  embeddedMediaCount: number;
}

function countDataUris(value: unknown): number {
  if (isMediaDataUri(value)) return 1;
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countDataUris(item), 0);
  }
  if (value && typeof value === 'object') {
    return Object.values(value).reduce((sum, item) => sum + countDataUris(item), 0);
  }
  return 0;
}

async function replaceDataUrisInValue(
  value: unknown,
  storage: NonNullable<ReturnType<typeof useStorage>>,
  folder: string,
  prefix: string,
  onEachUploaded: () => void
): Promise<{ updated: unknown; changed: boolean }> {
  if (isMediaDataUri(value)) {
    const url = await uploadDataUriToFirebaseStorage(storage, value, folder, prefix);
    onEachUploaded();
    return { updated: url, changed: true };
  }

  if (Array.isArray(value)) {
    let anyChanged = false;
    const nextArr = [];
    for (let i = 0; i < value.length; i++) {
      const res = await replaceDataUrisInValue(value[i], storage, folder, `${prefix}-${i}`, onEachUploaded);
      if (res.changed) anyChanged = true;
      nextArr.push(res.updated);
    }
    return { updated: anyChanged ? nextArr : value, changed: anyChanged };
  }

  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    let anyChanged = false;
    const nextObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const res = await replaceDataUrisInValue(v, storage, folder, `${prefix}-${k}`, onEachUploaded);
      if (res.changed) anyChanged = true;
      nextObj[k] = res.updated;
    }
    return { updated: anyChanged ? nextObj : value, changed: anyChanged };
  }

  return { updated: value, changed: false };
}

export default function AdminFirebaseStoragePage() {
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();

  const [isScanning, setIsScanning] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [stats, setStats] = useState<CollectionStat[]>([]);
  const [pendingDocs, setPendingDocs] = useState<PendingDocItem[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [migratedMediaCount, setMigratedMediaCount] = useState(0);
  const [totalMediaToMigrate, setTotalMediaToMigrate] = useState(0);

  // Direct Upload Verification Widget
  const [isUploadingTest, setIsUploadingTest] = useState(false);
  const [testUploadedUrl, setTestUploadedUrl] = useState('');

  const appendLog = (msg: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 80));
  };

  const handleScan = useCallback(async () => {
    if (!db) return;
    setIsScanning(true);
    setLogs([]);
    const nextStats: CollectionStat[] = [];
    const nextPending: PendingDocItem[] = [];

    try {
      for (const target of SCAN_TARGETS) {
        try {
          const snap = await getDocs(collection(db, target.collectionName));
          let docsWithEmbeddedMedia = 0;
          let embeddedMediaCount = 0;

          snap.forEach((docSnap) => {
            const data = docSnap.data();
            const count = countDataUris(data);
            if (count > 0) {
              docsWithEmbeddedMedia++;
              embeddedMediaCount += count;
              nextPending.push({
                collectionName: target.collectionName,
                docId: docSnap.id,
                storageFolder: target.storageFolder,
                data,
                embeddedCount: count,
              });
            }
          });

          nextStats.push({
            collectionName: target.collectionName,
            label: target.label,
            totalDocs: snap.size,
            docsWithEmbeddedMedia,
            embeddedMediaCount,
          });
        } catch (err: any) {
          appendLog(`Skipped ${target.collectionName}: ${err?.message || 'permission/read error'}`);
        }
      }

      setStats(nextStats);
      setPendingDocs(nextPending);
      const totalItems = nextPending.reduce((s, d) => s + d.embeddedCount, 0);
      setTotalMediaToMigrate(totalItems);
      setMigratedMediaCount(0);

      toast({
        title: 'Firestore Media Scan Complete',
        description:
          totalItems > 0
            ? `Found ${totalItems} embedded base64 media item(s) across ${nextPending.length} document(s).`
            : 'All scanned Firestore documents are already clean!',
      });
    } finally {
      setIsScanning(false);
    }
  }, [db, toast]);

  const handleMigrateAll = async () => {
    if (!db || !storage) {
      toast({ variant: 'destructive', title: 'Firebase Not Ready', description: 'Storage or Firestore is unavailable.' });
      return;
    }
    if (pendingDocs.length === 0) return;

    setIsMigrating(true);
    setMigratedMediaCount(0);
    let uploadedSoFar = 0;
    let updatedDocs = 0;

    try {
      for (const item of pendingDocs) {
        try {
          appendLog(`Migrating ${item.collectionName}/${item.docId} (${item.embeddedCount} item(s))...`);
          const res = await replaceDataUrisInValue(
            item.data,
            storage,
            item.storageFolder,
            item.docId,
            () => {
              uploadedSoFar++;
              setMigratedMediaCount(uploadedSoFar);
            }
          );

          if (res.changed && res.updated && typeof res.updated === 'object') {
            await updateDoc(
              doc(db, item.collectionName, item.docId),
              res.updated as Record<string, any>
            );
            updatedDocs++;
            appendLog(`Updated ${item.collectionName}/${item.docId} with Firebase Storage URLs.`);
          }
        } catch (err: any) {
          appendLog(`ERROR on ${item.collectionName}/${item.docId}: ${err?.message || 'Failed'}`);
        }
      }

      toast({
        title: 'Storage Migration Complete',
        description: `Migrated ${uploadedSoFar} media file(s) across ${updatedDocs} document(s) to Firebase Storage.`,
      });
      await handleScan();
    } finally {
      setIsMigrating(false);
    }
  };

  const handleDirectUploadTest = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingTest(true);
    try {
      const url = await uploadFileToFirebaseStorage(storage, file, 'products/direct-uploads', {
        maxDimension: 1200,
        quality: 0.84,
      });
      setTestUploadedUrl(url);
      toast({
        title: 'Direct Upload Succeeded',
        description: 'Image uploaded directly to Firebase Storage.',
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Direct Upload Failed',
        description: err?.message || 'Check Firebase Storage rules and connection.',
      });
    } finally {
      setIsUploadingTest(false);
      e.target.value = '';
    }
  };

  const progressPct =
    totalMediaToMigrate > 0
      ? Math.min(100, Math.round((migratedMediaCount / totalMediaToMigrate) * 100))
      : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <HardDrive className="w-7 h-7 text-primary" />
            Firebase Storage &amp; Migration
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            All direct image and video uploads now upload straight to Firebase Storage (`studio-157276530-549e7.firebasestorage.app`).
            Use this tool to migrate legacy base64 images stored inside Firestore documents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleScan}
            disabled={isScanning || isMigrating}
            className="rounded-xl font-bold"
          >
            {isScanning ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Scan Firestore Media
          </Button>
          <Button
            onClick={handleMigrateAll}
            disabled={isMigrating || isScanning || pendingDocs.length === 0}
            className="rounded-xl font-bold bg-primary hover:bg-primary/90"
          >
            {isMigrating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Migrating ({migratedMediaCount}/{totalMediaToMigrate})
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Migrate {totalMediaToMigrate > 0 ? `${totalMediaToMigrate} Item(s)` : 'All Media'}
              </>
            )}
          </Button>
        </div>
      </div>

      {isMigrating && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Uploading embedded base64 images to Firebase Storage...</span>
              <span>{migratedMediaCount} / {totalMediaToMigrate} ({progressPct}%)</span>
            </div>
            <Progress value={progressPct} className="h-2.5" />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              Collection Scan Summary
            </CardTitle>
            <CardDescription>
              Click &quot;Scan Firestore Media&quot; to detect any remaining base64 `data:image/` or `data:video/` payloads in Firestore.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500 border border-dashed rounded-xl">
                Click <span className="font-bold text-slate-700">Scan Firestore Media</span> above to inspect your collections.
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.map((row) => (
                  <div
                    key={row.collectionName}
                    className="flex items-center justify-between p-3 rounded-xl border bg-slate-50/70"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-800">{row.label}</p>
                      <p className="text-xs text-slate-500">
                        {row.totalDocs} doc(s) scanned • Collection: <code className="text-[11px]">{row.collectionName}</code>
                      </p>
                    </div>
                    {row.embeddedMediaCount > 0 ? (
                      <Badge variant="destructive" className="font-bold">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        {row.embeddedMediaCount} base64 item(s)
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 font-bold">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Clean
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary" />
              Direct Upload Test
            </CardTitle>
            <CardDescription>
              Upload any image directly to Firebase Storage and verify the live HTTPS URL.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-primary rounded-2xl p-6 cursor-pointer transition-colors bg-slate-50/50">
              {isUploadingTest ? (
                <Loader2 className="w-7 h-7 text-primary animate-spin mb-2" />
              ) : (
                <Upload className="w-7 h-7 text-primary mb-2" />
              )}
              <span className="text-xs font-bold text-slate-700">
                {isUploadingTest ? 'Uploading to Firebase...' : 'Click to Upload Image'}
              </span>
              <span className="text-[11px] text-slate-400 mt-1">Auto-optimized to WebP</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isUploadingTest}
                onChange={handleDirectUploadTest}
              />
            </label>

            {testUploadedUrl && (
              <div className="space-y-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Live in Firebase Storage
                  </span>
                  <a
                    href={testUploadedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-primary inline-flex items-center gap-1 hover:underline"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={testUploadedUrl}
                  alt="Uploaded test"
                  className="w-full h-36 object-cover rounded-lg border bg-white"
                />
                <p className="text-[10px] font-mono text-slate-600 break-all">{testUploadedUrl}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-primary" />
              Migration Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-slate-950 text-slate-100 rounded-xl p-4 font-mono text-xs space-y-1 max-h-64 overflow-y-auto">
              {logs.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
