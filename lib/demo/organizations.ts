import "server-only";
import type { Org } from "@/lib/airtable";

const groups = [
  {
    role: "Professional Services",
    names: ["Cacao Studio", "Pampa Consulting", "Horizonte Agency"],
  },
  {
    role: "Incubators & Accelerators",
    names: ["Latido Lab", "Cóndor Hub", "Brote Accelerator"],
  },
  {
    role: "Impact Investors",
    names: ["Umbral Fund", "Altiplano Capital", "Raíz Ventures"],
  },
  {
    role: "Ecosystem Builders",
    names: ["Aurora Network", "Quetzal Collective", "Mosaico Alliance"],
  },
  {
    role: "Workspaces & Infrastructure",
    names: ["Atlas Workspace", "Viento Hub", "Azul Center"],
  },
  {
    role: "Research & Knowledge",
    names: ["Jaguar Institute", "Impulso Research", "Trama Lab"],
  },
];

const countries = ["Mexico", "Colombia", "Argentina"];

export const demoOrganizations: Org[] = groups.flatMap((group, groupIndex) =>
  group.names.map((name, index) => ({
    id: `demo-${groupIndex}-${index}`,
    name,
    logoUrl: null,
    operatingCountries: [countries[index]],
    nature: [],
    stage: null,
    foundedYear: null,
    city: null,
    state: null,
    country: countries[index],
    mainSdg: null,
    secondarySdgs: [],
    audience: [],
    category: [],
    role: [group.role],
    brochureUrl: null,
    cohortYear: null,
    isMember: false,
  }))
);

// Extra fictional records to preview panel overflow.
const investorTemplate = demoOrganizations.find(
  (org) => org.id === "demo-2-0"
);

if (investorTemplate) {
  for (let index = 1; index <= 7; index++) {
    demoOrganizations.push({
      ...investorTemplate,
      id: `demo-investor-extra-${index}`,
      name: `Demo Investor ${index}`,
    });
  }
}
