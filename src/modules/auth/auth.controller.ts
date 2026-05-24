import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";
import { pool } from "../../config/db";
import { envVars } from "../../config/env";
import sendResponse from "../../utils/sendResponse";
import { generateToken } from "../../utils/generateToken";

export const signupUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    // Validation
    if (!name || !email || !password) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "name, email, and password are required");
    }
    if (role && !["contributor", "maintainer"].includes(role)) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "role must be contributor or maintainer");
    }

    const existingUser = await pool.query("SELECT id FROM users WHERE email = $1", [email]);

    if (existingUser.rows.length > 0) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "User already exists", null, "Duplicate email");
    }

    const hashedPassword = await bcrypt.hash(password, envVars.BCRYPT_SALT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role || "contributor"]
    );

    return sendResponse(res, StatusCodes.CREATED, true, "User registered successfully", result.rows[0]);
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Failed to register user", null, error);
  }
};

export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, StatusCodes.BAD_REQUEST, false, "email and password are required");
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];

    if (!user) {
      return sendResponse(res, StatusCodes.UNAUTHORIZED, false, "Invalid credentials");
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      return sendResponse(res, StatusCodes.UNAUTHORIZED, false, "Invalid credentials");
    }

    const token = generateToken({ id: user.id, name: user.name, role: user.role });

    return sendResponse(res, StatusCodes.OK, true, "Login successful", {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    });
  } catch (error) {
    return sendResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, false, "Login failed", null, error);
  }
};
