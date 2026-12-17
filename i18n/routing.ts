import { defineRouting } from "next-intl/routing";

// Spanish is the default: RIL's data and most users are Spanish-speaking.
export const routing = defineRouting({
  locales: ["es", "en", "pt"],
  defaultLocale: "es",
});

export type Locale = (typeof routing.locales)[number];
