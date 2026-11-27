import React from 'react';
import { AlertView } from './Alert/Alert.view';
import { AlertProps } from './Alert/Alert.props';
import { useDesignSystemComponentLayers } from 'src/design-system/theme';
// Definition of the AlertComponent functional component with props.
const AlertComponent = (props: AlertProps) => {
  const { props: mergedProps, themeViews } = useDesignSystemComponentLayers(
    'alert',
    props
  );
  return <AlertView {...mergedProps} themeViews={themeViews} />;
};
// Exporting the AlertComponent as 'Alert' for use in other parts of the application.
export const Alert = AlertComponent;
