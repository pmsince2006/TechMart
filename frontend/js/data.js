/**
 * TechMart Demonstration Catalog Data
 * Phase 1 Landing Page Data Model
 * 
 * Includes curated consumer electronics, lifestyle tech, and home essentials.
 * All prices in INR (₹). Sample data clearly marked for demonstration purposes.
 */

window.SAMPLE_CATEGORIES = [
  {
    id: "cat-electronics",
    name: "Electronics",
    subtitle: "Hi-Fi Audio, Displays & Gear",
    count: 42,
    image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80",
    filterKey: "Electronics"
  },
  {
    id: "cat-fashion",
    name: "Fashion",
    subtitle: "Minimalist Apparel & Tailoring",
    count: 36,
    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80",
    filterKey: "Fashion"
  },
  {
    id: "cat-home-kitchen",
    name: "Home & Kitchen",
    subtitle: "Architectural Lighting & Coffee",
    count: 28,
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
    filterKey: "Home & Kitchen"
  },
  {
    id: "cat-beauty",
    name: "Beauty & Personal Care",
    subtitle: "Precision Grooming & Wellness",
    count: 19,
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    filterKey: "Beauty & Personal Care"
  },
  {
    id: "cat-books",
    name: "Books",
    subtitle: "Monographs & Tech Essays",
    count: 15,
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80",
    filterKey: "Books"
  },
  {
    id: "cat-sports",
    name: "Sports & Outdoors",
    subtitle: "Fitness Trackers & Gear",
    count: 22,
    image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
    filterKey: "Sports & Outdoors"
  }
];

window.SAMPLE_PRODUCTS = [
  {
    id: "prod-1",
    name: "Acoustic Pro Wireless Headphones",
    category: "Electronics",
    subcategory: "Audio",
    price: 14999,
    originalPrice: 19999,
    discount: "25% OFF",
    rating: 4.9,
    reviewsCount: 248,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    description: "Engineered with active noise cancellation, custom 40mm beryllium drivers, and 38-hour battery longevity in matte obsidian."
  },
  {
    id: "prod-2",
    name: "Horizon Minimalist Smartwatch",
    category: "Electronics",
    subcategory: "Wearables",
    price: 8499,
    originalPrice: 11999,
    discount: "29% OFF",
    rating: 4.8,
    reviewsCount: 182,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    description: "Ultra-thin aerospace aluminum body with sapphire glass, all-day biometric health tracking, and 7-day battery life."
  },
  {
    id: "prod-3",
    name: "Tactile Mechanical Keyboard 75%",
    category: "Electronics",
    subcategory: "Computer Gear",
    price: 6299,
    originalPrice: 7999,
    discount: "21% OFF",
    rating: 4.7,
    reviewsCount: 94,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
    description: "Gasket-mounted hot-swappable mechanical keyboard featuring sound-dampening brass plate and PBT dye-sub keycaps."
  },
  {
    id: "prod-4",
    name: "Luminary Monolith Desk Lamp",
    category: "Home & Kitchen",
    subcategory: "Lighting",
    price: 3899,
    originalPrice: 4999,
    discount: "22% OFF",
    rating: 4.9,
    reviewsCount: 67,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    description: "Precision-machined architectural aluminum luminaire with step-less touch dimming and circadian color adjustment."
  },
  {
    id: "prod-5",
    "name": "Artisan Pour-Over Brewing Station",
    category: "Home & Kitchen",
    subcategory: "Kitchenware",
    price: 4299,
    originalPrice: 5499,
    discount: "22% OFF",
    rating: 4.6,
    reviewsCount: 115,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
    description: "Heat-resistant borosilicate glass carafe with walnut base and dual-mesh reusable laser-cut stainless steel filter."
  },
  {
    id: "prod-6",
    name: "Vanguard 35mm Rangefinder Camera",
    category: "Electronics",
    subcategory: "Photography",
    price: 48999,
    originalPrice: 54999,
    discount: "11% OFF",
    rating: 5.0,
    reviewsCount: 42,
    badge: "EXCLUSIVE",
    inStock: true,
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
    description: "Full-frame sensor housed in magnesium alloy body. Tactile aperture rings, leaf shutter, and coupled optical rangefinder."
  },
  {
    id: "prod-7",
    name: "Merino Wool Minimalist Overshirt",
    category: "Fashion",
    subcategory: "Apparel",
    price: 5499,
    originalPrice: 6999,
    discount: "21% OFF",
    rating: 4.8,
    reviewsCount: 89,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80",
    description: "Woven from 100% Australian extra-fine merino wool. Natural temperature regulation, horn buttons, and tailored silhouette."
  },
  {
    id: "prod-8",
    name: "Full-Grain Italian Leather Folio",
    category: "Accessories",
    subcategory: "Bags & Leather",
    price: 7999,
    originalPrice: 9999,
    discount: "20% OFF",
    rating: 4.9,
    reviewsCount: 134,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    description: "Vegetable-tanned full-grain leather sleeve tailored for 14-16 inch laptops with YKK Excella zippers and micro-suede lining."
  },
  {
    id: "prod-9",
    name: "Nordic Sound Resonance Speaker",
    category: "Electronics",
    subcategory: "Audio",
    price: 11499,
    originalPrice: 13999,
    discount: "18% OFF",
    rating: 4.7,
    reviewsCount: 156,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80",
    description: "360-degree spatial acoustic engineering wrapped in Kvadrat acoustic wool fabric with 24-hour battery playback."
  },
  {
    id: "prod-10",
    name: "Smart Sonic Cleanse & Shave System",
    category: "Beauty & Personal Care",
    subcategory: "Grooming",
    price: 3299,
    originalPrice: 4299,
    discount: "23% OFF",
    rating: 4.6,
    reviewsCount: 81,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    description: "Sonic micro-vibration system with medical-grade silicone brush head and precision titanium rotary foil blades."
  },
  {
    id: "prod-11",
    name: "Titanium Smart Ring Health Monitor",
    category: "Sports & Outdoors",
    subcategory: "Fitness Tech",
    price: 12999,
    originalPrice: 16999,
    discount: "24% OFF",
    rating: 4.8,
    reviewsCount: 63,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=800&q=80",
    description: "Featherweight Grade 5 titanium body measuring continuous sleep stages, HRV, body temperature, and daily recovery."
  },
  {
    id: "prod-12",
    name: "Monograph: The Architecture of Form",
    category: "Books",
    subcategory: "Design & Arts",
    price: 2499,
    originalPrice: 3200,
    discount: "22% OFF",
    rating: 4.9,
    reviewsCount: 51,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80",
    description: "Cloth-bound hardcover volume presenting 320 pages of modernist architecture, industrial design, and typography."
  }
];
