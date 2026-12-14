/**
 * FieldContainer Component
 *
 * Renders a container for a form field with helper text and error handling
 * according to the design guidelines.
 */

import React from 'react';

import { HelperText } from '../HelperText/HelperText';

import { ContainerProps } from './FieldContainer/FieldContainer.props';
import { Text, Vertical } from 'app-studio';
import {
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';

export const FieldContainer = React.forwardRef<HTMLDivElement, ContainerProps>(
  ({ children, helperText, error = false, errorId, views, ...props }, ref) => {
    const { reduced, transition } = useComponentMotion();
    return (
      <Vertical
        ref={ref}
        gap={4}
        position="relative"
        width="100%"
        boxSizing="border-box"
        marginVertical={0}
        {...props}
        {...views?.container}
      >
        {children}

        {!error && helperText && (
          <HelperText marginTop={0} {...views?.helperText}>
            {helperText}
          </HelperText>
        )}

        {error && (
          <Text
            id={errorId}
            fontSize="11px"
            lineHeight="16px"
            marginTop={0}
            marginHorizontal={0}
            fontWeight="500"
            color="theme-error"
            transition={transition('fast')}
            enter={reduced ? undefined : OVERLAY_MOTION.feedbackEnter}
            {...views?.error}
          >
            {error}
          </Text>
        )}
      </Vertical>
    );
  }
);

FieldContainer.displayName = 'FieldContainer';
