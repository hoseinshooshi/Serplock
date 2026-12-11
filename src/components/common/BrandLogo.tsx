/**
 * Brand Logo Component
 * Renders the exact original brand logo asset without redrawing, recoloring, or distortion.
 */
import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BRAND_LOGO_SRC = '/assets/aistudio/Screenshot_20261211_121401_Chrome_045198cf.jpg';

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', size = 'md' }) => {
  const sizeClass =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';

  return (
    <div
      className={`${sizeClass} rounded-md border border-border bg-card overflow-hidden shrink-0 flex items-center justify-center ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="SEO Workspace Logo"
        className="w-full h-full object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
  );
};
