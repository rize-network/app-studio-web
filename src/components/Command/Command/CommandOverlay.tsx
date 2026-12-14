import React from 'react';
import { Presence, View } from 'app-studio';
import { MotionScope, OVERLAY_MOTION } from 'src/design-system/motion';

/**
 * CommandOverlay (web) — full-screen fixed backdrop that centers the palette.
 * Clicking the backdrop (but not the palette) closes.
 */
export const CommandOverlay: React.FC<{
  open?: boolean;
  disableMotion?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  [key: string]: any;
}> = ({ open = true, disableMotion, onClose, children, ...props }) => (
  <MotionScope disableMotion={disableMotion}>
    <Presence
      show={open}
      enter={OVERLAY_MOTION.backdropEnter}
      exit={OVERLAY_MOTION.backdropExit}
      unmountOnExit
    >
      <View
        role="dialog"
        aria-modal="true"
        data-state={open ? 'open' : 'closed'}
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        display="flex"
        alignItems="center"
        justifyContent="center"
        backgroundColor="color-dark-50-240"
        zIndex={9999}
        onClick={(e: any) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
        {...props}
      >
        {children}
      </View>
    </Presence>
  </MotionScope>
);
