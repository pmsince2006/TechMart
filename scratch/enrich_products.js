const fs = require('fs');
const path = require('path');

const newProducts = [
  // --- Electronics additions ---
  {
    id: "prod-13",
    name: "Lumina Ultra-Thin 4K Studio Monitor 27\"",
    category: "Electronics",
    subcategory: "Displays",
    price: 34999,
    originalPrice: 42999,
    discount: "19% OFF",
    rating: 4.9,
    reviewsCount: 78,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
    description: "27-inch 4K UHD IPS panel with 99% DCI-P3 color fidelity, 90W USB-C power delivery, and ultra-slim aluminum bezel."
  },
  {
    id: "prod-14",
    name: "Apex Pro Minimalist 5G Smartphone",
    category: "Electronics",
    subcategory: "Smartphones",
    price: 59999,
    originalPrice: 69999,
    discount: "14% OFF",
    rating: 4.8,
    reviewsCount: 112,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    description: "Unibody aerospace titanium frame with OLED adaptive 120Hz display, custom silicon processor, and clean stock interface."
  },
  {
    id: "prod-15",
    name: "SonicPulse True Wireless ANC Earbuds",
    category: "Electronics",
    subcategory: "Audio",
    price: 6999,
    originalPrice: 9999,
    discount: "30% OFF",
    rating: 4.7,
    reviewsCount: 146,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
    description: "Adaptive hybrid active noise cancellation, custom graphene dynamic drivers, and 32-hour playback with wireless charging case."
  },
  {
    id: "prod-16",
    name: "Aerobook Ultralight M2 Laptop 14\"",
    category: "Electronics",
    subcategory: "Laptops & Computing",
    price: 84999,
    originalPrice: 94999,
    discount: "11% OFF",
    rating: 4.9,
    reviewsCount: 88,
    badge: "EXCLUSIVE",
    inStock: true,
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
    description: "Featherlight 1.1kg unibody magnesium chassis, anti-glare Liquid Retina display, 16GB unified memory, and 18-hour battery longevity."
  },
  {
    id: "prod-17",
    name: "MagCharge Duo Fast Wireless Pad",
    category: "Electronics",
    subcategory: "Accessories",
    price: 2999,
    originalPrice: 3999,
    discount: "25% OFF",
    rating: 4.6,
    reviewsCount: 94,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
    description: "Dual magnetic induction pad wrapped in weighted zinc alloy and textured matte silicone. Charges phone and earbuds concurrently at 15W."
  },

  // --- Home & Kitchen additions ---
  {
    id: "prod-18",
    name: "Enameled Cast Iron Dutch Oven 5.5L",
    category: "Home & Kitchen",
    subcategory: "Cookware",
    price: 5499,
    originalPrice: 7499,
    discount: "27% OFF",
    rating: 4.9,
    reviewsCount: 132,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=800&q=80",
    description: "Heavy-gauge enameled cast iron delivering superior heat retention and uniform distribution. Oven safe to 260°C."
  },
  {
    id: "prod-19",
    name: "Artisanal Ceramic Dinnerware Set 16-Piece",
    category: "Home & Kitchen",
    subcategory: "Tableware",
    price: 4299,
    originalPrice: 5999,
    discount: "28% OFF",
    rating: 4.8,
    reviewsCount: 95,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1615865417491-9941019fbc00?auto=format&fit=crop&w=800&q=80",
    description: "Hand-finished matte stoneware dinnerware set including dinner plates, salad plates, cereal bowls, and mugs in warm sand."
  },
  {
    id: "prod-20",
    name: "Solid Walnut Minimalist Floating Shelf",
    category: "Home & Kitchen",
    subcategory: "Home Decor",
    price: 2499,
    originalPrice: 3299,
    discount: "24% OFF",
    rating: 4.7,
    reviewsCount: 68,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1532323544230-7191fd51bc1b?auto=format&fit=crop&w=800&q=80",
    description: "Sustainably harvested American solid walnut shelf with concealed heavy-duty steel mounting hardware and satin beeswax finish."
  },
  {
    id: "prod-21",
    name: "Precision Gooseneck Pour-Over Kettle",
    category: "Home & Kitchen",
    subcategory: "Kitchenware",
    price: 3499,
    originalPrice: 4499,
    discount: "22% OFF",
    rating: 4.9,
    reviewsCount: 104,
    badge: "POPULAR",
    inStock: true,
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
    description: "Balanced ergonomic counterweight handle with precision-pour gooseneck spout and integrated bimetal brew thermometer."
  },
  {
    id: "prod-22",
    name: "Bauhaus Minimalist Steel Floor Lamp",
    category: "Home & Kitchen",
    subcategory: "Lighting",
    price: 7999,
    originalPrice: 9999,
    discount: "20% OFF",
    rating: 4.8,
    reviewsCount: 56,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    description: "Slender architectural floor lamp featuring a weighted circular cast base, 360-degree rotating dome shade, and warm 2700K LED array."
  },
  {
    id: "prod-23",
    name: "Powder-Coated Steel Wire Storage Baskets Duo",
    category: "Home & Kitchen",
    subcategory: "Storage & Organization",
    price: 1799,
    originalPrice: 2399,
    discount: "25% OFF",
    rating: 4.6,
    reviewsCount: 82,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=80",
    description: "Stackable steel wire baskets finished in matte carbon black with genuine birch wood carry handles for pantry and wardrobe organization."
  },
  {
    id: "prod-24",
    name: "Double-Walled Borosilicate Espresso Cups (Set of 4)",
    category: "Home & Kitchen",
    subcategory: "Tableware",
    price: 1299,
    originalPrice: 1799,
    discount: "28% OFF",
    rating: 4.8,
    reviewsCount: 114,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
    description: "Insulated hand-blown glass espresso tumblers keeping drinks hot without transferring heat to your fingers."
  },
  {
    id: "prod-25",
    name: "Damascus Steel 8-Inch Chef Knife",
    category: "Home & Kitchen",
    subcategory: "Cookware",
    price: 4999,
    originalPrice: 6499,
    discount: "23% OFF",
    rating: 5.0,
    reviewsCount: 47,
    badge: "EXCLUSIVE",
    inStock: true,
    image: "https://images.unsplash.com/photo-1593618998160-e34014e67546?auto=format&fit=crop&w=800&q=80",
    description: "Forged with 67 layers of high-carbon Damascus VG-10 steel with G10 ergonomic military-grade handle and razor 15-degree edge."
  },

  // --- Personal & Beauty Care additions ---
  {
    id: "prod-26",
    name: "Botanical Multi-Hyaluronic Hydrating Serum 50ml",
    category: "Beauty & Personal Care",
    subcategory: "Skincare",
    price: 1899,
    originalPrice: 2499,
    discount: "24% OFF",
    rating: 4.9,
    reviewsCount: 176,
    badge: "BESTSELLER",
    inStock: true,
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    description: "Multi-molecular weight hyaluronic acid infused with snow mushroom extract and niacinamide for deep cellular plumping and hydration."
  },
  {
    id: "prod-27",
    name: "Ionic High-Velocity Hair Dryer & Styler",
    category: "Beauty & Personal Care",
    subcategory: "Haircare",
    price: 4999,
    originalPrice: 6999,
    discount: "29% OFF",
    rating: 4.8,
    reviewsCount: 93,
    badge: "NEW",
    inStock: true,
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    description: "110,000 RPM brushless motor generating negative ions to seal hair cuticles, eliminate frizz, and dry hair in half the standard time."
  },
  {
    id: "prod-28",
    name: "Ceramide Barrier Restoration Night Cream 60ml",
    category: "Beauty & Personal Care",
    subcategory: "Skincare",
    price: 1499,
    originalPrice: 1999,
    discount: "25% OFF",
    rating: 4.7,
    reviewsCount: 124,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    description: "Formulated with 5 essential ceramides, squalane, and madecassoside to replenish lipid moisture barriers overnight."
  },
  {
    id: "prod-29",
    name: "Natural Wild Boar Bristle Beard & Hair Brush",
    category: "Beauty & Personal Care",
    subcategory: "Personal Grooming",
    price: 899,
    originalPrice: 1299,
    discount: "31% OFF",
    rating: 4.8,
    reviewsCount: 88,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
    description: "Curved solid pearwood handle mounted with stiff first-cut natural boar bristles to evenly distribute natural sebum and detangle without static."
  },
  {
    id: "prod-30",
    name: "Invisible Mineral Fluid Sunscreen SPF 50+ PA++++",
    category: "Beauty & Personal Care",
    subcategory: "Skincare",
    price: 1299,
    originalPrice: 1699,
    discount: "24% OFF",
    rating: 4.8,
    reviewsCount: 142,
    badge: "POPULAR",
    inStock: true,
    image: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80",
    description: "Non-nano zinc oxide physical broad-spectrum UV protection with weightless matte finish, zero white cast, and reef-safe formula."
  },
  {
    id: "prod-31",
    name: "Organic Rosemary & Peptide Scalp Treatment Oil",
    category: "Beauty & Personal Care",
    subcategory: "Haircare",
    price: 1699,
    originalPrice: 2199,
    discount: "23% OFF",
    rating: 4.9,
    reviewsCount: 110,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80",
    description: "Cold-pressed golden jojoba and rosemary essential oil complex fortified with copper tripeptides to promote microcirculation and follicle density."
  },
  {
    id: "prod-32",
    name: "Hand-Carved Brazilian Rose Quartz Gua Sha",
    category: "Beauty & Personal Care",
    subcategory: "Beauty Accessories",
    price: 999,
    originalPrice: 1499,
    discount: "33% OFF",
    rating: 4.7,
    reviewsCount: 65,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=800&q=80",
    description: "100% natural Grade-A rose quartz facial sculpting tool engineered with ergonomic curves for lymphatic drainage and facial muscle relaxation."
  },
  {
    id: "prod-33",
    name: "Ultrasonic Cordless Water Dental Flosser",
    category: "Beauty & Personal Care",
    subcategory: "Personal Care Appliances",
    price: 2799,
    originalPrice: 3799,
    discount: "26% OFF",
    rating: 4.6,
    reviewsCount: 79,
    badge: null,
    inStock: true,
    image: "https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&w=800&q=80",
    description: "High-frequency water pulse technology delivering 1400 pulses/min with 4 pressure modes, 300ml detachable reservoir, and IPX7 waterproofing."
  }
];

const productsJsonPath = path.join(__dirname, '../frontend/data/products.json');
const rawProducts = JSON.parse(fs.readFileSync(productsJsonPath, 'utf8'));

// Filter out any duplicates if script re-run
const existingIds = new Set(rawProducts.map(p => p.id));
const toAdd = newProducts.filter(p => !existingIds.has(p.id));

const updatedProducts = [...rawProducts, ...toAdd];
fs.writeFileSync(productsJsonPath, JSON.stringify(updatedProducts, null, 2), 'utf8');
console.log(`Updated products.json: Total ${updatedProducts.length} products (added ${toAdd.length}).`);

// Now update frontend/js/data.js window.SAMPLE_PRODUCTS
const dataJsPath = path.join(__dirname, '../frontend/js/data.js');
let dataJsContent = fs.readFileSync(dataJsPath, 'utf8');

// Replace window.SAMPLE_PRODUCTS with the full updated array
const sampleCategoriesRegex = /(window\.SAMPLE_CATEGORIES\s*=\s*\[[\s\S]*?\];)/;
const match = dataJsContent.match(sampleCategoriesRegex);
if (match) {
  const headerPart = `/**\n * TechMart Demonstration Catalog Data\n * Phase 1 & Dedicated Category Catalogues Data Model\n * \n * Curated consumer electronics, lifestyle tech, home essentials, and personal care.\n * All prices in INR (₹).\n */\n\n` + match[1] + `\n\nwindow.SAMPLE_PRODUCTS = ` + JSON.stringify(updatedProducts, null, 2) + `;\n`;
  fs.writeFileSync(dataJsPath, headerPart, 'utf8');
  console.log(`Updated data.js: window.SAMPLE_PRODUCTS now has ${updatedProducts.length} items.`);
}
