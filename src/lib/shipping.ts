import { addDoc, collection, Firestore, serverTimestamp } from 'firebase/firestore';

export const SHIPPING_STATUSES = [
  'Assigned',
  'Ready for Dispatch',
  'Picked Up',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Delivery Attempt Failed',
  'Returned to Sender',
  'Cancelled',
] as const;

export type ShippingStatus = (typeof SHIPPING_STATUSES)[number];

const NON_TERMINAL_TARGETS: ShippingStatus[] = [
  'Assigned',
  'Ready for Dispatch',
  'Picked Up',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Delivery Attempt Failed',
  'Returned to Sender',
  'Cancelled',
];

export const ALLOWED_SHIPPING_TRANSITIONS: Record<ShippingStatus, ShippingStatus[]> = {
  Assigned: NON_TERMINAL_TARGETS,
  'Ready for Dispatch': NON_TERMINAL_TARGETS,
  'Picked Up': NON_TERMINAL_TARGETS,
  'In Transit': NON_TERMINAL_TARGETS,
  'Out for Delivery': NON_TERMINAL_TARGETS,
  'Delivery Attempt Failed': NON_TERMINAL_TARGETS,
  Delivered: ['Delivered'],
  'Returned to Sender': ['Returned to Sender'],
  Cancelled: ['Cancelled'],
};

export const SHIPPING_TERMS_VERSION = '1.0';

export const SHIPPING_TERMS_ITEMS: string[] = [
  'Shipping staff are authorized to access only orders assigned to their account.',
  'Customer information must be used only for delivery-related activities.',
  'Customer information must not be shared with unauthorized individuals.',
  'Staff must not download, copy, photograph, or distribute customer information for personal use.',
  'Staff must not modify order prices, products, quantities, or payment information.',
  'Staff must provide accurate delivery updates.',
  'False delivery confirmations are strictly prohibited.',
  'Staff must not change tracking details without a legitimate reason.',
  'Staff must not share their login credentials.',
  'Staff must immediately report suspicious activities or security incidents.',
  'All activities are monitored and recorded by GiftArtStudio.',
  'Unauthorized access or misuse may result in immediate account suspension and further action under applicable policies and law.',
  "Staff must follow the company's shipping and customer communication procedures.",
];

export interface ShippingStaffProfile {
  id: string;
  staffId: string;
  authUid: string;
  name: string;
  email: string;
  phone: string;
  role: 'shipping_staff';
  accountStatus: 'active' | 'inactive' | 'disabled';
  mustChangePassword: boolean;
  termsAccepted: boolean;
  termsVersion: string;
  termsAcceptedAt?: any;
  createdAt?: any;
  createdBy?: string;
  lastLoginAt?: any;
  updatedAt?: any;
}

export function generateShippingStaffId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `GAS-SHP-${num}${suffix}`;
}

export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let body = '';
  for (let i = 0; i < 8; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `Ship@${body}`;
}

export function isValidTrackingUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /^https?:\/\/.+/i.test(trimmed) && trimmed.length <= 500;
}

export function getAllowedNextStatuses(current?: string): ShippingStatus[] {
  const normalized = (current || 'Assigned') as ShippingStatus;
  if (normalized in ALLOWED_SHIPPING_TRANSITIONS) {
    return ALLOWED_SHIPPING_TRANSITIONS[normalized];
  }
  return ALLOWED_SHIPPING_TRANSITIONS.Assigned;
}

export function mapShippingStatusToOrderUpdates(nextStatus: ShippingStatus): {
  trackingStatus: string;
  status?: 'Shipped' | 'Delivered' | 'Cancelled';
} {
  switch (nextStatus) {
    case 'Assigned':
      return { trackingStatus: 'Assigned' };
    case 'Ready for Dispatch':
      return { trackingStatus: 'Packed' };
    case 'Picked Up':
      return { trackingStatus: 'Dispatched', status: 'Shipped' };
    case 'In Transit':
      return { trackingStatus: 'In Transit', status: 'Shipped' };
    case 'Out for Delivery':
      return { trackingStatus: 'Out for Delivery', status: 'Shipped' };
    case 'Delivered':
      return { trackingStatus: 'Delivered', status: 'Delivered' };
    case 'Delivery Attempt Failed':
      return { trackingStatus: 'Delivery Attempt Failed' };
    case 'Returned to Sender':
      return { trackingStatus: 'Returned to Sender' };
    case 'Cancelled':
      return { trackingStatus: 'Cancelled', status: 'Cancelled' };
  }
}

export async function logShippingActivity(
  db: Firestore | null,
  entry: {
    staffId: string;
    staffName: string;
    staffUid?: string;
    action: string;
    orderId?: string;
    previousValue?: string;
    newValue?: string;
    notes?: string;
    result: 'Success' | 'Failed';
    metadata?: Record<string, any>;
  }
) {
  if (!db) return;
  try {
    const device =
      typeof navigator !== 'undefined'
        ? `${navigator.platform || 'Web'} • ${navigator.userAgent.slice(0, 80)}`
        : 'Server';
    await addDoc(collection(db, 'shippingLogs'), {
      staffId: entry.staffId || 'UNKNOWN',
      staffName: entry.staffName || 'Unknown Staff',
      ...(entry.staffUid ? { staffUid: entry.staffUid } : {}),
      action: entry.action,
      orderId: entry.orderId || '',
      previousValue: (entry.previousValue || '').slice(0, 300),
      newValue: (entry.newValue || '').slice(0, 300),
      notes: (entry.notes || '').slice(0, 500),
      timestamp: serverTimestamp(),
      result: entry.result,
      metadata: {
        device,
        ...(entry.metadata || {}),
      },
    });
  } catch (err) {
    console.warn('Shipping audit log write failed:', err);
  }
}
