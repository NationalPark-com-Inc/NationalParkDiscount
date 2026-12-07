import photos from "@/data/photos.json";

export type Photo = {
  /** path prefix; files exist at -640, -1200 and -2400 .webp */
  src: string;
  width: number;
  height: number;
  alt: string;
  credit: string;
  license: string;
  source: string;
};

const all = photos as Record<string, Photo>;

export function photoFor(key: string | null | undefined): Photo {
  return (key && all[key]) || all["yellowstone"];
}

/** Photos a business may pick for a deal until uploads arrive. */
export const PHOTO_KEYS = Object.keys(all).filter((k) => k !== "grand-canyon");
