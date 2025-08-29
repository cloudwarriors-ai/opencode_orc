/**
 * Validates an email address according to RFC 5322 standards.
 *
 * @param email - The email address to validate
 * @returns True if the email is valid, false otherwise
 */
export function isValidEmail(email: string): boolean {
  if (!email) return false

  // RFC 5322 compliant regex pattern for email validation
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

  // Check if email is too long
  if (email.length > 254) return false

  // Check if local part is too long
  const parts = email.split("@")
  if (parts[0].length > 64) return false

  return emailRegex.test(email)
}
