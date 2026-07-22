export interface SwipeItem {
  id: string;
  name: string;
  type: string;
  overview: string | null;
  year: number | null;
  rating: number | null;
  posterUrl: string;
}

export interface MatchItem {
  id: string;
  name: string;
  type: string;
  year: number | null;
  posterUrl: string;
}

export interface AuthUser {
  id: string;
  username: string;
}

export type OtherUser = AuthUser;
