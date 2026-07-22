import { useEffect, useRef } from "react";
import { SwipeCard, type SwipeCardHandle, type SwipeDirection } from "./SwipeCard";
import type { SwipeItem } from "../api/types";

const LOW_WATERMARK = 5;
const VISIBLE_CARDS = 3;

interface SwipeDeckProps {
  items: SwipeItem[];
  loadingMore: boolean;
  exhausted: boolean;
  onSwipe: (item: SwipeItem, direction: SwipeDirection) => void;
  onNeedMore: () => void;
}

export function SwipeDeck({ items, loadingMore, exhausted, onSwipe, onNeedMore }: SwipeDeckProps) {
  const topCardRef = useRef<SwipeCardHandle>(null);

  useEffect(() => {
    if (items.length < LOW_WATERMARK && !loadingMore && !exhausted) {
      onNeedMore();
    }
  }, [items.length, loadingMore, exhausted, onNeedMore]);

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center text-neutral-400">
        {loadingMore ? (
          <p>Lade Titel…</p>
        ) : exhausted ? (
          <p>
            Keine weiteren Titel übrig.
            <br />
            Mit „Reset“ kannst du von vorne beginnen.
          </p>
        ) : (
          <p>Keine Titel gefunden.</p>
        )}
      </div>
    );
  }

  const visible = items.slice(0, VISIBLE_CARDS);

  return (
    <div className="flex h-full w-full flex-col items-center gap-6">
      <div className="relative w-full max-w-sm flex-1">
        {[...visible].reverse().map((item, indexFromBottom) => {
          const stackIndex = visible.length - 1 - indexFromBottom;
          const isTop = stackIndex === 0;
          return (
            <SwipeCard
              key={item.id}
              ref={isTop ? topCardRef : undefined}
              item={item}
              isTop={isTop}
              stackIndex={stackIndex}
              onSwipeComplete={(direction) => onSwipe(item, direction)}
            />
          );
        })}
      </div>

      <div className="flex gap-6 pb-4">
        <button
          type="button"
          onClick={() => topCardRef.current?.swipe("pass")}
          aria-label="Nicht interessiert"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-800 text-2xl text-red-400 shadow-lg transition hover:bg-neutral-700 active:scale-95"
        >
          ✕
        </button>
        <button
          type="button"
          onClick={() => topCardRef.current?.swipe("like")}
          aria-label="Gefällt mir"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-800 text-2xl text-green-400 shadow-lg transition hover:bg-neutral-700 active:scale-95"
        >
          ♥
        </button>
      </div>
    </div>
  );
}
