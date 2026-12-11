import React, { useState } from 'react';
import { Wine, Utensils, Sparkles, Calendar } from 'lucide-react';

interface BrandImageProps {
  src?: string;
  alt: string;
  kind?: 'beverage' | 'food' | 'event' | 'hero';
  className?: string;
}

export const BrandImage: React.FC<BrandImageProps> = ({
  src,
  alt,
  kind = 'beverage',
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon =
      kind === 'food' ? Utensils : kind === 'event' ? Calendar : kind === 'hero' ? Sparkles : Wine;

    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#16161C] via-[#101014] to-[#1D1528] border border-zinc-800/80 text-center p-4 ${className}`}
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-2">
          <Icon className="w-5 h-5 text-amber-400" />
        </div>
        <span className="text-xs font-medium text-zinc-300 line-clamp-2 max-w-[180px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
