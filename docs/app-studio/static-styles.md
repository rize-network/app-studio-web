# Static styles in Vite

Install TypeScript in your Vite application and add the optional App Studio plugin:

```ts
import { defineConfig } from "vite";
import { appStudioStaticStyles } from "app-studio/vite";

export default defineConfig({ plugins: [appStudioStaticStyles()] });
```

The production web build extracts supported literal layout props from `Element`, `View`, `Horizontal`, `Vertical`, `Center` and `Form`. The compiler keeps the form's browser validation settings and submit or reset handlers. Supported values include numbers, single lengths in `px`, `%`, `em` and `rem`, and a set of layout keywords for properties such as `flexWrap`, `alignSelf` and `position`. Literal strings in JSX expressions, such as `width={'100%'}`, and template literals without substitutions are supported. The plugin uses the runtime’s class names and emits the static wrapper defaults in the same stylesheet. The React component keeps its identity and skips runtime style extraction only for fully compiled elements.

Dynamic values, prop spreads, custom classes, and responsive or interactive styles keep the runtime path. A prop that overlaps a wrapper’s defaults, such as `display` on `Vertical`, keeps the entire element on the runtime path. React Native files keep their existing renderer.

For SSR, use the same plugin in the client and server Vite builds. Serve the extracted CSS assets from the Vite manifest alongside the runtime styles collected in the App Studio style registry. Load the generated CSS in each document that renders compiled components, including iframe documents.
