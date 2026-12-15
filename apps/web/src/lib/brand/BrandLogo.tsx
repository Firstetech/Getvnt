'use client';

import React from 'react';
import { useBrand } from './BrandContext';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'white' | 'black' | 'default';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const BrandLogo = ({ variant = 'default', size = 'lg', className = '' }: BrandLogoProps) => {
  const { settings } = useBrand();

  let logoSrc = '';
  let altText = '';

  switch (variant) {
    case 'light':
      logoSrc = settings.logoLight;
      altText = 'GetVNT logo (light mode)';
      break;
    case 'dark':
      logoSrc = settings.logoDark;
      altText = 'GetVNT logo (dark mode)';
      break;
    case 'white':
      logoSrc = settings.logoWhite;
      altText = 'GetVNT logo (white)';
      break;
    case 'black':
      logoSrc = settings.logoBlack;
      altText = 'GetVNT logo (black)';
      break;
    default:
      logoSrc = settings.logoLight;
      altText = 'GetVNT logo';
  }

  // Height-based sizing preserves the logo's natural aspect ratio.
  const heightMap = {
    sm: 'h-6',
    md: 'h-9',
    lg: 'h-11',
    xl: 'h-14',
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoSrc}
      alt={altText}
      className={`${heightMap[size]} w-auto object-contain ${className}`.trim()}
      draggable={false}
    />
  );
};

export const BrandTagline = () => {
  return (
    <div className="text-sm text-gray-600 font-medium text-center mt-2">
      ENTERPRISE / EVENT / OPERATIONS / PLATFORM
    </div>
  );
};
