import { test as frameworkTest } from '@framework';
import { FakeServer } from './fake-server';

/** What the self-tests add to the fixtures of the framework. */
export interface OfflineFixtures {
  /** The fake server that answers in the place of the network. A test adds its pages to it. */
  server: FakeServer;
}

/**
 * The `test` function of the self-tests that open a browser: the `test` of the framework without a network.
 *
 * The write guard of the framework uses `context`, so the fake server is connected before the guard starts.
 * Playwright asks the newest route first. So a request meets the guard first and the server second,
 * in the same order as on a real site, where the network is behind the guard.
 */
export const test = frameworkTest.extend<OfflineFixtures>({
  server: async ({}, use) => {
    await use(new FakeServer());
  },

  context: async ({ context, server }, use) => {
    await server.listenOn(context);
    await use(context);
  },
});
