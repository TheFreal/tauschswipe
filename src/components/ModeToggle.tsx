export type SwipeMode = "full" | "inprogress";

interface ModeToggleProps {
  mode: SwipeMode;
  onChange: (mode: SwipeMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="mx-auto flex w-full max-w-sm rounded-full bg-neutral-800 p-1">
      <button
        type="button"
        onClick={() => onChange("inprogress")}
        className={`flex-1 rounded-full py-2 text-sm font-medium transition ${
          mode === "inprogress" ? "bg-pink-600 text-white" : "text-neutral-400"
        }`}
      >
        Angefangene Serien
      </button>
      <button
        type="button"
        onClick={() => onChange("full")}
        className={`flex-1 rounded-full py-2 text-sm font-medium transition ${
          mode === "full" ? "bg-pink-600 text-white" : "text-neutral-400"
        }`}
      >
        Ganzer Katalog
      </button>
    </div>
  );
}
