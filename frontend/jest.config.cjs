module.exports = {
    preset: "ts-jest",
    testEnvironment: "jsdom",
    setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    testMatch: ["<rootDir>/src/tests/**/*.test.{ts,tsx}"],
    transform: {
        "^.+\\.tsx?$": [
            "ts-jest",
            {
                tsconfig: {
                    module: "commonjs",
                    moduleResolution: "node",
                    jsx: "react-jsx",
                    verbatimModuleSyntax: false,
                    esModuleInterop: true,
                    types: ["jest", "node", "@testing-library/jest-dom"]
                }
            }
        ]
    }
};
