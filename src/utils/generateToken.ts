import jwt from "jsonwebtoken";
import { envVars } from "../config/env";

export const generateToken = (payload: object) => {
  return jwt.sign(
    payload,
    envVars.JWT_SECRET as string,
    {
      expiresIn: "7d",
    }
  );
};
