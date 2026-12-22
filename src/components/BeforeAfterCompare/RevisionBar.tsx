import React from 'react';
import { Horizontal, Text, View } from 'app-studio';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export type CompareView = 'before' | 'split' | 'after';

export interface RevisionVariant {
  id: string;
  label: string;
  /** Two colours at most, or a picture, to tell the variants apart. */
  swatches?: ReadonlyArray<string>;
  thumbnail?: string;
}

export interface RevisionBarLabels {
  before: string;
  split: string;
  after: string;
  variants: string;
  views: string;
  another: string;
  refine: string;
  keep: string;
  apply: string;
  stale: string;
  rebase: string;
}

export const REVISION_LABELS: RevisionBarLabels = {
  before: 'Before',
  split: 'Split',
  after: 'After',
  variants: 'Versions',
  views: 'Compare',
  another: 'Another version',
  refine: 'Refine',
  keep: 'Keep the original',
  apply: 'Apply',
  stale: 'The original has changed since this proposal.',
  rebase: 'Redo',
};

export interface RevisionBarProps {
  variants?: ReadonlyArray<RevisionVariant>;
  selectedId?: string;
  onSelectVariant?: (id: string) => void;
  view?: CompareView;
  /** The views offered, in order. Empty: no switch, for a text that shows both at once. */
  views?: ReadonlyArray<CompareView>;
  onViewChange?: (view: CompareView) => void;
  /** One more variant, made on demand: a picture takes time to compute. */
  onAnother?: () => void;
  onRefine?: () => void;
  onKeep: () => void;
  onApply: () => void;
  /** The original is no longer the one the proposal was made from: applying it would lose what was done since. */
  stale?: boolean;
  onRebase?: () => void;
  busy?: boolean;
  /** Said as it is, such as "Local filter, no AI". */
  notice?: React.ReactNode;
  labels?: Partial<RevisionBarLabels>;
}

const BarButton: React.FC<
  React.ComponentProps<typeof View> & {
    chosen?: boolean;
    primary?: boolean;
  }
> = ({ chosen = false, primary = false, children, ...props }) => (
  <View
    as="button"
    type="button"
    display="inline-flex"
    alignItems="center"
    gap={7}
    height={40}
    padding="0 13px"
    flexShrink={0}
    border="1px solid"
    borderColor={chosen ? 'theme-text' : 'transparent'}
    borderRadius={10}
    fontFamily={INHERITED_FONT}
    fontSize={14}
    fontWeight={600}
    whiteSpace="nowrap"
    cursor="pointer"
    color={primary ? 'theme-surface' : 'theme-text'}
    backgroundColor={primary ? 'theme-text' : 'transparent'}
    _hover={primary ? undefined : { backgroundColor: 'color-gray-100' }}
    _disabled={{ opacity: 0.45, cursor: 'default' }}
    {...props}
  >
    {children}
  </View>
);

/** The decision that ends every AI edit: compare, choose, refine, keep or apply. */
export const RevisionBar: React.FC<RevisionBarProps> = ({
  variants = [],
  selectedId,
  onSelectVariant,
  view = 'after',
  views = ['before', 'split', 'after'],
  onViewChange,
  onAnother,
  onRefine,
  onKeep,
  onApply,
  stale = false,
  onRebase,
  busy = false,
  notice,
  labels: given,
}) => {
  const labels = { ...REVISION_LABELS, ...given };
  return (
    <View data-revision-bar="" minWidth={0}>
      {stale || notice ? (
        <Horizontal
          role="status"
          alignItems="center"
          justifyContent="space-between"
          gap={10}
          padding="8px 12px"
          borderBottom="1px solid"
          borderColor="theme-border"
        >
          <Text fontSize={13} color="theme-text">
            {stale ? labels.stale : notice}
          </Text>
          {stale && onRebase ? (
            <BarButton onClick={onRebase} disabled={busy}>
              {labels.rebase}
            </BarButton>
          ) : null}
        </Horizontal>
      ) : null}
      <Horizontal
        role="group"
        aria-label={labels.views}
        alignItems="center"
        gap={6}
        padding={5}
        flexWrap="wrap"
      >
        {views.length > 1 ? (
          <Horizontal
            gap={2}
            padding={3}
            borderRadius={11}
            backgroundColor="color-gray-100"
          >
            {views.map((id) => (
              <BarButton
                key={id}
                aria-pressed={view === id}
                onClick={() => onViewChange?.(id)}
                height={34}
                color={view === id ? 'theme-text' : 'theme-muted'}
                backgroundColor={view === id ? 'theme-surface' : 'transparent'}
              >
                {labels[id]}
              </BarButton>
            ))}
          </Horizontal>
        ) : null}
        {variants.length > 1 ? (
          <Horizontal role="group" aria-label={labels.variants} gap={2}>
            {variants.map((variant) => (
              <BarButton
                key={variant.id}
                chosen={variant.id === selectedId}
                aria-pressed={variant.id === selectedId}
                onClick={() => onSelectVariant?.(variant.id)}
              >
                {variant.thumbnail ? (
                  <View
                    as="img"
                    src={variant.thumbnail}
                    alt=""
                    width={24}
                    height={24}
                    borderRadius={6}
                    style={{ objectFit: 'cover' }}
                  />
                ) : variant.swatches?.length ? (
                  <View
                    width={16}
                    height={16}
                    borderRadius={5}
                    aria-hidden="true"
                    style={{
                      background:
                        variant.swatches.length > 1
                          ? `linear-gradient(135deg, ${variant.swatches[0]} 50%, ${variant.swatches[1]} 50%)`
                          : variant.swatches[0],
                    }}
                  />
                ) : null}
                {variant.label}
              </BarButton>
            ))}
          </Horizontal>
        ) : null}
        {onAnother ? (
          <BarButton onClick={onAnother} disabled={busy}>
            {labels.another}
          </BarButton>
        ) : null}
        <View flex={1} />
        {onRefine ? (
          <BarButton onClick={onRefine} disabled={busy}>
            {labels.refine}
          </BarButton>
        ) : null}
        <BarButton onClick={onKeep} disabled={busy}>
          {labels.keep}
        </BarButton>
        <BarButton
          primary
          onClick={onApply}
          disabled={busy || stale}
          data-revision-apply=""
        >
          {labels.apply}
        </BarButton>
      </Horizontal>
    </View>
  );
};
