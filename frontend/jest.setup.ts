import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";
import { TransformStream, ReadableStream, WritableStream } from "stream/web";
import { BroadcastChannel } from "worker_threads";

Object.assign(globalThis, {
    TextEncoder,
    TextDecoder,
    TransformStream,
    ReadableStream,
    WritableStream,
    BroadcastChannel
});

beforeEach(() => {
    jest.clearAllMocks();
});
