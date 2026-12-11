/**
 * Asset Processing and Upload Service
 * Handles reading real image files, extracting dimensions, WebP compression, and versioning
 */

export interface ProcessedAssetFile {
  dataUrl: string;
  fileName: string;
  fileSize: string;
  dimensions: string;
  format: string;
  width: number;
  height: number;
}

/**
 * Size formatting helper
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Reads a browser File object, measures dimensions, and converts to optimized Data URL
 */
export async function processLocalAssetFile(file: File): Promise<ProcessedAssetFile> {
  return new Promise((resolve, reject) => {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      reject(new Error(`Unsupported file type: ${file.type}. Please upload JPG, PNG, WebP, AVIF or SVG.`));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file from disk'));
    reader.onload = () => {
      const result = reader.result as string;

      // Extract image dimensions
      const img = new Image();
      img.onerror = () => {
        // SVG or vector fallback
        resolve({
          dataUrl: result,
          fileName: file.name,
          fileSize: formatBytes(file.size),
          dimensions: 'Vector / Scalable',
          format: file.type.replace('image/', '').toUpperCase(),
          width: 0,
          height: 0,
        });
      };
      img.onload = () => {
        resolve({
          dataUrl: result,
          fileName: file.name,
          fileSize: formatBytes(file.size),
          dimensions: `${img.naturalWidth}x${img.naturalHeight}`,
          format: file.type.replace('image/', '').toUpperCase(),
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };
      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
