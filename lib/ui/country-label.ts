const countryCodes: Record<string, string> = {
  argentina: "AR",
  bolivia: "BO",
  brasil: "BR",
  brazil: "BR",
  chile: "CL",
  colombia: "CO",
  "costa rica": "CR",
  cuba: "CU",
  ecuador: "EC",
  "el salvador": "SV",
  guatemala: "GT",
  haiti: "HT",
  honduras: "HN",
  jamaica: "JM",
  mexico: "MX",
  nicaragua: "NI",
  panama: "PA",
  paraguay: "PY",
  peru: "PE",
  "puerto rico": "PR",
  "republica dominicana": "DO",
  "dominican republic": "DO",
  uruguay: "UY",
  venezuela: "VE",
  "estados unidos": "US",
  "united states": "US",
  canada: "CA",
  espana: "ES",
  spain: "ES",
  portugal: "PT",
  belice: "BZ",
  belize: "BZ",
  guyana: "GY",
  surinam: "SR",
  suriname: "SR",
};

export function countryLabel(value: string, locale: string): string {
  const normalized = value.trim().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const code = countryCodes[normalized];
  if (!code) return value;

  return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? value;
}
