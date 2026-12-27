/**
 * UNCOVER - ResearchHistory Mongoose Model
 * Tracks authenticated user investigations, execution status, depth,
 * and lightweight summary metrics without duplicating full report payloads.
 */

const mongoose = require("mongoose");

const historyStatsSchema = new mongoose.Schema(
  {
    sourcesCount: { type: Number, default: 0, min: 0 },
    claimsTotal: { type: Number, default: 0, min: 0 },
    verifiedCount: { type: Number, default: 0, min: 0 },
    partiallyCount: { type: Number, default: 0, min: 0 },
    disputedCount: { type: Number, default: 0, min: 0 },
    unverifiedCount: { type: Number, default: 0, min: 0 },
    conflictsCount: { type: Number, default: 0, min: 0 },
    confidenceScore: { type: Number, default: 0, min: 0, max: 100 }
  },
  { _id: false }
);

const researchHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ownership reference is required."],
      index: true
    },
    query: {
      type: String,
      required: [true, "Research query is required."],
      trim: true,
      minlength: [3, "Research query must be at least 3 characters long."],
      maxlength: [500, "Research query cannot exceed 500 characters."]
    },
    title: {
      type: String,
      trim: true,
      maxlength: [300, "Title cannot exceed 300 characters."],
      default: ""
    },
    depth: {
      type: String,
      enum: ["standard", "deep"],
      default: "standard"
    },
    status: {
      type: String,
      enum: ["COMPLETED", "PARTIAL", "EMPTY_RESULTS", "FAILED"],
      required: true,
      default: "COMPLETED"
    },
    isDemo: {
      type: Boolean,
      default: false
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResearchReport",
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    },
    errorMessage: {
      type: String,
      default: null
    },
    partialWarning: {
      type: String,
      default: null
    },
    stats: {
      type: historyStatsSchema,
      default: () => ({})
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

researchHistorySchema.index({ userId: 1, createdAt: -1 });
researchHistorySchema.index({ userId: 1, status: 1, createdAt: -1 });
researchHistorySchema.index({ query: "text", title: "text" });

module.exports =
  mongoose.models.ResearchHistory ||
  mongoose.model("ResearchHistory", researchHistorySchema);
