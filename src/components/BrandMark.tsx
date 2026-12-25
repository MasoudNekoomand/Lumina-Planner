interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Lumina's logo mark: a gradient glass tile with three planner columns and a spark.
 * Pure CSS, so the exact same mark can be rasterised into the PDF export.
 */
export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  return (
    <span className={`brand-mark brand-mark--${size} ${className}`} aria-hidden="true">
      <span className="brand-mark__col brand-mark__col--tall" />
      <span className="brand-mark__col brand-mark__col--short" />
      <span className="brand-mark__col brand-mark__col--mid" />
    </span>
  );
}
