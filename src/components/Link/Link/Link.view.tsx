import React from 'react';
import { Element } from 'app-studio';
import { ExternalLinkIcon } from '../../Icon/Icon';
import { useLinkAdapter, type LinkAdapter } from './Link.adapter';
import { LinkViewProps } from './Link.props';
import { IconSizes, LinkActiveStyles } from './Link.style';

// URLs a client-side router cannot navigate to (scheme or protocol-relative).
const ABSOLUTE_URL_REGEX = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

type AnchorViewProps = LinkViewProps & { href: string };

const shouldInterceptClick = (
  event: React.MouseEvent,
  target?: string
): boolean =>
  !(
    event.defaultPrevented ||
    event.button !== 0 ||
    (target && target !== '_self') ||
    event.metaKey ||
    event.altKey ||
    event.ctrlKey ||
    event.shiftKey
  );

// The anchor itself is the styled app-studio element, so every View prop,
// state prop (_hover, _focusVisible, ...), event handler, ref, and DOM
// attribute (id, aria-*) lands on the <a> — not on a nested wrapper.
const Anchor = React.forwardRef<HTMLAnchorElement, AnchorViewProps>(
  (
    {
      children,
      href,
      iconSize = 'sm',
      underline = 'default',
      isExternal = false,
      isActive = false,
      views = {},
      to,
      adapter: _adapter,
      onNavigate: _onNavigate,
      isHovered,
      setIsHovered,
      _hover,
      ...props
    },
    ref
  ) => (
    <Element
      as="a"
      ref={ref}
      href={href}
      display="inline-flex"
      gap={3}
      alignItems="center"
      flexWrap="nowrap"
      color="inherit"
      textDecoration={underline === 'underline' ? 'underline' : 'none'}
      _hover={
        underline === 'hover'
          ? { textDecoration: 'underline', ...(_hover as object) }
          : _hover
      }
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...(isActive
        ? { 'aria-current': 'page', ...LinkActiveStyles, ...views.active }
        : {})}
      {...views.text}
      {...props}
    >
      {children}
      {isExternal && <ExternalLinkIcon widthHeight={IconSizes[iconSize]} />}
    </Element>
  )
);
Anchor.displayName = 'LinkAnchor';

// Hook-driven adapter inner component: called only when `inRouter` is true so
// router hooks like `useHref` / `useNavigate` stay guarded against out-of-router renders.
const ActiveHookRouterAnchor = React.forwardRef<
  HTMLAnchorElement,
  LinkViewProps & { adapter: LinkAdapter }
>(({ adapter, to = '/', onClick, onNavigate, ...props }, ref) => {
  const resolvedHref = adapter.useHref
    ? adapter.useHref(to)
    : adapter.resolveHref
    ? adapter.resolveHref(to)
    : to;
  const hookNavigate = adapter.useNavigate ? adapter.useNavigate() : undefined;

  const handleClick = (event: React.MouseEvent) => {
    onClick?.(event);
    if (!shouldInterceptClick(event, props.target)) return;
    if (onNavigate) {
      event.preventDefault();
      onNavigate(to, event);
    } else if (hookNavigate) {
      event.preventDefault();
      hookNavigate(to);
    } else if (adapter.navigate) {
      event.preventDefault();
      adapter.navigate(to, event);
    }
  };

  return (
    <Anchor
      {...props}
      to={to}
      href={resolvedHref}
      onClick={handleClick}
      ref={ref}
    />
  );
});
ActiveHookRouterAnchor.displayName = 'ActiveHookRouterAnchor';

const HookRouterAnchor = React.forwardRef<
  HTMLAnchorElement,
  LinkViewProps & { adapter: LinkAdapter }
>(({ adapter, ...props }, ref) => {
  const inRouter = adapter.useInRouterContext
    ? adapter.useInRouterContext()
    : true;
  if (!inRouter) {
    return <Anchor {...props} href={props.href ?? props.to ?? '/'} ref={ref} />;
  }
  return <ActiveHookRouterAnchor adapter={adapter} {...props} ref={ref} />;
});
HookRouterAnchor.displayName = 'HookRouterAnchor';

const CustomComponentAnchor = React.forwardRef<
  HTMLAnchorElement,
  LinkViewProps & { component: React.ComponentType<any> }
>(
  (
    {
      component: LinkImpl,
      children,
      to = '/',
      iconSize = 'sm',
      underline = 'default',
      isExternal = false,
      isActive = false,
      views = {},
      adapter: _adapter,
      onNavigate,
      onClick,
      isHovered,
      setIsHovered,
      _hover,
      ...props
    },
    ref
  ) => {
    const handleClick = onNavigate
      ? (event: React.MouseEvent) => {
          onClick?.(event);
          if (shouldInterceptClick(event, props.target)) {
            onNavigate(to, event);
          }
        }
      : onClick;

    return (
      <Element
        as={LinkImpl as any}
        ref={ref}
        to={to}
        onClick={handleClick}
        display="inline-flex"
        gap={3}
        alignItems="center"
        flexWrap="nowrap"
        color="inherit"
        textDecoration={underline === 'underline' ? 'underline' : 'none'}
        _hover={
          underline === 'hover'
            ? { textDecoration: 'underline', ...(_hover as object) }
            : _hover
        }
        {...(isActive
          ? { 'aria-current': 'page', ...LinkActiveStyles, ...views.active }
          : {})}
        {...views.text}
        {...props}
      >
        {children}
      </Element>
    );
  }
);
CustomComponentAnchor.displayName = 'CustomComponentAnchor';

const LinkView = React.forwardRef<HTMLAnchorElement, LinkViewProps>(
  (props, ref) => {
    const contextAdapter = useLinkAdapter();
    const adapter = props.adapter ?? contextAdapter;
    const { href, to = '/', isExternal, onNavigate, onClick } = props;
    const isInternalTarget =
      !isExternal && href == null && !ABSOLUTE_URL_REGEX.test(to);

    if (isInternalTarget && adapter?.component) {
      return (
        <CustomComponentAnchor
          component={adapter.component}
          {...props}
          ref={ref}
        />
      );
    }

    if (
      isInternalTarget &&
      (adapter?.useInRouterContext || adapter?.useHref || adapter?.useNavigate)
    ) {
      return <HookRouterAnchor adapter={adapter} {...props} ref={ref} />;
    }

    const clientNavigate =
      isInternalTarget && (onNavigate || adapter?.navigate)
        ? (event: React.MouseEvent) => {
            onClick?.(event);
            if (!shouldInterceptClick(event, props.target)) return;
            event.preventDefault();
            if (onNavigate) {
              onNavigate(to, event);
            } else {
              adapter?.navigate?.(to, event);
            }
          }
        : onClick;

    const resolvedHref =
      href ??
      (isInternalTarget && adapter?.resolveHref ? adapter.resolveHref(to) : to);

    return (
      <Anchor
        {...props}
        href={resolvedHref}
        onClick={clientNavigate}
        ref={ref}
      />
    );
  }
);
LinkView.displayName = 'LinkView';
export default LinkView;
