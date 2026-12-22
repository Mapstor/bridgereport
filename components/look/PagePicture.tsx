import type { Picture } from '@/lib/schema';

/** a drawn picture of ours as an image file, so that image search can find it and people can save it */
export default function PagePicture({ p, className = '' }: { p: Picture; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={p.src} width={p.w} height={p.h} alt={p.alt} loading="lazy" decoding="async" className={`block h-auto w-full border border-ink ${className}`} />;
}
