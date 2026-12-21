import React from 'react';
import { Horizontal, Text, Vertical, View, useResponsive } from 'app-studio';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
} from 'lucide-react';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import type {
  ChoiceCardLayoutKind,
  InlineChoiceDeckProps,
} from './ChatComposer.props';
import {
  COMPOSER_FOCUS_RING,
  computeChoiceColumns,
  getInitials,
  googleFontStack,
} from './ChatComposer.utils';

export const InlineChoiceDeck: React.FC<InlineChoiceDeckProps> = ({
  activeChoice,
  disabled = false,
}) => {
  const { screen, currentWidth } = useResponsive();
  const isNarrow = screen === 'xs';
  const hasSvgLogos = activeChoice.options.some(
    (o) => o.previewKind === 'svg-logo' || Boolean(o.svgUrl)
  );
  const hasTypography = activeChoice.options.some(
    (o) => o.previewKind === 'typography' || Boolean(o.typography)
  );
  const hasPalette = activeChoice.options.some(
    (o) => o.previewKind === 'palette'
  );
  const cardKind: ChoiceCardLayoutKind = hasSvgLogos
    ? 'svg-logo'
    : hasTypography
    ? 'typography'
    : hasPalette
    ? 'palette'
    : 'standard';
  const cols = computeChoiceColumns(
    screen,
    activeChoice.options.length,
    cardKind
  );
  const isSingleColumn = cols === 1;
  const spanOddLast =
    cols === 2 &&
    cardKind === 'standard' &&
    activeChoice.options.length > 2 &&
    activeChoice.options.length % 2 === 1;
  const isTallKind = hasTypography || hasSvgLogos;
  const multiGap = activeChoice.options.length >= 5 ? 7 : 8;
  const compactHeight = isTallKind ? 'min(34vh, 260px)' : 'min(20vh, 148px)';
  const wideHeight = isTallKind ? 'min(48vh, 420px)' : 'min(34vh, 245px)';

  const gridColsForScreen = (bp: string) => {
    const n = computeChoiceColumns(bp, activeChoice.options.length, cardKind);
    return n === 1 ? 'minmax(0, 1fr)' : `repeat(${n}, minmax(0, 1fr))`;
  };

  const gridMedia = {
    xs: {
      gridTemplateColumns: gridColsForScreen('xs'),
      gap: 6,
      maxHeight: compactHeight,
    },
    sm: {
      gridTemplateColumns: gridColsForScreen('sm'),
      gap: multiGap,
      maxHeight: wideHeight,
    },
    md: {
      gridTemplateColumns: gridColsForScreen('md'),
      gap: multiGap,
      maxHeight: wideHeight,
    },
    lg: {
      gridTemplateColumns: gridColsForScreen('lg'),
      gap: multiGap,
      maxHeight: wideHeight,
    },
    xl: {
      gridTemplateColumns: gridColsForScreen('xl'),
      gap: multiGap,
      maxHeight: wideHeight,
    },
  };

  const compactActionButtonProps = {
    size: 'xs' as const,
    minHeight: 28,
    padding: isNarrow ? '3px 7px' : '4px 9px',
    media: {
      xs: { minHeight: 28, padding: '3px 7px' },
      sm: { minHeight: 28, padding: '4px 9px' },
    },
    views: {
      content: {
        fontSize: isNarrow ? 11.5 : 12,
        lineHeight: '16px',
        whiteSpace: 'nowrap' as const,
      },
    },
  };

  return (
    <Vertical
      gap={6}
      paddingBottom={8}
      media={{ xs: { gap: 5, paddingBottom: 6 } }}
      borderBottom="1px solid"
      borderColor="theme-border"
      minWidth={0}
      data-testid="chat-input-inline-choices"
      data-container-breakpoint={screen}
      data-container-width={Math.round(currentWidth)}
    >
      {activeChoice.workerName ||
      (activeChoice.questionCount ?? 0) > 1 ||
      activeChoice.onDefer ||
      activeChoice.onRevise ? (
        <Horizontal
          alignItems="center"
          justifyContent="space-between"
          gap={6}
          flexWrap="wrap"
          minWidth={0}
        >
          {activeChoice.workerName ? (
            <Horizontal alignItems="center" gap={6} minWidth={0}>
              <Avatar
                size="xs"
                src={activeChoice.workerAvatar}
                fallback={getInitials(activeChoice.workerName)}
                views={{
                  container: {
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    flexShrink: 0,
                  },
                  image: { width: 20, height: 20, objectFit: 'cover' },
                  fallback: { fontSize: 9 },
                }}
              />
              <Text fontSize={12} fontWeight={600} color="theme-muted">
                {activeChoice.workerName}
              </Text>
            </Horizontal>
          ) : (
            <View flex={1} />
          )}
          <Horizontal
            alignItems="center"
            gap={4}
            flexShrink={0}
            flexWrap="wrap"
          >
            {(activeChoice.questionCount ?? 0) > 1 ? (
              <Horizontal
                alignItems="center"
                gap={2}
                data-testid="chat-input-choices-pager"
              >
                <Button
                  variant="ghost"
                  ariaLabel="Question précédente"
                  isDisabled={disabled || activeChoice.disabled}
                  onClick={() => activeChoice.onPrevQuestion?.()}
                  {...compactActionButtonProps}
                >
                  <ChevronLeft size={14} />
                </Button>
                <Text
                  fontSize={11.5}
                  color="theme-muted"
                  fontVariantNumeric="tabular-nums"
                >
                  {(activeChoice.questionIndex ?? 0) + 1} sur{' '}
                  {activeChoice.questionCount}
                </Text>
                <Button
                  variant="ghost"
                  ariaLabel="Question suivante"
                  isDisabled={disabled || activeChoice.disabled}
                  onClick={() => activeChoice.onNextQuestion?.()}
                  {...compactActionButtonProps}
                >
                  <ChevronRight size={14} />
                </Button>
              </Horizontal>
            ) : null}
            {activeChoice.onDefer ? (
              <Button
                variant="ghost"
                isDisabled={disabled || activeChoice.disabled}
                onClick={() => activeChoice.onDefer?.()}
                data-testid="chat-input-choices-defer"
                {...compactActionButtonProps}
              >
                <Clock3 size={12} />
                {activeChoice.deferLabel || 'Plus tard'}
              </Button>
            ) : null}
            {activeChoice.onRevise ? (
              <Button
                variant="outline"
                isLoading={activeChoice.revising}
                isDisabled={
                  disabled || activeChoice.disabled || activeChoice.revising
                }
                onClick={() => void activeChoice.onRevise?.()}
                data-testid="chat-input-choices-revise"
                {...compactActionButtonProps}
              >
                <RefreshCw size={12} />
                {activeChoice.reviseLabel || 'Recharger les choix'}
              </Button>
            ) : null}
          </Horizontal>
        </Horizontal>
      ) : null}

      <Vertical gap={2} minWidth={0}>
        <Text
          fontSize={14}
          fontWeight={700}
          lineHeight="19px"
          color="theme-text"
          overflowWrap="anywhere"
        >
          {activeChoice.question}
        </Text>
        {activeChoice.why ? (
          <Text
            fontSize={12}
            color="theme-muted"
            lineHeight="16.5px"
            overflowWrap="anywhere"
          >
            {activeChoice.why}
          </Text>
        ) : null}
        {activeChoice.stepLabel ? (
          <Text fontSize={11.5} color="theme-muted">
            {activeChoice.stepLabel}
          </Text>
        ) : null}
      </Vertical>

      {activeChoice.options.length > 0 ? (
        <Vertical gap={8} minWidth={0}>
          <View
            role="group"
            aria-label={activeChoice.question}
            display="grid"
            gridTemplateColumns={
              cols === 1 ? 'minmax(0, 1fr)' : `repeat(${cols}, minmax(0, 1fr))`
            }
            gap={isSingleColumn ? 6 : multiGap}
            maxHeight={isNarrow ? compactHeight : wideHeight}
            media={gridMedia}
            overflowY="auto"
            overflowX="hidden"
            paddingRight={2}
            opacity={activeChoice.revising ? 0.5 : 1}
            data-columns={cols}
            data-container-breakpoint={screen}
            data-container-width={Math.round(currentWidth)}
            data-testid="chat-input-choices-grid"
          >
            {activeChoice.options.map((opt, idx) => {
              const optId = opt.id || `${opt.value}-${idx}`;
              const selectedCount = activeChoice.selectedIds?.length ?? 0;
              const isSelected = Boolean(
                activeChoice.selectedIds?.includes(optId)
              );
              const atMaxSelection =
                Boolean(activeChoice.multiple) &&
                typeof activeChoice.maxSelections === 'number' &&
                selectedCount >= activeChoice.maxSelections &&
                !isSelected;
              const isDisabled = Boolean(
                disabled ||
                  activeChoice.disabled ||
                  activeChoice.revising ||
                  atMaxSelection
              );
              const isSvgLogoCard =
                opt.previewKind === 'svg-logo' || Boolean(opt.svgUrl);
              const isTypographyCard =
                opt.previewKind === 'typography' || Boolean(opt.typography);
              const isPaletteCard =
                opt.previewKind === 'palette' ||
                (!isSvgLogoCard &&
                  !isTypographyCard &&
                  opt.previewKind !== 'symbol' &&
                  hasPalette &&
                  Boolean(opt.colors?.length));
              const isSymbolCard =
                opt.previewKind === 'symbol' || Boolean(opt.markType);
              const isLastOddSpan =
                spanOddLast && idx === activeChoice.options.length - 1;

              return (
                <Vertical
                  key={optId}
                  as="button"
                  type="button"
                  role={activeChoice.multiple ? 'checkbox' : undefined}
                  aria-checked={activeChoice.multiple ? isSelected : undefined}
                  disabled={isDisabled}
                  onClick={() => void activeChoice.onSelect(opt)}
                  alignItems="stretch"
                  justifyContent="flex-start"
                  gridColumn={isLastOddSpan ? '1 / -1' : undefined}
                  gap={isSingleColumn ? 6 : 8}
                  width="100%"
                  minWidth={0}
                  padding={
                    isSingleColumn || activeChoice.options.length >= 6
                      ? '9px 11px'
                      : '10px 12px'
                  }
                  borderRadius={12}
                  border="1px solid"
                  borderColor={
                    isSelected
                      ? 'color-blue-500'
                      : opt.recommended
                      ? 'color-green-200'
                      : 'theme-border'
                  }
                  backgroundColor={
                    isSelected ? 'color-blue-50' : 'theme-canvas'
                  }
                  textAlign="left"
                  cursor={isDisabled ? 'not-allowed' : 'pointer'}
                  opacity={isDisabled ? 0.6 : 1}
                  _hover={{
                    borderColor: isSelected
                      ? 'color-blue-600'
                      : 'color-gray-900',
                    backgroundColor: isSelected
                      ? 'color-blue-50'
                      : 'theme-surface',
                  }}
                  _focusVisible={COMPOSER_FOCUS_RING}
                  data-testid={`chat-choice-option-${idx}`}
                >
                  {isSvgLogoCard && opt.svgUrl ? (
                    <Vertical gap={8} width="100%" minWidth={0}>
                      <View
                        width="100%"
                        height={132}
                        borderRadius={10}
                        backgroundColor="color-white"
                        border="1px solid"
                        borderColor="theme-border"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        padding={12}
                        boxSizing="border-box"
                        overflow="hidden"
                        data-testid={`chat-choice-svg-preview-${idx}`}
                      >
                        <View
                          as="img"
                          src={opt.svgUrl}
                          alt={opt.title}
                          width={104}
                          height={104}
                          objectFit="contain"
                        />
                      </View>
                      <Vertical gap={3} minWidth={0}>
                        <Horizontal alignItems="center" gap={6} flexWrap="wrap">
                          <Text
                            fontSize={13.5}
                            fontWeight={700}
                            lineHeight="18px"
                            color={isSelected ? 'color-blue-800' : 'theme-text'}
                            overflowWrap="anywhere"
                          >
                            {opt.title}
                          </Text>
                          {opt.recommended ? (
                            <View
                              padding="1px 7px"
                              borderRadius={999}
                              backgroundColor="color-green-50"
                              border="1px solid"
                              borderColor="color-green-200"
                              color="color-green-700"
                              fontSize={10}
                              fontWeight={600}
                              flexShrink={0}
                            >
                              Recommandé
                            </View>
                          ) : null}
                        </Horizontal>
                        {opt.description ? (
                          <Text
                            fontSize={12}
                            color={
                              isSelected ? 'color-blue-700' : 'theme-muted'
                            }
                            lineHeight="16.5px"
                            overflowWrap="anywhere"
                          >
                            {opt.description}
                          </Text>
                        ) : null}
                      </Vertical>
                    </Vertical>
                  ) : isTypographyCard && opt.typography ? (
                    <Vertical gap={8} width="100%" minWidth={0}>
                      <Horizontal
                        alignItems="center"
                        justifyContent="space-between"
                        gap={6}
                        width="100%"
                        flexWrap="wrap"
                      >
                        <Horizontal
                          alignItems="center"
                          gap={6}
                          minWidth={0}
                          flex={1}
                        >
                          {opt.emoji ? (
                            <Text fontSize={15} lineHeight="1" flexShrink={0}>
                              {opt.emoji}
                            </Text>
                          ) : null}
                          <Text
                            fontSize={13}
                            fontWeight={700}
                            color={isSelected ? 'color-blue-800' : 'theme-text'}
                            overflowWrap="anywhere"
                          >
                            {opt.title}
                          </Text>
                        </Horizontal>
                        {opt.recommended ? (
                          <View
                            padding="1px 7px"
                            borderRadius={999}
                            backgroundColor="color-green-50"
                            border="1px solid"
                            borderColor="color-green-200"
                            color="color-green-700"
                            fontSize={10}
                            fontWeight={600}
                            flexShrink={0}
                          >
                            Recommandé
                          </View>
                        ) : null}
                      </Horizontal>

                      <Vertical
                        gap={5}
                        padding="10px 12px"
                        borderRadius={10}
                        backgroundColor="theme-surface"
                        border="1px solid"
                        borderColor={
                          isSelected ? 'color-blue-200' : 'theme-border'
                        }
                        width="100%"
                        boxSizing="border-box"
                        data-testid={`chat-choice-typography-specimen-${idx}`}
                      >
                        <Text
                          fontSize={21}
                          fontWeight={700}
                          lineHeight="26px"
                          color={opt.accentColor || 'theme-text'}
                          fontFamily={googleFontStack(opt.typography.brandFont)}
                          overflowWrap="anywhere"
                          data-font-family={opt.typography.brandFont}
                        >
                          {opt.typography.brandName || 'Votre marque'}
                        </Text>
                        <Text
                          fontSize={14}
                          fontWeight={600}
                          lineHeight="19px"
                          color="theme-text"
                          fontFamily={googleFontStack(
                            opt.typography.headingFont
                          )}
                          overflowWrap="anywhere"
                          data-font-family={opt.typography.headingFont}
                        >
                          {opt.typography.headingSample ||
                            'Une identité claire et mémorable'}
                        </Text>
                        <Text
                          fontSize={12}
                          fontWeight={400}
                          lineHeight="16.5px"
                          color="theme-muted"
                          fontFamily={googleFontStack(opt.typography.bodyFont)}
                          overflowWrap="anywhere"
                          data-font-family={opt.typography.bodyFont}
                        >
                          {opt.typography.bodySample ||
                            'Chaque détail crée une expérience cohérente et lisible au quotidien.'}
                        </Text>
                      </Vertical>

                      <Text
                        fontSize={11}
                        color="theme-muted"
                        overflowWrap="anywhere"
                      >
                        Marque : {opt.typography.brandFont} · Titres :{' '}
                        {opt.typography.headingFont} · Texte :{' '}
                        {opt.typography.bodyFont}
                      </Text>
                      {opt.description ? (
                        <Text
                          fontSize={11.5}
                          color={isSelected ? 'color-blue-700' : 'theme-muted'}
                          lineHeight="16px"
                          overflowWrap="anywhere"
                        >
                          {opt.description}
                        </Text>
                      ) : null}
                    </Vertical>
                  ) : isPaletteCard && opt.colors && opt.colors.length > 0 ? (
                    <Vertical gap={8} width="100%" minWidth={0}>
                      <Horizontal
                        gap={5}
                        width="100%"
                        data-testid={`chat-choice-palette-strip-${idx}`}
                      >
                        {opt.colors.slice(0, 5).map((hex, cIdx) => (
                          <View
                            key={`${hex}-${cIdx}`}
                            flex={cIdx === 0 ? 1.5 : 1}
                            height={28}
                            borderRadius={7}
                            backgroundColor={hex}
                            border="1px solid"
                            borderColor="theme-border"
                            title={hex}
                          />
                        ))}
                      </Horizontal>
                      <Vertical gap={3} minWidth={0}>
                        <Horizontal alignItems="center" gap={6} flexWrap="wrap">
                          {opt.emoji ? (
                            <Text fontSize={15} lineHeight="1" flexShrink={0}>
                              {opt.emoji}
                            </Text>
                          ) : null}
                          <Text
                            fontSize={13.5}
                            fontWeight={700}
                            lineHeight="18px"
                            color={isSelected ? 'color-blue-800' : 'theme-text'}
                            overflowWrap="anywhere"
                          >
                            {opt.title}
                          </Text>
                          {opt.recommended ? (
                            <View
                              padding="1px 7px"
                              borderRadius={999}
                              backgroundColor="color-green-50"
                              border="1px solid"
                              borderColor="color-green-200"
                              color="color-green-700"
                              fontSize={10}
                              fontWeight={600}
                              flexShrink={0}
                            >
                              Recommandé
                            </View>
                          ) : null}
                        </Horizontal>
                        {opt.description ? (
                          <Text
                            fontSize={12}
                            color={
                              isSelected ? 'color-blue-700' : 'theme-muted'
                            }
                            lineHeight="16.5px"
                            overflowWrap="anywhere"
                          >
                            {opt.description}
                          </Text>
                        ) : null}
                      </Vertical>
                    </Vertical>
                  ) : (
                    <Horizontal
                      alignItems="flex-start"
                      gap={10}
                      width="100%"
                      minWidth={0}
                    >
                      {opt.emoji ? (
                        <View
                          width={isSymbolCard ? 36 : 30}
                          height={isSymbolCard ? 36 : 30}
                          borderRadius={isSymbolCard ? 10 : 8}
                          backgroundColor="theme-surface"
                          border="1px solid"
                          borderColor="theme-border"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          fontSize={isSymbolCard ? 20 : 16}
                          lineHeight="1"
                          flexShrink={0}
                        >
                          {opt.emoji}
                        </View>
                      ) : null}
                      <Vertical gap={3} flex={1} minWidth={0}>
                        <Horizontal
                          alignItems="center"
                          gap={6}
                          width="100%"
                          flexWrap="wrap"
                        >
                          <Text
                            fontSize={13.5}
                            fontWeight={700}
                            lineHeight="18px"
                            color={isSelected ? 'color-blue-800' : 'theme-text'}
                            overflowWrap="anywhere"
                          >
                            {opt.title}
                          </Text>
                          {opt.markType ? (
                            <View
                              padding="1px 7px"
                              borderRadius={999}
                              backgroundColor="color-blue-50"
                              border="1px solid"
                              borderColor="color-blue-200"
                              color="color-blue-700"
                              fontSize={10}
                              fontWeight={600}
                              flexShrink={0}
                            >
                              {opt.markType}
                            </View>
                          ) : null}
                          {opt.recommended ? (
                            <View
                              padding="1px 7px"
                              borderRadius={999}
                              backgroundColor="color-green-50"
                              border="1px solid"
                              borderColor="color-green-200"
                              color="color-green-700"
                              fontSize={10}
                              fontWeight={600}
                              flexShrink={0}
                            >
                              Recommandé
                            </View>
                          ) : null}
                        </Horizontal>

                        {opt.description ? (
                          <Text
                            fontSize={12}
                            color={
                              isSelected ? 'color-blue-700' : 'theme-muted'
                            }
                            lineHeight="17px"
                            overflowWrap="anywhere"
                          >
                            {opt.description}
                          </Text>
                        ) : null}

                        {isSymbolCard && opt.concreteExample ? (
                          <Text
                            fontSize={11.5}
                            color="theme-text"
                            lineHeight="15.5px"
                            overflowWrap="anywhere"
                          >
                            Exemple : {opt.concreteExample}
                          </Text>
                        ) : null}

                        {!isSymbolCard &&
                        opt.colors &&
                        opt.colors.length > 0 ? (
                          <Horizontal gap={4} paddingTop={2}>
                            {opt.colors.slice(0, 6).map((hex) => (
                              <View
                                key={hex}
                                width={16}
                                height={16}
                                borderRadius={4}
                                backgroundColor={hex}
                                border="1px solid"
                                borderColor="theme-border"
                              />
                            ))}
                          </Horizontal>
                        ) : null}
                      </Vertical>
                      {activeChoice.multiple ? (
                        <View
                          width={18}
                          height={18}
                          borderRadius={5}
                          border="1.5px solid"
                          borderColor={
                            isSelected ? 'color-blue-600' : 'color-gray-300'
                          }
                          backgroundColor={
                            isSelected ? 'color-blue-600' : 'theme-surface'
                          }
                          color="color-white"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          flexShrink={0}
                          aria-hidden="true"
                        >
                          {isSelected ? (
                            <Check size={12} strokeWidth={2.5} />
                          ) : null}
                        </View>
                      ) : isSingleColumn ? (
                        <View
                          display="flex"
                          alignItems="center"
                          alignSelf="center"
                          color="theme-muted"
                          flexShrink={0}
                          aria-hidden="true"
                        >
                          <ChevronRight size={15} />
                        </View>
                      ) : null}
                    </Horizontal>
                  )}
                </Vertical>
              );
            })}
          </View>

          {activeChoice.onConfirm &&
          (activeChoice.multiple ||
            (activeChoice.selectedIds && activeChoice.selectedIds.length > 0))
            ? (() => {
                const count = activeChoice.selectedIds?.length ?? 0;
                const minSel = activeChoice.minSelections ?? 1;
                const maxSel = activeChoice.maxSelections;
                const satisfiesRange =
                  count >= minSel &&
                  (typeof maxSel !== 'number' || count <= maxSel);
                const remaining = Math.max(0, minSel - count);
                const statusHint =
                  typeof maxSel === 'number' && minSel === maxSel
                    ? remaining > 0
                      ? `${count} / ${maxSel} sélectionnés · Choisissez-en encore ${remaining}`
                      : `${count} / ${maxSel} sélectionnés · Prêt à confirmer`
                    : `${count} sélectionné${count > 1 ? 's' : ''}`;
                return (
                  <Horizontal
                    alignItems="center"
                    justifyContent="space-between"
                    gap={10}
                    width="100%"
                    paddingTop={4}
                  >
                    <Text
                      fontSize={12}
                      fontWeight={600}
                      color={satisfiesRange ? 'color-green-700' : 'theme-muted'}
                      data-testid="chat-input-choices-selection-count"
                    >
                      {statusHint}
                    </Text>
                    <Button
                      size="xs"
                      variant="filled"
                      isDisabled={
                        disabled || activeChoice.disabled || !satisfiesRange
                      }
                      onClick={() => void activeChoice.onConfirm?.()}
                      data-testid="chat-input-choices-confirm"
                    >
                      {activeChoice.confirmLabel || 'Confirmer ce choix'}
                    </Button>
                  </Horizontal>
                );
              })()
            : null}
        </Vertical>
      ) : (
        <Text fontSize={12.5} color="theme-muted">
          {activeChoice.revising
            ? 'Rechargement de nouvelles options en cours…'
            : 'Cliquez sur « Recharger les choix » pour générer des propositions structurées ou répondez ci-dessous.'}
        </Text>
      )}
    </Vertical>
  );
};
