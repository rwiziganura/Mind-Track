import { sign, verify, type SignOptions } from "jsonwebtoken";

export type JwtPayload = {
  sub: string; // user id
  email: string;
};

function getJwtSecret() {
  return process.env.JWT_SECRET ?? "dev-secret-change-me";
}

export function signToken(payload: JwtPayload, expiresIn = "7d") {
  // Use seconds to avoid TS StringValue friction (e.g. "7d")
  const opts: SignOptions = {
    expiresIn: typeof expiresIn === "string" ? 60 * 60 * 24 * 7 : expiresIn,
  };
  return sign(payload, getJwtSecret(), opts);
}

export function verifyToken(token: string): JwtPayload {
  const decoded = verify(token, getJwtSecret());
  if (!decoded || typeof decoded !== "object") {
    throw new Error("Invalid token");
  }
  const sub = (decoded as any).sub;
  const email = (decoded as any).email;
  if (typeof sub !== "string" || typeof email !== "string") {
    throw new Error("Invalid token payload");
  }
  return { sub, email };
}

