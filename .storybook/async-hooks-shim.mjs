// expo-font's web build imports AsyncLocalStorage for server rendering only and
// never reaches it in a browser (it checks `window` first). Webpack still has
// to resolve the `node:` import, so the browser preview gets this stand-in.
export class AsyncLocalStorage {
  getStore() {
    return undefined;
  }

  run(_store, callback, ...args) {
    return callback(...args);
  }
}
