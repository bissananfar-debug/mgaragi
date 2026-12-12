import { describe, expect, it } from "vitest";
import { isNetworkError } from "@/lib/auth-errors";

describe("isNetworkError", () => {
  it("treats an unreachable sign-in service as a network problem", () => {
    expect(isNetworkError({ name: "AuthRetryableFetchError", status: 0, message: "Failed to fetch" })).toBe(true);
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
  });
  it("does not treat a wrong password as a network problem", () => {
    expect(isNetworkError({ name: "AuthApiError", status: 400, code: "invalid_credentials", message: "Invalid login credentials" })).toBe(false);
  });
});
