# Motion System & Component Animations (`@app-studio/components`)

`@app-studio/components` uses the **`app-studio` v1.0.2** motion engine across Web and React Native so every overlay, navigation bar, form control, and typography effect shares unified physics, GPU-composited animations, `CLS = 0`, and automatic `prefers-reduced-motion` support.

---

## 1. Design System Motion Tokens

Motion tokens are defined in `src/design-system/motion.tsx` (`DESIGN_SYSTEM_MOTION_TOKENS`) and automatically bridged into `app-studio`'s `<MotionProvider>` via `<DesignSystemProvider>`.

| Token | Default | Usage |
| --- | --- | --- |
| `duration.fast` | `150ms` | Micro-interactions, button press, hover states, tooltips, badges, form errors |
| `duration.base` | `240ms` | Modals, dropdowns, tabs, switches, accordions, standard transitions |
| `duration.slow` | `360ms` | Drawers, action sheets, large panels, slide transitions |
| `duration.scene` | `800ms` | Orchestrated multi-step reveals |
| `ease.out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Primary deceleration curve (drawers, accordions, progress, exits) |
| `ease.inOut` | `cubic-bezier(0.4, 0, 0.2, 1)` | Symmetrical state changes |
| `ease.spring` | `REFINED_SPRING_LINEAR_CSS` (`linear(...)`, `ζ ≈ 0.78`, `≤ 2%` peak settle, zero secondary ringing) | Tactile spring entrances, active indicators (`SharedLayout`), toasts |
| Switch curve | `cubic-bezier(0.22, 1.12, 0.36, 1)` | Crisp, restrained spring glide for the `Switch` thumb |
| `reducedMotion` | `'user'` | Follows OS `prefers-reduced-motion` (inherited if an outer `<MotionProvider>` sets `'always'` or `'never'`) |

### Non-Negotiable Guarantees

- **GPU-only compositing**: Animations operate strictly on `transform` (`x`, `y`, `scale`, `scaleX`, `scaleY`, `rotate`), `opacity`, `clip-path`, SVG `stroke-dashoffset` (`<Draw>`), or CSS `grid-template-rows: 0fr → 1fr` (`Accordion`, vertical `NavigationMenu`). No `transition: all`, raw `height`/`max-height`, `top`/`left`, or continuously animated `box-shadow`.
- **Zero layout shift (`CLS = 0`) & constant border geometry**:
  - `Button` and `ShareButton` render their `<Presence>` loader inside an absolute centered overlay sized to the exact button scale (`xs: 12px` .. `xl: 20px`) while fading the label row in place — zero width or height jump on `isLoading`.
  - Interactive borders (`Toggle` / `ToggleGroup` `ghost`, `Button` `ghost`, `Tabs` `segmented`/`underline`/`pill`, `Pagination` `outline`, `IconPicker`, `NavigationMenu`, `Sidebar`) reserve transparent borders or use `inset` `box-shadow` accents instead of toggling `borderWidth: 0 ↔ 1px`, and active triggers (`TabHeader`, `TabsTrigger`, `MenubarTrigger`, `NavigationMenu`, `SideBarNavItem`) reserve `fontWeight: 600` width via a single CSS grid cell (`1 / 1`).
  - `TypewriterEffect` reserves layout space (`reserveSpace`), and overlays (`DropdownMenu`, `ContextMenu`, `Tooltip`, `HoverCard`, `Menubar`) measure coordinates synchronously on the opening frame and freeze their last valid coordinates during exit so panels never blink at `(0, 0)` or jump back into document flow.
  - Sliding overlays (`Drawer`, `ActionSheet`) synchronize their outer backdrop exit (`OVERLAY_MOTION.panelBackdropExit`, `240ms`) with the sliding sheet exit so the backdrop never unmounts a panel mid-slide.
  - Shared-layout indicators (`Tabs`, `ToggleGroup`, `NavigationMenu`, `Menubar`, `Sidebar`, `Pagination`, `Toast`) use `MotionSharedLayout` (in `src/design-system/motion.tsx`), which measures pure untransformed offset geometry (`offsetLeft/Top/Width/Height`), skips unrelated re-renders, cancels superseded WAAPI animations cleanly, and clamps/guards against out-of-bounds or extreme scale distortion.
- **Reduced motion & auto-pause**: Every component uses `useComponentMotion(disableMotion)` (combining `useMotion()` + `useReducedMotion()`). Under `reducedMotion="always"` or OS reduced motion:
  - `<Presence>` overlays unmount synchronously with zero pending timers.
  - `<Typewriter>` and `<TextRoller>` render their final/static text immediately.
  - Infinite loops (`Loader`, `StatusIndicator`) are disabled (`loop={undefined}`), and active loops automatically pause offscreen (`useInView`) or when the browser tab is hidden (`MotionProvider`).
- **Accessibility**: `role`, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-hidden` on exiting overlays, Escape handling, focus trap, and `data-state="open" | "closed"` are preserved throughout all transitions.

---

## 2. Component Motion Reference

### Lot 1 — Overlays, Surfaces & Menus

| Component | Default Motion Primitive | Animated Properties | Reduced Motion | Native Parity |
| --- | --- | --- | --- | --- |
| `Modal` | `<Presence>` backdrop fade + subtle pop (`scale 0.97 → 1`, `y 6 → 0`, `ease.out`) | `transform`, `opacity` | Instant mount/unmount | `Modal.view.native.tsx` |
| `Drawer` | `<Presence>` synchronized backdrop (`panelBackdropExit`) + directional slide (`left \| right \| top \| bottom`, `slow` / `base` + `ease.out`) | `transform`, `opacity` | Instant mount/unmount | `Drawer.view.native.tsx` |
| `ActionSheet` | `<Portal>` + `<Presence>` synchronized column-docked backdrop (`panelBackdropExit`) + bottom sheet slide (`y 100% → 0`) | `transform`, `opacity` | Instant mount/unmount | `ActionSheet.view.native.tsx` |
| `Toast` | `<Presence>` directional spring per `ToastPosition` + `<SharedLayout>` stack reflow + subtle icon entrance | `transform`, `opacity` | Instant mount/unmount, no exit timer | `Toast.view.native.tsx` |
| `DropdownMenu` | `<Presence>` anchored to `side`/`align` (`transformOrigin`, `4–6px` offset + `scale 0.97 → 1` + fade, `ease.out`), synchronous first-frame anchor | `transform`, `opacity` | Instant mount/unmount | Shared / native |
| `ContextMenu` | `<Presence>` pointer-anchored pop (`scale 0.97 → 1` + fade, `ease.out`), synchronous anchor lock during exit | `transform`, `opacity` | Instant mount/unmount | Shared |
| `HoverCard` | `<Presence>` anchored to `side`/`align` (`getPopoverMotion` + `getPopoverTransformOrigin`), cached fixed exit coordinates | `transform`, `opacity` | Instant mount/unmount | Shared |
| `Tooltip` | `<Presence>` anchored to `side`/`align`, synchronous initial anchor & exit lock (zero `(0,0)` blink) | `transform`, `opacity` | Instant mount/unmount | Shared |
| `Command` | `<Presence>` overlay backdrop fade + modal pop (`ease.out`) | `transform`, `opacity` | Instant mount/unmount | `CommandOverlay.native.tsx` |
| `Select` / `ComboBox` | `<Presence>` anchored dropdown + GPU `rotate` chevron | `transform`, `opacity` | Instant mount/unmount, static chevron | `Select.view.native.tsx` |

### Lot 2 — Navigation & Spatial Continuity

| Component | Default Motion Primitive | Animated Properties | Reduced Motion | Native Parity |
| --- | --- | --- | --- | --- |
| `Tabs` | `<SharedLayout duration="base" ease="spring">` + `layoutId` sliding active pill (`segmented`, `pill`) or underline bar (`underline`) + subtle `TabsContent` fade/slide | `transform`, `opacity` | Instant active indicator move & tab switch | Shared |
| `Toggle` / `ToggleGroup` | `interactive="press"`, `transition="fast"`, `<SharedLayout>` + `layoutId` sliding active pill | `transform`, `opacity` | Instant toggle & indicator move | Shared |
| `NavigationMenu` | `<SharedLayout>` sliding active highlight, GPU `rotate` chevron, `grid-template-rows: 0fr → 1fr` vertical reveal, `<Presence>` horizontal submenu | `transform`, `opacity`, `grid-template-rows` | Instant state & submenu changes | Shared |
| `Menubar` | `<SharedLayout>` sliding active trigger highlight + `<Presence>` anchored submenu | `transform`, `opacity` | Instant highlight & submenu open/close | Shared |
| `Sidebar` | `<Presence>` mobile backdrop + GPU `rotate` toggle chevron + `<SharedLayout>` sliding active nav item pill | `transform`, `opacity` | Instant transitions | Shared |
| `Pagination` | `<SharedLayout>` sliding active page indicator + `interactive="press"` on enabled buttons | `transform`, `opacity` | Instant page highlight | Shared |

### Lot 3 — Controls & Tactile Micro-Interactions

| Component | Default Motion Primitive | Animated Properties | Reduced Motion | Native Parity |
| --- | --- | --- | --- | --- |
| `Button` / `ShareButton` | `interactive="press"` (subtle press scale), `transition="fast"`, zero-shift absolute `<Presence>` loader overlay sized to button scale (`CLS = 0`) | `transform`, `opacity` | No press scale; instant loader swap | `Button.view.native.tsx` |
| `Switch` | GPU `translate3d` thumb glide (`cubic-bezier(0.22, 1.12, 0.36, 1)`) + subtle pointer-down `scaleX(1.08)` stretch | `transform` | Instant thumb snap | Shared / native |
| `Checkbox` | `interactive="press"`, SVG checkmark & indeterminate dash via `<Draw>` + crisp `fast` color transition | `stroke-dashoffset`, `transform`, `opacity` | Instant final checkmark (`disableTransition`) | `Checkbox.view.native.tsx` |
| `Radio` / `RadioGroup` | `interactive="press"`, `<Presence>` inner dot scale (`0.45 → 1`), smooth error message entrance | `transform`, `opacity` | Instant dot & error state | `Radio.view.native.tsx` |
| `Card` | Auto `interactive="lift"` when clickable (`onClick`, `onPress`, or `isClickable`), GPU `translateY` without heavy `box-shadow` transitions | `transform` | Static elevation | Shared |
| `Badge` | `transition="fast"`, optional `animated` pop-in (`OVERLAY_MOTION.feedbackEnter`), `interactive="subtle"` when clickable | `transform`, `opacity` | Static mount & hover | Shared |
| `Alert` | `transition="fast"`, optional `animated` entrance (`OVERLAY_MOTION.feedbackEnter`) + spring icon entrance | `transform`, `opacity` | Static mount | Shared |
| `StatusIndicator` | `loop="pulse"` on active statuses with `useInView` + `loopPaused` auto-pause offscreen & tab-hidden | `transform`, `opacity` | Loop removed (`loop={undefined}`) | Shared |
| `FieldContainer` / `FieldContent` / `FieldLabel` / `HelperText` | `transition="fast"` on field states + `OVERLAY_MOTION.feedbackEnter` on validation error messages | `transform`, `opacity` | Instant error appearance | Shared |

### Lot 4 — Animated Typography, Progress & Feedback

| Component | Default Motion Primitive | Animated Properties | Reduced Motion | Native Parity |
| --- | --- | --- | --- | --- |
| `Title` (`TypewriterEffect`) | `app-studio` `<Typewriter>` with `reserveSpace` (`CLS = 0`), `lineBreakChar="\|"`, auto-pause via `useMotion()` | `opacity` | Renders full text immediately (zero timers) | `TypewriterEffect.native.tsx` |
| `Title` (`SlideEffect`) | `app-studio` `<TextRoller>` with `fitWidth`, GPU `translate3d`, vertical feather mask (multi-phrase) / zero-timer GPU `enter` (single phrase) | `transform`, `opacity` | Renders first/static phrase immediately (zero timers) | `SlideEffect.native.tsx` |
| `ProgressBar` | GPU `scaleX(fraction)` with `transformOrigin: 'left center'` and `ease.out` (linear) / `MOTION_EASE_OUT` stroke offset (circular) | `transform`, `stroke-dashoffset` | Instant value jump | `ProgressBar.view.native.tsx` |
| `Slider` | GPU `scaleX`/`scaleY` fill bar + synchronized full-track GPU `translate3d` thumb rail, thumb `scale` on hover/focus/drag, `<Presence>` value tooltip | `transform`, `opacity` | Instant track/thumb & tooltip | Shared |
| `Loader` | GPU `loop="spin"` (`fast: 550ms`, `normal: 900ms`, `slow: 1600ms`) + `useInView` & `loopPaused` (zero JS `setInterval` timers) | `transform` | Static spinner (`loop={undefined}`) | `Loader.view.native.tsx` |
| `Carousel` | GPU `translate3d` slide track, `interactive="press"` nav controls, `autoPlay` gated on `inView` + `active` | `transform`, `opacity` | `autoPlay` paused, instant slide switch | Shared |
| `Accordion` | `grid-template-rows: 0fr → 1fr` + `opacity` (`base` / `ease.out`), GPU `rotate` chevron & `plusMinus` morph | `grid-template-rows`, `transform`, `opacity` | Instant expand/collapse & icon snap | `Accordion.view.native.tsx` (incl. `plusMinus`) |

---

## 3. Customizing or Disabling Motion

### Override Motion Tokens Globally

Pass a `motion` object to `<DesignSystemProvider>` to customize durations, easing curves, or global reduced motion behavior:

```tsx
import { DesignSystemProvider } from '@app-studio/components';

<DesignSystemProvider
  motion={{
    duration: { fast: 120, base: 200, slow: 320 },
    reducedMotion: 'user',
  }}
>
  <App />
</DesignSystemProvider>;
```

### Force Reduced Motion or Pause a Subtree

Wrap any subtree with `app-studio`'s `<MotionProvider>`:

```tsx
import { MotionProvider } from 'app-studio';

// Immediately resolve all transitions & loops to their final state:
<MotionProvider motion={{ reducedMotion: 'always' }}>
  <Modal isOpen={open}>...</Modal>
</MotionProvider>

// Pause looping animations & auto-playing carousels without disabling transitions:
<MotionProvider paused>
  <Loader />
  <StatusIndicator status="online" label="Live" />
</MotionProvider>
```

> `<DesignSystemProvider>` automatically inherits `reducedMotion` and `paused` from any outer `<MotionProvider>`, so tests and app-level accessibility toggles work seamlessly.

### Disable Motion on a Single Component

Components across Lots 1–4 accept an optional `disableMotion?: boolean` prop:

```tsx
<Modal isOpen={open} disableMotion>...</Modal>
<Drawer isOpen={open} placement="right" disableMotion>...</Drawer>
<Tabs defaultValue="overview" disableMotion>...</Tabs>
<Switch checked={enabled} disableMotion />
<Checkbox checked={agreed} disableMotion />
<Button isLoading={saving} disableMotion>Save</Button>
<Accordion disableMotion>...</Accordion>
<Title highlightTypewriter highlight="Fast" disableMotion>Fast UI</Title>
<Loader disableMotion />
```
