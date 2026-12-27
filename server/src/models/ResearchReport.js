/**
 * UNCOVER - ResearchReport Mongoose Model
 * Stores structured 4-agent verification reports owned by a single user.
 */

const mongoose = require("mongoose");

const evidenceQuoteSchema = new mongoose.Schema(
  {
    sourceId: { type: String, default: "" },
    quote: { type: String, default: "" }
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    statement: { type: String, required: true },
    status: {
      type: String,
      enum: ["VERIFIED", "PARTIALLY_VERIFIED", "DISPUTED", "UNVERIFIED"],
      default: "UNVERIFIED"
    },
    confidenceScore: { type: Number, min: 0, max: 1, default: 0.85 },
    rationale: { type: String, default: "" },
    supportingSources: { type: [String], default: [] },
    contradictingSources: { type: [String], default: [] },
    evidenceQuotes: { type: [evidenceQuoteSchema], default: [] }
  },
  { _id: false }
);

const sourceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    publisher: { type: String, default: "Web Source" },
    publishDate: { type: String, default: null },
    snippet: { type: String, default: "" },
    authorityScore: { type: Number, min: 0, max: 1, default: 0.85 },
    citationKey: { type: String, default: "" }
  },
  { _id: false }
);

const conflictSideSchema = new mongoose.Schema(
  {
    sourceId: { type: String, default: "" },
    name: { type: String, default: "" },
    position: { type: String, default: "" }
  },
  { _id: false }
);

const conflictSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    topic: { type: String, required: true },
    severity: { type: String, enum: ["LOW", "MODERATE", "HIGH"], default: "MODERATE" },
    description: { type: String, default: "" },
    sourceA: { type: conflictSideSchema, default: () => ({}) },
    sourceB: { type: conflictSideSchema, default: () => ({}) },
    explanation: { type: String, default: "" }
  },
  { _id: false }
);

const topicImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    description: { type: String, default: "" }
  },
  { _id: false }
);

const researchReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ownership reference is required."],
      index: true
    },
    historyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchHistory",
      required: [true, "ResearchHistory reference is required."],
      unique: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },
    query: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    category: {
      type: String,
      default: "Live Investigation"
    },
    status: {
      type: String,
      enum: ["COMPLETED", "PARTIAL"],
      default: "COMPLETED"
    },
    executiveSummary: { type: String, default: "" },
    keyFindings: { type: [String], default: [] },
    claims: { type: [claimSchema], default: [] },
    sources: { type: [sourceSchema], default: [] },
    conflicts: { type: [conflictSchema], default: [] },
    topicImages: { type: [topicImageSchema], default: [] },
    limitations: { type: [String], default: [] },
    conclusion: { type: String, default: "" },
    consensusRating: {
      type: String,
      enum: ["HIGH_CONSENSUS", "MODERATE_DISPUTES", "DEEPLY_CONTESTED"],
      default: "HIGH_CONSENSUS"
    },
    partialWarning: { type: String, default: null },
    reportMetadata: {
      depth: { type: String, enum: ["standard", "deep"], default: "standard" },
      aiModel: { type: String, default: "" },
      generatedQueries: { type: [String], default: [] },
      executionTimeMs: { type: Number, default: 0 },
      agentStatuses: {
        research: { type: String, default: "COMPLETED" },
        factChecker: { type: String, default: "COMPLETED" },
        conflictAnalyst: { type: String, default: "COMPLETED" },
        reportGenerator: { type: String, default: "COMPLETED" }
      },
      compiledStats: {
        sourcesCount: { type: Number, default: 0 },
        claimsTotal: { type: Number, default: 0 },
        verifiedCount: { type: Number, default: 0 },
        partiallyCount: { type: Number, default: 0 },
        disputedCount: { type: Number, default: 0 },
        unverifiedCount: { type: Number, default: 0 },
        conflictsCount: { type: Number, default: 0 },
        confidenceScore: { type: Number, default: 0 }
      }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

researchReportSchema.index({ userId: 1, createdAt: -1 });
researchReportSchema.index({ historyId: 1 }, { unique: true });

module.exports =
  mongoose.models.ResearchReport ||
  mongoose.model("ResearchReport", researchReportSchema);
