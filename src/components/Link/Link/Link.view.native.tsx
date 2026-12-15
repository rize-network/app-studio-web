/**
 * LinkView (React Native) – uses RN's Linking for external URLs.
 * - For external links: pressing opens the URL via Linking.openURL.
 * - For internal links: calls `onPress` (the host app wires it to its
 *   navigation library – react-navigation, expo-router, etc.).
 * - Falls back to underlined-by-default since hover does not apply on RN.
 */

import React from 'react';
import { Linking } from 'react-native';
import { Horizontal } from 'app-studio';
import { ExternalLinkIcon } from '../../Icon/Icon';
import { useLinkAdapter } from './Link.adapter';
import { LinkViewProps } from './Link.props';
import { IconSizes, LinkActiveStyles } from './Link.style';

const LinkView = React.forwardRef<any, LinkViewProps>(
  (
    {
      children,
      to = '/',
      href,
      iconSize = 'sm',
      underline = 'default',
      isExternal = false,
      isActive = false,
      views = { icon: {}, text: {} },
      onPress,
      onNavigate,
      adapter: propAdapter,
      accessibilityState,
      isHovered,
      setIsHovered,
      ...props
    },
    ref
  ) => {
    const contextAdapter = useLinkAdapter();
    const adapter = propAdapter ?? contextAdapter;
    const textDecoration =
      underline === 'underline' || underline === 'hover' ? 'underline' : 'none';

    const url = href ?? to;
    const handlePress = (e?: any) => {
      if ((isExternal || href) && typeof url === 'string') {
        Linking.openURL(url).catch(() => {
          /* swallow – host may want to handle this */
        });
        return;
      }
      onPress?.(e);
      if (e?.defaultPrevented) return;
      if (onNavigate) {
        onNavigate(to, e);
      } else {
        adapter?.navigate?.(to, e);
      }
    };

    return (
      <Horizontal
        ref={ref}
        onPress={handlePress}
        gap={3}
        alignItems="center"
        flexWrap="nowrap"
        textDecorationLine={textDecoration}
        accessibilityState={
          isActive
            ? { ...accessibilityState, selected: true }
            : accessibilityState
        }
        {...(isActive ? { ...LinkActiveStyles, ...views.active } : {})}
        {...views.text}
        {...props}
      >
        {children}
        {isExternal && <ExternalLinkIcon widthHeight={IconSizes[iconSize]} />}
      </Horizontal>
    );
  }
);
LinkView.displayName = 'LinkView';
export default LinkView;
