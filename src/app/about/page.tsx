'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Gift,
  Pencil,
  ShieldCheck,
  Calendar,
  Lightbulb,
  PenTool,
  Package,
  Truck,
  ArrowRight,
  UserRound,
  Heart,
} from 'lucide-react';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

const SPECIAL_PILLARS = [
  {
    icon: Gift,
    title: 'Thoughtfully Selected Products',
    desc: 'Products carefully selected to make everyday gifting more meaningful.',
  },
  {
    icon: Pencil,
    title: 'Creative Personalisation',
    desc: 'Names, favourite characters and unique designs that make every gift feel special.',
  },
  {
    icon: ShieldCheck,
    title: 'Quality You Can Trust',
    desc: 'A focus on bringing together products that deliver a delightful gifting experience.',
  },
  {
    icon: Calendar,
    title: 'Gifts for Every Occasion',
    desc: 'Thoughtful gifting ideas for birthdays, celebrations, special moments and everyday surprises.',
  },
];

const BTS_STEPS = [
  {
    icon: Lightbulb,
    label: 'Idea &\nDesign',
    circleClass: 'bg-[#fef9c3] border-[#fde047] text-[#b45309]',
  },
  {
    icon: PenTool,
    label: 'Personalise\n& Create',
    circleClass: 'bg-[#f3e8ff] border-[#d8b4fe] text-[#6d28d9]',
  },
  {
    icon: Package,
    label: 'Prepare\n& Pack',
    circleClass: 'bg-[#ffedd5] border-[#fdba74] text-[#c2410c]',
  },
  {
    icon: Truck,
    label: 'Deliver\nHappiness',
    circleClass: 'bg-[#ccfbf1] border-[#5eead4] text-[#0f766e]',
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#fdfbfe] text-slate-800 relative overflow-x-hidden">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="relative pt-[88px] md:pt-[116px] overflow-hidden bg-gradient-to-b from-[#fbf7ff] via-[#fdfaff] to-white">
        {/* Desktop Full-Bleed Right Gift Visual */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/about/hero-gifts.webp"
            alt="Luxury purple and pink personalised gift boxes with gold ribbon"
            loading="eager"
            decoding="sync"
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#fcf9ff] via-[#fcf9ff]/90 via-42% to-transparent" />
          {/* Crisp Hang Tag Brand Accent on Front Gift Box */}
          <div className="hidden xl:flex absolute right-[13%] top-[53%] rotate-[-9deg] bg-[#fdf6ec] border border-amber-200/90 shadow-lg rounded-md px-3.5 py-2 flex-col items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600/80 mb-0.5" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/giftartstudio-wordmark.png"
              alt="GiftArtStudio Make It Personal"
              className="h-7 w-auto object-contain"
            />
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 max-w-6xl relative z-10 py-6 sm:py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-3 sm:space-y-4 text-center lg:text-left"
            >
              <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.22em] text-[#6d28d9]">
                About Us
              </p>
              <h1 className="font-headline font-black text-[34px] sm:text-5xl lg:text-[54px] text-[#3b0764] leading-[1.06] tracking-tight">
                Every Gift
                <span className="block">Has a Story.</span>
                <span className="block italic text-[#6d28d9] mt-1 font-extrabold text-[27px] sm:text-4xl lg:text-[42px]">
                  Make Yours Personal.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-md mx-auto lg:mx-0">
                At <strong className="text-[#4c1d95]">Gift Art Studio</strong>, we believe a gift is more than just a
                product. It&apos;s a thought, a feeling and a little piece of someone&apos;s heart.
              </p>
            </motion.div>

            {/* Mobile / Tablet Dedicated Clean Hero Image Card (No Overlap) */}
            <div className="lg:hidden relative rounded-3xl overflow-hidden shadow-md border border-purple-100 bg-white">
              <div className="relative aspect-[16/9] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/hero-gifts.webp"
                  alt="Luxury purple and pink personalised gift boxes with gold ribbon"
                  loading="eager"
                  decoding="sync"
                  className="w-full h-full object-cover object-[72%_center]"
                />
                <div className="absolute left-3.5 bottom-3.5 sm:left-5 sm:bottom-5 bg-[#fdf6ec]/95 backdrop-blur-xs border border-amber-200/90 shadow-md rounded-xl px-3 py-1.5 rotate-[-4deg]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/giftartstudio-wordmark.png"
                    alt="GiftArtStudio"
                    className="h-6 sm:h-7 w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Soft Organic Curve Into Founders Section */}
        <div className="relative h-6 sm:h-10 w-full overflow-hidden -mt-2">
          <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="w-full h-full block">
            <path
              d="M0,25 C360,65 1080,-5 1440,35 L1440,60 L0,60 Z"
              fill="#ffffff"
            />
          </svg>
        </div>
      </section>

      {/* 2. THE FOUNDERS BEHIND GIFT ART STUDIO */}
      <section className="bg-white py-8 sm:py-12">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl space-y-6 sm:space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
            {/* Left Heading + Yellow Vision Pill + Intro */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-3.5 text-center lg:text-left"
            >
              <h2 className="font-headline font-black text-2xl sm:text-3xl lg:text-[34px] text-[#4c1d95] leading-[1.12] tracking-tight">
                The Founders Behind <span className="block sm:inline">Gift Art Studio</span>
              </h2>
              <div className="inline-block bg-[#fef08a] text-[#3b0764] text-[11px] sm:text-[13px] font-black px-3.5 sm:px-4 py-1.5 rounded-full shadow-xs border border-amber-200/80 max-w-full">
                A Creative Mind. A Business Mind. One Shared Vision.
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed max-w-md mx-auto lg:mx-0">
                Gift Art Studio was founded by <strong className="text-slate-900">Rohan Wakkar</strong> and{' '}
                <strong className="text-slate-900">Shraddha Wakkar</strong>, a husband-and-wife team who brought
                together creativity, business insight and a shared passion for meaningful gifting.
                <Heart className="inline-block w-3.5 h-3.5 text-pink-500 fill-pink-400 ml-1 -mt-0.5" />
              </p>
            </motion.div>

            {/* Right Founders Couple Real Photograph — Crisp Lossless Aspect Ratio Preserved */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 relative"
            >
              <div className="relative mx-auto max-w-2xl">
                {/* Soft Studio Card Base Behind Lower Portion So Rohan's Head Rises Cleanly Above */}
                <div className="hidden sm:block absolute inset-x-0 bottom-0 top-[23%] rounded-2xl bg-gradient-to-br from-purple-50 to-amber-50/40 shadow-[0_14px_34px_rgba(76,29,149,0.08)] border border-purple-100/80 pointer-events-none" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/founders-couple.webp"
                  alt="Founders Shraddha Wakkar and Rohan Wakkar at Gift Art Studio"
                  width={1182}
                  height={534}
                  loading="eager"
                  decoding="sync"
                  className="relative z-10 w-full h-auto rounded-2xl object-contain block"
                />
              </div>
            </motion.div>
          </div>

          {/* Founders Individual Bio Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="rounded-2xl bg-[#fbf9fe] border border-purple-100 p-5 sm:p-6 shadow-xs space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 text-[#6d28d9] flex items-center justify-center shrink-0">
                  <UserRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-black text-base sm:text-lg text-[#3b0764] leading-tight">
                    Shraddha Wakkar
                  </h3>
                  <p className="text-[11px] font-bold text-[#6d28d9] uppercase tracking-wider">
                    Co-founder | Business &amp; Operations
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-[13.5px] text-slate-600 leading-relaxed font-medium">
                With a background in logistics and accounts, Shraddha brings business understanding, practical thinking
                and an entrepreneurial mindset to the brand. Her focus on business opportunities and customer needs
                helps build a thoughtful gifting experience.
              </p>
            </div>

            <div className="rounded-2xl bg-[#fbf9fe] border border-purple-100 p-5 sm:p-6 shadow-xs space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 text-[#6d28d9] flex items-center justify-center shrink-0">
                  <UserRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-black text-base sm:text-lg text-[#3b0764] leading-tight">
                    Rohan Wakkar
                  </h3>
                  <p className="text-[11px] font-bold text-[#6d28d9] uppercase tracking-wider">
                    Founder | Creative &amp; Design
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-[13.5px] text-slate-600 leading-relaxed font-medium">
                A commercial artist with an advertising and design background, Rohan studied at L. S. Raheja School of
                Art. His creative perspective and understanding of visual storytelling shape the designs, themes and
                personalisation behind Gift Art Studio.
              </p>
            </div>
          </div>

          <p className="text-center text-xs sm:text-sm font-bold text-slate-700 pt-1 max-w-2xl mx-auto">
            Together, their complementary strengths inspired a simple idea: making gifting more personal, thoughtful and
            memorable.
          </p>
        </div>
      </section>

      {/* 3. DUAL EDITORIAL STORY CARDS (AANYA MUG + VIHAAN BOTTLE) */}
      <section className="py-6 sm:py-10 bg-white">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Why We Started Gift Art Studio */}
            <div className="rounded-[1.75rem] bg-[#fdf8f2] border border-[#f2e6d8] shadow-sm overflow-hidden flex flex-col sm:flex-row items-stretch">
              <div className="sm:w-[45%] shrink-0 bg-[#f6ece0] p-3 sm:p-0 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/aanya-unicorn-mug.webp"
                  alt="Personalised pink mug reading Aanya with unicorn artwork"
                  className="w-full h-56 sm:h-full object-cover rounded-2xl sm:rounded-none"
                />
              </div>
              <div className="p-5 sm:p-6 flex flex-col justify-center space-y-2.5">
                <h2 className="font-headline font-black text-xl sm:text-2xl text-[#4c1d95] leading-snug">
                  Why We Started Gift Art Studio
                </h2>
                <div className="space-y-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed font-medium">
                  <p>
                    We noticed that choosing a gift often ends with picking something convenient — a gadget or a popular
                    product from an e-commerce website.
                  </p>
                  <p>
                    But the most meaningful part of gifting can sometimes get lost: the thought behind it.
                  </p>
                  <p>
                    We created Gift Art Studio to bring that thought back. A place where you can personalise a gift
                    with someone&apos;s name, a favourite character or a design chosen especially for them.
                  </p>
                  <p className="font-bold text-slate-800">
                    Because the best gifts aren&apos;t just bought. They&apos;re thoughtfully chosen.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: It's Not Just a Gift. It's Personal. */}
            <div className="rounded-[1.75rem] bg-[#fdf8f2] border border-[#f2e6d8] shadow-sm overflow-hidden flex flex-col sm:flex-row items-stretch">
              <div className="sm:w-[45%] shrink-0 bg-[#f6ece0] p-3 sm:p-0 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/vihaan-space-bottle.webp"
                  alt="Personalised navy water bottle reading Vihaan with astronaut artwork"
                  className="w-full h-56 sm:h-full object-cover rounded-2xl sm:rounded-none"
                />
              </div>
              <div className="p-5 sm:p-6 flex flex-col justify-center space-y-2.5">
                <h2 className="font-headline font-black text-xl sm:text-2xl text-[#4c1d95] leading-snug">
                  It&apos;s Not Just a Gift. It&apos;s Personal.
                </h2>
                <div className="space-y-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed font-medium">
                  <p>
                    Imagine a child receiving a bag or bottle with their favourite cartoon character and their own name
                    on it.
                  </p>
                  <p>
                    That little moment of surprise and happiness is what makes personalised gifting special.
                  </p>
                  <p>
                    A name, a design or a thoughtful detail creates a sense of belonging. It shows someone that you took
                    the time to think about them — and turns an everyday product into a cherished keepsake.
                  </p>
                  <p className="font-bold text-slate-800">
                    That&apos;s the difference between simply giving a product and giving something personal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHAT MAKES US SPECIAL (WAVY ROYAL PURPLE BAND) */}
      <section className="relative bg-gradient-to-br from-[#581c87] via-[#7e22ce] to-[#9333ea] text-white my-4">
        {/* Top White-to-Purple Curved Wave with Subtle Gold Trim */}
        <div className="w-full overflow-hidden -mt-px">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="w-full h-7 sm:h-11 block">
            <path
              d="M0,0 L1440,0 L1440,22 C1080,52 360,-4 0,28 Z"
              fill="#ffffff"
            />
            <path
              d="M0,28 C360,-4 1080,52 1440,22"
              fill="none"
              stroke="#fcd34d"
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
          </svg>
        </div>

        <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-8 sm:py-12">
          <div className="flex items-center justify-center gap-4 mb-8 sm:mb-10">
            <div className="hidden sm:block h-px w-24 md:w-44 bg-gradient-to-r from-transparent to-amber-300/70" />
            <h2 className="font-headline font-black text-2xl sm:text-3xl md:text-4xl text-center tracking-tight">
              What Makes Us Special
            </h2>
            <div className="hidden sm:block h-px w-24 md:w-44 bg-gradient-to-l from-transparent to-amber-300/70" />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-purple-300/25">
            {SPECIAL_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="text-center px-2 sm:px-5 flex flex-col items-center space-y-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 border border-amber-300/35 flex items-center justify-center text-amber-300 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-headline font-extrabold text-sm sm:text-base leading-snug text-white">
                    {item.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-purple-100/90 leading-relaxed max-w-[230px]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Purple-to-White Curved Wave with Gold Trim */}
        <div className="w-full overflow-hidden -mb-px">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="w-full h-7 sm:h-11 block">
            <path
              d="M0,22 C360,52 1080,-4 1440,28 L1440,48 L0,48 Z"
              fill="#ffffff"
            />
            <path
              d="M0,22 C360,52 1080,-4 1440,28"
              fill="none"
              stroke="#fcd34d"
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
          </svg>
        </div>
      </section>

      {/* 5. BEHIND THE SCENES — FROM DESIGN TO DELIVERY */}
      <section className="py-10 sm:py-14 bg-white">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
            {/* Left Desk Image */}
            <div className="lg:col-span-4">
              <div className="rounded-3xl overflow-hidden shadow-md border border-purple-100/90 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/studio-desk-bts.webp"
                  alt="Gift Art Studio design desk with illustration monitor and colour swatches"
                  className="w-full aspect-[4/3] object-cover block"
                />
              </div>
            </div>

            {/* Center Narrative */}
            <div className="lg:col-span-4 space-y-3 text-center lg:text-left">
              <h2 className="font-headline font-black text-2xl sm:text-3xl text-[#4c1d95] leading-tight">
                Behind the Scenes
                <span className="block text-xl sm:text-2xl text-[#6d28d9] mt-0.5">From Design to Delivery</span>
              </h2>
              <p className="text-xs sm:text-[13.5px] text-slate-600 leading-relaxed font-medium">
                Every thoughtful gift begins with an idea. From exploring creative designs and personalisation
                possibilities to preparing products and packaging every order, we put care into bringing your gifting
                ideas to life.
              </p>
              <p className="text-xs sm:text-[13.5px] text-slate-700 leading-relaxed font-semibold">
                Here&apos;s a little glimpse of the people, creativity and processes behind Gift Art Studio.
              </p>
            </div>

            {/* Right 4-Step Pastel Flow Circles */}
            <div className="lg:col-span-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-2">
                {BTS_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.label} className="relative flex flex-col items-center text-center gap-2">
                      <div
                        className={`w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full border-2 flex flex-col items-center justify-center shadow-xs ${step.circleClass}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-700 whitespace-pre-line leading-tight">
                        {step.label}
                      </span>
                      {idx < BTS_STEPS.length - 1 && (
                        <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-purple-400 absolute -right-2.5 top-7" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BOTTOM CTA BANNER ("A Little Personalisation. A Lot of Happiness.") */}
      <section className="relative bg-gradient-to-r from-[#4c1d95] via-[#6d28d9] to-[#86198f] text-white overflow-hidden">
        {/* Top White Wave into Purple with Gold Rim */}
        <div className="w-full overflow-hidden -mt-px">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="w-full h-7 sm:h-11 block">
            <path d="M0,0 L1440,0 L1440,30 C1020,0 420,44 0,14 Z" fill="#ffffff" />
            <path
              d="M0,14 C420,44 1020,0 1440,30"
              fill="none"
              stroke="#fde047"
              strokeWidth="2.5"
              strokeOpacity="0.7"
            />
          </svg>
        </div>

        <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-8 sm:py-12 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Gift Boxes Trio Visual — Smoothly Blended Into Deep Purple Banner */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md [mask-image:radial-gradient(ellipse_at_center,black_62%,transparent_100%)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/about/footer-gifts.webp"
                  alt="Trio of luxury purple, pink polka-dot and cream gold-ribbon gift boxes"
                  className="w-full aspect-[16/10] object-cover block"
                />
              </div>
            </div>

            {/* Subtle Vertical Gold Divider on Desktop */}
            <div className="hidden lg:flex lg:col-span-1 justify-center">
              <div className="w-px h-44 bg-gradient-to-b from-transparent via-amber-300/60 to-transparent" />
            </div>

            {/* Right Story Closing + Pill + CTA */}
            <div className="lg:col-span-6 space-y-4 text-center lg:text-left">
              <h2 className="font-headline font-black text-3xl sm:text-4xl leading-[1.1] tracking-tight">
                A Little Personalisation.
                <span className="block text-pink-200 mt-0.5">A Lot of Happiness.</span>
              </h2>
              <p className="text-xs sm:text-sm text-purple-100 leading-relaxed max-w-xl mx-auto lg:mx-0">
                We&apos;re constantly exploring new products, creative themes and ways to make everyday gifting special.
                Because we believe the most memorable gifts aren&apos;t always the biggest or most expensive.
                They&apos;re the ones that show how much you care.
              </p>

              <div className="pt-1">
                <span className="inline-block bg-[#facc15] text-[#3b0764] font-black text-xs sm:text-sm px-5 py-2 rounded-full shadow-md">
                  Gift Thoughtfully. Gift Personally. Gift Art Studio.
                </span>
              </div>

              <div className="pt-2">
                <Link
                  href="/collections"
                  className="inline-flex items-center gap-2.5 bg-white hover:bg-purple-50 text-[#4c1d95] font-black text-xs sm:text-sm uppercase tracking-wider px-7 py-3.5 rounded-full shadow-xl transition-transform active:scale-95"
                >
                  <span>Explore Our Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="pb-20 lg:pb-0">
        <Footer />
      </div>
    </main>
  );
}
