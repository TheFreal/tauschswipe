import { useEffect, useState } from "react";
import { MatchCard } from "../components/MatchCard";
import { api, ApiError } from "../api/client";
import type { MatchItem } from "../api/types";
import { useAuth } from "../context/AuthContext";

export function MatchesView() {
  const { logout } = useAuth();
  const [matches, setMatches] = useState<MatchItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .matches()
      .then((result) => {
        if (!cancelled) setMatches(result.matches);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setError(
          err instanceof ApiError && err.status === 503
            ? "Jellyfin-Server ist gerade nicht erreichbar."
            : "Matches konnten nicht geladen werden.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [logout]);

  if (error) {
    return <div className="p-6 text-center text-neutral-400">{error}</div>;
  }

  if (matches === null) {
    return <div className="p-6 text-center text-neutral-400">Lade Matches…</div>;
  }

  if (matches.length === 0) {
    return <div className="p-6 text-center text-neutral-400">Noch keine gemeinsamen Matches. Weiterswipen!</div>;
  }

  return (
    <div className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3">
      {matches.map((match) => (
        <MatchCard key={match.id} match={match} />
      ))}
    </div>
  );
}
