import type { RequestHandler } from "express";
import { verifyToken } from "./jwt";
import { unauthorized } from "../lib/http-errors";

declare global {
  // eslint-disable-next-line no-var
  var __mindtrack_auth_types: undefined;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: { id: number; email: string };
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.header("authorization");
  if (!header || !header.toLowerCase().startsWith("bearer ")) {
    const err = unauthorized();
    res.status(err.status).json(err.body);
    return;
  }

  const token = header.slice("bearer ".length).trim();
  try {
    const payload = verifyToken(token);
    const id = Number(payload.sub);
    if (!Number.isFinite(id) || id <= 0) throw new Error("Invalid user id");
    req.user = { id, email: payload.email };
    next();
  } catch {
    const err = unauthorized("Invalid or expired token");
    res.status(err.status).json(err.body);
  }
};

