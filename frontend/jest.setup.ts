import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

Object.assign(globalThis, { TextEncoder, TextDecoder });

beforeEach(() => {
    jest.clearAllMocks();
});
