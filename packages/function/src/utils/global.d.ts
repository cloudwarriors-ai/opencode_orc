declare module "bun:test" {
  export function describe(name: string, fn: () => void): void
  export function test(name: string, fn: () => void): void
  export function expect(actual: any): {
    toBe(expected: any): void
    toEqual(expected: any): void
    not: {
      toBe(expected: any): void
      toEqual(expected: any): void
    }
  }
}
