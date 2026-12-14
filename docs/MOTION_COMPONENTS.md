# Component motion

The kit uses the motion primitives in `app-studio` 1.0.2. The defaults live in
[`src/design-system/motion.tsx`](../src/design-system/motion.tsx).
Use `DesignSystemProvider` to set the timing once for a subtree.

| Token | Default | Use |
| --- | --- | --- |
| fast | 150 ms | Press, hover, menus, validation messages and fades |
| base | 240 ms | Active indicators, switches, dialogs and disclosure |
| slow | 360 ms | Drawer and sheet entrance, carousel track |
| spring | easing | Small changes of scale, such as a modal entrance |

## Defaults by component

| Component | Behavior |
| --- | --- |
| Modal | Backdrop fades in. Content starts at 96% scale and 6 px below its resting position. Escape returns focus to the opener. |
| Drawer, ActionSheet | Slide from the selected edge or bottom. The backdrop stays mounted through the panel exit. |
| Toast | Short directional entrance with a small icon fade. Presence removes each dismissed notification after its exit. Set duration to 0 for manual dismissal. |
| DropdownMenu, ContextMenu, Tooltip, HoverCard, Select, ComboBox | Fade and settle from the anchor with a small offset. Hover delays are independent of transition duration. |
| Command | Backdrop fade and modal entrance. |
| Tabs | The active pill or underline slides to the next trigger. Content fades without moving vertically. |
| ToggleGroup, NavigationMenu, Sidebar, Menubar, Pagination | The active indicator decelerates into place. ToggleGroup tracks the latest selection and retains the other selected states. |
| Button, ShareButton | Press compression. During loading the label or icon reserves space and the spinner overlays it. |
| Switch | Spring thumb translation and 6% horizontal stretch while pressed. |
| Checkbox, Radio, RadioGroup | Draw the check or reveal the selected dot. Validation text fades in over a short distance. |
| Card | Clickable cards lift on hover or keyboard focus. |
| Badge, Alert | Optional entrance using the animated prop. |
| StatusIndicator, Loader | Pulse or spin while visible and active. |
| Title | highlightTypewriter reserves the final text and cursor space. highlightSlide uses TextRoller for alternate phrases with controlled width changes. |
| ProgressBar, Slider | Scale the fill from its origin. Circular progress uses the SVG stroke offset. Slider follows the pointer while dragging. |
| Carousel | Translate the track. Autoplay pauses when the carousel is inactive or out of view. |
| Accordion | Web uses grid rows and opacity. The chevron rotates with the expanded state. |

## Configuration

The default reduced-motion mode follows the system setting. To shorten timings
or force static rendering, configure the provider or use a local override.

```tsx
import { MotionProvider } from 'app-studio';
import { Button, DesignSystemProvider, Switch } from '@app-studio/components';

<DesignSystemProvider motion={{ duration: { fast: 120, base: 200, slow: 320 } }}>
  <Button disableMotion>Save</Button>
  <MotionProvider motion={{ reducedMotion: 'always' }}>
    <Switch label="Notifications" />
  </MotionProvider>
</DesignSystemProvider>
```

For compound modals, pass `disableMotion` to `Modal.Overlay`. Keep the overlay
mounted and change `isOpen` so Presence can finish the exit. Removing a parent
immediately also removes its children.

## Verification

Run `npm run typecheck`, `npm run typecheck:native`, `npm run build:native`,
`npm run check:native-entry` and `npm test -- --run`. The focused suite is
`src/__tests__/motion-components.test.tsx`. Native entry checks verify the
dependency graph. Device timing and screen-reader behavior require device testing.
