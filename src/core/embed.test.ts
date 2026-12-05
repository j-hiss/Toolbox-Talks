import { describe, expect, it } from "vitest";
import { embedVerdict, parseEmbedOrigins } from "./embed";

const self = "https://app.example.com";
describe("showing the app inside another site", () => {
  it("reads the allowed sites as origins and ignores junk", () => {
    expect(parseEmbedOrigins("https://ops.example.com/dash, https://b.example.org ,ftp://x.example, nonsense")).toEqual(["https://ops.example.com", "https://b.example.org"]);
    expect(parseEmbedOrigins(undefined)).toEqual([]);
  });
  it("opened on its own is always fine", () => {
    expect(embedVerdict({ framed: false, parentOrigin: null, selfOrigin: self, allowed: [] })).toBe("top");
  });
  it("inside an allowed site, or itself, is fine", () => {
    expect(embedVerdict({ framed: true, parentOrigin: "https://ops.example.com", selfOrigin: self, allowed: ["https://ops.example.com"] })).toBe("allowed");
    expect(embedVerdict({ framed: true, parentOrigin: "https://app.example.com/x", selfOrigin: self, allowed: [] })).toBe("allowed");
  });
  it("inside any other site, an unknown parent, or with nothing allowed, it's blocked", () => {
    expect(embedVerdict({ framed: true, parentOrigin: "https://evil.example.net", selfOrigin: self, allowed: ["https://ops.example.com"] })).toBe("blocked");
    expect(embedVerdict({ framed: true, parentOrigin: "https://ops.example.com.evil.example.net", selfOrigin: self, allowed: ["https://ops.example.com"] })).toBe("blocked");
    expect(embedVerdict({ framed: true, parentOrigin: null, selfOrigin: self, allowed: ["https://ops.example.com"] })).toBe("blocked");
    expect(embedVerdict({ framed: true, parentOrigin: "https://ops.example.com", selfOrigin: self, allowed: [] })).toBe("blocked");
  });
});
