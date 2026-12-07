import { photoFor } from "@/lib/photos";

type Props = {
  photoKey: string | null | undefined;
  /** override the stored alt text (e.g. a deal image's own alt) */
  alt?: string;
  sizes?: string;
  className?: string;
  eager?: boolean;
  caption?: boolean;
};

/** A photo at 640/1200/2400 widths with its credit, as on the camp site. */
export default function Photo({ photoKey, alt, sizes = "100vw", className, eager = false, caption = true }: Props) {
  const p = photoFor(photoKey);
  const srcSet = [640, 1200, 2400].map((w) => `${p.src}-${w}.webp ${w}w`).join(", ");
  const licence = /public domain/i.test(p.license) ? "public domain" : p.license;
  return (
    <figure className={["photo", className].filter(Boolean).join(" ")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized webp set, same as the sister sites */}
      <img
        src={`${p.src}-1200.webp`}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt ?? p.alt}
        width={p.width}
        height={p.height}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
      />
      {caption && (
        <figcaption>
          Photo: <a href={p.source} rel="noopener">{p.credit}</a> ({licence})
        </figcaption>
      )}
    </figure>
  );
}
