import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return "Nutzername oder Passwort falsch.";
    if (err.status === 403) return "Dieser Account ist nicht für TauschSwipe freigeschaltet.";
    if (err.status === 503) return "Jellyfin-Server ist gerade nicht erreichbar.";
  }
  return "Login fehlgeschlagen. Bitte erneut versuchen.";
}

export function LoginView() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-neutral-950 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5 rounded-2xl bg-neutral-900 p-8 shadow-xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">TauschSwipe</h1>
          <p className="mt-1 text-sm text-neutral-400">Melde dich mit deinem Jellyfin-Account an</p>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Benutzername"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg bg-neutral-800 px-4 py-2.5 text-white placeholder-neutral-500 outline-none focus:ring-2 focus:ring-pink-500"
            required
          />
          <input
            type="password"
            placeholder="Passwort"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg bg-neutral-800 px-4 py-2.5 text-white placeholder-neutral-500 outline-none focus:ring-2 focus:ring-pink-500"
            required
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-pink-600 py-2.5 font-semibold text-white transition hover:bg-pink-500 disabled:opacity-50"
        >
          {loading ? "Anmelden…" : "Anmelden"}
        </button>
      </form>
    </div>
  );
}
