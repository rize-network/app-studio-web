import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Vertical, View } from 'app-studio';
import type { ContextRange } from '../ContextPicker';
import { MediaCompare, type MediaCompareLabels } from './MediaCompare';
import {
  RevisionBar,
  type CompareView,
  type RevisionBarLabels,
  type RevisionBarProps,
  type RevisionVariant,
} from './RevisionBar';
import {
  SplitCompare,
  useHoldBefore,
  type SplitCompareLabels,
} from './SplitCompare';
import {
  TextCompare,
  type BlockDecision,
  type TextBlock,
  type TextCompareLabels,
  type TextCompareProps,
} from './TextCompare';

export interface CompareVariant<Value> extends RevisionVariant {
  value: Value;
}

export interface CompareResult {
  variantId: string;
  /** For a text: the blocks to change. The others keep their words. */
  acceptedBlocks?: string[];
}

/** Every word it can show. `before`, `after` and `keep` are said in several places. */
export type BeforeAfterCompareLabels = RevisionBarLabels &
  SplitCompareLabels &
  TextCompareLabels &
  MediaCompareLabels;

interface CommonProps
  extends Pick<
    RevisionBarProps,
    'stale' | 'onRebase' | 'onAnother' | 'busy' | 'notice'
  > {
  labels?: Partial<BeforeAfterCompareLabels>;
  selectedId?: string;
  onSelectVariant?: (id: string) => void;
  onApply: (result: CompareResult) => void;
  onKeep: () => void;
  onRefine?: (variantId: string) => void;
  /** Where it starts. A picture starts split; its new words are read better on `after`. */
  defaultView?: CompareView;
}

export type BeforeAfterCompareProps = CommonProps &
  (
    | {
        kind: 'image';
        before: string;
        variants: ReadonlyArray<CompareVariant<string>>;
        alt?: string;
      }
    | {
        kind: 'text';
        before: ReadonlyArray<TextBlock>;
        variants: ReadonlyArray<CompareVariant<ReadonlyArray<TextBlock>>>;
        renderBlock?: TextCompareProps['renderBlock'];
      }
    | {
        kind: 'audio' | 'video';
        before: string;
        variants: ReadonlyArray<CompareVariant<string>>;
        range?: ContextRange;
        afterStart?: number;
      }
    | {
        /** A 3D scene, a level, a page: rendered by the app, one next to the other or one at a time. */
        kind: 'custom';
        before: unknown;
        variants: ReadonlyArray<CompareVariant<unknown>>;
        render: (value: unknown, side: 'before' | 'after') => React.ReactNode;
      }
  );

const FIRST_VIEW: Record<BeforeAfterCompareProps['kind'], CompareView> = {
  image: 'split',
  text: 'after',
  audio: 'after',
  video: 'after',
  custom: 'split',
};

const Picture: React.FC<{ src: string; alt: string }> = ({ src, alt }) => (
  <img
    src={src}
    alt={alt}
    draggable={false}
    style={{ display: 'block', width: '100%', height: 'auto' }}
  />
);

/** An AI proposal, next to what it would replace. Nothing changes until it is applied. */
export const BeforeAfterCompare: React.FC<BeforeAfterCompareProps> = (
  props
) => {
  const {
    kind,
    selectedId,
    onSelectVariant,
    onApply,
    onKeep,
    onRefine,
    stale,
    onRebase,
    onAnother,
    busy,
    notice,
    labels,
    defaultView,
  } = props;
  const variants: ReadonlyArray<CompareVariant<unknown>> = props.variants;
  const [ownId, setOwnId] = useState<string>();
  const [view, setView] = useState<CompareView>(
    defaultView ?? FIRST_VIEW[kind]
  );
  const [decisions, setDecisions] = useState<
    Record<string, BlockDecision | undefined>
  >({});
  const variant =
    variants.find((entry) => entry.id === (selectedId ?? ownId)) ?? variants[0];
  const root = useRef<HTMLDivElement>(null);
  const held = useHoldBefore(kind === 'custom' || kind === 'video', root);

  // The words, not the array: a parent often writes it again on each render.
  const original = props.kind === 'text' ? JSON.stringify(props.before) : '';
  useEffect(() => setDecisions({}), [variant?.id, original]);

  const changed = useMemo(() => {
    if (props.kind !== 'text' || !variant) return [];
    const after = variant.value as ReadonlyArray<TextBlock>;
    return props.before
      .filter((block) => {
        const next = after.find((entry) => entry.id === block.id);
        return next !== undefined && next.text !== block.text;
      })
      .map((block) => block.id);
  }, [props.kind, props.before, variant]);

  if (!variant) return null;

  const body = () => {
    switch (props.kind) {
      case 'image':
        return (
          <SplitCompare
            view={view}
            labels={labels}
            before={<Picture src={props.before} alt={props.alt ?? ''} />}
            after={
              <Picture src={variant.value as string} alt={props.alt ?? ''} />
            }
          />
        );
      case 'text':
        return (
          <TextCompare
            before={props.before}
            after={variant.value as ReadonlyArray<TextBlock>}
            decisions={decisions}
            onDecide={(id, decision) =>
              setDecisions((prev) => ({ ...prev, [id]: decision }))
            }
            renderBlock={props.renderBlock}
            labels={labels}
          />
        );
      case 'audio':
      case 'video':
        return (
          <MediaCompare
            kind={props.kind}
            before={props.before}
            after={variant.value as string}
            side={held || view === 'before' ? 'before' : 'after'}
            range={props.range}
            afterStart={props.afterStart}
            labels={labels}
          />
        );
      case 'custom': {
        const shown = held ? 'before' : view;
        return (
          <View
            display="grid"
            gap={2}
            style={{
              gridTemplateColumns:
                shown === 'split' ? 'repeat(2, minmax(0, 1fr))' : '1fr',
            }}
          >
            {shown !== 'after' ? props.render(props.before, 'before') : null}
            {shown !== 'before' ? props.render(variant.value, 'after') : null}
          </View>
        );
      }
    }
  };

  return (
    <Vertical ref={root} data-before-after={kind} gap={10} minWidth={0}>
      {body()}
      <RevisionBar
        variants={variants}
        selectedId={variant.id}
        onSelectVariant={(id) => {
          setOwnId(id);
          onSelectVariant?.(id);
        }}
        view={view}
        views={
          kind === 'text'
            ? []
            : kind === 'image' || kind === 'custom'
            ? ['before', 'split', 'after']
            : ['before', 'after']
        }
        onViewChange={setView}
        onAnother={onAnother}
        onRefine={onRefine && (() => onRefine(variant.id))}
        onKeep={onKeep}
        onApply={() =>
          onApply({
            variantId: variant.id,
            ...(kind === 'text'
              ? {
                  // Applying takes every block that was not refused.
                  acceptedBlocks: changed.filter(
                    (id) => decisions[id] !== 'kept'
                  ),
                }
              : {}),
          })
        }
        stale={stale}
        onRebase={onRebase}
        busy={busy}
        notice={notice}
        labels={labels}
      />
    </Vertical>
  );
};
