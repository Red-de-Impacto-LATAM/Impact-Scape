const roleKeys: Record<string, string> = {
  "Professional Services": "professionalServices",
  "Servicios profesionales": "professionalServices",
  "Incubators & Accelerators": "incubators",
  "Incubadoras y aceleradoras": "incubators",
  "Impact Investors": "investors",
  "Inversionistas de impacto": "investors",
  "Ecosystem Builders": "builders",
  "Constructores del ecosistema": "builders",
  "Workspaces & Infrastructure": "workspaces",
  "Espacio de trabajo": "workspace",
  "Research & Knowledge": "research",
  "Investigación y desarrollo": "researchDevelopment",
};

const colors: Record<string, string> = {
  professionalServices: "#ffbc00",
  incubators: "#65b045",
  investors: "#00b8e4",
  builders: "#ed752b",
  workspaces: "#470080",
  workspace: "#470080",
  research: "#f20a91",
  researchDevelopment: "#f20a91",
};

function keyFor(value: string): string | undefined {
  return roleKeys[value.trim()];
}

export function roleLabel(
  value: string,
  translate: (key: string) => string
): string {
  const key = keyFor(value);
  return key ? translate(key) : value;
}

export function roleColor(value: string): string {
  const key = keyFor(value);
  return key ? colors[key] ?? "var(--navy)" : "var(--navy)";
}
