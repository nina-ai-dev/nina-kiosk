// fake-port.mjs: a stand-in for nina-port.js's port(panel) in tests that run a piece of her screens' code by itself. Each
// action is kept as her panel would have had it posted ([panel + "/api/do", {action, arg}]); every read waits forever.
export const fakePort = (posted = []) => (panel) => {
  const never = () => new Promise(() => {});
  return {
    panel, call: never, state: never, recent: never, conversation: never, prefs: never, screen: never, guest: never,
    stream: () => new EventTarget(), audio: () => ({}),
    act: (action, arg) => (posted.push([panel + "/api/do", arg === undefined ? { action } : { action, arg: typeof arg === "string" ? arg : JSON.stringify(arg) }]), never()),
  };
};
