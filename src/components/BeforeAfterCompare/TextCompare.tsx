import React, { useMemo } from 'react';
import { Horizontal, Vertical, View } from 'app-studio';
import { diffWords } from './diffWords';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface TextBlock {
  id: string;
  text: string;
  /** Shown to those who hear the page: "Titre", "Paragraphe 2". */
  label?: string;
}

export type BlockDecision = 'accepted' | 'kept';

export interface TextDiffProps {
  before: string;
  after: string;
  style?: React.CSSProperties;
}

/** One text with its changes in place. */
export const TextDiff: React.FC<TextDiffProps> = ({ before, after, style }) => {
  const parts = useMemo(() => diffWords(before, after), [before, after]);
  return (
    <span data-text-diff="" style={{ whiteSpace: 'pre-wrap', ...style }}>
      {parts.map((part, index) =>
        part.type === 'same' ? (
          <React.Fragment key={index}>{part.text}</React.Fragment>
        ) : part.type === 'removed' ? (
          <del
            key={index}
            style={{
              background: 'var(--diff-removed, rgba(220, 38, 38, .16))',
              textDecorationThickness: '0.07em',
              borderRadius: 3,
            }}
          >
            {part.text}
          </del>
        ) : (
          <ins
            key={index}
            style={{
              background: 'var(--diff-added, rgba(22, 163, 74, .2))',
              textDecorationThickness: '0.07em',
              borderRadius: 3,
            }}
          >
            {part.text}
          </ins>
        )
      )}
    </span>
  );
};

export interface TextCompareLabels {
  accept: string;
  keep: string;
  undo: string;
}

const LABELS: TextCompareLabels = {
  accept: 'Accept',
  keep: 'Keep the original',
  undo: 'Undo this choice',
};

export interface TextCompareProps {
  before: ReadonlyArray<TextBlock>;
  after: ReadonlyArray<TextBlock>;
  decisions: Readonly<Record<string, BlockDecision | undefined>>;
  onDecide: (blockId: string, decision: BlockDecision | undefined) => void;
  labels?: Partial<TextCompareLabels>;
  /** To keep the look of the document: a title stays a title. */
  renderBlock?: (block: TextBlock, content: React.ReactNode) => React.ReactNode;
}

/** The blocks that change, each with its own decision. */
export const TextCompare: React.FC<TextCompareProps> = ({
  before,
  after,
  decisions,
  onDecide,
  labels: given,
  renderBlock = (_block, content) => content,
}) => {
  const labels = { ...LABELS, ...given };
  return (
    <Vertical gap={14}>
      {before.map((block) => {
        const next = after.find((entry) => entry.id === block.id);
        const changed = next !== undefined && next.text !== block.text;
        const decision = decisions[block.id];
        const content = !changed ? (
          block.text
        ) : decision ? (
          decision === 'accepted' ? (
            next.text
          ) : (
            block.text
          )
        ) : (
          <TextDiff before={block.text} after={next.text} />
        );
        return (
          <Vertical
            key={block.id}
            role={changed ? 'group' : undefined}
            aria-label={changed ? block.label : undefined}
            data-diff-block={changed ? decision ?? 'pending' : undefined}
            gap={8}
          >
            {renderBlock(block, content)}
            {changed ? (
              <Horizontal gap={6}>
                {(decision
                  ? [{ to: undefined, label: labels.undo }]
                  : [
                      { to: 'accepted' as const, label: labels.accept },
                      { to: 'kept' as const, label: labels.keep },
                    ]
                ).map(({ to, label }) => (
                  <View
                    key={label}
                    as="button"
                    type="button"
                    onClick={() => onDecide(block.id, to)}
                    height={34}
                    padding="0 12px"
                    border="1px solid"
                    borderColor="theme-border"
                    borderRadius={9}
                    fontFamily={INHERITED_FONT}
                    fontSize={13}
                    fontWeight={600}
                    cursor="pointer"
                    color={to === 'accepted' ? 'theme-surface' : 'theme-text'}
                    backgroundColor={
                      to === 'accepted' ? 'theme-text' : 'theme-surface'
                    }
                  >
                    {label}
                  </View>
                ))}
              </Horizontal>
            ) : null}
          </Vertical>
        );
      })}
    </Vertical>
  );
};
