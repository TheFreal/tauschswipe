import { useEffect, useState } from "react";
import { MatchCard } from "../components/MatchCard";
import { api, ApiError } from "../api/client";
import type { MatchItem, OtherUser } from "../api/types";
import { useAuth } from "../context/AuthContext";

export function MatchesView() {
  const { logout } = useAuth();
  const [users, setUsers] = useState<OtherUser[] | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .users()
      .then((result) => {
        if (cancelled) return;
        setUsers(result.users);
        if (result.users.length === 1) setSelectedUserId(result.users[0].id);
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
            : "Nutzer:innen konnten nicht geladen werden.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [logout]);

  useEffect(() => {
    if (!selectedUserId) return;
    let cancelled = false;
    setMatches(null);
    api
      .matches(selectedUserId)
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
  }, [selectedUserId, logout]);

  if (error) {
    return <div className="p-6 text-center text-neutral-400">{error}</div>;
  }

  if (users === null) {
    return <div className="p-6 text-center text-neutral-400">Lade Nutzer:innen…</div>;
  }

  if (users.length === 0) {
    return <div className="p-6 text-center text-neutral-400">Es gibt sonst niemanden auf diesem Jellyfin-Server.</div>;
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <div className="flex flex-wrap justify-center gap-2">
        {users.map((user) => (
          <button
            key={user.id}
            type="button"
            onClick={() => setSelectedUserId(user.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              selectedUserId === user.id ? "bg-pink-600 text-white" : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
            }`}
          >
            {user.username}
          </button>
        ))}
      </div>

      {!selectedUserId ? (
        <p className="text-center text-neutral-400">Wähle oben eine Person, um eure Matches zu sehen.</p>
      ) : matches === null ? (
        <p className="text-center text-neutral-400">Lade Matches…</p>
      ) : matches.length === 0 ? (
        <p className="text-center text-neutral-400">Noch keine gemeinsamen Matches. Weiterswipen!</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
