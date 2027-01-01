const audienceKeys: Record<string, string> = {
  "Startups & PyMEs (tu mercado son organizaciones)": "startups",
  "Corporaciones - Fundaciones Privadas y Organizaciones Internacionales No-gubernamentales (INGOs)": "corporations",
  "Gobiernos y Organizaciones Intergubernamentales (IGOs)": "governments",
};

export function audienceLabel(
  value: string,
  translate: (key: string) => string
): string {
  const key = audienceKeys[value.trim()];
  return key ? translate(key) : value;
}

export function sdgLabel(
  value: string,
  translate: (key: string) => string
): string {
  const match = value.trim().match(/^(?:ODS|SDG)\s*(1[0-7]|[1-9])\s*:\s*.+$/i);
  if (!match) return value;

  const number = Number(match[1]);
  return translate("sdgPrefix") + " " + number + ": " + translate("sdg" + number);
}
