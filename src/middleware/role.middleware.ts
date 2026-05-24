import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import sendResponse from "../utils/sendResponse";

export const authorizeRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!roles.includes(req.user.role)) {
      sendResponse(
        res,
        StatusCodes.FORBIDDEN,
        false,
        "Access denied. Insufficient permissions.",
        null,
        `Required role: ${roles.join(" or ")}`
      );
      return;
    }
    next();
  };
};
