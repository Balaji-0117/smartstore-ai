import { useState } from "react";
import {
  Cookie,
  CupSoda,
  Droplets,
  Egg,
  Milk,
  Package,
  Sparkles,
  Wheat,
} from "lucide-react";
import { resolveProductImage } from "../data/productImages";

interface ProductImageProps {
  productId?: string;
  name?: string;
  category?: string;
  className?: string;
  imgClassName?: string;
  size?: "sm" | "md" | "lg";
}

function getCategoryIcon(category?: string, name?: string) {
  const key = `${category || ""} ${name || ""}`.toLowerCase();
  if (key.includes("egg")) return Egg;
  if (key.includes("dairy") || key.includes("milk")) return Milk;
  if (key.includes("grain") || key.includes("rice") || key.includes("bakery") || key.includes("bread"))
    return Wheat;
  if (key.includes("snack") || key.includes("biscuit")) return Cookie;
  if (key.includes("beverage") || key.includes("drink")) return CupSoda;
  if (key.includes("oil")) return Droplets;
  if (key.includes("personal")) return Sparkles;
  return Package;
}

export function ProductImage({
  productId,
  name,
  category,
  className = "",
  imgClassName = "",
  size = "md",
}: ProductImageProps) {
  const [errored, setErrored] = useState(false);
  const src = resolveProductImage(productId, name, category);
  const Icon = getCategoryIcon(category, name);

  const iconSize = size === "sm" ? "h-5 w-5" : size === "lg" ? "h-12 w-12" : "h-8 w-8";

  if (!src || errored) {
    return (
      <div
        className={`flex items-center justify-center bg-cream/70 text-espresso/60 ${className}`}
        aria-label={name || category || "Product"}
      >
        <Icon className={iconSize} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-surface ${className}`}>
      <img
        src={src}
        alt={name || productId || "Product"}
        loading="lazy"
        onError={() => setErrored(true)}
        className={`h-full w-full object-cover transition-transform duration-300 ${imgClassName}`}
      />
    </div>
  );
}
