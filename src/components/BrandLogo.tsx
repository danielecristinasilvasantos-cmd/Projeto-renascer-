import { useState } from 'react';
import { Shield } from 'lucide-react';
import { PROJECT_INFO } from '../lib/constants';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-20 w-20',
  xl: 'h-28 w-28 sm:h-32 sm:w-32',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-black ring-1 ring-white/15 ${SIZE_CLASSES[size]} ${className}`}
    >
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-950 text-center">
          <Shield className="h-1/3 w-1/3 text-red-500" aria-hidden="true" />
          <span className="font-display mt-0.5 text-[9px] font-bold tracking-wider text-white">
            PR
          </span>
        </div>
      ) : (
        <img
          src={PROJECT_INFO.logoPath}
          alt={PROJECT_INFO.fullName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
