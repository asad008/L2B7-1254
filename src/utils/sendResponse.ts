import { Response } from "express";

const sendResponse = (
  res: Response,
  statusCode: number,
  success: boolean,
  message: string,
  data?: unknown,
  errors?: unknown
) => {
  const body: Record<string, unknown> = { success, message };

  if (data !== undefined) body.data = data;
  if (errors !== undefined) body.errors = errors;

  res.status(statusCode).json(body);
};

export default sendResponse;
