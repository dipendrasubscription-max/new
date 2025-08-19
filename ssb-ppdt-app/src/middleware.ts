import type { NextFetchEvent, NextRequest } from "next/server";

export function middleware(_: NextRequest, __: NextFetchEvent) {}

export const config = {
  matcher: "/:path*",
};

