import type { ExhibitContent } from "../types";
import { deepseek41 } from "./deepseek41";
import { glm54 } from "./glm54";
import { jepa } from "./jepa";
import { lewm } from "./lewm";
import { muse } from "./muse";
import { qwen4 } from "./qwen4";

export const exhibitContent: Record<string, ExhibitContent> = {
  [qwen4.exhibit.slug]: qwen4,
  [deepseek41.exhibit.slug]: deepseek41,
  [glm54.exhibit.slug]: glm54,
  [jepa.exhibit.slug]: jepa,
  [lewm.exhibit.slug]: lewm,
  [muse.exhibit.slug]: muse,
};
