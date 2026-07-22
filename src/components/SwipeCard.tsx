import { forwardRef, useImperativeHandle, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useDrag } from "@use-gesture/react";
import type { SwipeItem } from "../api/types";
import { PosterImage } from "./PosterImage";

export type SwipeDirection = "like" | "pass";

export interface SwipeCardHandle {
  swipe: (direction: SwipeDirection) => void;
}

interface SwipeCardProps {
  item: SwipeItem;
  isTop: boolean;
  stackIndex: number;
  onSwipeComplete: (direction: SwipeDirection) => void;
}

const SWIPE_THRESHOLD = 100;
const FLY_OUT_DISTANCE = 600;

export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(function SwipeCard(
  { item, isTop, stackIndex, onSwipeComplete },
  ref,
) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-18, 18]);
  const likeOpacity = useTransform(x, [20, 120], [0, 1]);
  const passOpacity = useTransform(x, [-120, -20], [1, 0]);
  const [exiting, setExiting] = useState(false);

  function completeSwipe(direction: SwipeDirection) {
    if (exiting) return;
    setExiting(true);
    const target = direction === "like" ? FLY_OUT_DISTANCE : -FLY_OUT_DISTANCE;
    animate(x, target, {
      duration: 0.3,
      ease: "easeOut",
      onComplete: () => onSwipeComplete(direction),
    });
  }

  useImperativeHandle(ref, () => ({ swipe: completeSwipe }));

  const bind = useDrag(
    ({ active, movement: [mx], direction: [dx], velocity: [vx], last }) => {
      if (exiting) return;
      if (active) {
        x.set(mx);
        return;
      }
      if (last) {
        const passedThreshold = Math.abs(mx) > SWIPE_THRESHOLD || vx > 0.5;
        if (passedThreshold) {
          completeSwipe(mx > 0 || dx > 0 ? "like" : "pass");
        } else {
          animate(x, 0, { type: "spring", stiffness: 300, damping: 20 });
        }
      }
    },
    { axis: "x", enabled: isTop && !exiting },
  );

  const scale = 1 - stackIndex * 0.04;
  const translateY = stackIndex * 10;

  return (
    <motion.div
      {...(isTop ? (bind() as unknown as Record<string, unknown>) : {})}
      className="absolute inset-0 touch-none select-none"
      style={{ x: isTop ? x : 0, rotate: isTop ? rotate : 0, zIndex: 10 - stackIndex, scale, y: translateY }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-neutral-800 shadow-2xl">
        <PosterImage itemId={item.id} alt={item.name} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-4">
          <h2 className="text-lg font-bold text-white">
            {item.name} {item.year && <span className="font-normal text-neutral-300">({item.year})</span>}
          </h2>
          {item.overview && <p className="mt-1 line-clamp-3 text-sm text-neutral-300">{item.overview}</p>}
        </div>

        {isTop && (
          <>
            <motion.div
              style={{ opacity: likeOpacity }}
              className="absolute right-4 top-4 rotate-6 rounded-lg border-4 border-green-400 px-3 py-1 text-2xl font-black text-green-400"
            >
              LIKE
            </motion.div>
            <motion.div
              style={{ opacity: passOpacity }}
              className="absolute left-4 top-4 -rotate-6 rounded-lg border-4 border-red-400 px-3 py-1 text-2xl font-black text-red-400"
            >
              NOPE
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  );
});
