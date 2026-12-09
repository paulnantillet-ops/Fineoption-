import { describe, expect, it } from "vitest";
import { readNdjson } from "./ndjson";

function streamOf(chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

describe("readNdjson", () => {
  it("lit les objets même coupés au milieu", async () => {
    const events: unknown[] = [];
    await readNdjson(streamOf(['{"type":"sta', 'tus","text":"a"}\n{"type":"search",', '"query":"b"}\n']), (e) =>
      events.push(e),
    );
    expect(events).toEqual([
      { type: "status", text: "a" },
      { type: "search", query: "b" },
    ]);
  });

  it("lit la dernière ligne sans retour à la ligne", async () => {
    const events: unknown[] = [];
    await readNdjson(streamOf(['{"type":"error","code":"busy"}']), (e) => events.push(e));
    expect(events).toEqual([{ type: "error", code: "busy" }]);
  });
});
