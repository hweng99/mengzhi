import { describe, it, expect } from "vitest";
import { extractJson, MalformedOutputError } from "../lib/ai/interpret";
import { sortLenses } from "../lib/ai/dream-schema";

describe("extractJson", () => {
  it("parses a plain JSON object", () => {
    expect(extractJson('{"a":1,"b":"x"}')).toEqual({ a: 1, b: "x" });
  });

  it("parses a ```json fenced block", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it("ignores trailing prose that itself contains a brace (the reviewer's bug case)", () => {
    // A naive lastIndexOf('}') would capture the brace in the sign-off and throw.
    const reply = '{"a":1,"b":2}\n\n希望這個解讀對你有幫助 :) (備註:若 {心情} 持續…)';
    expect(extractJson(reply)).toEqual({ a: 1, b: 2 });
  });

  it("respects braces inside string values", () => {
    expect(extractJson('prefix {"note":"has a } brace inside"} suffix')).toEqual({
      note: "has a } brace inside",
    });
  });

  it("respects escaped quotes inside string values", () => {
    expect(extractJson('{"q":"she said \\"hi\\" }"}')).toEqual({ q: 'she said "hi" }' });
  });

  it("throws MalformedOutputError when there is no JSON object", () => {
    expect(() => extractJson("沒有任何 JSON 在這裡")).toThrow(MalformedOutputError);
  });

  it("throws MalformedOutputError on invalid JSON inside balanced braces (so the retry fires)", () => {
    expect(() => extractJson("{ not valid json }")).toThrow(MalformedOutputError);
  });
});

describe("sortLenses", () => {
  it("reorders into the canonical jung→traditional→science sequence", () => {
    const input = [
      { framework: "science" as const, x: 1 },
      { framework: "jung" as const, x: 2 },
      { framework: "traditional" as const, x: 3 },
    ];
    expect(sortLenses(input).map((l) => l.framework)).toEqual(["jung", "traditional", "science"]);
  });

  it("does not mutate the input array", () => {
    const input = [
      { framework: "science" as const },
      { framework: "jung" as const },
    ];
    sortLenses(input);
    expect(input.map((l) => l.framework)).toEqual(["science", "jung"]);
  });
});
