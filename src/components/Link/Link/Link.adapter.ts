import React, { createContext, useContext } from 'react';

export interface LinkAdapter {
  /**
   * Optional React hook returning whether the current tree is inside a router context.
   * Defaults to `true` when `useNavigate` or `useHref` is supplied.
   */
  useInRouterContext?: () => boolean;
  /**
   * Optional React hook resolving a target path (`to`) to an `href` string.
   */
  useHref?: (to: string) => string;
  /**
   * Optional React hook returning a client-side navigation function.
   */
  useNavigate?: () => (to: string) => void;
  /**
   * Non-hook client-side navigation handler (e.g. `history.push` or `router.navigate`).
   */
  navigate?: (to: string, event?: unknown) => void;
  /**
   * Non-hook href resolver for a target `to` string.
   */
  resolveHref?: (to: string) => string;
  /**
   * Optional custom anchor/link component (e.g. React Router's `<Link>` or Next `<Link>`).
   */
  component?: React.ComponentType<any>;
}

const LINK_ADAPTER_CONTEXT_KEY = Symbol.for(
  '@app-studio/components/link-adapter-context/v1'
);
const LINK_ADAPTER_REGISTRY_KEY = Symbol.for(
  '@app-studio/components/link-adapter-registry/v1'
);

type GlobalWithLinkAdapter = typeof globalThis & {
  [LINK_ADAPTER_CONTEXT_KEY]?: React.Context<LinkAdapter | null>;
  [LINK_ADAPTER_REGISTRY_KEY]?: { adapter: LinkAdapter | null };
};

function getLinkAdapterContext(): React.Context<LinkAdapter | null> {
  const host = globalThis as GlobalWithLinkAdapter;
  if (!host[LINK_ADAPTER_CONTEXT_KEY]) {
    host[LINK_ADAPTER_CONTEXT_KEY] = createContext<LinkAdapter | null>(null);
  }
  return host[LINK_ADAPTER_CONTEXT_KEY];
}

function getRegistryState(): { adapter: LinkAdapter | null } {
  const host = globalThis as GlobalWithLinkAdapter;
  if (!host[LINK_ADAPTER_REGISTRY_KEY]) {
    host[LINK_ADAPTER_REGISTRY_KEY] = { adapter: null };
  }
  return host[LINK_ADAPTER_REGISTRY_KEY];
}

export const registerLinkAdapter = (adapter: LinkAdapter | null): void => {
  getRegistryState().adapter = adapter;
};

export const clearLinkAdapter = (): void => {
  getRegistryState().adapter = null;
};

export const getRegisteredLinkAdapter = (): LinkAdapter | null =>
  getRegistryState().adapter;

export const useLinkAdapter = (): LinkAdapter | null => {
  const ctx = useContext(getLinkAdapterContext());
  return ctx ?? getRegisteredLinkAdapter();
};

export interface LinkAdapterProviderProps {
  adapter: LinkAdapter | null;
  children: React.ReactNode;
}

export const LinkAdapterProvider: React.FC<LinkAdapterProviderProps> = ({
  adapter,
  children,
}) => {
  const Context = getLinkAdapterContext();
  return React.createElement(Context.Provider, { value: adapter }, children);
};
