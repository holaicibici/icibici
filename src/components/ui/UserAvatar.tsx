"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-20 w-20 text-xl",
};

interface UserAvatarProps {
  avatarUrl?: string | null;
  initials: string;
  alt?: string;
  size?: AvatarSize;
  className?: string;
}

/** Circular user avatar showing uploaded photo or high-contrast initials fallback. */
export function UserAvatar({
  avatarUrl,
  initials,
  alt = "Foto de perfil",
  size = "md",
  className,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#023E8A] font-extrabold text-white ring-1 ring-[#ADE8F4]/70 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {showImage && avatarUrl ? (
        <Image
          key={avatarUrl}
          src={avatarUrl}
          alt={alt}
          fill
          unoptimized
          className="object-cover"
          onError={() => setFailedUrl(avatarUrl)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
