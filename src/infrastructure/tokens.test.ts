import { describe, expect, it } from "vitest";
import { isTokenShape } from "@/domain/call-sheet";
import { tokensNode } from "./tokens";

describe("tokensNode", () => {
  it("genera tokens de 128 bits con la forma que acepta la hoja y distintos cada vez", () => {
    const muchos = Array.from({ length: 200 }, () => tokensNode.generate());
    expect(muchos.every(isTokenShape)).toBe(true);
    expect(new Set(muchos).size).toBe(200);
    expect(Buffer.from(muchos[0], "base64url")).toHaveLength(16);
  });

  it("guarda el SHA-256 en hexadecimal, que es lo que admite la columna token_hash", () => {
    expect(tokensNode.hash("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(tokensNode.hash(tokensNode.generate())).toMatch(/^[0-9a-f]{64}$/);
  });
});
