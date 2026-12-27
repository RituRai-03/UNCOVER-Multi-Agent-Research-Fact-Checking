/**
 * UNCOVER - Research History Controller (Strict User Ownership)
 */

const mongoose = require("mongoose");
const ResearchHistory = require("../models/ResearchHistory");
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
    throw new ApiError(400, "Invalid history identifier format.", "INVALID_ID");
  }
}

async function listHistory(req, res, next) {
  try {
    ensureDb();
    const userId = req.user.id;
    const { status, q, limit = "20", page = "1" } = req.query;

    const filter = { userId };
    if (status && ["COMPLETED", "PARTIAL", "EMPTY_RESULTS", "FAILED"].includes(String(status).toUpperCase())) {
      filter.status = String(status).toUpperCase();
    }
    if (q && String(q).trim()) {
      const safePattern = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { query: { $regex: safePattern, $options: "i" } },
        { title: { $regex: safePattern, $options: "i" } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      ResearchHistory.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ResearchHistory.countDocuments(filter)
    ]);

    return sendSuccess(res, 200, "Research history retrieved.", {
      items,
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

async function getHistoryById(req, res, next) {
  try {
    ensureDb();
    validateObjectId(req.params.id);

    const record = await ResearchHistory.findOne({
      _id: req.params.id,
      userId: req.user.id
    }).lean();

    if (!record) {
      throw new ApiError(404, "Research history record not found.", "HISTORY_NOT_FOUND");
    }

    return sendSuccess(res, 200, "Research history record retrieved.", { item: record });
  } catch (err) {
    return next(err);
  }
}

async function deleteHistoryById(req, res, next) {
  try {
    ensureDb();
    validateObjectId(req.params.id);

    const deleted = await ResearchHistory.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!deleted) {
      throw new ApiError(404, "Research history record not found.", "HISTORY_NOT_FOUND");
    }

    await ResearchReport.deleteOne({
      historyId: deleted._id,
      userId: req.user.id
    });

    return sendSuccess(res, 200, "Research history and linked report deleted.", {
      deletedId: String(deleted._id)
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listHistory,
  getHistoryById,
  deleteHistoryById
};
