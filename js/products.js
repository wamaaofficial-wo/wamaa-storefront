/* EDIT THIS FILE to manage the eight handbags.
 * Keep id unique and stable (saved carts use it). Order in this array = homepage order.
 * price = regular price, offer = final unit price in BDT (set equal to price for no discount).
 * colors = selectable options; [] means no choice. available = false marks sold out.
 * displayScale = homepage-only proportional image scale; 1 is normal.
 * image paths are relative to index.html. All views share the same photograph.
 */
let products = [
  {
    id: "croc-classic",
    name: "Croc Classic Tote",
    image: "assets/display/bag-1.webp",
    price: 1050,
    offer: 750,
    colors: ["Black", "Brown", "Cream"],
    description: "A structured croc-texture tote with a timeless, polished finish.",
    features: ["Croc-embossed finish", "Spacious inner pocket", "Sturdy top handles", "3 colours available"],
    available: true,
    displayScale: 1
  },
  {
    id: "signature",
    name: "Signature Shoulder Bag",
    image: "assets/display/bag-2.webp",
    price: 950,
    offer: 700,
    description: "Everyday elegance with a soft shape and comfortable strap.",
    features: ["Soft vegan leather", "Zip closure", "Adjustable strap"],
    colors: [],
    available: true,
    displayScale: 1
  },
  {
    id: "mini-1",
    name: "Mini Muse",
    image: "assets/display/bag-3.webp",
    price: 650,
    offer: 500,
    description: "Small, chic and perfect for evenings out.",
    features: ["Compact size", "Chain strap", "Magnetic closure"],
    colors: [],
    available: true,
    displayScale: 1
  },
  {
    id: "mini-2",
    name: "Petite Charm",
    image: "assets/display/bag-4.webp",
    price: 650,
    offer: 500,
    description: "A sweet little bag that carries your essentials in style.",
    features: ["Compact size", "Detachable strap", "Inner card slot"],
    colors: [],
    available: true,
    displayScale: 1.12
  },
  {
    id: "mini-3",
    name: "City Pouch",
    image: "assets/display/bag-5.webp",
    price: 650,
    offer: 500,
    description: "Light and easy for your daily errands.",
    features: ["Lightweight", "Zip closure", "Crossbody strap"],
    colors: [],
    available: true,
    displayScale: 1
  },
  {
    id: "tassel",
    name: "Floral Tassel Bag",
    image: "assets/display/bag-6.webp",
    price: 390,
    offer: 290,
    description: "Glossy cream bag with playful floral tassels.",
    features: ["Glossy finish", "Floral tassels", "Top handle"],
    colors: [],
    available: true,
    displayScale: 1
  },
  {
    id: "cream-classic",
    name: "Cream Classic",
    image: "assets/display/bag-7.webp",
    price: 390,
    offer: 290,
    description: "A clean cream handbag that matches every outfit.",
    features: ["Soft cream tone", "Top handle", "Shoulder strap"],
    colors: [],
    available: true,
    displayScale: 1
  },
  {
    id: "textured",
    name: "Textured Cream Bag",
    image: "assets/display/bag-8.webp",
    price: 390,
    offer: 290,
    description: "Subtle texture and a neat shape for everyday wear.",
    features: ["Textured finish", "Roomy inside", "Shoulder strap"],
    colors: [],
    available: true,
    displayScale: 1
  },
];

let productPhotoSets = {
  "croc-classic": [
    {
      "src": "assets/gallery/croc-classic/photo-1.png",
      "view": "back view"
    },
    {
      "src": "assets/gallery/croc-classic/photo-2.png",
      "view": "top and zipper view"
    },
    {
      "src": "assets/gallery/croc-classic/photo-3.png",
      "view": "bottom view"
    }
  ],
  "signature": [
    {
      "src": "assets/gallery/signature/photo-1.png",
      "view": "back view"
    },
    {
      "src": "assets/gallery/signature/photo-2.png",
      "view": "top and zipper view"
    },
    {
      "src": "assets/gallery/signature/photo-3.png",
      "view": "bottom view"
    }
  ],
  "mini-1": [
    {
      "src": "assets/gallery/mini-1/photo-1.png",
      "view": "top and zipper detail"
    },
    {
      "src": "assets/gallery/mini-1/photo-2.png",
      "view": "back view"
    }
  ],
  "mini-2": [
    {
      "src": "assets/gallery/mini-2/photo-1.png",
      "view": "front view on a wooden table"
    },
    {
      "src": "assets/gallery/mini-2/photo-2.png",
      "view": "charm detail"
    },
    {
      "src": "assets/gallery/mini-2/photo-3.png",
      "view": "handle and stitching detail"
    },
    {
      "src": "assets/gallery/mini-2/photo-4.png",
      "view": "top and zipper view"
    },
    {
      "src": "assets/gallery/mini-2/photo-5.png",
      "view": "base and feet"
    }
  ],
  "mini-3": [
    {
      "src": "assets/gallery/mini-3/photo-1.png",
      "view": "front view outdoors"
    },
    {
      "src": "assets/gallery/mini-3/photo-2.png",
      "view": "back and zipper pocket"
    },
    {
      "src": "assets/gallery/mini-3/photo-3.png",
      "view": "bow and fabric detail"
    },
    {
      "src": "assets/gallery/mini-3/photo-4.png",
      "view": "angled view on a wooden table"
    }
  ],
  "tassel": [
    {
      "src": "assets/gallery/tassel/photo-1.png",
      "view": "front view outdoors"
    },
    {
      "src": "assets/gallery/tassel/photo-2.png",
      "view": "bow and bear charm detail"
    }
  ],
  "cream-classic": [
    {
      "src": "assets/gallery/cream-classic/photo-1.png",
      "view": "front view outdoors"
    },
    {
      "src": "assets/gallery/cream-classic/photo-2.png",
      "view": "front view on a wooden table"
    }
  ],
  "textured": [
    {
      "src": "assets/gallery/textured/photo-1.png",
      "view": "cream clutch with its chain"
    },
    {
      "src": "assets/gallery/textured/photo-2.png",
      "view": "cream clutch held in hand"
    },
    {
      "src": "assets/gallery/textured/photo-3.png",
      "view": "cream clutch alongside burgundy and pink versions"
    }
  ]
};

/* Load live product catalog from data/products.json (falls back to embedded data on file://). */
async function loadProducts() {
  if (location.protocol === 'file:') return;
  try {
    const res = await fetch('data/products.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.items;
    if (!Array.isArray(list) || !list.length) return;
    products = list.map(({ gallery, ...rest }) => rest);
    productPhotoSets = {};
    for (const item of list) {
      if (Array.isArray(item.gallery) && item.gallery.length) {
        productPhotoSets[item.id] = item.gallery;
      }
    }
  } catch (e) {
    console.warn('Using embedded product catalog fallback:', e);
  }
}
