import React, { useState } from 'react';
import { Pressable } from 'react-native';
import {
  Horizontal,
  Text,
  ThemeProvider,
  Vertical,
  View,
  useResponsive,
} from 'app-studio';
import {
  DrawerBody,
  DrawerContainer,
  DrawerHeader,
  DrawerOverlay,
} from '../../Drawer/Drawer/Drawer.view';
import { StudioNotice } from '../../StudioNotice/StudioNotice';
import { MenuIcon, MoonIcon, PanelIcon, StopIcon } from '../../Icon/Icon';
import { readAppStudioExport } from '../../../design-system/motion';
import type {
  WorkspaceShellDockConfig,
  WorkspaceShellProps,
  WorkspaceShellRailConfig,
  WorkspaceShellStageConfig,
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
  const resolvedMobilePlacement = dockConfig?.mobilePlacement ?? 'bottom';
  const hasRail = rail !== undefined && rail !== null;
  const hasDock = dock !== undefined && dock !== null;

  const railSectionList: React.ReactNode = railConfig ? (
    <Vertical gap={6} padding={8} flex={1} alignItems={isMobile ? 'stretch' : 'center'}>
      {railConfig.items.map((item) => {
        const isActive = railConfig.activeId === item.id;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{
              selected: isActive,
              disabled: !!item.isDisabled,
            }}
            disabled={item.isDisabled}
            onPress={() => {
              if (item.isDisabled) return;
              item.onClick?.();
              railConfig.onSelect?.(item.id);
              if (isMobile && railConfig.closeOnSelect !== false) {
                setRailOpen(false);
              }
            }}
            style={{
              minWidth: 44,
              minHeight: 44,
              paddingHorizontal: isMobile ? 12 : 0,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: isMobile ? 'flex-start' : 'center',
              gap: 10,
              opacity: item.isDisabled ? 0.45 : 1,
            }}
          >
            {item.icon}
            {isMobile && (
              <Text
                fontSize={14}
                fontWeight={isActive ? '600' : '500'}
                color={isActive ? 'theme-text' : 'theme-muted'}
              >
                {item.label}
              </Text>
            )}
          </Pressable>
        );
      })}
      {railConfig.footer}
    </Vertical>
  ) : (
    customRail
  );

  const isolatedTone =
    resolvedSurfaceTone === 'light-paper'
      ? { backgroundColor: '#ffffff', mode: 'light' as const }
      : resolvedSurfaceTone === 'dark-canvas'
      ? { backgroundColor: '#0b0f19', mode: 'dark' as const }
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
      position="relative"
      flex={1}
      width="100%"
      height="100%"
      backgroundColor={isolatedTone?.backgroundColor ?? 'theme-canvas'}
      padding={stageConfig?.padding}
      {...views?.stage}
      {...stageConfig?.views?.container}
    >
      {themedStageContent}

      {notice != null && (
        <View
          position="absolute"
          left={16}
          right={16}
          bottom={floatingBar ? 88 : 16}
          alignItems="center"
          pointerEvents={'box-none' as any}
          {...views?.notice}
        >
          {isNoticeProps(notice) ? (
            <StudioNotice
              {...notice}
              placement="inline"
              disableMotion={notice.disableMotion ?? disableMotion}
            />
          ) : (
            notice
          )}
        </View>
      )}

      {floatingBar != null && (
        <View
          position="absolute"
          left={16}
          right={16}
          bottom={16}
          alignItems="center"
          pointerEvents={'box-none' as any}
          {...views?.floatingBar}
        >
          <View maxWidth={floatingBarMaxWidth} width="100%" alignItems="center">
            {floatingBar}
          </View>
        </View>
      )}
    </View>
  );

  const statusNode = topbarConfig?.status
    ? isStatusConfig(topbarConfig.status)
      ? (
          <Horizontal alignItems="center" gap={6}>
            <Text fontSize={12} color="theme-text">
              {topbarConfig.status.label}
            </Text>
            {topbarConfig.status.onStop && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={topbarConfig.status.stopLabel ?? 'Stop'}
                onPress={topbarConfig.status.onStop}
                style={{
                  minHeight: 44,
                  minWidth: 44,
                  justifyContent: 'center',
                  alignItems: 'center',
                  flexDirection: 'row',
                  gap: 4,
                }}
              >
                <StopIcon widthHeight={12} />
                <Text fontSize={12} fontWeight="600" color="theme-text">
                  {topbarConfig.status.stopLabel ?? 'Stop'}
                </Text>
              </Pressable>
            )}
          </Horizontal>
        )
      : topbarConfig.status
    : null;

  return (
    <Vertical
      flex={1}
      width="100%"
      height="100%"
      backgroundColor="theme-canvas"
      {...props}
      {...views?.container}
    >
      {topbar != null && (
        <Horizontal
          height={resolvedTopbarHeight}
          minHeight={resolvedTopbarHeight}
          alignItems="center"
          justifyContent="space-between"
          gap={8}
          paddingHorizontal={12}
          borderBottomWidth={1}
          borderBottomColor="theme-border"
          backgroundColor="theme-surface"
          {...views?.topbar}
          {...topbarConfig?.views?.container}
        >
          {topbarConfig ? (
            <>
              <Horizontal alignItems="center" gap={8} {...topbarConfig.views?.left}>
                {hasRail && isMobile && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      topbarConfig.mobileMenuLabel ?? 'Open navigation'
                    }
                    accessibilityState={{ expanded: isRailOpen }}
                    onPress={() => setRailOpen(!isRailOpen)}
                    style={{
                      minWidth: 44,
                      minHeight: 44,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MenuIcon widthHeight={20} />
                  </Pressable>
                )}
                {topbarConfig.switcher}
              </Horizontal>
              <Horizontal
                flex={1}
                alignItems="center"
                justifyContent="center"
                gap={8}
                {...topbarConfig.views?.center}
              >
                {topbarConfig.center}
              </Horizontal>
              <Horizontal alignItems="center" gap={6} {...topbarConfig.views?.right}>
                {statusNode}
                {topbarConfig.themeSwitch
                  ? isThemeSwitchConfig(topbarConfig.themeSwitch)
                    ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            topbarConfig.themeSwitch.label ?? 'Toggle color theme'
                          }
                          onPress={topbarConfig.themeSwitch.onToggle}
                          style={{
                            minWidth: 44,
                            minHeight: 44,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <MoonIcon widthHeight={16} />
                        </Pressable>
                      )
                    : topbarConfig.themeSwitch
                  : null}
                {isUtilityList(topbarConfig.utilities)
                  ? topbarConfig.utilities.map((utility) => (
                      <Pressable
                        key={utility.id}
                        accessibilityRole="button"
                        accessibilityLabel={utility.label}
                        accessibilityState={{
                          selected: !!utility.isActive,
                          disabled: !!utility.isDisabled,
                        }}
                        disabled={utility.isDisabled}
                        onPress={utility.onClick}
                        style={{
                          minWidth: 44,
                          minHeight: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {utility.icon}
                      </Pressable>
                    ))
                  : topbarConfig.utilities}
                {hasDock && (resolvedDockCollapsible || isMobile) && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      topbarConfig.dockToggleLabel ?? 'Toggle panel'
                    }
                    accessibilityState={{ expanded: isDockOpen }}
                    onPress={() => setDockOpen(!isDockOpen)}
                    style={{
                      minWidth: 44,
                      minHeight: 44,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <PanelIcon widthHeight={16} />
                  </Pressable>
                )}
              </Horizontal>
            </>
          ) : (
            customTopbar
          )}
        </Horizontal>
      )}

      <Horizontal flex={1} width="100%" {...views?.body}>
        {hasRail && !isMobile && (
          <Vertical
            width={resolvedRailWidth}
            height="100%"
            borderRightWidth={1}
            borderRightColor="theme-border"
            backgroundColor="theme-surface"
            accessibilityLabel={resolvedRailLabel}
            {...views?.rail}
            {...railConfig?.views?.container}
          >
            {railSectionList}
          </Vertical>
        )}

        {!isMobile && hasDock && isDockOpen && resolvedDockSide === 'left' && (
          <Vertical
            width={dockConfig?.width ?? 300}
            height="100%"
            backgroundColor="theme-surface"
            borderRightWidth={1}
            borderRightColor="theme-border"
            accessibilityLabel={resolvedDockLabel}
            {...views?.dock}
            {...dockConfig?.views?.container}
          >
            {dockConfig ? dockConfig.content : customDock}
          </Vertical>
        )}

        {stageElement}

        {!isMobile && hasDock && isDockOpen && resolvedDockSide === 'right' && (
          <Vertical
            width={dockConfig?.width ?? 300}
            height="100%"
            backgroundColor="theme-surface"
            borderLeftWidth={1}
            borderLeftColor="theme-border"
            accessibilityLabel={resolvedDockLabel}
            {...views?.dock}
            {...dockConfig?.views?.container}
          >
            {dockConfig ? dockConfig.content : customDock}
          </Vertical>
        )}
      </Horizontal>

      {hasRail && isMobile && (
        <DrawerOverlay
          isOpen={isRailOpen}
          onClose={() => setRailOpen(false)}
          disableMotion={disableMotion}
        >
          <DrawerContainer
            placement="left"
            size="sm"
            isOpen={isRailOpen}
            disableMotion={disableMotion}
          >
            <DrawerHeader onClose={() => setRailOpen(false)}>
              <Text fontSize={15} fontWeight="600" color="theme-text">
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
          disableMotion={disableMotion}
        >
          <DrawerContainer
            placement={resolvedMobilePlacement}
            size="lg"
            isOpen={isDockOpen}
            disableMotion={disableMotion}
          >
            <DrawerHeader onClose={() => setDockOpen(false)}>
              <Text fontSize={15} fontWeight="600" color="theme-text">
                {typeof dockConfig?.title === 'string'
                  ? dockConfig.title
                  : resolvedDockLabel}
              </Text>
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
