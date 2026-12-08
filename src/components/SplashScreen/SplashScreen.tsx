/**
 * SplashScreen — a cross-platform launch/loading overlay.
 *
 * Reworks the original app-demo SplashLayout (React Native only, driven by
 * `react-native-bootsplash` + `react-native-animatable`) into a dependency-free
 * component that works on web and native. It animates out through app-studio's
 * unified `Presence` component, so the same exit transition works on web and
 * native. Drive it either with the shared
 * `useSplashStore` (call `setSplashLoaded()` when ready) or the controlled
 * `isLoaded` prop.
 */
import React, { useEffect, useState } from 'react';
import { Center, Vertical, Image, Presence, isBrowser } from 'app-studio';
import { Loader } from '../Loader/Loader';
import { useSplashStore } from './SplashScreen.store';
import { SplashScreenProps } from './SplashScreen.types';

export const SplashScreen: React.FC<SplashScreenProps> = ({
  logo,
  logoSrc,
  loader,
  showLoader = true,
  duration = 600,
  isLoaded,
  onHidden,
  backgroundColor = 'color-white',
  children,
  ...props
}) => {
  const storeLoaded = useSplashStore((state) => state.loaded);
  const loaded = isLoaded !== undefined ? isLoaded : storeLoaded;

  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (loaded) setVisible(false);
  }, [loaded]);

  // `position: fixed` pins to the viewport on web; native has no `fixed`, so
  // fall back to `absolute` (the splash is expected to mount at the app root).
  const position = (isBrowser() ? 'fixed' : 'absolute') as any;

  const logoNode =
    logo ??
    (logoSrc ? (
      <Image src={logoSrc} width={120} height={120} alt="logo" />
    ) : null);

  return (
    <Presence
      show={visible}
      exit={{ from: { opacity: 0 }, duration }}
      onExited={onHidden}
    >
      <Center
        position={position}
        top={0}
        left={0}
        right={0}
        bottom={0}
        zIndex={9999}
        backgroundColor={backgroundColor}
        {...props}
      >
        <Vertical alignItems="center" gap={24}>
          {logoNode}
          {showLoader && (loader ?? <Loader />)}
        </Vertical>
        {children}
      </Center>
    </Presence>
  );
};
