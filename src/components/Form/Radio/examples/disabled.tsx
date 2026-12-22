import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Radio } from '../Radio';
import { RadioGroup } from '../RadioGroup';

export const DisabledRadio = () => {
  const [delivery, setDelivery] = useState('standard');
  return (
    <Vertical gap={16} width="100%" maxWidth={360}>
      <RadioGroup
        label="Delivery"
        name="delivery"
        value={delivery}
        onChange={setDelivery}
      >
        <Radio value="standard" label="Standard" />
        <Radio value="express" label="Express" />
        <Radio
          value="same-day"
          label="Same day"
          infoText="Not available for your address"
          isDisabled
        />
      </RadioGroup>
      <Text role="status">Selected: {delivery}</Text>
    </Vertical>
  );
};
