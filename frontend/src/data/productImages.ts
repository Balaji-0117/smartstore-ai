const PRODUCT_ID_IMAGE_MAP: Record<string, string> = {
  P001: "/images/products/milk.svg",
  P002: "/images/products/bread.jpg",
  P003: "/images/products/rice.jpg",
  P004: "/images/products/eggs.svg",
  P005: "/images/products/biscuits.jpg",
  P006: "/images/products/cooking-oil.jpg",
  P007: "/images/products/soft-drink.svg",
  P008: "/images/products/shampoo.jpg",
  P009: "/images/products/soap.svg",
  P010: "/images/products/sugar.jpg",
};

const NAME_KEYWORD_IMAGE_MAP: Array<[string, string]> = [
  ["milk", "/images/products/milk.svg"],
  ["bread", "/images/products/bread.jpg"],
  ["rice", "/images/products/rice.jpg"],
  ["egg", "/images/products/eggs.svg"],
  ["biscuit", "/images/products/biscuits.jpg"],
  ["oil", "/images/products/cooking-oil.jpg"],
  ["drink", "/images/products/soft-drink.svg"],
  ["soda", "/images/products/soft-drink.svg"],
  ["shampoo", "/images/products/shampoo.jpg"],
  ["soap", "/images/products/soap.svg"],
  ["sugar", "/images/products/sugar.jpg"],
];

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  dairy: "/images/products/milk.svg",
  bakery: "/images/products/bread.jpg",
  grains: "/images/products/rice.jpg",
  snacks: "/images/products/biscuits.jpg",
  grocery: "/images/products/cooking-oil.jpg",
  beverages: "/images/products/soft-drink.svg",
  "personal care": "/images/products/shampoo.jpg",
};

export function resolveProductImage(
  productId?: string,
  name?: string,
  category?: string
): string | null {
  if (productId) {
    const byId = PRODUCT_ID_IMAGE_MAP[productId.toUpperCase()];
    if (byId) return byId;
  }
  if (name) {
    const lower = name.toLowerCase();
    for (const [keyword, path] of NAME_KEYWORD_IMAGE_MAP) {
      if (lower.includes(keyword)) return path;
    }
  }
  if (category) {
    const byCat = CATEGORY_IMAGE_MAP[category.toLowerCase()];
    if (byCat) return byCat;
  }
  return null;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
