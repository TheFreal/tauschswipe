import { useEffect, useState } from "react";
import { fetchImageBlobUrl } from "../api/client";

interface PosterImageProps {
  itemId: string;
  alt: string;
  className?: string;
}

export function PosterImage({ itemId, alt, className }: PosterImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null;

    fetchImageBlobUrl(itemId, controller.signal)
      .then((url) => {
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {
        // keep placeholder if the poster can't be loaded (e.g. no artwork)
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [itemId]);

  if (!src) {
    return <div className={`${className ?? ""} animate-pulse bg-neutral-800`} />;
  }

  return <img src={src} alt={alt} className={className} draggable={false} />;
}
