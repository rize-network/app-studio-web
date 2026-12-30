import React, { useState } from 'react';
import {
  Element,
  Horizontal,
  Text,
  ThemeProvider,
  Vertical,
  View,
  useResponsive,
  useTheme,
} from 'app-studio';
import { DropdownMenu } from '../../DropdownMenu/DropdownMenu';
import {
  DrawerBody,
  DrawerContainer,
  DrawerHeader,
  DrawerOverlay,
} from '../../Drawer/Drawer/Drawer.view';
import { Resizable } from '../../Resizable/Resizable';
import { StudioNotice } from '../../StudioNotice/StudioNotice';
import {
  MenuIcon,
  MoonIcon,
  MoreIcon,
  PanelIcon,
  StopIcon,
} from '../../Icon/Icon';
import { readAppStudioExport } from '../../../design-system/motion';
import type {
  WorkspaceShellDockConfig,
  WorkspaceShellProps,
  WorkspaceShellRailConfig,
  WorkspaceShellStageConfig,
  WorkspaceShellStatusConfig,
  WorkspaceShellSurfaceTone,
  WorkspaceShellTopbarConfig,
} from './WorkspaceShell.props';
import {
  isDockConfig,
  isMobileScreen,
  isNoticeProps,
  isRailConfig,
  isStageConfig,
  isStatusConfig,
  isThemeSwitchConfig,
  isTopbarConfig,
  isUtilityList,
  resolveTopbarHeight,
} from './WorkspaceShell.utils';

const FOCUS_RING = {
  outline: '2px solid theme-primary',
  outlineOffset: 2,
};

const STATUS_COLORS: Record<
  NonNullable<WorkspaceShellStatusConfig['tone']>,
  { dot: string; bg: string; border: string }
> = {
  idle: {
    dot: 'theme-muted',
    bg: 'theme-canvas',
    border: 'theme-border',
  },
  running: {
    dot: '#22c55e',
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.35)',
  },
  success: {
    dot: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.12)',
    border: 'rgba(22, 163, 74, 0.35)',
  },
  warning: {
    dot: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    border: 'rgba(217, 119, 6, 0.35)',
  },
  error: {
    dot: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.12)',
    border: 'rgba(220, 38, 38, 0.35)',
  },
};

function useControllableBoolean(
  controlled: boolean | undefined,
  defaultValue: boolean,
  onChange?: (next: boolean) => void
): [boolean, (next: boolean) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const value = controlled !== undefined ? controlled : internal;
  const setValue = (next: boolean) => {
    if (controlled === undefined) setInternal(next);
    onChange?.(next);
  };
  return [value, setValue];
}

export const WorkspaceShellView: React.FC<WorkspaceShellProps> = ({
  topbar,
  rail,
  railOpen: railOpenProp,
  defaultRailOpen = false,
  onRailOpenChange,
  railWidth: railWidthProp,
  railLabel: railLabelProp,
  stage,
  children,
  surfaceTone: surfaceToneProp,
  dock,
  dockOpen: dockOpenProp,
  defaultDockOpen = true,
  onDockOpenChange,
  floatingBar,
  floatingBarMaxWidth = 720,
  notice,
  mobileBreakpoint = 'sm',
  disableMotion,
  views,
  ...props
}) => {
  const useResponsiveHook = readAppStudioExport(() => useResponsive);
  const responsive =
    typeof useResponsiveHook === 'function' ? useResponsiveHook() : undefined;
  const useThemeHook = readAppStudioExport(() => useTheme);
  const themeContext =
    typeof useThemeHook === 'function' ? useThemeHook() : undefined;
  const ThemeProviderComponent = readAppStudioExport(() => ThemeProvider);

  const isMobile = isMobileScreen(responsive?.screen, mobileBreakpoint);

  const topbarConfig: WorkspaceShellTopbarConfig | undefined = isTopbarConfig(
    topbar
  )
    ? topbar
    : undefined;
  const customTopbar: React.ReactNode = isTopbarConfig(topbar)
    ? undefined
    : topbar;

  const railConfig: WorkspaceShellRailConfig | undefined = isRailConfig(rail)
    ? rail
    : undefined;
  const customRail: React.ReactNode = isRailConfig(rail) ? undefined : rail;

  const stageConfig: WorkspaceShellStageConfig | undefined = isStageConfig(
    stage
  )
    ? stage
    : undefined;
  const customStage: React.ReactNode = isStageConfig(stage) ? undefined : stage;

  const dockConfig: WorkspaceShellDockConfig | undefined = isDockConfig(dock)
    ? dock
    : undefined;
  const customDock: React.ReactNode = isDockConfig(dock) ? undefined : dock;

  const [isRailOpen, setRailOpen] = useControllableBoolean(
    railOpenProp ?? railConfig?.isOpen,
    railConfig?.defaultOpen ?? defaultRailOpen,
    onRailOpenChange ?? railConfig?.onOpenChange
  );
  const [isDockOpen, setDockOpen] = useControllableBoolean(
    dockOpenProp ?? dockConfig?.isOpen,
    dockConfig?.defaultOpen ?? defaultDockOpen,
    onDockOpenChange ?? dockConfig?.onOpenChange
  );

  const resolvedTopbarHeight = resolveTopbarHeight(topbarConfig?.height);
  const resolvedRailWidth = railConfig?.width ?? railWidthProp ?? 64;
  const resolvedRailLabel =
    railConfig?.label ?? railLabelProp ?? 'Workspace sections';
  const resolvedSurfaceTone: WorkspaceShellSurfaceTone =
    surfaceToneProp ?? stageConfig?.surfaceTone ?? 'inherit';
  const resolvedStageContent: React.ReactNode =
    stageConfig !== undefined
      ? stageConfig.content ?? children
      : customStage ?? children;
  const resolvedDockLabel =
    dockConfig?.label ??
    (typeof dockConfig?.title === 'string' && dockConfig.title.trim()
      ? dockConfig.title
      : 'Workspace panel');
  const resolvedDockSide = dockConfig?.side ?? 'right';
  const resolvedDockCollapsible = dockConfig?.collapsible ?? true;
  const resolvedDockResizable = dockConfig?.resizable ?? true;
  const resolvedDockDefaultSize = dockConfig?.defaultSize ?? 28;
  const resolvedDockMinWidth = dockConfig?.minWidth ?? 240;
  const resolvedDockMaxWidth = dockConfig?.maxWidth ?? 560;
  const resolvedMobilePlacement = dockConfig?.mobilePlacement ?? 'bottom';

  const hasRail = rail !== undefined && rail !== null;
  const hasDock = dock !== undefined && dock !== null;

  // Build the rail section list once so desktop <nav> and mobile Drawer
  // share the exact single JSX tree without cloning DOM nodes.
  const railSectionList: React.ReactNode = railConfig ? (
    <Vertical
      gap={6}
      padding={8}
      flex={1}
      minHeight={0}
      alignItems={isMobile ? 'stretch' : 'center'}
      width="100%"
      boxSizing="border-box"
    >
      <Vertical
        role="list"
        gap={4}
        flex={1}
        width="100%"
        alignItems={isMobile ? 'stretch' : 'center'}
      >
        {railConfig.items.map((item) => {
          const isActive = railConfig.activeId === item.id;
          return (
            <Element
              key={item.id}
              as="button"
              type="button"
              role="listitem"
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              disabled={item.isDisabled || undefined}
              onClick={() => {
                if (item.isDisabled) return;
                item.onClick?.();
                railConfig.onSelect?.(item.id);
                if (isMobile && railConfig.closeOnSelect !== false) {
                  setRailOpen(false);
                }
              }}
              display="flex"
              flexDirection="row"
              alignItems="center"
              justifyContent={isMobile ? 'flex-start' : 'center'}
              gap={10}
              minWidth={44}
              minHeight={44}
              width={isMobile ? '100%' : 44}
              paddingHorizontal={isMobile ? 12 : 0}
              borderRadius={10}
              borderWidth={1}
              borderStyle="solid"
              borderColor={isActive ? 'theme-border' : 'transparent'}
              backgroundColor={isActive ? 'theme-canvas' : 'transparent'}
              color={isActive ? 'theme-text' : 'theme-muted'}
              cursor={item.isDisabled ? 'not-allowed' : 'pointer'}
              opacity={item.isDisabled ? 0.45 : 1}
              position="relative"
              _hover={
                item.isDisabled
                  ? undefined
                  : { backgroundColor: 'theme-canvas', color: 'theme-text' }
              }
              _focusVisible={FOCUS_RING}
              style={{ fontFamily: 'inherit' }}
              {...railConfig.views?.item}
            >
              <View
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                flexShrink={0}
                aria-hidden="true"
              >
                {item.icon}
              </View>
              {isMobile && (
                <Text
                  fontSize={14}
                  fontWeight={isActive ? 600 : 500}
                  color={isActive ? 'theme-text' : 'theme-muted'}
                  flex={1}
                  style={{ textAlign: 'left' }}
                >
                  {item.label}
                </Text>
              )}
              {item.badge != null && (
                <View
                  position={isMobile ? 'relative' : 'absolute'}
                  top={isMobile ? undefined : 4}
                  right={isMobile ? undefined : 4}
                  minWidth={18}
                  height={18}
                  paddingHorizontal={4}
                  borderRadius={999}
                  backgroundColor="theme-primary"
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Text
                    fontSize={11}
                    fontWeight={600}
                    color="theme-on-primary"
                    lineHeight={1}
                  >
                    {item.badge}
                  </Text>
                </View>
              )}
            </Element>
          );
        })}
      </Vertical>
      {railConfig.footer && (
        <View
          width="100%"
          display="flex"
          justifyContent={isMobile ? 'flex-start' : 'center'}
          paddingTop={8}
        >
          {railConfig.footer}
        </View>
      )}
    </Vertical>
  ) : (
    customRail
  );

  const renderStatus = () => {
    if (!topbarConfig?.status) return null;
    if (!isStatusConfig(topbarConfig.status)) return topbarConfig.status;
    const status = topbarConfig.status;
    const tone = status.tone ?? (status.isRunning ? 'running' : 'idle');
    const palette = STATUS_COLORS[tone];
    return (
      <Horizontal
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-workspace-status={tone}
        alignItems="center"
        gap={6}
        paddingLeft={10}
        paddingRight={status.onStop ? 4 : 10}
        minHeight={32}
        borderRadius={999}
        borderWidth={1}
        borderStyle="solid"
        borderColor={palette.border}
        backgroundColor={palette.bg}
        flexShrink={0}
      >
        <View
          width={8}
          height={8}
          borderRadius={999}
          backgroundColor={palette.dot}
          aria-hidden="true"
        />
        <Text
          fontSize={12}
          fontWeight={500}
          color="theme-text"
          style={{ whiteSpace: 'nowrap' }}
        >
          {status.label}
        </Text>
        {status.onStop && (
          <Element
            as="button"
            type="button"
            aria-label={status.stopLabel ?? 'Stop'}
            onClick={status.onStop}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            gap={4}
            minHeight={26}
            paddingHorizontal={8}
            borderRadius={999}
            borderWidth={0}
            backgroundColor="theme-surface"
            color="theme-text"
            fontSize={12}
            fontWeight={600}
            cursor="pointer"
            _hover={{ opacity: 0.9 }}
            _focusVisible={FOCUS_RING}
            style={{ fontFamily: 'inherit' }}
          >
            <StopIcon widthHeight={10} aria-hidden="true" />
            <span>{status.stopLabel ?? 'Stop'}</span>
          </Element>
        )}
      </Horizontal>
    );
  };

  const renderThemeSwitch = () => {
    if (!topbarConfig?.themeSwitch) return null;
    if (!isThemeSwitchConfig(topbarConfig.themeSwitch)) {
      return topbarConfig.themeSwitch;
    }
    const mode =
      topbarConfig.themeSwitch.mode ?? themeContext?.themeMode ?? 'light';
    const isDark = mode === 'dark';
    return (
      <Element
        as="button"
        type="button"
        aria-label={topbarConfig.themeSwitch.label ?? 'Toggle color theme'}
        aria-pressed={isDark}
        onClick={topbarConfig.themeSwitch.onToggle}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        minWidth={36}
        minHeight={36}
        padding={0}
        borderRadius={8}
        borderWidth={1}
        borderStyle="solid"
        borderColor="theme-border"
        backgroundColor="transparent"
        color="theme-text"
        cursor="pointer"
        _hover={{ backgroundColor: 'theme-canvas' }}
        _focusVisible={FOCUS_RING}
      >
        <MoonIcon widthHeight={16} aria-hidden="true" />
      </Element>
    );
  };

  const renderTopbar = () => {
    if (!topbar) return null;
    if (!topbarConfig) {
      return (
        <Horizontal
          as="header"
          data-workspace-topbar=""
          height={resolvedTopbarHeight}
          minHeight={resolvedTopbarHeight}
          flexShrink={0}
          width="100%"
          alignItems="center"
          gap={8}
          paddingHorizontal={12}
          borderBottomWidth={1}
          borderBottomStyle="solid"
          borderBottomColor="theme-border"
          backgroundColor="theme-surface"
          boxSizing="border-box"
          {...views?.topbar}
        >
          {hasRail && isMobile && (
            <Element
              as="button"
              type="button"
              aria-label="Open navigation"
              aria-expanded={isRailOpen}
              onClick={() => setRailOpen(!isRailOpen)}
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              minWidth={44}
              minHeight={44}
              padding={0}
              borderRadius={8}
              borderWidth={0}
              backgroundColor="transparent"
              color="theme-text"
              cursor="pointer"
              _focusVisible={FOCUS_RING}
            >
              <MenuIcon widthHeight={20} aria-hidden="true" />
            </Element>
          )}
          {customTopbar}
        </Horizontal>
      );
    }

    return (
      <Horizontal
        as="header"
        data-workspace-topbar=""
        height={resolvedTopbarHeight}
        minHeight={resolvedTopbarHeight}
        flexShrink={0}
        width="100%"
        alignItems="center"
        justifyContent="space-between"
        gap={10}
        paddingHorizontal={12}
        borderBottomWidth={1}
        borderBottomStyle="solid"
        borderBottomColor="theme-border"
        backgroundColor="theme-surface"
        boxSizing="border-box"
        {...views?.topbar}
        {...topbarConfig.views?.container}
      >
        <Horizontal
          alignItems="center"
          gap={8}
          minWidth={0}
          flexShrink={0}
          {...topbarConfig.views?.left}
        >
          {hasRail && isMobile && (
            <Element
              as="button"
              type="button"
              aria-label={topbarConfig.mobileMenuLabel ?? 'Open navigation'}
              aria-expanded={isRailOpen}
              onClick={() => setRailOpen(!isRailOpen)}
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              minWidth={44}
              minHeight={44}
              padding={0}
              borderRadius={8}
              borderWidth={0}
              backgroundColor="transparent"
              color="theme-text"
              cursor="pointer"
              _hover={{ backgroundColor: 'theme-canvas' }}
              _focusVisible={FOCUS_RING}
            >
              <MenuIcon widthHeight={20} aria-hidden="true" />
            </Element>
          )}
          {topbarConfig.switcher}
          {topbarConfig.quickItems && topbarConfig.quickItems.length > 0 && (
            <DropdownMenu
              items={topbarConfig.quickItems}
              trigger={
                topbarConfig.quickItemsTrigger ?? (
                  <Element
                    as="button"
                    type="button"
                    aria-label={topbarConfig.quickItemsLabel ?? 'Quick actions'}
                    display="inline-flex"
                    alignItems="center"
                    justifyContent="center"
                    minWidth={36}
                    minHeight={36}
                    padding={0}
                    borderRadius={8}
                    borderWidth={1}
                    borderStyle="solid"
                    borderColor="theme-border"
                    backgroundColor="transparent"
                    color="theme-text"
                    cursor="pointer"
                    _hover={{ backgroundColor: 'theme-canvas' }}
                    _focusVisible={FOCUS_RING}
                  >
                    <MoreIcon widthHeight={16} aria-hidden="true" />
                  </Element>
                )
              }
            />
          )}
        </Horizontal>

        <Horizontal
          alignItems="center"
          justifyContent="center"
          gap={8}
          flex={1}
          minWidth={0}
          {...topbarConfig.views?.center}
        >
          {topbarConfig.center}
        </Horizontal>

        <Horizontal
          alignItems="center"
          gap={6}
          flexShrink={0}
          {...topbarConfig.views?.right}
        >
          {renderStatus()}
          {renderThemeSwitch()}
          {isUtilityList(topbarConfig.utilities)
            ? topbarConfig.utilities.map((utility) => (
                <Element
                  key={utility.id}
                  as="button"
                  type="button"
                  aria-label={utility.label}
                  aria-pressed={utility.isActive}
                  disabled={utility.isDisabled || undefined}
                  onClick={utility.onClick}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  position="relative"
                  minWidth={36}
                  minHeight={36}
                  padding={0}
                  borderRadius={8}
                  borderWidth={1}
                  borderStyle="solid"
                  borderColor={
                    utility.isActive ? 'theme-primary' : 'theme-border'
                  }
                  backgroundColor={
                    utility.isActive ? 'theme-primary-100' : 'transparent'
                  }
                  color={utility.isActive ? 'theme-primary' : 'theme-text'}
                  cursor={utility.isDisabled ? 'not-allowed' : 'pointer'}
                  opacity={utility.isDisabled ? 0.45 : 1}
                  _hover={
                    utility.isDisabled
                      ? undefined
                      : { backgroundColor: 'theme-canvas' }
                  }
                  _focusVisible={FOCUS_RING}
                >
                  <View aria-hidden="true" display="inline-flex">
                    {utility.icon}
                  </View>
                </Element>
              ))
            : topbarConfig.utilities}
          {hasDock && (resolvedDockCollapsible || isMobile) && (
            <Element
              as="button"
              type="button"
              aria-label={topbarConfig.dockToggleLabel ?? 'Toggle panel'}
              aria-expanded={isDockOpen}
              onClick={() => setDockOpen(!isDockOpen)}
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              minWidth={36}
              minHeight={36}
              padding={0}
              borderRadius={8}
              borderWidth={1}
              borderStyle="solid"
              borderColor={isDockOpen ? 'theme-primary' : 'theme-border'}
              backgroundColor={
                isDockOpen ? 'theme-primary-100' : 'transparent'
              }
              color={isDockOpen ? 'theme-primary' : 'theme-text'}
              cursor="pointer"
              _hover={{ backgroundColor: 'theme-canvas' }}
              _focusVisible={FOCUS_RING}
            >
              <PanelIcon widthHeight={16} aria-hidden="true" />
            </Element>
          )}
        </Horizontal>
      </Horizontal>
    );
  };

  const isolatedTone =
    resolvedSurfaceTone === 'light-paper'
      ? {
          backgroundColor: '#ffffff',
          color: '#111827',
          colorScheme: 'light' as const,
          mode: 'light' as const,
        }
      : resolvedSurfaceTone === 'dark-canvas'
      ? {
          backgroundColor: '#0b0f19',
          color: '#f8fafc',
          colorScheme: 'dark' as const,
          mode: 'dark' as const,
        }
      : null;

  const themedStageContent =
    isolatedTone && ThemeProviderComponent ? (
      <ThemeProviderComponent mode={isolatedTone.mode} transparentWrapper>
        {resolvedStageContent}
      </ThemeProviderComponent>
    ) : (
      resolvedStageContent
    );

  const stageElement = (
    <View
      as="main"
      data-workspace-stage=""
      data-surface-tone={resolvedSurfaceTone}
      aria-label={stageConfig?.label}
      position="relative"
      display="flex"
      flexDirection="column"
      flex={1}
      width="100%"
      height="100%"
      minWidth={0}
      minHeight={0}
      overflow={stageConfig?.overflow ?? 'auto'}
      padding={stageConfig?.padding}
      backgroundColor={isolatedTone?.backgroundColor ?? 'theme-canvas'}
      color={isolatedTone?.color ?? 'theme-text'}
      boxSizing="border-box"
      style={
        isolatedTone ? { colorScheme: isolatedTone.colorScheme } : undefined
      }
      {...views?.stage}
      {...stageConfig?.views?.container}
    >
      {themedStageContent}

      {notice != null && (
        <View
          data-workspace-notice=""
          position="absolute"
          left={0}
          right={0}
          bottom={floatingBar ? 88 : 16}
          zIndex={40}
          display="flex"
          justifyContent="center"
          paddingHorizontal={16}
          pointerEvents="none"
          {...views?.notice}
        >
          {isNoticeProps(notice) ? (
            <StudioNotice
              {...notice}
              placement="inline"
              disableMotion={notice.disableMotion ?? disableMotion}
            />
          ) : (
            <View pointerEvents="auto">{notice}</View>
          )}
        </View>
      )}

      {floatingBar != null && (
        <View
          data-workspace-floating-bar=""
          position="absolute"
          left={0}
          right={0}
          bottom={16}
          zIndex={30}
          display="flex"
          justifyContent="center"
          paddingHorizontal={16}
          pointerEvents="none"
          {...views?.floatingBar}
        >
          <View
            pointerEvents="auto"
            maxWidth={floatingBarMaxWidth}
            style={{
              width: 'fit-content',
              maxWidth:
                typeof floatingBarMaxWidth === 'number'
                  ? `min(${floatingBarMaxWidth}px, 100%)`
                  : floatingBarMaxWidth,
            }}
          >
            {floatingBar}
          </View>
        </View>
      )}
    </View>
  );

  const renderDockContent = (): React.ReactNode => {
    if (!dockConfig) return customDock;
    return (
      <Vertical
        as="aside"
        aria-label={resolvedDockLabel}
        data-workspace-dock=""
        width="100%"
        height="100%"
        minWidth={0}
        minHeight={0}
        backgroundColor="theme-surface"
        borderLeftWidth={resolvedDockSide === 'right' ? 1 : 0}
        borderRightWidth={resolvedDockSide === 'left' ? 1 : 0}
        borderColor="theme-border"
        borderStyle="solid"
        boxSizing="border-box"
        {...views?.dock}
        {...dockConfig.views?.container}
      >
        {(dockConfig.title ||
          dockConfig.headerActions ||
          resolvedDockCollapsible) && (
          <Horizontal
            alignItems="center"
            justifyContent="space-between"
            gap={8}
            paddingHorizontal={12}
            paddingVertical={8}
            borderBottomWidth={1}
            borderBottomStyle="solid"
            borderBottomColor="theme-border"
            flexShrink={0}
            {...dockConfig.views?.header}
          >
            <View minWidth={0} flex={1}>
              {typeof dockConfig.title === 'string' ? (
                <Text fontSize={14} fontWeight={600} color="theme-text">
                  {dockConfig.title}
                </Text>
              ) : (
                dockConfig.title
              )}
            </View>
            <Horizontal alignItems="center" gap={6} flexShrink={0}>
              {dockConfig.headerActions}
              {resolvedDockCollapsible && (
                <Element
                  as="button"
                  type="button"
                  aria-label={dockConfig.closeLabel ?? 'Close panel'}
                  onClick={() => setDockOpen(false)}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  minWidth={36}
                  minHeight={36}
                  padding={0}
                  borderRadius={8}
                  borderWidth={0}
                  backgroundColor="transparent"
                  color="theme-muted"
                  cursor="pointer"
                  _hover={{
                    backgroundColor: 'theme-canvas',
                    color: 'theme-text',
                  }}
                  _focusVisible={FOCUS_RING}
                >
                  <PanelIcon widthHeight={16} aria-hidden="true" />
                </Element>
              )}
            </Horizontal>
          </Horizontal>
        )}
        <Vertical
          flex={1}
          minHeight={0}
          overflow="auto"
          padding={12}
          boxSizing="border-box"
          {...dockConfig.views?.body}
        >
          {dockConfig.content}
        </Vertical>
      </Vertical>
    );
  };

  const renderDesktopWorkspace = () => {
    if (!hasDock) {
      return stageElement;
    }

    if (dockConfig && resolvedDockResizable) {
      const stagePanel = (
        <Resizable.Panel
          key="stage"
          id="stage"
          defaultSize={Math.max(20, 100 - resolvedDockDefaultSize)}
          overflow="hidden"
        >
          {stageElement}
        </Resizable.Panel>
      );
      const dockPanel = isDockOpen ? (
        <Resizable.Panel
          key="dock"
          id="dock"
          defaultSize={resolvedDockDefaultSize}
          minSize={resolvedDockMinWidth}
          maxSize={resolvedDockMaxWidth}
          overflow="hidden"
        >
          {renderDockContent()}
        </Resizable.Panel>
      ) : null;
      const handle = isDockOpen ? (
        <Resizable.Handle
          key="dock-handle"
          id="dock-handle"
          withVisualIndicator
        />
      ) : null;

      return (
        <Resizable
          orientation="horizontal"
          autoSaveId={dockConfig.autoSaveId}
          flex={1}
          minWidth={0}
          minHeight={0}
          style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        >
          {resolvedDockSide === 'left'
            ? [dockPanel, handle, stagePanel]
            : [stagePanel, handle, dockPanel]}
        </Resizable>
      );
    }

    const fixedDock = isDockOpen ? (
      <View
        width={dockConfig?.width ?? 320}
        minWidth={resolvedDockMinWidth}
        maxWidth={resolvedDockMaxWidth}
        flexShrink={0}
        height="100%"
        minHeight={0}
        display="flex"
        flexDirection="column"
      >
        {renderDockContent()}
      </View>
    ) : null;

    return (
      <Horizontal flex={1} minWidth={0} minHeight={0} height="100%">
        {resolvedDockSide === 'left' ? (
          <>
            {fixedDock}
            {stageElement}
          </>
        ) : (
          <>
            {stageElement}
            {fixedDock}
          </>
        )}
      </Horizontal>
    );
  };

  return (
    <Vertical
      data-workspace-shell=""
      width="100%"
      height="100%"
      minWidth={0}
      minHeight={0}
      flex={1}
      overflow="hidden"
      backgroundColor="theme-canvas"
      color="theme-text"
      {...props}
      {...views?.container}
    >
      {renderTopbar()}

      <Horizontal
        flex={1}
        minWidth={0}
        minHeight={0}
        width="100%"
        position="relative"
        {...views?.body}
      >
        {hasRail && !isMobile && (
          <Vertical
            as="nav"
            aria-label={resolvedRailLabel}
            data-workspace-rail=""
            width={resolvedRailWidth}
            flexShrink={0}
            height="100%"
            minHeight={0}
            borderRightWidth={1}
            borderRightStyle="solid"
            borderRightColor="theme-border"
            backgroundColor="theme-surface"
            boxSizing="border-box"
            overflowY="auto"
            {...views?.rail}
            {...railConfig?.views?.container}
          >
            {railSectionList}
          </Vertical>
        )}

        {isMobile ? stageElement : renderDesktopWorkspace()}
      </Horizontal>

      {hasRail && isMobile && (
        <DrawerOverlay
          isOpen={isRailOpen}
          onClose={() => setRailOpen(false)}
          aria-label={resolvedRailLabel}
          disableMotion={disableMotion}
        >
          <DrawerContainer
            placement="left"
            size="sm"
            isOpen={isRailOpen}
            disableMotion={disableMotion}
            backgroundColor="theme-surface"
            color="theme-text"
            {...railConfig?.views?.drawer}
          >
            <DrawerHeader onClose={() => setRailOpen(false)}>
              <Text fontSize={15} fontWeight={600} color="theme-text">
                {railConfig?.drawerTitle ?? resolvedRailLabel}
              </Text>
            </DrawerHeader>
            <DrawerBody padding={0}>{railSectionList}</DrawerBody>
          </DrawerContainer>
        </DrawerOverlay>
      )}

      {hasDock && isMobile && (
        <DrawerOverlay
          isOpen={isDockOpen}
          onClose={() => setDockOpen(false)}
          aria-label={resolvedDockLabel}
          disableMotion={disableMotion}
        >
          <DrawerContainer
            placement={resolvedMobilePlacement}
            size="lg"
            isOpen={isDockOpen}
            disableMotion={disableMotion}
            backgroundColor="theme-surface"
            color="theme-text"
          >
            <DrawerHeader onClose={() => setDockOpen(false)}>
              {typeof dockConfig?.title === 'string' ? (
                <Text fontSize={15} fontWeight={600} color="theme-text">
                  {dockConfig.title}
                </Text>
              ) : (
                dockConfig?.title ?? (
                  <Text fontSize={15} fontWeight={600} color="theme-text">
                    {resolvedDockLabel}
                  </Text>
                )
              )}
            </DrawerHeader>
            <DrawerBody padding={12}>
              {dockConfig ? dockConfig.content : customDock}
            </DrawerBody>
          </DrawerContainer>
        </DrawerOverlay>
      )}
    </Vertical>
  );
};
