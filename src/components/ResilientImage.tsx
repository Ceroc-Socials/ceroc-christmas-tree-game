import { useEffect, useState } from 'react';
import { isSafeImageUrl } from '../utils/assetPaths';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
  width?: number;
  height?: number;
}

export function ResilientImage({
  src,
  alt,
  fallbackLabel,
  className = 'w-full h-full object-cover',
  width,
  height,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const safeSrc = src && isSafeImageUrl(src) ? src.trim() : '';

  if (!safeSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1F1F26] to-[#111115] px-4 text-center"
      >
        <span className="font-display text-xl sm:text-2xl tracking-wide text-[#FFA956] uppercase break-words max-w-full">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
