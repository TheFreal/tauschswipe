export interface JellyfinUserData {
  Likes?: boolean | null;
  Played?: boolean;
  PlaybackPositionTicks?: number;
}

export interface JellyfinItem {
  Id: string;
  Name: string;
  Type: string;
  Overview?: string;
  ProductionYear?: number;
  CommunityRating?: number;
  SeriesId?: string;
  SeriesName?: string;
  UserData?: JellyfinUserData;
}

export interface JellyfinItemsResponse {
  Items: JellyfinItem[];
  TotalRecordCount: number;
}

export interface JellyfinUser {
  Id: string;
  Name: string;
}

export interface JellyfinAuthResult {
  AccessToken: string;
  User: JellyfinUser;
}

export interface SessionPayload {
  sub: string;
  username: string;
  jellyfinToken: string;
  [key: string]: unknown;
}

export interface SwipeItem {
  id: string;
  name: string;
  type: string;
  overview: string | null;
  year: number | null;
  rating: number | null;
  posterUrl: string;
}
