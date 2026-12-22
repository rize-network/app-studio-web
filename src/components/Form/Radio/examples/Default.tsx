/**
 * Default Radio Example
 */

import React from 'react';
import { Radio } from '../Radio';

export const DefaultRadio = () => (
  <Radio
    name="contact-by"
    value="email"
    label="Email"
    infoText="We answer within one day"
  />
);
