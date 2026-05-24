import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { pool } from "../../config/db";
import sendResponse from "../../utils/sendResponse";

export const createIssue = async (req: Request, res: Response) => {
  try {
    const { title, description, type } = req.body;

    if (!title || !description || !type) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "title, description, and type are required");
    }
    if (title.length > 150) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "title must not exceed 150 characters");
    }
    if (description.length < 20) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "description must be at least 20 characters");
    }
    if (!["bug", "feature_request"].includes(type)) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "type must be bug or feature_request");
    }

    const result = await pool.query(
      `INSERT INTO issues (title, description, type, reporter_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [title, description, type, req.user.id]
    );

    return sendResponse(res, StatusCodes.CREATED, true, "Issue created successfully", result.rows[0]);
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to create issue", null, error);
  }
};

export const getAllIssues = async (req: Request, res: Response) => {
  try {
    const { sort = "newest", type, status } = req.query;

    if (type && !["bug", "feature_request"].includes(type as string)) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "type must be bug or feature_request");
    }
    if (status && !["open", "in_progress", "resolved"].includes(status as string)) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "status must be open, in_progress, or resolved");
    }

    let query = "SELECT * FROM issues";
    const conditions: string[] = [];
    const values: string[] = [];

    if (type) {
      values.push(type as string);
      conditions.push("type = $" + values.length);
    }
    if (status) {
      values.push(status as string);
      conditions.push("status = $" + values.length);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY created_at " + (sort === "oldest" ? "ASC" : "DESC");

    const issuesResult = await pool.query(query, values);

    const reporterIds = [...new Set(issuesResult.rows.map((issue) => issue.reporter_id))];

    const usersMap = new Map();
    if (reporterIds.length > 0) {
      const usersResult = await pool.query(
        "SELECT id, name, role FROM users WHERE id = ANY($1)",
        [reporterIds]
      );
      usersResult.rows.forEach((user) => usersMap.set(user.id, user));
    }

    const formattedIssues = issuesResult.rows.map((issue) => ({
      id: issue.id,
      title: issue.title,
      description: issue.description,
      type: issue.type,
      status: issue.status,
      reporter: usersMap.get(issue.reporter_id) || null,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
    }));

    return sendResponse(res, StatusCodes.OK, true, "Issues retrived successfully", formattedIssues);
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to fetch issues", null, error);
  }
};

export const getSingleIssue = async (req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM issues WHERE id = $1", [req.params.id]);

    if (result.rows.length === 0) {
      return sendResponse(res, StatusCodes.NOT_FOUND, false, "Issue not found");
    }

    const issue = result.rows[0];

    const userResult = await pool.query(
      "SELECT id, name, role FROM users WHERE id = $1",
      [issue.reporter_id]
    );

    return sendResponse(res, StatusCodes.OK, true, "Issue retrived successfully", {
      id: issue.id,
      title: issue.title,
      description: issue.description,
      type: issue.type,
      status: issue.status,
      reporter: userResult.rows[0] || null,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
    });
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to fetch issue", null, error);
  }
};

export const updateIssue = async (req: Request, res: Response) => {
  try {
    const issueResult = await pool.query("SELECT * FROM issues WHERE id = $1", [req.params.id]);

    if (issueResult.rows.length === 0) {
      return sendResponse(res, StatusCodes.NOT_FOUND, false, "Issue not found");
    }

    const issue = issueResult.rows[0];
    const isMaintainer = req.user.role === "maintainer";

    // Contributors: own issues only, and only when status is open
    if (!isMaintainer) {
      if (issue.reporter_id !== req.user.id) {
        return sendResponse(res, StatusCodes.FORBIDDEN, false, "You can only update your own issues");
      }
      if (issue.status !== "open") {
        return sendResponse(res, StatusCodes.CONFLICT, false, "You can only update issues with open status");
      }
    }

    const { title, description, type, status } = req.body;

    // Validate fields
    if (title !== undefined && title.length > 150) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "title must not exceed 150 characters");
    }
    if (description !== undefined && description.length < 20) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "description must be at least 20 characters");
    }
    if (type !== undefined && !["bug", "feature_request"].includes(type)) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "type must be bug or feature_request");
    }
    // Only maintainers can change status
    if (status !== undefined) {
      if (!isMaintainer) {
        return sendResponse(res, StatusCodes.FORBIDDEN, false, "Only maintainers can change issue status");
      }
      if (!["open", "in_progress", "resolved"].includes(status)) {
        return sendResponse(res, StatusCodes.BAD_REQUEST, false, "status must be open, in_progress, or resolved");
      }
    }

    const result = await pool.query(
      `UPDATE issues
       SET title = $1, description = $2, type = $3, status = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING *`,
      [
        title ?? issue.title,
        description ?? issue.description,
        type ?? issue.type,
        status ?? issue.status,
        req.params.id,
      ]
    );

    return sendResponse(res, StatusCodes.OK, true, "Issue updated successfully", result.rows[0]);
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to update issue", null, error);
  }
};

export const deleteIssue = async (req: Request, res: Response) => {
  try {
    const result = await pool.query("DELETE FROM issues WHERE id = $1 RETURNING id", [req.params.id]);

    if (result.rowCount === 0) {
      return sendResponse(res, StatusCodes.NOT_FOUND, false, "Issue not found");
    }

    return sendResponse(res, StatusCodes.OK, true, "Issue deleted successfully");
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to delete issue", null, error);
  }
};
