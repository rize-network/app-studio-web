export function extractStaticStyles(
  code: string,
  id: string
): { code: string; css: string } | undefined;
export function appStudioStaticStyles(): import('vite').Plugin;
