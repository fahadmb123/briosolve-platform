import { defineConfig } from "cypress";

export default defineConfig({
    e2e: {
        baseUrl: "http://127.0.0.1:5173",
        video: true,
        viewportWidth: 1280,
        viewportHeight: 800,
        defaultCommandTimeout: 10000,
        supportFile: "cypress/support/e2e.ts",
        specPattern: "cypress/e2e/**/*.cy.{ts,tsx}"
    }
});
