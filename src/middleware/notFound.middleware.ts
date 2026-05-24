import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import sendResponse from "../utils/sendResponse";

export const notFound = (req: Request, res: Response): void => {
  sendResponse(
    res,
    StatusCodes.NOT_FOUND,
    false,
    `Route not found: ${req.method} ${req.originalUrl}`
  );
};
