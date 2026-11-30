import { defineConfig } from '@playwright/test';

/**
 * Clean canary: a config file.
 * A tool loads a config by its default export, so the default export is allowed here.
 * Nothing loads this file: Playwright reads only playwright.config.ts.
 */
export default defineConfig({ testDir: './no-tests-here' });
