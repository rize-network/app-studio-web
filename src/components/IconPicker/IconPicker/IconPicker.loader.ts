import type { IconLoader } from '../../Icon/Icon';

// The picker lists Lucide names, so it knows where to find every glyph. The map
// is only fetched when a picker shows an icon, and each glyph is its own chunk:
// importing the library does not pull in the icon set.
export const loadLucideIcon: IconLoader = async (name) => {
  const { default: dynamicIconImports } = await import(
    'lucide-react/dynamicIconImports'
  );
  const load = dynamicIconImports[name as keyof typeof dynamicIconImports];
  return load?.();
};
