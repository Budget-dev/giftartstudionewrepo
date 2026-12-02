"use client";

import { useState, useEffect, useMemo } from 'react';
import { 
  Box, 
  Plus, 
  Trash2, 
  ImagePlus, 
  Sparkles, 
  CheckCircle2, 
  Loader2, 
  ExternalLink,
  Tag,
  Layers,
  Star,
  Info,
  DollarSign,
  ArrowRight,
  ClipboardPaste,
  Upload,
  Receipt,
  X,
  Crop,
  Eye,
  EyeOff,
  ArrowLeft,
  Maximize2
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { useFirestore, useStorage } from '@/firebase';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cacheProduct } from '@/lib/product-cache';
import { cn } from '@/lib/utils';
import { getImageTransformStyle } from '@/lib/image-optimizer';
import { uploadFileToFirebaseStorage } from '@/lib/firebase-storage';
import type { ImageTransform } from '@/lib/types';
import { ImageTransformEditor } from './image-transform-editor';

export const CATEGORIES_LIST = [
  { 
    name: 'Personalised Gifts', 
    slug: 'personalized-gifts', 
    subcategories: ['mugs', 'bottles', 'passport-covers', 'laptop-bags', 'travel-cases', 'travelling', 'corporate-gifts', 'wall-clocks', 'diy'] 
  },
  { 
    name: 'Kids', 
    slug: 'kids', 
    subcategories: ['bags', 'small-bags', 'big-bags', 'water-bottles', 'lunch-boxes', 'umbrellas', 'combos', 'kids-gifts', 'stationery', 'toys', 'travelling'] 
  },
  { 
    name: 'Adults', 
    slug: 'adults', 
    subcategories: ['mens', 'womens', 'unisex', 'tumblers', 'travelling'] 
  },
  { 
    name: 'Corporate Gifts', 
    slug: 'corporate-gifts', 
    subcategories: ['executive-sets', 'diaries-pens', 'drinkware', 'desk-organizers', 'tech-accessories', 'gift-boxes', 'hampers', 'general'] 
  },
  { 
    name: 'Return Gifts', 
    slug: 'return-gifts', 
    subcategories: ['birthday-return-gifts', 'wedding-favors', 'party-favors', 'stationery-kits', 'pouches-bags', 'custom-mementos', 'general'] 
  },
  { 
    name: 'Lifestyle', 
    slug: 'lifestyle', 
    subcategories: ['bottles-tumblers', 'bags-organizers', 'wall-decor', 'wall-clocks', 'stationery', 'travel-essentials', 'home-decor', 'general'] 
  },
  { 
    name: 'Souvenirs', 
    slug: 'souvenirs', 
    subcategories: ['custom-plaques', 'keychains', 'photo-frames', 'mementos', 'travel-keepsakes', 'general'] 
  },
  { 
    name: 'Accessories', 
    slug: 'accessories', 
    subcategories: ['bags', 'small-bags', 'big-bags', 'laptop-sleeves', 'travel-combo', 'travelling', 'gift-boxes', 'combos', 'desk', 'general'] 
  },
  { 
    name: 'Pets', 
    slug: 'pets', 
    subcategories: ['pet-bowls', 'pet-tags', 'pet-bands', 'pet-toys', 'pet-clothes', 'pet-accessories'] 
  },
  { 
    name: 'New Collection', 
    slug: 'new', 
    subcategories: ['new-collection', 'new-launch', 'best-sellers', 'festive'] 
  },
];

const DEFAULT_PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=800&auto=format&fit=crop';

export interface ColorVariantItem {
  name: string;
  hex: string;
  price?: string | number; // Colour-specific price (overrides product base price if set)
  oldPrice?: string | number; // Colour-specific strike-through price
  images: string[];
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  stock: number;
}

export interface DesignVariantItem {
  id: string;
  name: string;
  image: string;
  sku?: string;
  price?: string | number;
  oldPrice?: string | number;
  stock?: string | number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

const createDesignId = () => `des_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productToEdit?: any | null;
  defaultCategory?: string;
  defaultSubcategory?: string;
  onSuccess?: (product: any) => void;
}

interface ProductEditorProps {
  mode?: 'page' | 'dialog';
  productToEdit?: any | null;
  defaultCategory?: string;
  defaultSubcategory?: string;
  onSuccess?: (product: any) => void;
  onCancel?: () => void;
  backHref?: string;
}

export function ProductEditor({
  mode = 'page',
  productToEdit,
  defaultCategory,
  defaultSubcategory,
  onSuccess,
  onCancel,
  backHref = '/admin/products',
}: ProductEditorProps) {
  const open = true;
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen && onCancel) onCancel();
  };
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'basics' | 'images' | 'variants' | 'details'>('basics');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [quickImageUrl, setQuickImageUrl] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState(defaultCategory || 'personalized-gifts');
  const [subcategory, setSubcategory] = useState(defaultSubcategory || 'mugs');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [sku, setSku] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [gstType, setGstType] = useState<'percentage' | 'flat'>('percentage');
  const [gstRate, setGstRate] = useState('0');
  const [stockStatus, setStockStatus] = useState<'In Stock' | 'Low Stock' | 'Out of Stock'>('In Stock');
  const [stockQuantity, setStockQuantity] = useState('50');
  const [badge, setBadge] = useState('None');
  
  // Multiple Image URLs & 1:1 Image Transforms
  const [imageUrls, setImageUrls] = useState<string[]>(['']);
  const [imageTransforms, setImageTransforms] = useState<Record<string, ImageTransform>>({});
  const [cropModalTarget, setCropModalTarget] = useState<
    | { type: 'gallery'; idx: number }
    | { type: 'color'; colorIdx: number; imgIdx: number }
    | { type: 'design'; designIdx: number }
    | null
  >(null);
  const [bulkUrlInput, setBulkUrlInput] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(false);

  // Selectable Design Variants (e.g. Pencil Design 1, Design 2, Design 3, Design 4)
  const [enableDesignSelection, setEnableDesignSelection] = useState(false);
  const [designs, setDesigns] = useState<DesignVariantItem[]>([]);

  // Variants Management: Colours & Capacities
  const [colors, setColors] = useState<ColorVariantItem[]>([
    { name: 'Royal Blue', hex: '#0284c7', images: [], stockStatus: 'In Stock', stock: 50 },
    { name: 'Pastel Pink', hex: '#f472b6', images: [], stockStatus: 'In Stock', stock: 50 },
  ]);
  const [capacities, setCapacities] = useState<string[]>(['500 ml', '750 ml']);
  const [newCapacityInput, setNewCapacityInput] = useState('');

  // Description & Highlights
  const [description, setDescription] = useState('');
  const [highlights, setHighlights] = useState<string[]>([
    'Handcrafted with love and attention to detail',
    'Premium, durable and food-safe materials',
    'Custom laser engraving / high-definition vibrant print'
  ]);
  const [newHighlight, setNewHighlight] = useState('');

  // Personalization
  const [isPersonalizable, setIsPersonalizable] = useState(true);
  const [personalizationPrompt, setPersonalizationPrompt] = useState('Enter Name / Custom Text');
  const [personalizationMaxChars, setPersonalizationMaxChars] = useState('20');

  // Synchronize when opening or changing edit item
  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name || productToEdit.title || '');
      setCategory(productToEdit.category || defaultCategory || 'personalized-gifts');
      setSubcategory(productToEdit.subcategory || defaultSubcategory || 'mugs');
      setPrice(productToEdit.price ? String(productToEdit.price) : '');
      setOldPrice(productToEdit.oldPrice ? String(productToEdit.oldPrice) : '');
      setSku(productToEdit.sku || '');
      setIsPublished(productToEdit.isPublished !== false);
      setGstType(productToEdit.gstType || 'percentage');
      setGstRate(productToEdit.gstRate !== undefined && productToEdit.gstRate !== null ? String(productToEdit.gstRate) : '0');
      setStockStatus(productToEdit.inventoryStatus || 'In Stock');
      setStockQuantity(productToEdit.stock ? String(productToEdit.stock) : '50');
      setBadge(productToEdit.badge || (productToEdit.isBestSeller ? 'Best Seller' : productToEdit.isNew ? 'New Arrival' : 'None'));

      // Images
      const existingImages = productToEdit.images?.length 
        ? productToEdit.images 
        : productToEdit.image 
        ? [productToEdit.image] 
        : [''];
      setImageUrls(existingImages);

      const savedTransforms: Record<string, ImageTransform> = {
        ...(productToEdit.imageTransforms || {})
      };
      if (productToEdit.imageTransform && existingImages[0] && !savedTransforms[existingImages[0]]) {
        savedTransforms[existingImages[0]] = productToEdit.imageTransform;
      }
      setImageTransforms(savedTransforms);

      // Designs (additive, backward-compatible)
      if (productToEdit.designs && Array.isArray(productToEdit.designs) && productToEdit.designs.length > 0) {
        setEnableDesignSelection(productToEdit.enableDesignSelection !== false);
        setDesigns(productToEdit.designs.map((d: any, idx: number) => ({
          id: d.id || createDesignId(),
          name: d.name || `Design ${idx + 1}`,
          image: d.image || '',
          sku: d.sku || '',
          price: d.price !== undefined && d.price !== null ? String(d.price) : '',
          oldPrice: d.oldPrice !== undefined && d.oldPrice !== null ? String(d.oldPrice) : '',
          stock: d.stock !== undefined && d.stock !== null ? String(d.stock) : '50',
          stockStatus: d.stockStatus || 'In Stock',
        })));
      } else {
        setEnableDesignSelection(Boolean(productToEdit.enableDesignSelection));
        setDesigns([]);
      }

      // Colors
      if (productToEdit.colors && Array.isArray(productToEdit.colors) && productToEdit.colors.length > 0) {
        setColors(productToEdit.colors.map((c: any) => ({
          name: c.name || 'Color',
          hex: c.hex || '#9333ea',
          price: c.price !== undefined && c.price !== null ? String(c.price) : '',
          oldPrice: c.oldPrice !== undefined && c.oldPrice !== null ? String(c.oldPrice) : '',
          images: Array.isArray(c.images) ? c.images : [],
          stockStatus: c.stockStatus || 'In Stock',
          stock: Number(c.stock) || 50
        })));
      } else {
        setColors([
          { name: 'Royal Blue', hex: '#0284c7', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 },
          { name: 'Pastel Pink', hex: '#f472b6', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 }
        ]);
      }

      // Capacities
      if (productToEdit.capacities && Array.isArray(productToEdit.capacities) && productToEdit.capacities.length > 0) {
        setCapacities(productToEdit.capacities);
      } else if (productToEdit.sizes && Array.isArray(productToEdit.sizes) && productToEdit.sizes.length > 0) {
        setCapacities(productToEdit.sizes);
      } else {
        setCapacities(['500 ml', '750 ml']);
      }

      setDescription(productToEdit.description || '');
      setHighlights(productToEdit.highlights?.length ? productToEdit.highlights : [
        'Handcrafted with love',
        'Premium quality materials',
        'Perfect personalized gift for loved ones'
      ]);
      setIsPersonalizable(productToEdit.isPersonalizable ?? true);
      setPersonalizationPrompt(productToEdit.personalizationPrompt || 'Enter Name / Custom Text');
      setPersonalizationMaxChars(productToEdit.personalizationMaxChars ? String(productToEdit.personalizationMaxChars) : '20');
    } else {
      // Reset to defaults
      setName('');
      setCategory(defaultCategory || 'personalized-gifts');
      setSubcategory(defaultSubcategory || 'mugs');
      setPrice('');
      setOldPrice('');
      setSku('');
      setIsPublished(true);
      setGstType('percentage');
      setGstRate('0');
      setStockStatus('In Stock');
      setStockQuantity('50');
      setBadge('None');
      setImageUrls(['']);
      setImageTransforms({});
      setEnableDesignSelection(false);
      setDesigns([]);
      setColors([
        { name: 'Royal Blue', hex: '#0284c7', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 },
        { name: 'Pastel Pink', hex: '#f472b6', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 },
        { name: 'Matte Black', hex: '#1e293b', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 }
      ]);
      setCapacities(['500 ml', '750 ml']);
      setNewCapacityInput('');
      setBulkUrlInput('');
      setShowBulkPaste(false);
      setDescription('');
      setHighlights([
        'Handcrafted with love and attention to detail',
        'Premium, durable and food-safe materials',
        'Custom laser engraving / high-definition vibrant print'
      ]);
      setNewHighlight('');
      setIsPersonalizable(true);
      setPersonalizationPrompt('Enter Name / Custom Text');
      setPersonalizationMaxChars('20');
      setActiveTab('basics');
    }
  }, [productToEdit, open, defaultCategory, defaultSubcategory]);

  // Available subcategories for chosen category
  const availableSubcategories = useMemo(() => {
    const found = CATEGORIES_LIST.find(c => c.slug === category);
    return found ? found.subcategories : ['general'];
  }, [category]);

  // Adjust subcategory if current subcategory is not in new category
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const found = CATEGORIES_LIST.find(c => c.slug === newCat);
    if (found && !found.subcategories.includes(subcategory)) {
      setSubcategory(found.subcategories[0] || 'general');
    }
  };

  // Image URL management
  const handleAddImageUrl = () => {
    setImageUrls([...imageUrls, '']);
  };

  const handleUpdateImageUrl = (index: number, val: string) => {
    const updated = [...imageUrls];
    updated[index] = val;
    setImageUrls(updated);
  };

  const handleRemoveImageUrl = (index: number) => {
    if (imageUrls.length <= 1) {
      setImageUrls(['']);
      return;
    }
    const updated = imageUrls.filter((_, i) => i !== index);
    setImageUrls(updated);
  };

  const handleMakeCoverImage = (index: number) => {
    if (index === 0) return;
    const target = imageUrls[index];
    const withoutTarget = imageUrls.filter((_, i) => i !== index);
    setImageUrls([target, ...withoutTarget]);
    toast({ title: 'Cover Image Updated', description: 'Selected image is now the primary product photo.' });
  };

  // Bulk paste URLs
  const handleApplyBulkUrls = () => {
    if (!bulkUrlInput.trim()) return;
    const extracted = bulkUrlInput
      .split(/[\n,]+/)
      .map(url => url.trim())
      .filter(url => url.startsWith('http://') || url.startsWith('https://'));

    if (extracted.length === 0) {
      toast({ variant: 'destructive', title: 'No Valid URLs', description: 'Please paste valid URLs starting with http or https.' });
      return;
    }

    const currentClean = imageUrls.filter(u => u.trim().length > 0);
    const combined = Array.from(new Set([...currentClean, ...extracted]));
    setImageUrls(combined);
    setBulkUrlInput('');
    setShowBulkPaste(false);
    toast({ title: `${extracted.length} Images Added!`, description: 'Preview thumbnails loaded below.' });
  };

  // Highlight bullet management
  const handleAddHighlight = () => {
    if (!newHighlight.trim()) return;
    setHighlights([...highlights, newHighlight.trim()]);
    setNewHighlight('');
  };

  const handleRemoveHighlight = (index: number) => {
    setHighlights(highlights.filter((_, i) => i !== index));
  };

  // Color Variant Handlers
  const handleAddColor = () => {
    setColors(prev => [
      ...prev,
      { name: `Color ${prev.length + 1}`, hex: '#7e22ce', price: '', oldPrice: '', images: [], stockStatus: 'In Stock', stock: 50 }
    ]);
  };

  const handleFileUploadForGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const uploadedUrl = await uploadFileToFirebaseStorage(storage, file, 'products/gallery', {
          maxDimension: 1000,
          quality: 0.84,
        });
        uploaded.push(uploadedUrl);
      }
      setImageUrls((prev) => {
        const clean = prev.filter((u) => u.trim().length > 0);
        return [...clean, ...uploaded];
      });
      toast({
        title: `${uploaded.length} Photo(s) Uploaded to Firebase`,
        description: 'Click "Zoom / Crop (1:1)" on any photo to fit it edge-to-edge cleanly.'
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Upload Error', description: err.message });
    } finally {
      setIsUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleAddQuickImageUrl = () => {
    const clean = quickImageUrl.trim();
    if (!clean) return;
    setImageUrls((prev) => {
      const filtered = prev.filter((u) => u.trim().length > 0);
      return [...filtered, clean];
    });
    setQuickImageUrl('');
    toast({ title: 'Image URL Added', description: 'You can add more URLs or upload directly to Firebase Storage.' });
  };

  const handleFileUploadForColor = async (colorIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      for (const file of Array.from(files)) {
        const uploadedUrl = await uploadFileToFirebaseStorage(storage, file, 'products/colors', {
          maxDimension: 1000,
          quality: 0.84,
        });
        handleAddColorImage(colorIndex, uploadedUrl);
      }
      toast({ title: 'Photo(s) Uploaded to Firebase', description: `Uploaded to "${colors[colorIndex]?.name}" variant.` });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Upload Error', description: err.message });
    } finally {
      e.target.value = '';
    }
  };

  const handleUpdateColor = (index: number, updates: Partial<ColorVariantItem>) => {
    setColors(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  const handleRemoveColor = (index: number) => {
    if (colors.length <= 1) {
      toast({ title: "At least 1 colour variant is required" });
      return;
    }
    setColors(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddColorImage = (colorIndex: number, imgUrl: string) => {
    if (!imgUrl.trim()) return;
    setColors(prev => {
      const copy = [...prev];
      const curImages = copy[colorIndex].images || [];
      copy[colorIndex] = { ...copy[colorIndex], images: [...curImages, imgUrl.trim()] };
      return copy;
    });
  };

  const handleRemoveColorImage = (colorIndex: number, imgIndex: number) => {
    setColors(prev => {
      const copy = [...prev];
      const curImages = copy[colorIndex].images || [];
      copy[colorIndex] = { ...copy[colorIndex], images: curImages.filter((_, i) => i !== imgIndex) };
      return copy;
    });
  };

  // Capacity / Size Handlers (supports comma-separated manual entries)
  const handleAddCapacity = (cap: string) => {
    const entries = cap
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;

    const uniqueNew = entries.filter(e => !capacities.includes(e));
    if (uniqueNew.length === 0) {
      toast({ title: "Capacity / Size already added" });
      return;
    }
    setCapacities(prev => [...prev, ...uniqueNew]);
    setNewCapacityInput('');
  };

  const handleRemoveCapacity = (index: number) => {
    setCapacities(prev => prev.filter((_, i) => i !== index));
  };

  // Selectable Design Handlers
  const handleAddDesign = () => {
    setEnableDesignSelection(true);
    setDesigns(prev => [
      ...prev,
      {
        id: createDesignId(),
        name: `Design ${prev.length + 1}`,
        image: '',
        sku: '',
        price: '',
        oldPrice: '',
        stock: stockQuantity || '50',
        stockStatus: 'In Stock',
      }
    ]);
  };

  const handleImportDesignsFromGallery = () => {
    const cleanGallery = imageUrls.map(u => u.trim()).filter(Boolean);
    if (cleanGallery.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Gallery Photos Found',
        description: 'Upload or paste product photos in Tab 2 first, or upload images per design below.'
      });
      return;
    }
    setEnableDesignSelection(true);
    setDesigns(prev => {
      const existingImgs = new Set(prev.map(d => d.image.trim()).filter(Boolean));
      const newOnes: DesignVariantItem[] = cleanGallery
        .filter(url => !existingImgs.has(url))
        .map((url, idx) => ({
          id: createDesignId(),
          name: `Design ${prev.length + idx + 1}`,
          image: url,
          sku: '',
          price: '',
          oldPrice: '',
          stock: stockQuantity || '50',
          stockStatus: 'In Stock',
        }));
      if (newOnes.length === 0) {
        toast({ title: 'Gallery photos already added to Designs' });
        return prev;
      }
      toast({ title: `Created ${newOnes.length} Selectable Design(s)`, description: 'You can rename each design below (e.g. Unicorn, Dino).' });
      return [...prev, ...newOnes];
    });
  };

  const handleUpdateDesign = (index: number, updates: Partial<DesignVariantItem>) => {
    setDesigns(prev => prev.map((d, i) => (i === index ? { ...d, ...updates } : d)));
  };

  const handleRemoveDesign = (index: number) => {
    setDesigns(prev => prev.filter((_, i) => i !== index));
  };

  const handleFileUploadForDesign = async (designIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await uploadFileToFirebaseStorage(storage, file, 'products/designs', {
        maxDimension: 1000,
        quality: 0.84,
      });
      handleUpdateDesign(designIndex, { image: uploadedUrl });
      toast({ title: 'Design Photo Uploaded to Firebase', description: `Photo attached to "${designs[designIndex]?.name || 'Design'}".` });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Upload Error', description: err.message });
    } finally {
      e.target.value = '';
    }
  };

  // Update full-width fit/zoom for any image URL
  const updateImageFitTransform = (imgUrl: string, updates: Partial<ImageTransform>) => {
    const clean = imgUrl.trim();
    if (!clean) return;
    setImageTransforms(prev => ({
      ...prev,
      [clean]: {
        zoom: prev[clean]?.zoom ?? 1,
        x: prev[clean]?.x ?? 0,
        y: prev[clean]?.y ?? 0,
        fit: prev[clean]?.fit ?? 'cover',
        ...updates,
      },
    }));
  };

  const handleMakeAllImagesFullWidth = () => {
    const cleanUrls = imageUrls.map(u => u.trim()).filter(Boolean);
    if (cleanUrls.length === 0) return;
    setImageTransforms(prev => {
      const next = { ...prev };
      for (const u of cleanUrls) {
        next[u] = { zoom: 1, x: 0, y: 0, fit: 'fill' };
      }
      return next;
    });
    toast({
      title: 'Applied 100% Full-Width Fit',
      description: 'All product photos are now set to stretch full-width edge-to-edge.'
    });
  };

  // Submit Handler (supports explicit Publish vs Draft mode)
  const handleSubmit = async (e: React.FormEvent, publishOverride?: boolean) => {
    e.preventDefault();
    if (!db) {
      toast({ variant: 'destructive', title: 'Database Error', description: 'Firestore is not connected.' });
      return;
    }

    const effectivePublish = publishOverride !== undefined ? publishOverride : isPublished;

    if (!name.trim()) {
      setActiveTab('basics');
      toast({ variant: 'destructive', title: 'Name Required', description: 'Please enter a product name.' });
      return;
    }

    const priceNum = Number(price);
    if (!price || isNaN(priceNum) || priceNum <= 0) {
      setActiveTab('basics');
      toast({ variant: 'destructive', title: 'Valid Price Required', description: 'Please enter a valid price in INR.' });
      return;
    }

    setIsSubmitting(true);
    try {
      // Clean image URLs
      const validImages = imageUrls
        .map(u => u.trim())
        .filter(u => u.length > 0);

      if (validImages.length === 0) {
        validImages.push(DEFAULT_PLACEHOLDER_IMAGE);
      }

      const primaryImage = validImages[0];
      const oldPriceNum = Number(oldPrice) || Math.round(priceNum * 1.3);
      const stockNum = Number(stockQuantity) || 50;

      const validDesigns = designs
        .filter(d => d.name.trim().length > 0 || d.image.trim().length > 0)
        .map((d, idx) => {
          const item: any = {
            id: d.id || createDesignId(),
            name: d.name.trim() || `Design ${idx + 1}`,
            image: d.image.trim() || primaryImage,
            stockStatus: d.stockStatus || 'In Stock',
          };
          if (d.sku && d.sku.trim()) {
            item.sku = d.sku.trim();
          }
          if (d.price !== undefined && d.price !== null && String(d.price).trim() !== '') {
            const p = Number(d.price);
            if (!isNaN(p) && p > 0) item.price = p;
          }
          if (d.oldPrice !== undefined && d.oldPrice !== null && String(d.oldPrice).trim() !== '') {
            const op = Number(d.oldPrice);
            if (!isNaN(op) && op > 0) item.oldPrice = op;
          }
          if (d.stock !== undefined && d.stock !== null && String(d.stock).trim() !== '') {
            const st = Number(d.stock);
            if (!isNaN(st) && st >= 0) item.stock = st;
          }
          return item;
        });

      const payload: any = {
        name: name.trim(),
        title: name.trim(),
        category,
        subcategory,
        ...(sku.trim() ? { sku: sku.trim() } : productToEdit?.sku ? { sku: productToEdit.sku } : {}),
        isPublished: Boolean(effectivePublish),
        price: priceNum,
        oldPrice: oldPriceNum,
        gstType,
        gstRate: Number(gstRate) || 0,
        image: primaryImage,
        images: validImages,
        imageTransforms,
        imageTransform: imageTransforms[primaryImage] || null,
        enableDesignSelection: Boolean(enableDesignSelection && validDesigns.length > 0),
        designs: validDesigns,
        colors: colors
          .filter(c => c.name.trim().length > 0)
          .map(c => {
            const variantObj: any = {
              name: c.name.trim(),
              hex: c.hex,
              images: c.images || [],
              stockStatus: c.stockStatus || 'In Stock',
              stock: Number(c.stock) || 50
            };
            if (c.price !== undefined && c.price !== null && String(c.price).trim() !== '') {
              const p = Number(c.price);
              if (!isNaN(p) && p > 0) {
                variantObj.price = p;
              }
            }
            if (c.oldPrice !== undefined && c.oldPrice !== null && String(c.oldPrice).trim() !== '') {
              const op = Number(c.oldPrice);
              if (!isNaN(op) && op > 0) {
                variantObj.oldPrice = op;
              }
            }
            return variantObj;
          }),
        capacities: capacities.filter(c => c.trim().length > 0),
        sizes: capacities.filter(c => c.trim().length > 0),
        description: description.trim() || `Premium handcrafted ${name.trim()} customized specially for you. Made with top-grade materials for lasting memories.`,
        highlights: highlights.filter(h => h.trim().length > 0),
        inventoryStatus: stockStatus,
        stock: stockNum,
        badge: badge !== 'None' ? badge : null,
        isBestSeller: badge === 'Best Seller',
        isNew: badge === 'New Arrival' || category === 'new',
        isPersonalizable: Boolean(isPersonalizable),
        personalizationPrompt: personalizationPrompt.trim() || 'Enter Name / Custom Text',
        personalizationMaxChars: Number(personalizationMaxChars) || 20,
        rating: productToEdit?.rating || 4.9,
        reviewsCount: productToEdit?.reviewsCount || 16,
        boughtCount: productToEdit?.boughtCount || '150+',
        updatedAt: serverTimestamp(),
      };

      let finalId = productToEdit?.id;

      if (productToEdit?.id) {
        // Edit existing product
        await updateDoc(doc(db, 'products', productToEdit.id), payload);
        toast({
          title: effectivePublish ? 'Product Updated & Live! ✨' : 'Saved as Draft',
          description: effectivePublish
            ? `"${name}" changes are now published across the store.`
            : `"${name}" is saved as a Draft (hidden from customers until published).`
        });
      } else {
        // Create new product
        payload.createdAt = serverTimestamp();
        const docRef = await addDoc(collection(db, 'products'), payload);
        finalId = docRef.id;
        toast({
          title: effectivePublish ? 'Product Live in Store! 🎉' : 'Draft Created',
          description: effectivePublish
            ? `"${name}" was published successfully and is now visible to customers.`
            : `"${name}" saved as Draft. Click Publish anytime to make it live.`
        });
      }

      // Prime instant cache
      cacheProduct({ id: finalId, ...payload });

      if (onSuccess) {
        onSuccess({ id: finalId, ...payload });
      }

      if (mode === 'dialog') {
        onOpenChange(false);
      }
    } catch (err: any) {
      console.error('Save product error:', err);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: err.message || 'Could not save product to Firestore.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabNavButtons = (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
      {[
        { id: 'basics', icon: Info, label: '1. Basics & Price' },
        { id: 'images', icon: ImagePlus, label: `2. Full-Width Photos (${imageUrls.filter(u => u.trim()).length})` },
        { id: 'variants', icon: Layers, label: `3. Designs & Variants (${designs.length > 0 ? `${designs.length} Designs` : `${colors.length} Colours`})` },
        { id: 'details', icon: Sparkles, label: '4. Details & Customization' },
      ].map((t) => {
        const Icon = t.icon;
        const isActive = activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={cn(
              "pb-2.5 px-3 text-xs font-black uppercase tracking-wider transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap shrink-0",
              mode === 'page'
                ? isActive
                  ? "border-purple-600 text-purple-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
                : isActive
                  ? "border-white text-white"
                  : "border-transparent text-purple-200/70 hover:text-white"
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );

  const cropModalElement = (() => {
    const targetUrl = !cropModalTarget
      ? ''
      : cropModalTarget.type === 'gallery'
        ? (imageUrls[cropModalTarget.idx] || '')
        : cropModalTarget.type === 'design'
          ? (designs[cropModalTarget.designIdx]?.image || '')
          : (colors[cropModalTarget.colorIdx]?.images?.[cropModalTarget.imgIdx] || '');

    return (
      <ImageTransformEditor
        open={cropModalTarget !== null}
        onOpenChange={(o) => !o && setCropModalTarget(null)}
        imageUrl={targetUrl}
        initialTransform={targetUrl ? imageTransforms[targetUrl] : undefined}
        aspectRatio="1/1"
        title="Adjust Product Image (1:1 Square Full-Width Edge-to-Edge)"
        onSave={({ imageUrl: updatedUrl, transform }) => {
          if (!cropModalTarget) return;
          if (cropModalTarget.type === 'gallery') {
            handleUpdateImageUrl(cropModalTarget.idx, updatedUrl);
          } else if (cropModalTarget.type === 'design') {
            handleUpdateDesign(cropModalTarget.designIdx, { image: updatedUrl });
          } else {
            setColors((prev) => {
              const copy = [...prev];
              const imgs = [...(copy[cropModalTarget.colorIdx].images || [])];
              imgs[cropModalTarget.imgIdx] = updatedUrl;
              copy[cropModalTarget.colorIdx] = { ...copy[cropModalTarget.colorIdx], images: imgs };
              return copy;
            });
          }
          setImageTransforms((prev) => ({
            ...prev,
            [updatedUrl]: transform
          }));
        }}
      />
    );
  })();

  const formBodyContent = (
    <>
          {/* ========================================================
              TAB 1: BASICS & PRICING
             ======================================================== */}
          {activeTab === 'basics' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Product Name */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center justify-between">
                  <span>Product Title / Name *</span>
                  <span className="text-[10px] text-purple-600 font-semibold">Shows on website cards &amp; checkout</span>
                </Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Personalized Insulated Smart Water Bottle"
                  className="rounded-xl h-11 border-slate-200 text-xs font-bold focus-visible:ring-purple-500"
                />
              </div>

              {/* Category & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Category *
                  </Label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  >
                    {CATEGORIES_LIST.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Subcategory *
                  </Label>
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 capitalize"
                  >
                    {availableSubcategories.map((sub) => (
                      <option key={sub} value={sub}>{sub.replace(/-/g, ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Selling Price (₹) *
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>
                    <Input
                      required
                      type="number"
                      min="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="499"
                      className="pl-7 rounded-xl h-11 border-slate-200 text-xs font-bold focus-visible:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Original Price / MRP (₹)
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>
                    <Input
                      type="number"
                      value={oldPrice}
                      onChange={(e) => setOldPrice(e.target.value)}
                      placeholder="799"
                      className="pl-7 rounded-xl h-11 border-slate-200 text-xs font-bold focus-visible:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Stock Availability
                  </Label>
                  <select
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  >
                    <option value="In Stock">In Stock (Available)</option>
                    <option value="Low Stock">Low Stock (Hurry)</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                </div>
              </div>

              {/* Badge & Inventory Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Product Badge / Highlight Tag
                  </Label>
                  <select
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  >
                    <option value="None">None (Standard)</option>
                    <option value="Best Seller">⭐ Best Seller (Features in Collections)</option>
                    <option value="New Arrival">✨ New Arrival (Features in Collections)</option>
                    <option value="Trending">🔥 Trending Now</option>
                    <option value="Hot Deal">💥 Hot Deal</option>
                    <option value="Festive Special">🎉 Festive Special</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Inventory Stock Count
                  </Label>
                  <Input
                    type="number"
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    placeholder="50"
                    className="rounded-xl h-11 border-slate-200 text-xs font-bold focus-visible:ring-purple-500"
                  />
                </div>
              </div>

              {/* GST / Tax Settings */}
              <div className="bg-gradient-to-br from-purple-50/80 via-white to-pink-50/50 border border-purple-200/90 rounded-2xl p-4 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <Label className="text-xs font-black uppercase tracking-wider text-slate-800">
                        GST / Tax Configuration
                      </Label>
                      <p className="text-[10px] text-slate-500 font-semibold">
                        Applies automatically to final order amount in cart, checkout &amp; invoices
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-100/70 px-2.5 py-0.5 rounded-full border border-purple-200">
                    Editable per product
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold text-slate-700">
                      GST Rate Type
                    </Label>
                    <select
                      value={gstType}
                      onChange={(e: any) => setGstType(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                    >
                      <option value="percentage">Percentage (%) — e.g. 5%, 12%, 18%</option>
                      <option value="flat">Fixed Amount (₹ Rupees) — Flat per item</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                      <span>{gstType === 'percentage' ? 'GST Rate (%)' : 'GST Amount per Item (₹)'}</span>
                      <span className="text-[10px] font-bold text-purple-600">
                        {gstType === 'percentage' ? `${gstRate || 0}% will be added` : `₹${gstRate || 0} per item`}
                      </span>
                    </Label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                        {gstType === 'percentage' ? '%' : '₹'}
                      </span>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={gstRate}
                        onChange={(e) => setGstRate(e.target.value)}
                        placeholder={gstType === 'percentage' ? '18' : '50'}
                        className="pl-8 rounded-xl h-11 border-purple-200 text-xs font-bold focus-visible:ring-purple-500 bg-white"
                      />
                    </div>
                  </div>
                </div>
                
                <p className="text-[10px] text-slate-500 font-medium bg-white/80 p-2 rounded-lg border border-purple-100 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                  <span>
                    {gstType === 'percentage'
                      ? `When ordered, ${gstRate || 0}% GST will be computed on the product selling price and added to the customer's final amount.`
                      : `When ordered, ₹${gstRate || 0} fixed GST will be multiplied by quantity and added to the customer's final amount.`}
                  </span>
                </p>
              </div>

              {/* Next Step Pill */}
              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('images')}
                  className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 font-bold text-xs hover:bg-purple-100 flex items-center gap-1.5 transition-all"
                >
                  <span>Next: Add Images</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 2: MULTIPLE IMAGE URLS WITH LIVE PREVIEW
             ======================================================== */}
          {activeTab === 'images' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-purple-600" />
                    <span>Product Photos &amp; Full-Width Sizing ({imageUrls.length})</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Uploaded images display edge-to-edge full width. Customize fit mode or zoom below for each photo.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMakeAllImagesFullWidth}
                    className="px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold text-[11px] flex items-center gap-1 hover:bg-emerald-100 transition-all"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Fill All 100% Width</span>
                  </button>
                  <label className={cn(
                    "cursor-pointer px-3 py-1.5 rounded-xl border border-purple-300 bg-purple-600 text-white font-bold text-[11px] flex items-center gap-1 hover:bg-purple-700 transition-all shadow-xs",
                    isUploadingGallery && "opacity-70 pointer-events-none"
                  )}>
                    <Upload className="w-3 h-3" />
                    <span>{isUploadingGallery ? 'Uploading to Firebase...' : 'Direct Upload (Firebase)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingGallery}
                      className="hidden"
                      onChange={handleFileUploadForGallery}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBulkPaste(!showBulkPaste)}
                    className="px-3 py-1.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 font-bold text-[11px] flex items-center gap-1 hover:bg-purple-100 transition-all"
                  >
                    <ClipboardPaste className="w-3 h-3" />
                    <span>{showBulkPaste ? 'Hide Bulk Paste' : 'Quick Bulk Paste'}</span>
                  </button>
                </div>
              </div>

              {/* 2-Option Image Input Panel: Add by URL OR Direct Upload to Firebase Storage */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">Option 1: Add Image by URL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="url"
                      value={quickImageUrl}
                      onChange={(e) => setQuickImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddQuickImageUrl();
                        }
                      }}
                      placeholder="https://example.com/product-image.webp"
                      className="h-9 rounded-xl bg-white text-xs font-medium border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={handleAddQuickImageUrl}
                      className="px-3.5 h-9 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shrink-0 transition-all"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                <label className={cn(
                  "p-3.5 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/50 hover:bg-purple-50 transition-all cursor-pointer flex items-center justify-between gap-3",
                  isUploadingGallery && "opacity-70 pointer-events-none"
                )}>
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-black uppercase tracking-wider text-purple-800 block">
                      Option 2: Direct Upload to Firebase Storage
                    </span>
                    <span className="text-[11px] text-purple-600 font-medium block">
                      {isUploadingGallery ? 'Optimizing & uploading to Firebase...' : 'Click to pick 1 or more photos (auto WebP)'}
                    </span>
                  </div>
                  <span className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1.5 shadow-sm">
                    <Upload className="w-3.5 h-3.5" />
                    {isUploadingGallery ? 'Uploading...' : 'Upload File'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isUploadingGallery}
                    className="hidden"
                    onChange={handleFileUploadForGallery}
                  />
                </label>
              </div>

              {/* Quick Bulk Paste Box */}
              {showBulkPaste && (
                <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-900">Paste Multiple URLs (one per line or comma-separated):</span>
                  </div>
                  <Textarea
                    rows={3}
                    value={bulkUrlInput}
                    onChange={(e) => setBulkUrlInput(e.target.value)}
                    placeholder="https://images.unsplash.com/...&#10;https://images.unsplash.com/..."
                    className="bg-white rounded-xl text-xs font-medium border-purple-200"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkPaste(false)}
                      className="px-3 py-1 text-xs text-slate-500 font-bold hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyBulkUrls}
                      className="px-3.5 py-1.5 bg-purple-600 text-white text-xs font-bold rounded-xl hover:bg-purple-700 shadow-sm"
                    >
                      Apply URLs
                    </button>
                  </div>
                </div>
              )}

              {/* Dynamic Image URL list */}
              <div className="space-y-3">
                {imageUrls.map((url, idx) => (
                  <div 
                    key={idx} 
                    className={cn(
                      "p-3 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center gap-3",
                      idx === 0 
                        ? "border-purple-200 bg-purple-50/30" 
                        : "border-slate-200 bg-slate-50/50"
                    )}
                  >
                    {/* Full-Width 1:1 Preview Box */}
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-white border border-slate-300/80 shrink-0 shadow-xs flex items-center justify-center">
                      {url.trim() ? (
                        <img
                          src={url.trim()}
                          alt={`Preview ${idx + 1}`}
                          style={getImageTransformStyle(imageTransforms[url.trim()])}
                          className="w-full h-full object-cover"
                          onError={(e: any) => {
                            e.target.src = 'https://placehold.co/100?text=Invalid';
                          }}
                        />
                      ) : (
                        <ImagePlus className="w-6 h-6 text-slate-400" />
                      )}
                      {idx === 0 && (
                        <span className="absolute bottom-0 inset-x-0 bg-purple-600 text-white text-[9px] font-black text-center py-0.5 uppercase tracking-tighter">
                          Cover Photo
                        </span>
                      )}
                    </div>

                    {/* URL Input & Inline Sizing Controls */}
                    <div className="flex-1 min-w-0 w-full space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          {idx === 0 ? 'Primary Cover Image URL' : `Gallery Image #${idx + 1}`}
                        </span>
                        <div className="flex items-center gap-2">
                          {url.trim() && (
                            <button
                              type="button"
                              onClick={() => setCropModalTarget({ type: 'gallery', idx })}
                              className="text-[10px] font-bold text-purple-700 bg-purple-100 hover:bg-purple-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                            >
                              <Crop className="w-3 h-3" /> Crop / Resize (1:1)
                            </button>
                          )}
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleMakeCoverImage(idx)}
                              className="text-[10px] font-bold text-purple-600 hover:underline"
                            >
                              Set as Cover Photo
                            </button>
                          )}
                        </div>
                      </div>
                      <Input
                        value={url}
                        onChange={(e) => handleUpdateImageUrl(idx, e.target.value)}
                        placeholder="https://... image link (jpg, png, webp)"
                        className="rounded-xl h-9 border-slate-200 text-xs font-medium bg-white"
                      />
                      {url.trim() && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-[10px] font-bold text-slate-500">Width Fit:</span>
                          {([
                            { id: 'cover', label: 'Full Cover' },
                            { id: 'fill', label: 'Stretch 100%' },
                            { id: 'contain', label: 'Fit Full' },
                          ] as const).map((fitOpt) => {
                            const currentFit = imageTransforms[url.trim()]?.fit || 'cover';
                            return (
                              <button
                                key={fitOpt.id}
                                type="button"
                                onClick={() => updateImageFitTransform(url.trim(), { fit: fitOpt.id })}
                                className={cn(
                                  "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors",
                                  currentFit === fitOpt.id
                                    ? "bg-purple-600 text-white border-purple-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:border-purple-300"
                                )}
                              >
                                {fitOpt.label}
                              </button>
                            );
                          })}
                          <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-[10px] font-bold text-slate-500">
                              Zoom: {Math.round((imageTransforms[url.trim()]?.zoom || 1) * 100)}%
                            </span>
                            <input
                              type="range"
                              min={0.6}
                              max={2.5}
                              step={0.05}
                              value={imageTransforms[url.trim()]?.zoom || 1}
                              onChange={(e) => updateImageFitTransform(url.trim(), { zoom: Number(e.target.value) })}
                              className="w-20 accent-purple-600"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveImageUrl(idx)}
                      disabled={imageUrls.length <= 1 && !url}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors self-end sm:self-center"
                      title="Remove image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add More Image Button */}
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="w-full py-2.5 rounded-xl border border-dashed border-purple-300 bg-purple-50/50 hover:bg-purple-50 text-purple-700 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Another Photo URL</span>
              </button>

              {/* Navigation */}
              <div className="pt-2 flex justify-between">
                <button
                  type="button"
                  onClick={() => setActiveTab('basics')}
                  className="px-3 py-1.5 text-xs text-slate-500 font-bold hover:bg-slate-100 rounded-xl"
                >
                  ← Back to Basics
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('variants')}
                  className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 font-bold text-xs hover:bg-purple-100 flex items-center gap-1.5 transition-all"
                >
                  <span>Next: Variants &amp; Stock</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 3: VARIANTS & STOCK MANAGEMENT (COLOURS & CAPACITIES)
             ======================================================== */}
          {activeTab === 'variants' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* 0. Selectable Designs / Style Variants (e.g. Pencil Design 1, 2, 3, 4) */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-white to-sky-50/60 border border-purple-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <Label className="text-xs font-black uppercase tracking-wider text-purple-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span>Selectable Product Designs (Optional)</span>
                    </Label>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Turn this ON when one product has multiple designs (e.g. Pencil Design 1, 2, 3, 4). Customers pick the exact design, and only that design&apos;s photo &amp; name appear in Admin Orders.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-slate-600">
                      {enableDesignSelection ? 'Enabled' : 'Disabled'}
                    </span>
                    <Switch
                      checked={enableDesignSelection}
                      onCheckedChange={setEnableDesignSelection}
                    />
                  </div>
                </div>

                {enableDesignSelection && (
                  <div className="space-y-3 pt-2 border-t border-purple-100">
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <span className="text-[11px] font-bold text-purple-800">
                        {designs.length} design{designs.length === 1 ? '' : 's'} configured
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleImportDesignsFromGallery}
                          className="h-8 rounded-xl border-purple-200 bg-white hover:bg-purple-50 text-purple-700 font-bold text-[11px]"
                        >
                          Use Gallery Photos ({imageUrls.filter(u => u.trim()).length})
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleAddDesign}
                          className="h-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px]"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" /> Add Design
                        </Button>
                      </div>
                    </div>

                    {designs.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-purple-300 bg-white/80 text-center space-y-2">
                        <p className="text-xs font-bold text-slate-600">No designs added yet.</p>
                        <p className="text-[11px] text-slate-400">
                          Click &quot;Use Gallery Photos&quot; to turn your Tab 2 photos into Design 1, Design 2... or click &quot;+ Add Design&quot;.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {designs.map((design, dIdx) => (
                          <div key={design.id} className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-xs">
                            <div className="flex flex-wrap items-center gap-3">
                              {/* Design Thumbnail */}
                              <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                                {design.image ? (
                                  <img
                                    src={design.image}
                                    alt={design.name}
                                    style={getImageTransformStyle(imageTransforms[design.image])}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400 text-center px-1">
                                    No Photo
                                  </div>
                                )}
                                {design.image && (
                                  <button
                                    type="button"
                                    onClick={() => setCropModalTarget({ type: 'design', designIdx: dIdx })}
                                    className="absolute bottom-0.5 left-0.5 bg-purple-600/90 hover:bg-purple-700 text-white rounded-md p-1 transition-colors"
                                    title="Zoom / Crop 1:1"
                                  >
                                    <Crop className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </div>

                              {/* Name + Stock Status + Delete */}
                              <div className="flex-1 min-w-[180px] space-y-2">
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={design.name}
                                    onChange={(e) => handleUpdateDesign(dIdx, { name: e.target.value })}
                                    placeholder={`Design ${dIdx + 1} (e.g. Unicorn Pink)`}
                                    className="h-9 rounded-xl text-xs font-bold flex-1"
                                  />
                                  <select
                                    value={design.stockStatus || 'In Stock'}
                                    onChange={(e) => handleUpdateDesign(dIdx, { stockStatus: e.target.value as any })}
                                    className="h-9 px-2 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                                  >
                                    <option value="In Stock">🟢 In Stock</option>
                                    <option value="Low Stock">🟡 Low Stock</option>
                                    <option value="Out of Stock">🔴 Out of Stock</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDesign(dIdx)}
                                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl"
                                    title="Remove design"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>

                                {/* Upload or paste Image URL */}
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={design.image}
                                    onChange={(e) => handleUpdateDesign(dIdx, { image: e.target.value })}
                                    placeholder="Paste design image URL or upload →"
                                    className="h-8 rounded-xl text-[11px] flex-1"
                                  />
                                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 h-8 rounded-xl border border-dashed border-purple-400 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold shrink-0">
                                    <Upload className="w-3 h-3" />
                                    <span>Upload</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => handleFileUploadForDesign(dIdx, e)}
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>

                            {/* Optional SKU / Price / Stock */}
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                              <div>
                                <Label className="text-[9px] font-bold text-slate-400 uppercase block mb-0.5">SKU (Optional)</Label>
                                <Input
                                  value={design.sku ?? ''}
                                  onChange={(e) => handleUpdateDesign(dIdx, { sku: e.target.value })}
                                  placeholder="e.g. PEN-DES-02"
                                  className="h-8 rounded-xl text-[11px]"
                                />
                              </div>
                              <div>
                                <Label className="text-[9px] font-bold text-slate-400 uppercase block mb-0.5">Price ₹ (Optional)</Label>
                                <Input
                                  type="number"
                                  value={design.price ?? ''}
                                  onChange={(e) => handleUpdateDesign(dIdx, { price: e.target.value })}
                                  placeholder={`Base ₹${price || '0'}`}
                                  className="h-8 rounded-xl text-[11px]"
                                />
                              </div>
                              <div>
                                <Label className="text-[9px] font-bold text-slate-400 uppercase block mb-0.5">Stock Qty (Optional)</Label>
                                <Input
                                  type="number"
                                  value={design.stock ?? ''}
                                  onChange={(e) => handleUpdateDesign(dIdx, { stock: e.target.value })}
                                  placeholder="50"
                                  className="h-8 rounded-xl text-[11px]"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Info banner */}
              <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div className="text-xs text-purple-900 leading-relaxed">
                  <p className="font-bold">Dynamic Colour Variant Management</p>
                  <p className="text-[11px] text-purple-700 mt-0.5">
                    Add distinct colours with their own photos and capacities. When customers select a colour on the product page, the photo gallery will immediately switch to show that colour variant!
                  </p>
                </div>
              </div>

              {/* 1. Colour Variants & Specific Photos */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Product Colours &amp; Dedicated Photos
                    </Label>
                    <p className="text-[10px] text-slate-400">Add colours and attach images specific to that colour</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddColor}
                    className="h-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Colour
                  </Button>
                </div>

                <div className="space-y-3">
                  {colors.map((colorItem, cIdx) => (
                    <div key={cIdx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                      {/* Colour Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={colorItem.hex}
                            onChange={(e) => handleUpdateColor(cIdx, { hex: e.target.value })}
                            className="w-8 h-8 rounded-xl border border-slate-300 cursor-pointer p-0.5 bg-white shadow-xs"
                            title="Choose colour hex"
                          />
                          <Input
                            value={colorItem.name}
                            onChange={(e) => handleUpdateColor(cIdx, { name: e.target.value })}
                            placeholder="e.g. Royal Blue"
                            className="h-9 w-36 sm:w-44 rounded-xl text-xs font-bold bg-white"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Variant Stock Status */}
                          <select
                            value={colorItem.stockStatus || 'In Stock'}
                            onChange={(e) => handleUpdateColor(cIdx, { stockStatus: e.target.value as any })}
                            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
                          >
                            <option value="In Stock">🟢 In Stock</option>
                            <option value="Low Stock">🟡 Low Stock</option>
                            <option value="Out of Stock">🔴 Out of Stock</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleRemoveColor(cIdx)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl"
                            title="Delete colour variant"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Colour Specific Pricing */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-purple-50/60 rounded-xl border border-purple-100">
                        <div>
                          <Label className="text-[10px] font-black uppercase tracking-wider text-purple-900 block mb-1">
                            Price for {colorItem.name || 'this colour'} (₹)
                          </Label>
                          <Input
                            type="number"
                            value={colorItem.price ?? ''}
                            onChange={(e) => handleUpdateColor(cIdx, { price: e.target.value })}
                            placeholder={`Base: ₹${price || '0'}`}
                            className="h-8 rounded-xl text-xs bg-white border-purple-200 font-bold"
                          />
                          <p className="text-[9px] text-purple-600 mt-0.5">Custom price for this colour (or leave blank to use base ₹{price || '0'})</p>
                        </div>
                        <div>
                          <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                            Original / MRP (₹)
                          </Label>
                          <Input
                            type="number"
                            value={colorItem.oldPrice ?? ''}
                            onChange={(e) => handleUpdateColor(cIdx, { oldPrice: e.target.value })}
                            placeholder={`Base: ₹${oldPrice || '0'}`}
                            className="h-8 rounded-xl text-xs bg-white border-slate-200"
                          />
                          <p className="text-[9px] text-slate-400 mt-0.5">Optional strike-through MRP for this colour</p>
                        </div>
                      </div>

                      {/* Colour Specific Photos */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                            Photos for "{colorItem.name}" ({colorItem.images?.length || 0} attached)
                          </Label>
                          {/* Device File Upload Button */}
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-dashed border-purple-400 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold transition-colors">
                            <Upload className="w-3 h-3" />
                            <span>Upload Device Photos</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => handleFileUploadForColor(cIdx, e)}
                            />
                          </label>
                        </div>

                        {/* Existing thumbnails for this colour */}
                        {colorItem.images && colorItem.images.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {colorItem.images.map((imgUrl, imgIdx) => (
                              <div key={imgIdx} className="relative group w-16 h-16 rounded-xl overflow-hidden border border-slate-300 bg-white shadow-xs">
                                <img
                                  src={imgUrl}
                                  alt={`${colorItem.name} ${imgIdx + 1}`}
                                  style={getImageTransformStyle(imageTransforms[imgUrl])}
                                  className="w-full h-full object-cover"
                                  onError={(e: any) => { e.target.src = 'https://placehold.co/100?text=Invalid'; }}
                                />
                                <button
                                  type="button"
                                  onClick={() => setCropModalTarget({ type: 'color', colorIdx: cIdx, imgIdx })}
                                  className="absolute bottom-0.5 left-0.5 bg-purple-600/90 hover:bg-purple-700 text-white rounded-md p-1 transition-colors"
                                  title="Zoom / Crop 1:1"
                                >
                                  <Crop className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveColorImage(cIdx, imgIdx)}
                                  className="absolute top-0.5 right-0.5 bg-black/70 hover:bg-rose-600 text-white rounded-full p-0.5 transition-colors"
                                  title="Remove image"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick Add URL to this Colour */}
                        <div className="flex gap-2">
                          <Input
                            id={`color-img-${cIdx}`}
                            placeholder="Paste image URL for this colour variant..."
                            className="h-8 rounded-xl text-xs bg-white"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const target = e.currentTarget as HTMLInputElement;
                                handleAddColorImage(cIdx, target.value);
                                target.value = '';
                              }
                            }}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const input = document.getElementById(`color-img-${cIdx}`) as HTMLInputElement;
                              if (input && input.value) {
                                handleAddColorImage(cIdx, input.value);
                                input.value = '';
                              }
                            }}
                            className="h-8 text-xs font-bold rounded-xl"
                          >
                            + Add URL
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Capacity / Size Options */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div>
                  <Label className="text-xs font-black uppercase tracking-wider text-slate-800 block">
                    Capacity / Size Options
                  </Label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Enter custom Capacity or Size manually for this product (e.g. 500 ml, Free Size, XL, 12 x 8 in, Pack of 4 — separate multiple by comma)
                  </p>
                </div>

                {/* Manual Capacity / Size Entry (First, prominent) */}
                <div className="flex gap-2 max-w-md">
                  <Input
                    value={newCapacityInput}
                    onChange={(e) => setNewCapacityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCapacity(newCapacityInput);
                      }
                    }}
                    placeholder="Type Capacity / Size manually (e.g. 600 ml, XL, Pack of 4)"
                    className="h-10 rounded-xl text-xs bg-white font-semibold border-purple-200 focus-visible:ring-purple-500"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleAddCapacity(newCapacityInput)}
                    className="h-10 px-4 rounded-xl font-bold text-xs bg-purple-600 hover:bg-purple-700 text-white shrink-0"
                  >
                    + Add Value
                  </Button>
                </div>

                {/* Selected Capacity / Size chips */}
                <div className="flex flex-wrap gap-2">
                  {capacities.map((cap, capIdx) => (
                    <span
                      key={capIdx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 text-purple-900 font-bold text-xs"
                    >
                      <span>{cap}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCapacity(capIdx)}
                        className="text-purple-600 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Quick Add Presets */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Optional Quick Suggestions:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['350 ml', '500 ml', '750 ml', '1000 ml', 'Small', 'Medium', 'Large', 'Free Size', 'Pack of 4'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleAddCapacity(preset)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-700 transition-colors"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Overall Stock Status */}
              <div className="p-4 rounded-2xl bg-slate-100/70 border border-slate-200/80 space-y-3">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-800 block">
                  Product Stock Status &amp; Inventory Level
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold text-slate-500 uppercase">Availability Status</Label>
                    <select
                      value={stockStatus}
                      onChange={(e) => setStockStatus(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                    >
                      <option value="In Stock">🟢 In Stock (Active &amp; Ready to Order)</option>
                      <option value="Low Stock">🟡 Low Stock (Show Urgency Badge)</option>
                      <option value="Out of Stock">🔴 Out of Stock (Disabled on Store)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold text-slate-500 uppercase">Available Quantity</Label>
                    <Input
                      type="number"
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      placeholder="50"
                      className="h-10 rounded-xl text-xs font-bold bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <div className="pt-2 flex justify-between">
                <button
                  type="button"
                  onClick={() => setActiveTab('images')}
                  className="px-3 py-1.5 text-xs text-slate-500 font-bold hover:bg-slate-100 rounded-xl"
                >
                  ← Back to Images
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 font-bold text-xs hover:bg-purple-100 flex items-center gap-1.5 transition-all"
                >
                  <span>Next: Details &amp; Customization</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 4: DESCRIPTION, HIGHLIGHTS & CUSTOMIZATION
             ======================================================== */}
          {activeTab === 'details' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Description */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Product Description
                </Label>
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe materials, sizing, why customers will love it..."
                  className="rounded-xl border-slate-200 text-xs font-medium resize-none focus-visible:ring-purple-500"
                />
              </div>

              {/* Key Highlights Bullet Points */}
              <div className="space-y-2">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center justify-between">
                  <span>Product Highlights / Bullet Features</span>
                  <span className="text-[10px] text-slate-400 font-normal">Shown as checkmarks on product page</span>
                </Label>

                <div className="space-y-1.5">
                  {highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-xs text-slate-700 font-medium flex-1">{h}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveHighlight(i)}
                        className="p-1 text-slate-400 hover:text-rose-500 rounded"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <Input
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddHighlight();
                      }
                    }}
                    placeholder="e.g. Dishwasher safe, BPA-Free, 2-Year Warranty"
                    className="rounded-xl h-10 border-slate-200 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleAddHighlight}
                    className="px-3.5 h-10 rounded-xl bg-slate-800 text-white font-bold text-xs shrink-0 hover:bg-slate-900"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Personalization Options */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50/50 border border-purple-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span>Allow Customer Customization?</span>
                    </span>
                    <p className="text-[10px] text-purple-700 font-medium mt-0.5">
                      Enables the custom name input box on the product details page
                    </p>
                  </div>
                  <Switch
                    checked={isPersonalizable}
                    onCheckedChange={setIsPersonalizable}
                  />
                </div>

                {isPersonalizable && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-purple-200/60">
                    <div className="space-y-1">
                      <Label className="text-[10px] font-black uppercase tracking-wider text-purple-900">
                        Input Prompt Label
                      </Label>
                      <Input
                        value={personalizationPrompt}
                        onChange={(e) => setPersonalizationPrompt(e.target.value)}
                        placeholder="e.g. Enter Child's Name to Print"
                        className="rounded-xl h-9 border-purple-200 text-xs font-medium bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[10px] font-black uppercase tracking-wider text-purple-900">
                        Max Character Limit
                      </Label>
                      <Input
                        type="number"
                        value={personalizationMaxChars}
                        onChange={(e) => setPersonalizationMaxChars(e.target.value)}
                        placeholder="20"
                        className="rounded-xl h-9 border-purple-200 text-xs font-medium bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Publishing Status Toggle */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    {isPublished ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    <span>Website Publishing Visibility</span>
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isPublished
                      ? 'Published: Customers can see and buy this product on the storefront.'
                      : 'Draft: Hidden from storefront customers until you publish it.'}
                  </p>
                </div>
                <Switch
                  checked={isPublished}
                  onCheckedChange={setIsPublished}
                />
              </div>

              {/* Navigation */}
              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  onClick={() => setActiveTab('variants')}
                  className="px-3 py-1.5 text-xs text-slate-500 font-bold hover:bg-slate-100 rounded-xl"
                >
                  ← Back to Designs &amp; Variants
                </button>
              </div>
            </div>
          )}
    </>
  );

  const actionFooter = (
    <div className="p-4 md:px-6 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
      {mode === 'page' ? (
        <Link
          href={backHref}
          className="px-4 py-2 rounded-xl text-slate-600 font-bold text-xs hover:bg-slate-200/70 transition-colors inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Catalog</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="px-4 py-2 rounded-xl text-slate-600 font-bold text-xs hover:bg-slate-200/70 transition-colors"
        >
          Cancel
        </button>
      )}

      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={(e) => {
            setIsPublished(false);
            handleSubmit(e, false);
          }}
          className="px-4 h-11 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs"
        >
          Save as Draft
        </Button>
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={(e) => {
            setIsPublished(true);
            handleSubmit(e, true);
          }}
          className="px-6 h-11 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs shadow-md shadow-purple-500/20 active:scale-95 transition-all flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{productToEdit ? 'Save & Publish Changes' : 'Publish Product to Store'}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );

  if (mode === 'page') {
    const previewImg = imageUrls.map(u => u.trim()).find(Boolean) || DEFAULT_PLACEHOLDER_IMAGE;
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Top Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
              <Link href={backHref} className="hover:text-purple-600 inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Products
              </Link>
              <span>&gt;</span>
              <span className="text-purple-600">{productToEdit ? 'Edit Product' : 'Add New Product'}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {productToEdit ? `Edit: ${productToEdit.name || productToEdit.title || 'Product'}` : 'Create & Publish Product'}
            </h1>
            <p className="text-xs font-semibold text-slate-500">
              Dedicated product studio — configure full-width photos, designs, Colour &amp; Capacity / Size, pricing, and publish live.
            </p>
          </div>

          <div className={cn(
            "px-3.5 py-2 rounded-2xl text-xs font-black flex items-center gap-2 border self-start sm:self-center",
            isPublished
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-amber-50 border-amber-200 text-amber-700"
          )}>
            <span className={cn("w-2 h-2 rounded-full", isPublished ? "bg-emerald-500" : "bg-amber-500")} />
            <span>{isPublished ? 'Published (Public)' : 'Draft (Hidden)'}</span>
          </div>
        </div>

        {/* Dedicated 2-Column Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Workspace Card */}
          <div className="xl:col-span-8 bg-white rounded-[2rem] border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 pt-5 border-b border-slate-100 bg-slate-50/70">
              {tabNavButtons}
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formBodyContent}
            </form>
            {actionFooter}
          </div>

          {/* Right Live Storefront Card Preview */}
          <aside className="xl:col-span-4 space-y-4 sticky top-24">
            <div className="bg-white rounded-[2rem] border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-800">Live Full-Width Card Preview</span>
                <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">1:1 Square</span>
              </div>

              <div className="rounded-[1.6rem] overflow-hidden border border-slate-100 shadow-lg bg-white max-w-[280px] mx-auto">
                <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                  <img
                    src={previewImg}
                    alt={name || 'Product preview'}
                    style={getImageTransformStyle(imageTransforms[previewImg])}
                    className="w-full h-full object-cover"
                  />
                  {badge && badge !== 'None' && (
                    <span className="absolute top-3 left-3 bg-purple-600 text-white text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {badge}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="font-black text-sm text-slate-800 line-clamp-2">
                    {name.trim() || 'Your Product Title'}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-black text-slate-900">
                      ₹{Number(price || 0).toLocaleString()}
                    </span>
                    {Number(oldPrice) > Number(price || 0) && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{Number(oldPrice).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {enableDesignSelection && designs.length > 0 && (
                      <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                        {designs.length} Selectable Designs
                      </span>
                    )}
                    {capacities.length > 0 && (
                      <span className="text-[10px] font-bold bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md">
                        {capacities.length} Size / Capacity
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {cropModalElement}
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[2.2rem] p-0 overflow-hidden bg-white shadow-2xl border border-purple-100 max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white p-5 md:p-6 shrink-0 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Box className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <DialogTitle className="text-lg md:text-xl font-black tracking-tight text-white">
                {productToEdit ? 'Edit Product' : 'Add New Product'}
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-purple-200 mt-0.5">
                {productToEdit ? 'Update product details, pricing and photos.' : 'Fill in the fields to publish this product immediately to the store.'}
              </DialogDescription>
            </div>
          </div>
          <div className="mt-5 border-b border-white/10 pb-0">{tabNavButtons}</div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
          {formBodyContent}
        </form>

        {actionFooter}
      </DialogContent>
      {cropModalElement}
    </Dialog>
  );
}

export function ProductFormDialog({
  open,
  onOpenChange,
  productToEdit,
  defaultCategory,
  defaultSubcategory,
  onSuccess,
}: ProductFormDialogProps) {
  if (!open) return null;
  return (
    <ProductEditor
      mode="dialog"
      productToEdit={productToEdit}
      defaultCategory={defaultCategory}
      defaultSubcategory={defaultSubcategory}
      onSuccess={onSuccess}
      onCancel={() => onOpenChange(false)}
    />
  );
}
