/**
 * The two empty frames — Plate 07 Gemini Carbon and Plate 08 Gemini Hydrogen.
 *
 * In the walkable museum, Gemini Carbon hangs in the ROTUNDA (north-east bay, the curved
 * alabaster wall under the Rotunda's brass picture light) and Gemini Hydrogen in the MAIN
 * PAINTING GALLERY (east wall bay 02, the lavender plaster, hung two degrees crooked): gilded
 * frames with engraved brass plaques, the brass wall lamps above them switched on so they light
 * only bare plaster. The frames stay; what they held was taken in the December 2026 Gemini code
 * theft — and, per the gallery's own fiction, never catalogued.
 */

export type StolenIncidentRow = {
  label: string;
  value: string;
  /** true for "[REDACTED]" fields, drawn as redaction bars. */
  redacted?: boolean;
};

export type StolenExhibit = {
  slug: string;
  plate: string;
  name: string;
  /** The subtitle under the title, e.g. "Unrecovered Weight". */
  sculpture: string;
  status: "missing" | "stolen";
  statusLabel: "Missing" | "Stolen";
  /** Where the empty frame hangs in the walkable museum. */
  room: string;
  medium: string;
  family: string;
  maker: string;
  year: string;
  reported: string;
  incident: string;
  plaqueNote: string;
  incidentRows: StolenIncidentRow[];
  dek: string;
  tags: string[];
  facts: { label: string; value: string }[];
  accent: string;
  accentSoft: string;
  poster: string;
  og: string;
  /** true for the frame hung two degrees crooked. */
  tilted: boolean;
  plaqueLine1: string;
  plaqueLine2: string;
};

export const stolenExhibits: StolenExhibit[] = [
  {
    slug: "gemini-carbon",
    plate: "07",
    name: "Gemini Carbon",
    sculpture: "Unrecovered Weight",
    status: "missing",
    statusLabel: "Missing",
    room: "Rotunda · north-east bay",
    medium: "Undisclosed architecture (status: missing)",
    family: "Undisclosed architecture",
    maker: "Google DeepMind",
    year: "2026",
    reported: "24–25 December 2026",
    incident: "INCIDENT #04-C",
    plaqueNote:
      "Removed from this wall prior to public cataloguing. The original frame remains suspended in place pending recovery. Visitors with knowledge of its layer topology or routing graph are asked to notify the curator.",
    incidentRows: [
      { label: "Parameters", value: "REDACTED", redacted: true },
      { label: "Attention Heads", value: "REDACTED", redacted: true },
      { label: "Last seen", value: "leaving the building before anyone took a proper screenshot." },
    ],
    dek: "Removed from the wall before it could be catalogued. The gilded frame hangs empty in the Rotunda's north-east bay, under the dome — the lamp above it left on, the plaque below it still asking.",
    tags: ["Missing", "Incident #04-C", "Undisclosed architecture", "Rotunda"],
    facts: [
      { label: "Plate", value: "07 — left empty" },
      { label: "Room", value: "Rotunda · north-east bay" },
      { label: "Medium", value: "Undisclosed architecture" },
      { label: "Status", value: "Missing" },
      { label: "Incident", value: "#04-C · 24–25 December 2026" },
      { label: "Maker", value: "Google DeepMind" },
      { label: "Frame", value: "Gilded wood, 242 × 293.5 cm — left lit under the dome" },
    ],
    accent: "#a79bff",
    accentSoft: "#7fe3dc",
    poster: "/posters/gemini-carbon-empty-frame.jpg",
    og: "/og/exhibit-gemini-carbon.jpg",
    tilted: false,
    plaqueLine1: "PLATE 07  /  GEMINI CARBON",
    plaqueLine2: "MISSING  /  24–25 DECEMBER 2026",
  },
  {
    slug: "gemini-hydrogen",
    plate: "08",
    name: "Gemini Hydrogen",
    sculpture: "Trace Element",
    status: "stolen",
    statusLabel: "Stolen",
    room: "Main Painting Gallery · bay 02",
    medium: "Lightweight volatile weights (status: stolen)",
    family: "Lightweight volatile weights",
    maker: "Google DeepMind",
    year: "2026",
    reported: "24–25 December 2026",
    incident: "INCIDENT #04-H",
    plaqueNote:
      "Cut cleanly from its mount during the same incident. The gallery has elected to leave the bare lavender backing under full illumination rather than substitute a replica.",
    incidentRows: [
      { label: "Architecture", value: "REDACTED", redacted: true },
      { label: "Footprint", value: "REDACTED", redacted: true },
      { label: "Condition", value: "vanished without leaving a checkpoint behind." },
    ],
    dek: "Cut cleanly from its mount in the same incident. Its frame hangs two degrees off true — rushed off the wall — under a switched-on lamp that now lights only bare lavender plaster.",
    tags: ["Stolen", "Incident #04-H", "Lightweight volatile weights", "Plate 08"],
    facts: [
      { label: "Plate", value: "08 — left empty" },
      { label: "Room", value: "Main Painting Gallery · bay 02" },
      { label: "Medium", value: "Lightweight volatile weights" },
      { label: "Status", value: "Stolen" },
      { label: "Incident", value: "#04-H · 24–25 December 2026" },
      { label: "Maker", value: "Google DeepMind" },
      { label: "Frame", value: "Gilded wood, 242 × 293.5 cm — hung 2° crooked, lit" },
    ],
    accent: "#a79bff",
    accentSoft: "#d8c8a4",
    poster: "/posters/gemini-hydrogen-empty-frame.jpg",
    og: "/og/exhibit-gemini-hydrogen.jpg",
    tilted: true,
    plaqueLine1: "PLATE 08  /  GEMINI HYDROGEN",
    plaqueLine2: "STOLEN  /  24–25 DECEMBER 2026",
  },
];

export function getStolenExhibit(slug: string): StolenExhibit | undefined {
  return stolenExhibits.find((exhibit) => exhibit.slug === slug);
}
