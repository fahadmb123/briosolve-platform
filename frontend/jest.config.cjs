module.exports = {
    preset: "ts-jest",
    testEnvironment: "jest-fixed-jsdom",
    setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    testMatch: ["<rootDir>/src/tests/**/*.test.{ts,tsx}"],
    transformIgnorePatterns: [
        "node_modules/(?!.*(msw|until-async|rettime|cookie))"
    ],
    transform: {
        "^.+\\.tsx?$": "<rootDir>/jest.tsTransformer.cjs",
        "^.+\\.m?js$": [
            "ts-jest",
            {
                diagnostics: false,
                tsconfig: {
                    allowJs: true,
                    module: "commonjs",
                    moduleResolution: "node"
                }
            }
        ]
    }
};
