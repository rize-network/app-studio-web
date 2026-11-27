import { useState } from 'react';
export const useAvatarState = (src?: string) => {
  const [failedSrc, setFailedSrc] = useState<string>();
  return {
    imageError: src !== undefined && failedSrc === src,
    onImageError: () => setFailedSrc(src),
  };
};
