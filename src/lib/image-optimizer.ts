import type React from 'react';
import type { ImageTransform } from './types';

/**
 * CDN Image Optimizer for GiftArtStudio
 * Dynamically resizes, compresses, and converts images to lightweight WebP/AVIF
 * so banners and product cards load fast even on low-kbps connections.
 */

export function getOptimizedImageUrl(
  url: string | undefined | null,
  width = 640,
  quality = 68
): string {
  if (!url) return 'https://placehold.co/640';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;

  const clampedQuality = Math.max(40, Math.min(quality, 80));

  // 1. Sirv CDN optimization (automatic AVIF/WebP negotiation via format=optimal cuts payload 70-90%)
  if (url.includes('.sirv.com')) {
    const cleanUrl = url.split('?')[0];
    return `${cleanUrl}?w=${width}&q=${clampedQuality}&format=optimal`;
  }

  // 2. Unsplash optimization
  if (url.includes('images.unsplash.com')) {
    const cleanUrl = url.split('?')[0];
    return `${cleanUrl}?auto=format&fit=crop&w=${width}&q=${clampedQuality}`;
  }

  // 3. Cloudinary optimization (eco auto quality + auto WebP/AVIF, avoiding duplicate /upload/ segments)
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    const afterUpload = url.split('/upload/')[1] || '';
    if (!afterUpload.startsWith('w_') && !afterUpload.startsWith('f_auto') && !afterUpload.startsWith('q_auto')) {
      return url.replace('/upload/', `/upload/w_${width},q_auto:eco,f_auto,fl_progressive/`);
    }
    return url;
  }

  return url;
}

/**
 * Specifically optimized for gallery thumbnail previews (tiny footprint, ~3-5KB)
 */
export function getThumbnailImageUrl(url: string | undefined | null): string {
  return getOptimizedImageUrl(url, 150, 62);
}

/**
 * Returns inline CSS transform and objectFit styling from a saved ImageTransform ({ zoom, x, y, fit }).
 */
export function getImageTransformStyle(transform?: ImageTransform | null): React.CSSProperties {
  if (!transform) return {};
  const zoom = Number(transform.zoom) || 1;
  const x = Number(transform.x) || 0;
  const y = Number(transform.y) || 0;
  const style: React.CSSProperties = {};
  if (transform.fit) {
    style.objectFit = transform.fit;
  }
  if (zoom !== 1 || x !== 0 || y !== 0) {
    style.transform = `translate(${x}%, ${y}%) scale(${zoom})`;
    style.transformOrigin = 'center center';
  }
  return style;
}

/**
 * Compresses an uploaded image File via offscreen Canvas to keep Firestore storage fast & low-kbps
 * while preserving crisp quality for web banners and 1:1 product cards.
 */
export function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return reject(new Error('Empty file result'));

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
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer WebP if supported, fallback to JPEG
        let output = canvas.toDataURL('image/webp', quality);
        if (!output.startsWith('data:image/webp')) {
          output = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(output);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
