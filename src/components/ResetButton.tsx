import { useState } from "react";
import { api, ApiError } from "../api/client";

export function ResetButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setLoading(true);
    setError(null);
    try {
      await api.reset();
      window.location.reload();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 503 ? "Jellyfin-Server nicht erreichbar." : "Reset fehlgeschlagen.");
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-700"
      >
        Reset
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-neutral-900 p-6">
            <h2 className="text-lg font-bold text-white">Likes zurücksetzen?</h2>
            <p className="text-sm text-neutral-400">
              Alle deine bisherigen Bewertungen werden gelöscht. Du swipst danach wieder durch den kompletten
              Bestand.
            </p>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={loading}
                className="rounded-full px-4 py-2 text-sm text-neutral-400 hover:text-white"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                disabled={loading}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              >
                {loading ? "Setze zurück…" : "Zurücksetzen"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
