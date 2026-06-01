import { VOICE_KB } from "./voice";
import { JUNG_KB } from "./jung";
import { TRADITIONAL_KB } from "./traditional";
import { SCIENCE_KB } from "./science";
import { SYNTHESIS_KB } from "./synthesis";

export { VOICE_KB, JUNG_KB, TRADITIONAL_KB, SCIENCE_KB, SYNTHESIS_KB };

/**
 * The full knowledge base, ordered for system-prompt injection: persona/safety first,
 * then the three interpretive frameworks (Jung → traditional → science) in the same
 * order the schema expects the `lenses` array, then the cross-framework synthesis rules.
 */
export const FULL_KB = [VOICE_KB, JUNG_KB, TRADITIONAL_KB, SCIENCE_KB, SYNTHESIS_KB].join("\n\n");
