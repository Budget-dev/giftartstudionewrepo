'use client';

import {
  FirebaseStorage,
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';

export interface UploadStorageOptions {
  compress?: boolean;
  maxDimension?: number;
  quality?: number;
  onProgress?: (percent: number) => void;
}

/**
 * Checks if a string is a base64 / data URI media payload (e.g. data:image/... or data:video/...).
 */
export function isMediaDataUri(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (value.startsWith('data:image/') || value.startsWith('data:video/'))
  );
}

/**
 * Compresses an image File into a lightweight WebP (or JPEG fallback) Blob
 * for fast, direct upload to Firebase Storage.
 */
export function compressImageToBlob(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<{ blob: Blob; contentType: string; extension: string }> {
  return new Promise((resolve, reject) => {
    // Preserve SVG or animated GIF directly without rasterizing
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      const ext = file.type === 'image/svg+xml' ? 'svg' : 'gif';
      resolve({ blob: file, contentType: file.type, extension: ext });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) {
        reject(new Error('Empty image file'));
        return;
      }

      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            blob: file,
            contentType: file.type || 'image/jpeg',
            extension: 'jpg',
          });
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.size > 0) {
              resolve({
                blob: webpBlob,
                contentType: 'image/webp',
                extension: 'webp',
              });
              return;
            }
            canvas.toBlob(
              (jpegBlob) => {
                if (jpegBlob && jpegBlob.size > 0) {
                  resolve({
                    blob: jpegBlob,
                    contentType: 'image/jpeg',
                    extension: 'jpg',
                  });
                } else {
                  resolve({
                    blob: file,
                    contentType: file.type || 'image/jpeg',
                    extension: 'jpg',
                  });
                }
              },
              'image/jpeg',
              quality
            );
          },
          'image/webp',
          quality
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function sanitizeBaseName(name: string): string {
  const stem = name.replace(/\.[^/.]+$/, '');
  const cleaned = stem.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '');
  return (cleaned || 'media').slice(0, 40);
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert image to data URI'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read compressed blob'));
    reader.readAsDataURL(blob);
  });
}

function uploadBlobWithProgress(
  storage: FirebaseStorage,
  path: string,
  blob: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  // Prevent Firebase SDK's default 10-minute retry loop on 404/403 bucket errors
  storage.maxUploadRetryTime = 8000;
  storage.maxOperationRetryTime = 8000;

  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, path);
    const metadata = {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    };

    let settled = false;
    const timeoutId = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Firebase Storage upload timed out (bucket may not be provisioned or rules not deployed).'));
      }
    }, 10000);

    if (!onProgress) {
      uploadBytes(storageRef, blob, metadata)
        .then((snap) => getDownloadURL(snap.ref))
        .then((url) => {
          if (!settled) {
            settled = true;
            clearTimeout(timeoutId);
            resolve(url);
          }
        })
        .catch((err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timeoutId);
            reject(err);
          }
        });
      return;
    }

    const task = uploadBytesResumable(storageRef, blob, metadata);

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeoutId);
          reject(error);
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (!settled) {
            settled = true;
            clearTimeout(timeoutId);
            resolve(url);
          }
        } catch (err) {
          if (!settled) {
            settled = true;
            clearTimeout(timeoutId);
            reject(err);
          }
        }
      }
    );
  });
}

/**
 * Directly uploads a File (image or video) to Firebase Storage and returns its permanent HTTPS download URL.
 * Images are automatically optimized to WebP/JPEG unless `compress: false` is passed.
 * If Firebase Storage returns 404/unauthorized (e.g., bucket not yet provisioned), images gracefully
 * fall back to a compact WebP data URI so Firestore saves still succeed immediately.
 */
export async function uploadFileToFirebaseStorage(
  storage: FirebaseStorage | null | undefined,
  file: File,
  folder: string,
  options: UploadStorageOptions = {}
): Promise<string> {
  const {
    compress = file.type.startsWith('image/'),
    maxDimension = 1200,
    quality = 0.82,
    onProgress,
  } = options;

  let payloadBlob: Blob = file;
  let contentType = file.type || 'application/octet-stream';
  let extension = file.name.split('.').pop()?.toLowerCase() || 'bin';

  if (compress && file.type.startsWith('image/')) {
    const compressed = await compressImageToBlob(file, maxDimension, quality);
    payloadBlob = compressed.blob;
    contentType = compressed.contentType;
    extension = compressed.extension;
  }

  if (!storage) {
    if (file.type.startsWith('image/') && payloadBlob.size <= 650 * 1024) {
      return blobToDataUri(payloadBlob);
    }
    throw new Error('Firebase Storage is not initialized yet. Please refresh and try again.');
  }

  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const safeName = sanitizeBaseName(file.name);
  const path = `${cleanFolder}/${uniqueId}-${safeName}.${extension}`;

  try {
    return await uploadBlobWithProgress(storage, path, payloadBlob, contentType, onProgress);
  } catch (err: any) {
    console.warn('Firebase Storage direct upload failed, checking fallback:', err?.message || err);
    if (file.type.startsWith('image/')) {
      // Re-compress aggressively for Firestore fallback so multiple images stay well under Firestore's 1 MiB document limit
      const fallback = payloadBlob.size > 140 * 1024
        ? (await compressImageToBlob(file, 720, 0.62)).blob
        : payloadBlob;
      if (fallback.size <= 350 * 1024) {
        return blobToDataUri(fallback);
      }
    }
    throw err;
  }
}

/**
 * Converts a legacy base64 data URI (`data:image/...` or `data:video/...`) into a Blob,
 * uploads it to Firebase Storage, and returns the permanent HTTPS download URL.
 */
export async function uploadDataUriToFirebaseStorage(
  storage: FirebaseStorage | null | undefined,
  dataUri: string,
  folder: string,
  filenamePrefix = 'migrated'
): Promise<string> {
  if (!storage) {
    throw new Error('Firebase Storage is not initialized.');
  }
  if (!isMediaDataUri(dataUri)) {
    return dataUri;
  }

  const res = await fetch(dataUri);
  const blob = await res.blob();
  const contentType = blob.type || 'image/webp';
  const extMap: Record<string, string> = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  };
  const extension = extMap[contentType] || contentType.split('/')[1]?.split('+')[0] || 'bin';
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${cleanFolder}/${uniqueId}-${sanitizeBaseName(filenamePrefix)}.${extension}`;

  return uploadBlobWithProgress(storage, path, blob, contentType);
}
