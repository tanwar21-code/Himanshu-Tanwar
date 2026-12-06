export type PlaylistTrack = {
  id: string;
  title: string;
  artist: string;
  src: string;
};

/**
 * Optional metadata overrides keyed by exact filename in `public/music/`.
 * Any audio file added to `public/music/` is discovered automatically even
 * without an entry here (using embedded ID3 tags or a formatted filename).
 */
export const TRACK_OVERRIDES: Record<
  string,
  Partial<Pick<PlaylistTrack, "title" | "artist">>
> = {};
