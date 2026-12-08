# App Studio v1.0 — Complete Agent Reference (Base + Motion)

Use this document as context whenever generating UI or animated components with **app-studio v1.0** and **app-studio/motion**.

---

## 1. Core Imports

Everything is exported directly from **`app-studio`** (recommended — single import, fully tree-shaken). Layer 2 orchestration primitives are also available from `app-studio/motion` if you prefer a separate subpath (never import layout primitives like `View`/`Grid`/`Text` from `app-studio/motion`).

```tsx
// Single import from 'app-studio' covers layout, typography, styling, AND all motion layers:
import {
  View,
  Horizontal,
  Vertical,
  Center,
  Grid,
  Text,
  Button,
  Image,
  Input,
  Reveal,
  Presence,
  Stagger,
  Draw,
  Typewriter,
  useInView,
  useScrolled,
  useScrollSpy,
  useMotion,
  useReducedMotion,
  // Layer 2 — multi-step timelines, spatial travel, shared-element FLIP
  // (also importable from 'app-studio/motion'):
  useTimeline,
  Scene,
  Cue,
  Stage,
  Travel,
  Actor,
  SharedLayout,
} from 'app-studio';
```

---

## 2. Base Primitives & Styling Rules

1. **CSS properties are props directly on components** (`padding={24}`, `gap={16}`, `borderRadius={16}`, `backgroundColor="theme-surface"`).
2. **Use standard CSS flex/box property names** (NOT Chakra/MUI shortcuts):
   - ✅ `alignItems="center"`, `justifyContent="space-between"` / `"flex-end"` / `"center"`
   - ❌ NEVER `align="center"` or `justify="between"` / `justify="end"`
   - ✅ `padding={20}`, `padding="12px 20px"`, `paddingHorizontal={16}`, `paddingVertical={10}`
   - ❌ NEVER `padding={{ x: 12, y: 6 }}` (objects are ONLY for responsive breakpoints!)
   - ✅ `borderRadius={16}`, `borderRadius="full"` (maps to `9999px`)
   - ✅ `shadow="sm" | "md" | "lg" | "xl"` or `boxShadow="0 16px 40px rgba(0,0,0,0.18)"`
3. **Layout Primitives:**
   - `<Vertical gap={16}>` = flex column (`display: flex; flex-direction: column`).
   - `<Horizontal gap={12} alignItems="center">` = flex row (`display: flex; flex-direction: row`).
   - `<Center>` = flex centered on both axes (`justify-content: center; align-items: center`).
   - `<Grid columns={{ base: 1, md: 2, lg: 3 }} gap={24}>` = responsive CSS Grid (`repeat(n, minmax(0, 1fr))`).
   - `<View>` = generic container (auto-enables `display="flex"` when flex props like `alignItems`/`justifyContent` are passed; accepts `as="section" | "article" | "header" | "nav" | "main"`).
   - `<Button>` = HTML `<button>` (auto-centered via `display="inline-flex" alignItems="center" justifyContent="center"`; NO `variant` prop in core `app-studio` — style explicitly with `padding`, `borderRadius`, `backgroundColor`, `border`, `color`, `cursor="pointer"`, `interactive="press"`).
   - `<Text>` = typography primitive (`heading="h1".."h6"`, `fontSize`, `fontWeight`, `lineHeight={1.5}`, `color`, `fontFamily="theme-mono"`).
4. **Color Tokens (DASHES ONLY — adapt automatically to Light & Dark mode):**
   - Semantic slots: `theme-canvas`, `theme-surface`, `theme-text`, `theme-muted`, `theme-border`, `theme-primary`, `theme-secondary`, `theme-on-primary`, `theme-success`, `theme-error`, `theme-warning`.
   - **Important:** `color-white` / `color-black` **invert in dark mode** (`color-white` → `#000` in dark, `color-black` → `#fff` in dark). Use `theme-on-primary` for text on `theme-primary`, and **`light-white`** (fixed `#fff`) for white text on saturated backgrounds like `color-red-600`, `color-indigo-600`, `color-emerald-600`!
   - Palette tokens: `color-white`, `color-black`, `light-white`, `light-black`, `color-blue-500`, `color-indigo-500`, `color-emerald-500`, `color-red-600`, `color-slate-900`, `color-gray-100`.
   - Alpha suffix (`0..1000`): `theme-primary-150` (15% alpha), `color-blue-500-200` (20% alpha), `color-emerald-500-150` (15% alpha).
   - ❌ NEVER dot notation (`color-gray.50`).
   - Floating centered badge on top of a card: `position="absolute" top={-14} left="50%" x="-50%"` (keeps the badge centered horizontally on the top border!).
5. **Interactive States & Focus:**
   - ✅ `_hover={{ y: -2, borderColor: 'theme-primary' }}`, `_active={{ scale: 0.97 }}`, `_focusVisible={{ ... }}`.
   - ❌ NEVER `css={{ "&:hover": ... }}` (silently ignored!).
6. **Responsive Props (Mobile-First: `sm: 640`, `md: 768`, `lg: 1024`, `xl: 1280`):**
   - Pass inline responsive objects on ANY CSS prop or `Grid` `columns`:
     `padding={{ base: 20, md: 40, lg: 64 }}`, `fontSize={{ base: 28, md: 40, lg: 52 }}`, `columns={{ base: 1, md: 2, lg: 3 }}`, `flexDirection={{ base: 'column', md: 'row' }}`, `display={{ base: 'flex', lg: 'none' }}`.

---

## 3. Motion & Animation System (v1.0)

**All App Studio motion primitives automatically respect `prefers-reduced-motion`, global pause, and GPU-safe properties (never `transition: all`). Never hand-write `<style>`, `@keyframes`, or legacy `Animation.*` / `animate=` props.**

### Layer 0 — Element Motion Props (Zero Hooks)
- **GPU transforms:** `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotate` (also valid inside `_hover` / `_active`).
- **Transitions:** `transition="fast" | "base" | "slow" | "spring"`.
- **Micro-interactions:** `interactive="press"` (buttons), `interactive="lift"` (cards), `interactive="subtle"` (icon buttons/links).
- **Entry & controlled toggle:** `enter="fade" | "fadeUp" | "fadeDown" | "fadeLeft" | "fadeRight" | "pop" | "scale" | "blur" | "reveal"`, `enterDelay={120}`, optional `when={bool}` (keeps DOM space -> `CLS = 0`).
- **Ambient loops:** `loop="float" | "pulse" | "breathe" | "spin" | "shimmer"` (auto-pauses on reduced motion, hidden tabs, global pause).

### Layer 1 — Core Motion Components & Hooks
- **`<Reveal enter="fadeUp">`**: SSR & LCP-safe viewport reveal (elements already above the fold stay visible immediately; below-the-fold elements reveal smoothly once scrolled into view).
- **`<Presence show={open} enter="pop" exit="fade">`**: Keeps its single child mounted during exit transition, then unmounts cleanly. Automatically merges onto its single child (so `position="fixed"` modals & toasts work natively without wrapper clipping!).
- **`<Stagger as={Grid} columns={{ base: 1, md: 2, lg: 3 }} gap={24} trigger="view" step="card" perRow="auto">`**: Staggers cards cleanly with automatic equal-height stretch and per-row delay reset.
- **`<Draw trigger="mount" duration="scene"><path ... /></Draw>`**: Animates SVG `stroke-dashoffset` from `1` to `0`.
- **`<Text heading="h1" reveal="words | chars | lines">`**: Splits text visually while keeping full `aria-label` accessible.
- **`<Typewriter text="..." reserveSpace />`**: Reserves final text height (`CLS = 0`). Inside `<Scene>`, pass `at="stepId"` to sync typing 1:1 with the timeline!
- **Hooks:** `useScrolled(12)`, `useScrollSpy(['hero', 'features', 'pricing', 'faq'])`, `useInView({ once: true })`, `useMotion()`, `useReducedMotion()`.

### Layer 2 — Orchestrated Scenes (`app-studio/motion`)
- **`useTimeline({ steps, hold, playWhen, reducedAt })`**: Named steps with `duration`, `offset` (negative overlaps previous step), and `announce` (fires on pass 0 only). Auto-pauses offscreen and when tab is hidden. Under `prefers-reduced-motion`, snaps immediately to `reducedAt` with 0 timers.
- **`<Scene timeline={tl} label="..." transcript="...">`**: Attaches `tl.ref`, exposes timeline to `<Cue>` and `<Typewriter at="..." />`, renders polite live region & hidden transcript.
- **`<Stage>` + `anchor="name"` + `<Travel>`**:
  - **IMPORTANT:** Put `anchor="user-card"` directly on your layout card (`<Vertical anchor="user-card">` or `<View anchor="user-card">`). **NEVER** wrap layout cards in `<Actor>`!
  - `<Travel from="user-card" to="agent-card" when={tl.reached('route')} duration={700}>` automatically measures anchor centers via `ResizeObserver` and glides a glowing packet from `from` to `to` on the GPU.
  - On the web, `Travel` inside a `Scene` pauses and resumes with its timeline. Set `playWhen: playing` on `useTimeline` for Play/Pause controls and call `tl.restart()` for Replay.
  - For a packet that stays visible after Play, use `when={started && tl.reached("route")}` with `stay` and set `reducedAt` to `route` or a later step. Keep `Travel` mounted in reduced motion. It snaps to the destination and follows the anchor on resize.
  - For manual playback, keep the visible phase at its initial step until Play, for example `const phase = started ? tl.currentStep : "request"`. Pass the cards’ `anchor` values to `from` and `to`.
  - `<Actor at="user-card">` is ONLY for a floating overlay (like a spotlight or guided cursor) that moves between anchors.
- **`<Cue at="result" enter="pop">`**: Keeps DOM slot (`CLS = 0`), pops in at step `result`, disables reverse transitions on loop reset (`tl.resetting`).
- **`<SharedLayout>` + `<View layoutId="active-pill" />`**: Automatic WAAPI FLIP animation between tabs/states.

---

## 4. Canonical Production Patterns

### Pattern A — Modal Backdrop + Spring Panel + Auto-Dismiss Toast

```tsx
const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

const confirmDelete = () => {
  setOpen(false);
  setToastOpen(true);
  if (timerRef.current) clearTimeout(timerRef.current);
  timerRef.current = setTimeout(() => setToastOpen(false), 3000);
};

// Separate <Presence> for backdrop fade vs dialog spring pop:
<Presence show={open} enter="fade" exit="fade">
  <View
    position="fixed"
    top={0}
    right={0}
    bottom={0}
    left={0}
    zIndex={100}
    backgroundColor="rgba(2, 6, 23, 0.72)"
    backdropFilter="blur(6px)"
    onClick={() => setOpen(false)}
  />
</Presence>

<Presence show={open} enter="pop" exit="fade">
  <Center
    position="fixed"
    top={0}
    right={0}
    bottom={0}
    left={0}
    zIndex={101}
    padding={20}
    pointerEvents="none"
  >
    <Vertical
      role="dialog"
      aria-modal="true"
      aria-labelledby="dlg-title"
      pointerEvents="auto"
      width="100%"
      maxWidth={440}
      padding={28}
      gap={16}
      borderRadius={16}
      backgroundColor="theme-surface"
      border="1px solid theme-border"
      shadow="xl"
    >
      <Text id="dlg-title" heading="h3" color="theme-text">Delete project?</Text>
      <Horizontal gap={12} justifyContent="flex-end">
        <Button
          padding="10px 16px"
          borderRadius={10}
          backgroundColor="transparent"
          border="1px solid theme-border"
          color="theme-text"
          interactive="press"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
        <Button
          padding="10px 16px"
          borderRadius={10}
          backgroundColor="color-red-600"
          border="none"
          color="color-white"
          interactive="press"
          onClick={confirmDelete}
        >
          Delete
        </Button>
      </Horizontal>
    </Vertical>
  </Center>
</Presence>
```

### Pattern B — Multi-Step Spatial Product Scene (`app-studio/motion`)

```tsx
const tl = useTimeline({
  steps: [
    { id: 'prompt', duration: 900, announce: 'User types prompt: Generate pricing grid' },
    { id: 'route', duration: 700, offset: -150, announce: 'Routing request to AI agent' },
    { id: 'result', duration: 500, announce: 'Agent completed: Ready — 42 lines' },
  ],
  hold: 2200,
  reducedAt: 'result',
});

<Scene timeline={tl} label="AI workflow demo" transcript="User prompt routed to AI agent producing 42 lines.">
  <Stage width="100%" padding={{ base: 20, md: 32 }}>
    <Grid columns={{ base: 1, md: 2 }} gap={{ base: 24, md: 56 }} alignItems="stretch">
      {/* Put `anchor` directly on layout cards — NEVER wrap cards in <Actor> */}
      <Vertical anchor="user-card" padding={20} gap={12} borderRadius={16} backgroundColor="theme-surface" border="1px solid theme-border">
        <Text fontFamily="theme-mono" fontSize={12} color="theme-muted">USER</Text>
        <Typewriter at="prompt" text="Generate pricing grid" reserveSpace fontFamily="theme-mono" fontSize={14} color="theme-text" />
      </Vertical>

      <Vertical anchor="agent-card" padding={20} gap={12} borderRadius={16} backgroundColor="theme-surface" border="1px solid theme-border">
        <Text fontFamily="theme-mono" fontSize={12} color="theme-muted">AGENT</Text>
        <Cue at="result" enter="pop">
          <Horizontal gap={8} alignItems="center" paddingHorizontal={12} paddingVertical={6} borderRadius="full" backgroundColor="color-emerald-500-150">
            <View widthHeight={8} borderRadius="full" backgroundColor="color-emerald-500" loop="pulse" />
            <Text fontSize={13} fontWeight={600} color="color-emerald-500">Ready — 42 lines</Text>
          </Horizontal>
        </Cue>
      </Vertical>
    </Grid>

    {/* Measured anchor-to-anchor GPU travel */}
    <Travel from="user-card" to="agent-card" when={tl.reached('route')} duration={700}>
      <Horizontal gap={6} alignItems="center" paddingHorizontal={12} paddingVertical={6} borderRadius="full" backgroundColor="theme-primary" color="theme-on-primary" shadow="lg">
        <View widthHeight={6} borderRadius="full" backgroundColor="color-white" loop="pulse" />
        <Text fontSize={12} fontWeight={600} color="theme-on-primary">Routing…</Text>
      </Horizontal>
    </Travel>
  </Stage>
</Scene>
```

### Pattern C — Play, Pause, Replay with reduced motion (web)

Use `playWhen` as the playback switch and derive the visible phase from the timeline after Play. Place `Travel` directly inside `Stage` and give each card an `anchor`. With `reducedAt: 'ready'` and `stay`, Play and Replay show the packet at its destination immediately when reduced motion is enabled.

```tsx
import React, { useState } from 'react';
import { Grid, View } from 'app-studio';
import { Scene, Stage, Travel, useTimeline } from 'app-studio/motion';

const labels = { request: 'Request', build: 'Build', ready: 'Ready' };

export default function WorkflowPreview() {
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const tl = useTimeline({
    steps: [
      { id: 'request', duration: 600 },
      { id: 'build', duration: 800 },
      { id: 'ready' },
    ] as const,
    playWhen: playing,
    reducedAt: 'ready',
  });
  const phase = started ? (tl.currentStep ?? 'request') : 'request';
  const ready = phase === 'ready';

  function play() {
    setStarted(true);
    setPlaying(true);
  }

  function replay() {
    tl.restart();
    setPlaying(true);
  }

  return (
    <section aria-label="Workflow preview">
      <p role="status" data-testid="stage">{labels[phase]}</p>
      <Scene timeline={tl}>
        <Stage>
          <Grid columns={{ base: 1, md: 2 }} gap={12}>
            <View anchor="request" data-testid="request-card" padding={16} border="1px solid currentColor" borderRadius={8}>
              Request
            </View>
            <View anchor="build" data-testid="build-card" padding={16} border="1px solid currentColor" borderRadius={8}>
              Build
            </View>
          </Grid>
          <Travel from="request" to="build" when={started && tl.reached('build')} duration={800} stay>
            <View data-testid="packet" aria-hidden="true" width={16} height={16} borderRadius={8} backgroundColor="#6366f1" />
          </Travel>
        </Stage>
      </Scene>
      <button type="button" data-testid="play" onClick={play} disabled={playing || ready}>Play</button>
      <button type="button" data-testid="pause" onClick={() => setPlaying(false)} disabled={!playing || ready}>Pause</button>
      <button type="button" data-testid="replay" onClick={replay} disabled={!ready}>Replay</button>
    </section>
  );
}
```
