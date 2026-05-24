import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { envVars } from "../config/env";
import sendResponse from "../utils/sendResponse";
import { AuthUser } from "../types/express";

export const auth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const token = req.headers.authorization;

  if (!token) {
    sendResponse(
      res,
      StatusCodes.UNAUTHORIZED,
      false,
      "Access denied. No token provided.",
      null,
      "Missing authorization header"
    );
    return;
  }

  try {
    const decoded = jwt.verify(
      token,
      envVars.JWT_SECRET as string
    ) as AuthUser;

    req.user = decoded;
    next();
  } catch {
    sendResponse(
      res,
      StatusCodes.UNAUTHORIZED,
      false,
      "Invalid or expired token.",
      null,
      "Token verification failed"
    );
  }
};
