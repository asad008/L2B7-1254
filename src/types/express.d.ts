import { JwtPayload } from "jsonwebtoken";

export interface AuthUser {
  id: number;
  name: string;
  role: "contributor" | "maintainer";
}

declare global {
  namespace Express {
    interface Request {
      user: AuthUser;
    }
  }
}
