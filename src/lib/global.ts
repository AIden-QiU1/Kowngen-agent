if (!global._myGlobalState) {
  global._myGlobalState = {
    cache: new Map<string, unknown>(),
  };
}

export const globalState = global._myGlobalState as {
  cache: Map<string, unknown>;
};
