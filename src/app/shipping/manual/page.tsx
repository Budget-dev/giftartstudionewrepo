'use client';

import Link from 'next/link';
import { ArrowLeft, BookOpen, ShieldAlert, Truck, CheckCircle2, HelpCircle, Lock, Package } from 'lucide-react';

const MANUAL_SECTIONS = [
  {
    title: 'Section 1 – Getting Started',
    icon: Lock,
    items: [
      'How to log in: Open /shipping/login and enter the official shipping email address and temporary password shared by the GiftArtStudio Admin.',
      'How to change the temporary password: On your first sign-in, you will be prompted to set a private password (at least 8 characters) before viewing orders.',
      'How to access the dashboard: After updating your password and accepting the Terms & Conditions, you will be redirected automatically to /shipping/dashboard.',
      'How to log out securely: Always click Sign Out in the top-right header when finishing a shift or stepping away from your device. Inactive sessions also auto-logout after 30 minutes.',
    ],
  },
  {
    title: 'Section 2 – Managing Assigned Orders',
    icon: Package,
    items: [
      'View assigned orders: Your dashboard displays only orders explicitly assigned to your Staff ID by the Main Admin.',
      'Search for an order: Use the search bar to filter by Order ID, customer name, delivery city, or AWB tracking number.',
      'View delivery information: Check the customer recipient name, delivery phone number, full shipping address, and expected delivery date directly on each order card.',
      'Identify pending shipments: Use the "Pending Shipment" and "Ready for Dispatch" counters or the status dropdown filter to prioritize dispatches.',
    ],
  },
  {
    title: 'Section 3 – Updating Shipping Status',
    icon: Truck,
    items: [
      'Ready for Dispatch: Select once the personalized gift is packed, inspected, and labelled at the studio.',
      'Picked Up: Select when the courier partner physically collects the parcel.',
      'In Transit: Select while the shipment is moving between courier hubs.',
      'Out for Delivery: Select when the courier rider is out delivering to the customer.',
      'Delivered: Select ONLY after verified handover to the customer and record the recipient/OTP confirmation note.',
      'Delivery Attempt Failed / Returned to Sender: Report immediately with a clear note if the customer was unreachable or the parcel is returning.',
    ],
  },
  {
    title: 'Section 4 – Tracking Management',
    icon: CheckCircle2,
    items: [
      'Courier Partner: Enter the exact carrier name (e.g., Delhivery, BlueDart, DTDC).',
      'AWB / Tracking Number: Double-check every digit of the airway bill number before saving.',
      'Tracking URL: Paste a valid https:// courier tracking link so customers can follow live transit.',
      'Customer Sync: Valid status and tracking updates immediately appear on the customer Track Order page without erasing previous events.',
    ],
  },
  {
    title: 'Section 5 – Customer Privacy',
    icon: ShieldAlert,
    items: [
      'Use customer phone numbers and addresses strictly for delivery coordination.',
      'Never screenshot, download, copy, or share customer phone numbers, addresses, or order details with external parties.',
      'Protect your login credentials; never share your password or leave your shipping portal logged in unattended.',
    ],
  },
  {
    title: 'Section 6 – Rules & Prohibited Activities',
    icon: ShieldAlert,
    items: [
      'Allowed: Viewing your assigned orders, updating permitted shipping statuses in valid sequence, entering courier/AWB tracking details, and adding delivery notes.',
      'Prohibited: Cancelling or deleting orders, modifying prices/discounts/quantities, marking unpaid orders as paid, issuing refunds, reassigning orders, or accessing admin/other staff records.',
      'Consequences: Every action and rejected attempt is permanently logged. Unauthorized activity leads to immediate account suspension and policy action.',
      'Reporting: Report any accidental mistake or suspicious request immediately to the Main Administrator.',
    ],
  },
  {
    title: 'Section 7 – Support',
    icon: HelpCircle,
    items: [
      'Contact Main Administrator: Reach out directly to the GiftArtStudio Admin Desk via your official team channel or care@giftartstudio.com.',
      'Technical Issues: If a page fails to load or password reset is needed, notify Admin with your Staff ID.',
      'Incorrect Order Info: If an address or phone number appears incomplete, do not alter it yourself—notify Admin to verify with the customer.',
    ],
  },
];

export default function ShippingManualPage() {
  return (
    <div className="min-h-screen bg-[#f8f9fe] pb-16">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/giftartstudio-wordmark.png" alt="GiftArtStudio" className="h-7 sm:h-8 w-auto object-contain" />
          <span className="text-xs font-black text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
            Shipping Manual
          </span>
        </div>

        <Link
          href="/shipping/dashboard"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 shadow-sm space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-[11px] font-black uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" /> Official Operations Guide
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            GiftArtStudio Shipping Staff Manual
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Step-by-step instructions for dispatch, tracking updates, customer privacy, and security compliance.
          </p>
        </div>

        <div className="space-y-4">
          {MANUAL_SECTIONS.map((sec) => (
            <section key={sec.title} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <sec.icon className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">{sec.title}</h2>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed list-disc list-inside">
                {sec.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
