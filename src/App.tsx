import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoginView } from "./views/LoginView";
import { SwipeView } from "./views/SwipeView";
import { MatchesView } from "./views/MatchesView";
import { ResetButton } from "./components/ResetButton";

type Tab = "swipe" | "matches";

function AuthedApp() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("swipe");

  return (
    <div className="flex h-full flex-col bg-neutral-950">
      <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
        <div className="flex items-center gap-1 rounded-full bg-neutral-800 p-1">
          <button
            type="button"
            onClick={() => setTab("swipe")}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
              tab === "swipe" ? "bg-pink-600 text-white" : "text-neutral-400"
            }`}
          >
            Swipe
          </button>
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
              tab === "matches" ? "bg-pink-600 text-white" : "text-neutral-400"
            }`}
          >
            Matches
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-neutral-400 sm:inline">{user?.username}</span>
          <ResetButton />
          <button
            type="button"
            onClick={logout}
            className="rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-700"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1">{tab === "swipe" ? <SwipeView /> : <MatchesView />}</main>
    </div>
  );
}

function Gate() {
  const { user } = useAuth();
  return user ? <AuthedApp /> : <LoginView />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
