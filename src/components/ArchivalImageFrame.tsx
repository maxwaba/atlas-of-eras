import React, { useEffect, useState } from 'react';

interface ArchivalImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
  onClick?: () => void;
  onError?: () => void;
  /** Optional threshold below which images use museum-matte contain framing (default 1.25) */
  containThreshold?: number;
}

/**
 * Museum-grade adaptive framing for archival Wikipedia & Wikimedia Commons images.
 * - Wide landscapes/paintings (aspect ratio >= 1.25): full-bleed `object-cover` centered cleanly.
 * - Portraits, statues, tall-masted ships, maps, documents & SVGs (ratio < 1.25):
 *   full `object-contain` over a softly blurred ambient backdrop (or light parchment mat for SVGs)
 *   so hulls, faces, text, and maps are NEVER awkwardly cropped off!
 */
export const ArchivalImageFrame: React.FC<ArchivalImageFrameProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  loading = 'eager',
  onClick,
  onError,
  containThreshold = 1.25,
}) => {
  const isSvg = /\.svg(\.png)?(\?|$)/i.test(src);
  const [useContain, setUseContain] = useState<boolean>(isSvg);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setUseContain(/\.svg(\.png)?(\?|$)/i.test(src));
    setIsLoaded(false);
  }, [src]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setUseContain(isSvg || ratio < containThreshold);
    }
    setIsLoaded(true);
  };

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-[#060B15] ${className}`}
    >
      {/* Ambient blurred backdrop for portrait/square/tall-ship archival plates */}
      {useContain && !isSvg && isLoaded && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover object-center opacity-45 blur-xl brightness-50 saturate-125"
        />
      )}

      {/* Subtle warm parchment backdrop for crisp line-art / diagram SVGs */}
      {isSvg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#EFE9DC]/95"
        />
      )}

      {/* Foreground archival plate */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={handleLoad}
        onError={onError}
        className={`relative z-[1] h-full w-full transition duration-300 ${
          useContain
            ? isSvg
              ? 'object-contain p-1.5'
              : 'object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.75)]'
            : 'object-cover object-[50%_28%]'
        } ${imgClassName}`}
      />
    </div>
  );
};
