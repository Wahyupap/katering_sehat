import { useState } from 'react';
import { PRODUCT_IMAGES } from '../data/productImages';
import { CardTone, ProductCategory } from '../types/pos';

const TONE_CLASSES: Record<CardTone, { bg: string; icon: string }> = {
  green: {
    bg: 'bg-[#EAF7EE] dark:bg-[#142A1E]',
    icon: 'text-[#156C3B] dark:text-[#4ADE80]',
  },
  amber: {
    bg: 'bg-[#FDF4DC] dark:bg-[#2C2412]',
    icon: 'text-[#9A6700] dark:text-[#FBBF24]',
  },
  blue: {
    bg: 'bg-[#EBF3FE] dark:bg-[#152538]',
    icon: 'text-[#1D5FBD] dark:text-[#60A5FA]',
  },
  rose: {
    bg: 'bg-[#FCEEEE] dark:bg-[#2F1819]',
    icon: 'text-[#A62828] dark:text-[#F87171]',
  },
};

export function CategoryIcon({
  category,
  className = 'w-8 h-8',
}: {
  category: ProductCategory;
  className?: string;
}) {
  if (category === 'Bowl') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M8 22h32" />
        <path d="M10 22c0 8.5 6.3 15 14 15s14-6.5 14-15" />
        <path d="M18 37h12" />
        <path d="M19 15c1.5-3 5-4 5-4s0 3.5-2.5 5.5" />
        <path d="M27 17c1.5-2.5 4.5-3 4.5-3s-.5 3-2.5 4.5" />
      </svg>
    );
  }
  if (category === 'Salad') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M9 24h30" />
        <path d="M11 24c0 7.5 5.8 13 13 13s13-5.5 13-13" />
        <path d="M16 24c-1-4 1.5-8 5-8 2 0 3.5 1 4.5 2.5" />
        <path d="M24 19c1-3.5 4.5-5.5 7.5-4.5 2.5.8 3.5 4 2.5 9.5" />
        <circle cx="19" cy="20" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="29" cy="20" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (category === 'Jus') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M16 15h16l-2 23H18l-2-23Z" />
        <path d="M14 15h20" />
        <path d="M25 15l3-7 5-1" />
        <path d="M17.5 25h13" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M24 14c-6.5 0-11 4.5-11 11 0 7 4.5 12 11 12s11-5 11-12c0-6.5-4.5-11-11-11Z" />
      <path d="M24 14c0-3.5 2.5-6 5.5-6" />
      <path d="M24 14c-2-2.5-5-3-7-2" />
    </svg>
  );
}

export function FoodVisual({
  productId,
  name,
  category,
  tone,
  size = 'card',
}: {
  productId?: string;
  name?: string;
  category: ProductCategory;
  tone: CardTone;
  size?: 'thumb' | 'card' | 'modal';
}) {
  const palette = TONE_CLASSES[tone] ?? TONE_CLASSES.green;
  const imageSrc = productId ? PRODUCT_IMAGES[productId] : undefined;
  const [imgFailed, setImgFailed] = useState(false);

  const showRealImage = Boolean(imageSrc) && !imgFailed;

  if (size === 'thumb') {
    return (
      <div
        className={`w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${palette.bg} ${palette.icon}`}
      >
        {showRealImage ? (
          <img
            src={imageSrc}
            alt={name ?? category}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <CategoryIcon category={category} className="w-5 h-5" />
        )}
      </div>
    );
  }

  if (size === 'modal') {
    return (
      <div
        className={`w-full aspect-[4/3] max-h-60 rounded-xl overflow-hidden flex items-center justify-center ${palette.bg} ${palette.icon}`}
      >
        {showRealImage ? (
          <img
            src={imageSrc}
            alt={name ?? category}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <CategoryIcon category={category} className="w-20 h-20" />
        )}
      </div>
    );
  }

  return (
    <div
      className={`w-full aspect-[4/3] rounded-xl overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.02] ${palette.bg} ${palette.icon}`}
    >
      {showRealImage ? (
        <img
          src={imageSrc}
          alt={name ?? category}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <CategoryIcon category={category} className="w-14 h-14" />
      )}
    </div>
  );
}
