import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Radio } from '../Radio';
import { RadioGroup } from '../RadioGroup';

const prices: Record<string, string> = {
  solo: '$9 per month, for one person',
  team: '$24 per month, up to 10 people',
  company: '$79 per month, no limit',
};

export const ControlledRadioGroup = () => {
  const [plan, setPlan] = useState('team');
  return (
    <Vertical gap={16} width="100%" maxWidth={360}>
      <RadioGroup label="Plan" name="plan" value={plan} onChange={setPlan}>
        <Radio value="solo" label="Solo" />
        <Radio value="team" label="Team" />
        <Radio value="company" label="Company" />
      </RadioGroup>
      <Text role="status">{prices[plan]}</Text>
    </Vertical>
  );
};
