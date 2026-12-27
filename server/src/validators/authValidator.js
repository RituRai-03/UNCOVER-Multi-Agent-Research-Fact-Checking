/**
 * UNCOVER - Authentication Input Validation Schemas (Zod)
 * Enforces normalized emails and strong password rules.
 */

const { z } = require("zod");

const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const emailField = z
  .string({
    required_error: "Email address is required.",
    invalid_type_error: "Email must be a string."
  })
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.");

const strongPasswordField = z
  .string({
    required_error: "Password is required.",
    invalid_type_error: "Password must be a string."
  })
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(
    PASSWORD_STRENGTH_REGEX,
    "Password must include at least one letter and one number."
  );

const registerSchema = z.object({
  name: z
    .string({
      required_error: "Full name is required.",
      invalid_type_error: "Name must be a string."
    })
    .trim()
    .min(2, "Name must be at least 2 characters long.")
    .max(80, "Name cannot exceed 80 characters."),
  email: emailField,
  password: strongPasswordField
});

const loginSchema = z.object({
  email: emailField,
  password: z
    .string({
      required_error: "Password is required.",
      invalid_type_error: "Password must be a string."
    })
    .min(1, "Password is required.")
    .max(128, "Password cannot exceed 128 characters.")
});

const forgotPasswordSchema = z.object({
  email: emailField
});

const resetPasswordSchema = z.object({
  token: z
    .string({
      required_error: "Reset token is required.",
      invalid_type_error: "Reset token must be a string."
    })
    .trim()
    .min(16, "Invalid or malformed password reset token.")
    .max(256, "Invalid or malformed password reset token."),
  password: strongPasswordField
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
};
