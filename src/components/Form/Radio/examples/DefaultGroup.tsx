/**
 * Default RadioGroup Example
 */

import React from 'react';
import { Radio, RadioGroup } from '../';

export const DefaultRadioGroup = () => (
  <RadioGroup label="How should we contact you?" name="contact">
    <Radio value="email" label="Email" />
    <Radio value="phone" label="Phone" />
    <Radio value="post" label="Post" />
  </RadioGroup>
);
