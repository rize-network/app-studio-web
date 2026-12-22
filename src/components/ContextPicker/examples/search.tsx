import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { TextField } from '../../Form/TextField/TextField';
import { ContextPicker } from '../ContextPicker';
import { useContextOptions } from '../useContextOptions';

const people = [
  { id: 'ada', kind: 'member', label: 'Ada Lovelace', detail: 'Engineering' },
  { id: 'grace', kind: 'member', label: 'Grace Hopper', detail: 'Research' },
  { id: 'alan', kind: 'member', label: 'Alan Turing', detail: 'Research' },
];
const sources = [{ id: 'team', label: 'Team', items: people }];

export const SearchDemo = () => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState('nobody yet');
  const { groups, items } = useContextOptions({ sources, query, open: true });
  const onKeyDown = (event: React.KeyboardEvent) => {
    const { key } = event;
    const step = Number(key === 'ArrowDown') - Number(key === 'ArrowUp');
    if (step) event.preventDefault();
    if (items[active + step]) setActive(active + step);
    if (key === 'Enter' && items[active]) setPicked(items[active].label);
  };
  return (
    <Vertical gap={8} width="100%" maxWidth={320}>
      <TextField
        label="Mention someone"
        placeholder="Name or team"
        aria-controls="people"
        aria-activedescendant={items.length ? `people-${active}` : undefined}
        value={query}
        onKeyDown={onKeyDown}
        onChange={(value) => {
          setQuery(value);
          setActive(0);
        }}
      />
      <ContextPicker
        listId="people"
        sources={sources}
        groups={groups}
        activeIndex={active}
        onActivate={setActive}
        onSelect={(item) => setPicked(item.label)}
        labels={{ list: 'Team members', empty: 'Nobody has this name' }}
      />
      <Text role="status">Mentioned: {picked}</Text>
    </Vertical>
  );
};
