/**
 * UNCOVER - Research API Input Validation Schemas
 */

const { z } = require("zod");

const researchRequestSchema = z.object({
  query: z
    .string({
      required_error: "Research question cannot be empty.",
      invalid_type_error: "Research question must be a string."
    })
    .trim()
    .min(1, "Research question cannot be empty.")
    .min(3, "Research question must be at least 3 characters long.")
    .max(500, "Research question exceeds the maximum limit of 500 characters."),
  depth: z.enum(["standard", "deep"]).optional().default("standard"),
  step: z.enum(["research", "factchecker", "conflict", "report", "all"]).optional().default("all"),
  inputData: z.record(z.unknown()).optional().default({})
});

module.exports = {
  researchRequestSchema
};
