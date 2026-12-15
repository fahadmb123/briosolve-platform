const tsJest = require("ts-jest").default;

const transformer = tsJest.createTransformer({
    diagnostics: false,
    tsconfig: {
        module: "commonjs",
        moduleResolution: "node",
        jsx: "react-jsx",
        verbatimModuleSyntax: false,
        esModuleInterop: true,
        types: ["jest", "node", "@testing-library/jest-dom"]
    }
});

module.exports = {
    process(sourceText, sourcePath, options) {
        const patched = sourceText.replace(/import\.meta\.env/g, "process.env");
        return transformer.process(patched, sourcePath, options);
    }
};
