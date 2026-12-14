import { useState } from "react";
import { Mic } from "lucide-react";

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function StudioImage({ src, alt, className = "", fallbackTitle }: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B162C] via-[#132342] to-[#0E1B33] text-[#FAF7F0] p-6 text-center ${className}`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#C89B3C]/40 bg-[#C89B3C]/10">
          <Mic className="h-6 w-6 text-[#E5C675]" />
        </div>
        <p className="font-display text-base font-bold text-[#FAF7F0]">
          {fallbackTitle || alt}
        </p>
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
}
