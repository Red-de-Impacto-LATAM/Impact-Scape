const roleKeys: Record<string, string> = {
  "Professional Services": "professionalServices",
  "Incubators & Accelerators": "incubators",
  "Impact Investors": "investors",
  "Ecosystem Builders": "builders",
  "Workspaces & Infrastructure": "workspaces",
  "Research & Knowledge": "research",
};

export function roleLabel(
  value: string,
  translate: (key: string) => string
): string {
  const key = roleKeys[value];
  return key ? translate(key) : value;
}
