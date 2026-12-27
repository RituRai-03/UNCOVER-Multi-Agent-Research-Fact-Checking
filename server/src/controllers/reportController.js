/**
 * UNCOVER - Research Reports Controller (Strict User Ownership)
 */

const mongoose = require("mongoose");
const ResearchReport = require("../models/ResearchReport");
const { getDatabaseStatus } = require("../config/database");
const { sendSuccess } = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");

function ensureDb() {
  if (!getDatabaseStatus().connected) {
    throw new ApiError(503, "Database service is currently unavailable.", "DATABASE_UNAVAILABLE");
  }
}

function validateObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid report identifier format.", "INVALID_ID");
  }
}

async function listReports(req, res, next) {
  try {
    ensureDb();
    const userId = req.user.id;
    const { limit = "20", page = "1" } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [reports, total] = await Promise.all([
      ResearchReport.find({ userId })
        .select("historyId title query category status consensusRating reportMetadata.compiledStats createdAt updatedAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ResearchReport.countDocuments({ userId })
    ]);

    return sendSuccess(res, 200, "Research reports retrieved.", {
      reports,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getReportById(req, res, next) {
  try {
    ensureDb();
    validateObjectId(req.params.id);

    const report = await ResearchReport.findOne({
      userId: req.user.id,
      $or: [{ _id: req.params.id }, { historyId: req.params.id }]
    }).lean();

    if (!report) {
      throw new ApiError(404, "Research report not found.", "REPORT_NOT_FOUND");
    }

    return sendSuccess(res, 200, "Research report retrieved.", { report });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listReports,
  getReportById
};
