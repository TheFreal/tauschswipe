import { useCallback, useEffect, useRef, useState } from "react";
import { SwipeDeck } from "../components/SwipeDeck";
import { ModeToggle, type SwipeMode } from "../components/ModeToggle";
import type { SwipeDirection } from "../components/SwipeCard";
import { api, ApiError } from "../api/client";
import type { SwipeItem } from "../api/types";
import { useAuth } from "../context/AuthContext";

export function SwipeView() {
  const { logout } = useAuth();
  const [mode, setMode] = useState<SwipeMode>("full");
  const [items, setItems] = useState<SwipeItem[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchToast, setMatchToast] = useState<string | null>(null);
  const fetchInFlight = useRef(false);

  const loadMore = useCallback(
    async (forMode: SwipeMode) => {
      if (fetchInFlight.current) return;
      fetchInFlight.current = true;
      setLoadingMore(true);
      try {
        const { items: newItems, done } = await api.items(forMode);
        setItems((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          return [...prev, ...newItems.filter((i) => !existingIds.has(i.id))];
        });
        setExhausted(done);
        setError(null);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setError(
          err instanceof ApiError && err.status === 503
            ? "Jellyfin-Server ist gerade nicht erreichbar."
            : "Titel konnten nicht geladen werden.",
        );
      } finally {
        fetchInFlight.current = false;
        setLoadingMore(false);
      }
    },
    [logout],
  );

  useEffect(() => {
    setItems([]);
    setExhausted(false);
    setError(null);
    void loadMore(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (!matchToast) return;
    const timer = setTimeout(() => setMatchToast(null), 4000);
    return () => clearTimeout(timer);
  }, [matchToast]);

  async function handleSwipe(item: SwipeItem, direction: SwipeDirection) {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    try {
      const { isMatch, matchedWith } = await api.swipe(item.id, direction);
      if (isMatch) setMatchToast(`${item.name} (mit ${matchedWith.join(", ")})`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      }
      // otherwise: swipe already applied optimistically in the UI, fail silently
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 px-4 pt-4">
      <ModeToggle mode={mode} onChange={setMode} />

      <div className="relative flex-1">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-neutral-400">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadMore(mode)}
              className="rounded-full bg-pink-600 px-4 py-2 text-sm font-medium text-white hover:bg-pink-500"
            >
              Erneut versuchen
            </button>
          </div>
        ) : (
          <SwipeDeck
            items={items}
            loadingMore={loadingMore}
            exhausted={exhausted}
            onSwipe={handleSwipe}
            onNeedMore={() => void loadMore(mode)}
          />
        )}

        {matchToast && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <div className="rounded-full bg-pink-600 px-5 py-2 text-sm font-semibold text-white shadow-lg">
              🎉 Match: {matchToast}!
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
