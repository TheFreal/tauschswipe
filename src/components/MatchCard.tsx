import { PosterImage } from "./PosterImage";
import type { MatchItem } from "../api/types";

export function MatchCard({ match }: { match: MatchItem }) {
  return (
    <div className="overflow-hidden rounded-xl bg-neutral-800 shadow-lg">
      <div className="aspect-2/3 w-full">
        <PosterImage itemId={match.id} alt={match.name} className="h-full w-full object-cover" />
      </div>
      <div className="p-2">
        <p className="truncate text-sm font-medium text-white">{match.name}</p>
        {match.year && <p className="text-xs text-neutral-400">{match.year}</p>}
      </div>
    </div>
  );
}
