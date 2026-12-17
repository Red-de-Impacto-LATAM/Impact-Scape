import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Sends "/" to "/es" (or the visitor's browser language) and keeps the language in the URL.
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next.js internals and files with an extension (images, favicon...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
