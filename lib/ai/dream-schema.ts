import { z } from "zod";

/**
 * The structured dream-interpretation contract. ONE generateObject call returns this.
 *
 * Design notes:
 * - Field ORDER matters: the model fills keys top-to-bottom, so listing the three
 *   independent `lenses` BEFORE `consensus` forces it to commit to each framework's
 *   reading first, then compare — that ordering IS the "three independent signals,
 *   then cross-check" discipline, recovered structurally from a single call.
 * - NO `.optional()` / `.nullish()` anywhere: OpenAI-compatible structured output
 *   rejects those (NoObjectGeneratedError / content-filter). Use required fields +
 *   empty arrays for "nothing here" (see Context7 ai-sdk troubleshooting).
 */

export const LENS_KEYS = ["jung", "traditional", "science"] as const;
export type LensKey = (typeof LENS_KEYS)[number];

/** zh-TW display name per lens — single source of truth for UI + card + prompt. */
export const LENS_LABEL: Record<LensKey, string> = {
  jung: "榮格象徵",
  traditional: "傳統解夢",
  science: "睡眠・情緒科學",
};

/** Order a reading's lenses into the canonical jung→traditional→science sequence (keyed off LENS_KEYS). */
export function sortLenses<T extends { framework: LensKey }>(lenses: readonly T[]): T[] {
  return [...lenses].sort((a, b) => LENS_KEYS.indexOf(a.framework) - LENS_KEYS.indexOf(b.framework));
}

export const CONSENSUS_LEVELS = ["high", "partial", "single", "divergent"] as const;
export type ConsensusLevel = (typeof CONSENSUS_LEVELS)[number];

const LensReading = z.object({
  framework: z.enum(LENS_KEYS).describe("框架代號:jung / traditional / science"),
  reading: z
    .string()
    .describe(
      "這個框架對夢境的獨立解讀,約 120–220 字,白話台灣用語,務必連結做夢者的近況 context;只用自己框架的視角,不引用其他框架。",
    ),
  leaning: z
    .string()
    .describe("這個框架指向的核心方向,一句話。例如「反映你正處在一個轉變期的不安」。"),
});

export const DreamReadingSchema = z.object({
  keywords: z
    .array(z.string())
    .describe("夢境的核心意象/關鍵字,2–6 個,繁體中文短詞。例如「墜落」「老房子」「被追」。"),
  lenses: z
    .array(LensReading)
    .describe("三個框架各自獨立的解讀,順序固定:榮格象徵 → 傳統解夢 → 睡眠情緒科學。三個都要出現。"),
  consensus: z
    .object({
      level: z
        .enum(CONSENSUS_LEVELS)
        .describe(
          "共識等級:high=三框架都指向同方向;partial=兩框架同意;single=只有一框架明確表態;divergent=框架間看法相反。",
        ),
      agreements: z
        .array(z.string())
        .describe("三框架(或多數)共同指向的點,每點一句;若框架間沒有交集則給空陣列 []。"),
      divergences: z
        .array(z.string())
        .describe("框架間看法不一致的點,誠實標示為「同一個夢的不同切面」;若無分歧則給空陣列 []。絕不硬湊一致。"),
      statement: z
        .string()
        .describe(
          "一句話總結共識狀態。例如 high:「三個獨立視角都指向…比較有把握」;divergent:「三個視角看法不一,這通常不是誰對誰錯,而是同一個夢的不同切面」。",
        ),
    })
    .describe("三框架交叉比對的結果。先有上面三個 lenses 的獨立解讀,才能填這裡。"),
  summary: z
    .string()
    .describe("給做夢者的一句話總結,溫暖、賦能、非預言;會印在可分享的結果圖卡上。約 30–50 字。"),
  reminder: z
    .string()
    .describe("一句輕量覺察提醒,精神是「夢境僅供自我覺察參考,真正賦予意義的是你自己」。"),
});

export type DreamReading = z.infer<typeof DreamReadingSchema>;

/** The 2–3 context questions asked before interpretation (the "先問近況" promise). */
export interface DreamContext {
  /** 最近在煩什麼 / 生活發生什麼 */
  recent: string;
  /** 最近整體心情 */
  mood: string;
  /** 是否重複出現的夢 */
  recurring: string;
}

export interface DreamInput {
  dream: string;
  context: DreamContext;
}
