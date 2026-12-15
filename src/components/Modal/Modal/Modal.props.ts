import React from 'react';
import { Elevation } from '../../../utils/elevation';
import { Shadow, ViewProps } from 'app-studio';
import { CloseButtonPosition, Position, Shape, Size } from './Modal.type';
// Defines the properties available for the Modal component, extending `ViewProps` but omitting its `size` property.
export interface ModalProps
  extends Omit<ViewProps, 'size' | 'shadow' | 'position'> {
  // Specifies the color of the close button.
  buttonColor?: string;
  // Determines the size of the close button icon.
  iconSize?: Size;
  // Defines the overall shape style of the modal container.
  shape?: Shape;
  // Indicates whether the modal should occupy the full screen.
  isFullScreen?: boolean;
  // Sets the position of the close button within the modal.
  buttonPosition?: CloseButtonPosition;
  // Callback function triggered when the modal is requested to close.
  onClose?: () => void;
  // Applies a blur effect to the modal's background overlay.
  blur?: number;
  // Controls the visibility state of the modal.
  isOpen?: boolean;
  // If true, prevents the modal from closing when clicking outside or pressing escape.
  isClosePrevented?: boolean;
  // Specifies the position of the modal on the screen.
  position?: Position;
  // Defines the shadow style or elevation applied to the modal container.
  shadow?: Shadow | Elevation | ViewProps;
  // Optional identifier used by modal registries / dynamic-modal renderers.
  id?: string;
  // Optional title rendered by modal registries / dynamic-modal renderers.
  title?: string;
  /** Disable enter/exit motion animations for this modal. */
  disableMotion?: boolean;
}
// Describes the structure of the Modal component, including its sub-components.
export interface ModalType extends React.FunctionComponent<ModalProps> {
  // Represents the modal overlay component.
  Overlay: React.FC<OverlayProps>;
  // Represents the modal content container component.
  Container: React.FC<ContainerProps>;
  // Represents the modal header component.
  Header: React.FC<HeaderProps>;
  // Represents the modal body component.
  Body: React.FC<BodyProps>;
  // Represents the modal footer component.
  Footer: React.FC<FooterProps>;
  // Represents the modal layout management component.
  Layout: React.FC<ModalLayoutProps>;
}
// Defines the properties for the modal's overlay component.
export interface OverlayProps extends Omit<ViewProps, 'position' | 'isOpen'> {
  // Content to be rendered inside the overlay.
  children?: React.ReactNode;
  // Applies a blur effect to the overlay background.
  blur?: number;
  // Determines if the overlay is visible.
  isOpen: boolean;
  /** Accessible name for the dialog on web. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  // If true, prevents the overlay from closing the modal on click.
  isClosePrevented?: boolean;
  // Specifies the positioning strategy for the overlay.
  position?: Position;
  // Indicates whether the overlay should cover the full screen.
  isFullScreen?: boolean;
  // Callback function to be executed when the overlay should trigger a close action.
  onClose: () => void;
  /** Disable enter/exit motion animations for this modal overlay. */
  disableMotion?: boolean;
}
// Defines the properties for the modal's header component.
export interface HeaderProps extends Omit<ViewProps, 'size'> {
  // Optional styling properties for nested view components within the header.
  views?: {
    // Styling properties for the header's container view.
    container?: ViewProps;
    // Styling properties for the header's main view.
    header?: ViewProps;
  };
  // Specifies the color of the close button in the header.
  buttonColor?: string;
  // Determines the size of the close button icon in the header.
  iconSize?: Size;
  // Content to be rendered inside the header.
  children?: React.ReactNode;
  // Sets the position of the close button within the header.
  buttonPosition?: CloseButtonPosition;
  // Size of the close button icon; alias of `iconSize` (wins when both are
  // provided).
  buttonSize?: Size;
  /** Accessible name for the header close button. */
  closeButtonLabel?: string;
  // Optional variant override forwarded by callers (tests/examples).
  variant?: string;
  // Callback function triggered when the header's close button is activated.
  onClose?: () => void;
}
// Defines properties for managing modal layouts and their visibility.
export interface ModalLayoutProps {
  // A map of modal names to their corresponding React functional components.
  modals: { [x: string]: React.FC<any> };
  // Callback function invoked when a modal is requested to be shown.
  onShow?: (name: string, props?: any) => void;
  // Callback function invoked when a modal is requested to be hidden.
  onHide?: (name?: string, props?: any) => void;
}
// Defines the properties for the modal's main content container.
export interface ContainerProps
  extends Omit<ViewProps, 'size' | 'position' | 'shadow'> {
  // Optional styling properties for nested view components within the container.
  views?: {
    // Styling properties for the container's main view.
    container?: ViewProps;
  };
  // Content to be rendered inside the container.
  children: React.ReactNode;
  // Defines the shape style of the container.
  shape?: Shape;
  // Indicates whether the container should expand to full screen.
  isFullScreen?: boolean;
  // Controls the open/closed state of the modal container.
  isOpen?: boolean;
  // Callback to close the modal container.
  onClose?: () => void;
  // If true, prevents the container from closing the modal on outside click.
  isClosePrevented?: boolean;
  // Blur effect applied to the modal backdrop.
  blur?: number;
  // Optional variant override forwarded by callers (tests/examples).
  variant?: string;
  // Optional close-button color override forwarded by callers.
  buttonColor?: any;
  // Optional close-button position override forwarded by callers.
  buttonPosition?: CloseButtonPosition;
  // Specifies the directional position of the modal on screen.
  position?: Position;
  // Defines the shadow style or elevation applied to the container.
  shadow?: Shadow | Elevation | ViewProps;
  /** Disable enter/exit motion animations for this modal container. */
  disableMotion?: boolean;
}
// Defines the properties for the modal's body content area.
export interface BodyProps extends ViewProps {
  children?: React.ReactNode;
  // Optional styling properties for nested view components within the body.
  views?: {
    // Styling properties for the body's main view.
    view?: ViewProps;
  };
  // Optional close-button color override forwarded by callers (tests/examples).
  buttonColor?: any;
  // Optional variant override forwarded by callers.
  variant?: string;
}
// Defines the properties for the modal's footer component.
export interface FooterProps extends ViewProps {
  children?: React.ReactNode;
  // Optional styling properties for nested view components within the footer.
  views?: {
    // Styling properties for the footer's container view.
    container?: ViewProps;
  };
}
