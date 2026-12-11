/**
 * Interactive Before / After Image Comparison Component
 * Supports Split Slider and Side-by-Side modes with optional checkerboard transparency backdrop.
 */
import React, { useState } from 'react';
import { Columns, SlidersHorizontal } from 'lucide-react';

interface BeforeAfterCompareProps {
  beforeUrl: string;
  afterUrl: string | null;
  beforeLabel?: string;
  afterLabel?: string;
  transparentBackdrop?: boolean;
  isRtl?: boolean;
}

export const BeforeAfterCompare: React.FC<BeforeAfterCompareProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original',
  afterLabel = 'Processed',
  transparentBackdrop = false,
}) => {
  const [mode, setMode] = useState<'slider' | 'side-by-side'>('slider');
  const [splitPercent, setSplitPercent] = useState(50);

  const checkerboardBg = transparentBackdrop
    ? {
        backgroundImage:
          'linear-gradient(45deg, #e8e6e1 25%, transparent 25%), linear-gradient(-45deg, #e8e6e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e8e6e1 75%), linear-gradient(-45deg, transparent 75%, #e8e6e1 75%)',
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
      }
    : undefined;

  if (!afterUrl) {
    return (
      <div className="rounded-lg border border-border bg-background overflow-hidden">
        <div className="px-3.5 py-2 border-b border-border flex items-center justify-between text-xs text-muted-foreground">
          <span>{beforeLabel} Preview</span>
        </div>
        <div className="h-72 sm:h-80 flex items-center justify-center p-4 bg-background">
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="max-h-full max-w-full object-contain rounded"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>{beforeLabel}</span>
          <span aria-hidden="true">→</span>
          <span className="font-semibold text-foreground">{afterLabel}</span>
        </div>
        <div className="flex items-center gap-1 p-0.5 bg-muted/70 rounded-md">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
              mode === 'slider' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Slider</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
              mode === 'side-by-side' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Columns className="w-3 h-3" />
            <span>Side-by-side</span>
          </button>
        </div>
      </div>

      {mode === 'side-by-side' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
          <div className="p-3 bg-background">
            <div className="text-[11px] text-muted-foreground mb-2">{beforeLabel}</div>
            <div className="h-64 flex items-center justify-center">
              <img
                src={beforeUrl}
                alt={beforeLabel}
                className="max-h-full max-w-full object-contain rounded"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div className="p-3 bg-background" style={checkerboardBg}>
            <div className="text-[11px] font-medium text-foreground mb-2">{afterLabel}</div>
            <div className="h-64 flex items-center justify-center">
              <img
                src={afterUrl}
                alt={afterLabel}
                className="max-h-full max-w-full object-contain rounded"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-background space-y-3">
          <div className="relative h-72 sm:h-80 w-full overflow-hidden rounded-md border border-border select-none" style={checkerboardBg}>
            {/* Processed image (full layer) */}
            <img
              src={afterUrl}
              alt={afterLabel}
              className="absolute inset-0 w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
            {/* Original image (clipped by slider) */}
            <div
              className="absolute inset-0 overflow-hidden bg-background"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={beforeUrl}
                alt={beforeLabel}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Divider line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-foreground pointer-events-none"
              style={{ left: `${splitPercent}%` }}
            />
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground shrink-0">{beforeLabel}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPercent}
              onChange={e => setSplitPercent(Number(e.target.value))}
              aria-label="Before and after split position"
              className="w-full accent-primary cursor-pointer"
            />
            <span className="text-foreground font-medium shrink-0">{afterLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
};
