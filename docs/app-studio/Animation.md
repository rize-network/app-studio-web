# Motion & Animation (v1.0)

App Studio v1.0 provides a three-layer, GPU-first, accessible-by-default motion system that works across **Web** (pure CSS individual transforms, `@starting-style`, CSS `linear()` springs, WAAPI FLIP) and **React Native** (UI-thread `react-native-reanimated` worklets with zero `useSharedValue` overhead on static views).

> Upgrading from 0.x? See [MIGRATION_v1.md](../MIGRATION_v1.md) and run `codemod/v1-motion.ts`.

---

## Theme Tokens & Global Controls

Configure motion, fonts, and focus rings once on `<ThemeProvider>`:

```tsx
<ThemeProvider
  motion={{
    duration: { fast: 180, base: 280, slow: 420, scene: 800 },
    ease: {
      out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },
    stagger: { fine: 55, base: 80, card: 140 },
    reducedMotion: 'user', // 'user' | 'always' | 'never'
  }}
  fonts={{
    sans: 'Inter, system-ui, sans-serif',
    mono: 'JetBrains Mono, monospace',
  }}
  focusRing={{ color: 'theme-secondary', width: 3, offset: 3 }}
>
  <App />
</ThemeProvider>
```

Access or pause all motion globally from any component:

```tsx
import { useMotion, useReducedMotion } from 'app-studio';

const { reduced, paused, setPaused, tabVisible, tokens } = useMotion();
```

---

## Layer 0 — Element Props (Zero Hooks on Web, 0 `useSharedValue` on Static RN Views)

### Transitions & Individual GPU Transforms

Individual transform props (`x`, `y`, `scale`, `scaleX`, `scaleY`, `rotate`) compile to CSS `translate`, `scale`, `rotate` (never overwriting each other) and work inside `_hover`, `_active`, and `media`. `transition` uses an explicit GPU-safe property list — never `transition: all`.

```tsx
<View
  padding={20}
  borderRadius={16}
  transition="base" // true | 'fast' | 'base' | 'slow' | 'spring' | { duration, ease, delay, properties }
  _hover={{ y: -3, scale: 1.01 }}
  _active={{ scale: 0.98 }}
/>
```

### Tactile Micro-Interactions (`interactive`)

```tsx
<Button interactive="press">Continue</Button>
<View interactive="lift" padding={20}>Hoverable card</View>
<View interactive="subtle" onClick={open}>Toolbar icon</View>
```

### Entry & Controlled Reveal (`enter` + `when`)

- **Mount-only** (`when` omitted): compiles to zero-JS CSS `@starting-style`.
- **Controlled** (`when={boolean}`): transitions smoothly between `from` and resting state while keeping the layout slot (`CLS = 0`).

Presets: `'fade' | 'fadeUp' | 'fadeDown' | 'fadeLeft' | 'fadeRight' | 'pop' | 'scale' | 'blur' | 'reveal'`, or custom `{ from, duration?, ease?, delay? }`.

```tsx
<View enter="fadeUp" enterDelay={120} />
<View enter="pop" when={isBadgeVisible} />
```

### Ambient Loops (`loop`)

Presets: `'float' | 'pulse' | 'breathe' | 'spin' | 'shimmer'`, or custom `{ preset?, from?, to?, keyframes?, duration?, ease?, delay?, direction?, iterations?, paused? }`. Automatically pauses on `prefers-reduced-motion`, hidden browser tabs / backgrounded RN apps, and `useMotion().paused`.

```tsx
<View widthHeight={10} borderRadius={999} backgroundColor="theme-primary" loop="pulse" />
<View loop={{ preset: 'float', delay: 400 }} />
```

### Scroll-Linked CSS (`scroll`)

Wrapped in `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`:

```tsx
<View
  scroll={{
    from: { y: 40, opacity: 0.6 },
    to: { y: 0, opacity: 1 },
    timeline: 'view', // 'view' | 'scroll' | 'root' | '--named'
    range: 'entry 0% cover 45%',
  }}
/>
```

### Custom Keyframes Escape Hatch (`keyframes`)

Manager-scoped (SSR-safe), supports theme color tokens (`theme-primary`, `color-blue-500`) and individual transform shorthands (`x`, `y`, `scale`, `rotate`):

```tsx
<View
  keyframes={{
    from: { scale: 1, backgroundColor: 'theme-primary' },
    '50%': { scale: 1.08, backgroundColor: 'theme-secondary' },
    to: { scale: 1, backgroundColor: 'theme-primary' },
    duration: 1400,
    iterations: 'infinite',
  }}
/>
```

---

## Layer 1 — Core Motion Components & Hooks (`app-studio`)

### `<Reveal>` (SSR & LCP-Safe)

Renders `opacity: 1` on SSR. Elements already in or above the viewport on mount stay visible with zero flash; only below-the-fold elements snap to `from` before paint and reveal via `IntersectionObserver`. Polymorphic (`as`, `gridColumn`, `flex`) + optional `asChild`.

```tsx
<Reveal enter="fadeUp" as="section" margin="0px 0px -8% 0px">
  <FeatureSection />
</Reveal>
```

### `<Presence>` (Mount / Unmount Transitions)

Keeps children mounted through exit transitions before unmounting:

```tsx
<Presence show={isOpen} enter="pop" exit="fade" onExited={cleanup}>
  <Dialog />
</Presence>
```

### `<Stagger>` (Lists & Responsive Grids)

Accepts polymorphic `as={Grid | Horizontal | Vertical}` and `perRow="auto" | number` (resets stagger index on every visual row via `ResizeObserver`):

```tsx
<Stagger
  as={Grid}
  columns={{ base: 1, md: 2, lg: 3 }}
  gap={24}
  trigger="view"
  step="card"
  perRow="auto"
>
  {cards.map((card) => (
    <Card key={card.id} {...card} />
  ))}
</Stagger>
```

### `<Draw>` (SVG Stroke Drawing)

```tsx
<svg viewBox="0 0 120 40">
  <Draw trigger="view" duration="scene">
    <path d="M4 32 Q60 4 116 32" fill="none" stroke="currentColor" strokeWidth={3} />
  </Draw>
</svg>
```

### `<Text reveal>` & `<Typewriter>`

```tsx
<Text heading="h1" reveal="words" revealTrigger="mount">
  Ship faster with declarative motion
</Text>

{/* Zero-CLS by default (reserveSpace={true}), deterministic `progress` or `<Scene>` `at` sync */}
<Typewriter text="Building workspace..." reserveSpace typingSpeed={35} />
```

### Viewport & Scroll Hooks

- `useInView({ ref?, once?, margin?, threshold? })` — unified viewport observer.
- `useScrolled(threshold = 8)` — passive rAF scroll boolean (flips state only on threshold crossing).
- `useScrollSpy(ids, { rootMargin?, threshold? })` — active section tracker.

---

## Layer 2 — Orchestrated Scenes (`app-studio/motion`)

Tree-shaken subpath for multi-step product demos, spatial travels between anchors, and shared-element FLIP layouts (full Web + React Native parity):

```tsx
import {
  useTimeline,
  Scene,
  Cue,
  Stage,
  Travel,
  Actor,
  SharedLayout,
} from 'app-studio/motion';

function ProductDemo() {
  const tl = useTimeline({
    steps: [
      { id: 'prompt', duration: 900, announce: 'Prompt submitted' },
      { id: 'route', duration: 700, offset: -150 },
      { id: 'result', duration: 500, announce: 'Result ready' },
    ],
    hold: 2400,
    reducedAt: 'result',
  });

  return (
    <Scene timeline={tl} label="Workflow demo" transcript="Prompt routed to agent and completed.">
      <Stage padding={24}>
        <Horizontal justifyContent="space-between">
          <View anchor="user" padding={12}>User</View>
          <View anchor="agent" padding={12}>Agent</View>
        </Horizontal>

        <Travel from="user" to="agent" when={tl.reached('route')} duration={700}>
          <View widthHeight={12} borderRadius={999} backgroundColor="theme-primary" />
        </Travel>

        <Cue at="result" enter="pop">
          <Text>Done!</Text>
        </Cue>
      </Stage>
    </Scene>
  );
}
```

For a user-started scene on the web, keep `Travel` mounted when reduced motion is enabled. Use `when={started && tl.reached("route")}` with `stay`, and set the timeline’s `reducedAt` to `route` or a later step. After Play, the packet snaps to its destination and stays aligned as the layout changes. Use the cards’ `anchor` props for the route, and keep the visible stage at its initial step until Play.

### Shared-Element FLIP (`<SharedLayout>` + `layoutId`)

```tsx
<SharedLayout>
  <Horizontal gap={8}>
    {tabs.map((tab) => (
      <Button key={tab} position="relative" onClick={() => setActive(tab)}>
        {active === tab && (
          <View layoutId="active-pill" position="absolute" inset={0} borderRadius={999} />
        )}
        <Text>{tab}</Text>
      </Button>
    ))}
  </Horizontal>
</SharedLayout>
```
