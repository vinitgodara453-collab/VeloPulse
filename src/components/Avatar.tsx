import React, { useState } from 'react';
import { Bookmark, Megaphone, Users } from 'lucide-react';
import { getInitials } from '../store';
import type { ChatType } from '../types';

interface AvatarProps {
  name: string;
  color: string;
  dataUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  chatType?: ChatType;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-12 h-12 text-[15px]',
  xl: 'w-16 h-16 text-xl',
};

const ICON_SIZES: Record<NonNullable<AvatarProps['size']>, number> = {
  xs: 13,
  sm: 16,
  md: 19,
  lg: 21,
  xl: 28,
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  color,
  dataUrl,
  size = 'md',
  chatType,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (chatType === 'saved') {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full flex items-center justify-center shrink-0 text-white font-semibold select-none ${className}`}
        style={{ backgroundColor: '#2481cc' }}
        aria-label="Saved Messages"
      >
        <Bookmark size={ICON_SIZES[size]} strokeWidth={2.1} />
      </div>
    );
  }

  if (dataUrl && !imgFailed) {
    return (
      <img
        src={dataUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 select-none ${className}`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full flex items-center justify-center shrink-0 text-white font-semibold select-none relative ${className}`}
      style={{ backgroundColor: color }}
      aria-label={name}
    >
      {chatType === 'channel' ? (
        <Megaphone size={ICON_SIZES[size]} strokeWidth={2} />
      ) : chatType === 'group' ? (
        <Users size={ICON_SIZES[size]} strokeWidth={2} />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};
