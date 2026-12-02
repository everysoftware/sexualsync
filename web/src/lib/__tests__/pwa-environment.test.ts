import { describe, expect, it } from "vitest";
import { getAccessBlockReason, type PwaEnvironment } from "../pwa-environment";
const desktop: PwaEnvironment = { android: false, embedded: false, ios: false, iosSafari: false, mobileLike: false, standalone: false };
describe("browser access", () => {
  it("allows desktop browsers without touch or PWA installation", () => {
    expect(getAccessBlockReason(desktop)).toBeNull();
    expect(getAccessBlockReason({ ...desktop, standalone: true })).toBeNull();
  });
  it("allows mobile Safari and Android browsers", () => {
    expect(getAccessBlockReason({ ...desktop, mobileLike: true, ios: true, iosSafari: true })).toBeNull();
    expect(getAccessBlockReason({ ...desktop, mobileLike: true, android: true })).toBeNull();
  });
  it("retains embedded browser and iOS installation guidance", () => {
    expect(getAccessBlockReason({ ...desktop, mobileLike: true, embedded: true })).toBe("embedded");
    expect(getAccessBlockReason({ ...desktop, mobileLike: true, ios: true })).toBe("ios-browser");
  });
});
