import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";
import { foodAlt, foodSrc, type FoodKey } from "@/lib/food";

/**
 * Photo or the specced fallback tile (leaf-50 + UtensilsCrossed, Curry leaf).
 * Always fills its parent, so the parent sets the size/aspect-ratio (no layout shift).
 */
export function FoodImage({
  food,
  sizes = "(max-width: 768px) 100vw, 400px",
  priority = false,
  className = "",
  imgClassName = "",
  icon = 20,
  decorative = false,
}: {
  food: FoodKey | null | undefined;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  icon?: number;
  decorative?: boolean;
}) {
  const src = foodSrc(food);
  return (
    <div className={`relative overflow-hidden bg-leaf-50 ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={decorative ? "" : foodAlt(food)}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover ${imgClassName}`}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-leaf" aria-hidden="true">
          <UtensilsCrossed size={icon} strokeWidth={1.5} />
        </span>
      )}
    </div>
  );
}
