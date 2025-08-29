import { describe, test, expect } from "bun:test"
import { isValidEmail } from "./validation"

describe("isValidEmail", () => {
  // Test valid email formats
  test("validates standard email formats", () => {
    const validEmails = [
      "user@example.com",
      "user.name@example.com",
      "user+tag@example.com",
      "user-name@example.com",
      "user_name@example.com",
      "user123@example.com",
      "user@subdomain.example.com",
      "user@example-domain.com",
      "user@example.co.uk",
    ]

    validEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(true)
    })
  })

  test("validates emails with special characters in local part", () => {
    const validEmails = ["user.name+tag@example.com", "!#$%&'*+-/=?^_`{|}~@example.com"]

    validEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(true)
    })
  })

  // Test invalid email formats
  test("rejects emails without @ symbol", () => {
    const invalidEmails = ["userexample.com", "user.example.com", "user@", "@example.com"]

    invalidEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(false)
    })
  })

  test("rejects emails with invalid characters", () => {
    const invalidEmails = [
      "user name@example.com", // space in local part
      "user[name]@example.com", // brackets in local part
      "user:name@example.com", // colon in local part
      "user;name@example.com", // semicolon in local part
      "user\\name@example.com", // backslash in local part
    ]

    invalidEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(false)
    })
  })

  test("rejects emails with invalid domain format", () => {
    const invalidEmails = [
      "user@.com",
      "user@example.",
      "user@.example.com",
      "user@example..com",
      "user@-example.com", // domain starting with hyphen
      "user@example-.com", // domain ending with hyphen
    ]

    invalidEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(false)
    })
  })

  test("rejects emails with multiple @ symbols", () => {
    const invalidEmails = ["user@example@domain.com", "user@@example.com"]

    invalidEmails.forEach((email) => {
      expect(isValidEmail(email)).toBe(false)
    })
  })

  // Test edge cases
  test("handles edge cases correctly", () => {
    // Valid edge cases
    expect(isValidEmail("a@b.c")).toBe(true) // Minimal valid email
    expect(isValidEmail("disposable.style.email.with+symbol@example.com")).toBe(true) // Long local part

    // Invalid edge cases
    expect(isValidEmail("")).toBe(false) // Empty string
    expect(isValidEmail(" ")).toBe(false) // Whitespace only
    expect(isValidEmail("user@example.com ")).toBe(false) // Trailing whitespace
    expect(isValidEmail(" user@example.com")).toBe(false) // Leading whitespace

    // Length restrictions
    const longLocalPart = "a".repeat(65) + "@example.com" // Local part > 64 chars
    expect(isValidEmail(longLocalPart)).toBe(false)

    const longEmail = "user@" + "a".repeat(250) + ".com" // Total length > 254 chars
    expect(isValidEmail(longEmail)).toBe(false)
  })
})
