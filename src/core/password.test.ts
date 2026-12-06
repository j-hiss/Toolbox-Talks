import { describe, expect, it } from "vitest";
import { PASSWORD_MIN, passwordProblem } from "./password";

describe("new password rules", () => {
  it("accepts a long phrase that matches its confirmation", () => {
    expect(passwordProblem("blue ladder friday", "blue ladder friday", "pat@example.com")).toBeNull();
  });
  it("needs the minimum length", () => {
    expect(passwordProblem("a".repeat(PASSWORD_MIN - 1), "a".repeat(PASSWORD_MIN - 1))).toMatch(/at least 10/);
  });
  it("refuses one character repeated, the email, a mismatch, and over 72 bytes", () => {
    expect(passwordProblem("zzzzzzzzzzzz", "zzzzzzzzzzzz")).toMatch(/repeated/);
    expect(passwordProblem("Pat@Example.com", "Pat@Example.com", "pat@example.com")).toMatch(/email/);
    expect(passwordProblem("blue ladder friday", "blue ladder monday")).toMatch(/don't match/);
    expect(passwordProblem("é".repeat(40), "é".repeat(40))).toMatch(/under 72/);
  });
});
