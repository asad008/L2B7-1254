import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import sendResponse from "../utils/sendResponse";

export const globalErrorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  console.error(err);
  sendResponse(
    res,
    StatusCodes.INTERNAL_SERVER_ERROR,
    false,
    "An unexpected error occurred.",
    null,
    err.message
  );
};
