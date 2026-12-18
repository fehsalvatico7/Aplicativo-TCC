
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",

      manifest: {
        name: "Sistema de Gestão Animal",
        short_name: "Gestão Animal",
        description: "Sistema de gestão e acompanhamento de animais",

        theme_color: "#2e7d32",
        background_color: "#ffffff",

        display: "standalone",

        start_url: "/",
        scope: "/",

        icons: [
          {
            src: "/icons/icon-192.png",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            type: "image/png",
          },
        ],
      },
    }),
  ],

  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    coverage: {
      reporter: ["text", "html", "json"],
      reportsDirectory: "./coverage",
    },
  },
});
