import React from 'react';
import { DisclosureView } from './Disclosure/Disclosure.view';
import type { DisclosureProps } from './Disclosure/Disclosure.props';

export const Disclosure: React.FC<DisclosureProps> = (props) => (
  <DisclosureView {...props} />
);

export type {
  DisclosureChevronPosition,
  DisclosureProps,
  DisclosureVariant,
} from './Disclosure/Disclosure.props';
