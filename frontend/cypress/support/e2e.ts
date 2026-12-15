import "./commands";

Cypress.on("window:before:load", (win) => {
    if ("serviceWorker" in win.navigator) {
        Object.defineProperty(win.navigator, "serviceWorker", {
            configurable: true,
            value: {
                register: () => Promise.resolve({}),
                ready: Promise.resolve({}),
                getRegistrations: () => Promise.resolve([]),
                addEventListener: () => {},
                removeEventListener: () => {}
            }
        });
    }
});
