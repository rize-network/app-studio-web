import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { SettingsPanel } from "@app-studio/components/settings-panel";
import { DesignSystemProvider } from "@app-studio/components/theme";

function App() {
  const [appearance, setAppearance] = useState("light");
  const [notifications, setNotifications] = useState(false);
  const mode =
    appearance === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      : appearance === "dark" ? "dark" : "light";

  return (
    <DesignSystemProvider mode={mode}>
      <main style={{
        boxSizing: "border-box",
        minHeight: "100vh",
        margin: -8,
        backgroundColor: "var(--theme-canvas)",
        color: "var(--theme-text)",
        padding: 24,
        maxWidth: "100vw",
      }}>
        <h1>App Studio settings QA</h1>
        <div style={{maxWidth: 480}}>
          <SettingsPanel
            appearance={appearance}
            onAppearanceChange={setAppearance}
            notifications={notifications}
            onNotificationsChange={setNotifications}
          />
        </div>
      </main>
    </DesignSystemProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
