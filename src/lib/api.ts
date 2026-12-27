import { NextResponse } from "next/server";
import { AppError, UnauthorizedError } from "./errors";

/** Map thrown AppErrors to JSON + status; anything else becomes a 500. */
export function jsonError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("[api] unhandled error", error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof UnauthorizedError;
}
