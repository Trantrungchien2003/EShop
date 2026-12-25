import { cn } from "cn";

type GuideIllustrationProps = {
  src: string;
  alt: string;
  eager?: boolean;
  className?: string;
};

export function GuideIllustration({
  src,
  alt,
  eager,
  className,
}: GuideIllustrationProps) {
  return (
    // Local SVGs already scale to any display size.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={640}
      height={400}
      loading={eager ? "eager" : "lazy"}
      alt={alt}
      className={cn(
        "stay-light aspect-16/10 h-auto w-full rounded-lg bg-image-well object-contain",
        className,
      )}
    />
  );
}
