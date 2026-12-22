export interface ContextRange {
  start: number;
  end: number;
}

/** In fractions of the source, from 0 to 1. */
export interface ContextRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Something a person points at when they talk to the AI: an element on screen, a media, a teammate… */
export interface ContextItem {
  id: string;
  /** `element`, `media`, `library`, `member`… Free: an unknown kind is shown and sent as it is. */
  kind: string;
  label: string;
  detail?: string;
  keywords?: ReadonlyArray<string>;
  /** One or two letters, when there is no picture. */
  mono?: string;
  thumbnail?: string;
  /** Part of a sound or a video, in seconds. */
  range?: ContextRange;
  region?: ContextRegion;
  data?: Readonly<Record<string, unknown>>;
}

export interface ContextSource {
  id: string;
  label: string;
  /** Asked again each time the menu opens, so what is on screen is what is there now. */
  items?: ReadonlyArray<ContextItem> | (() => ReadonlyArray<ContextItem>);
  /** For what lives on a server. Its answers are kept in the order given. */
  search?: (
    query: string,
    options: { signal: AbortSignal; limit: number }
  ) => Promise<ReadonlyArray<ContextItem>> | ReadonlyArray<ContextItem>;
  /** At most this many before the person filters on this source. */
  limit?: number;
}

export interface ContextGroup {
  id: string;
  label: string;
  items: ReadonlyArray<ContextItem>;
}

export const contextKey = (item: Pick<ContextItem, 'id' | 'kind'>): string =>
  `${item.kind}:${item.id}`;
