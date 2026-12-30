/** Stable keys stored in the database; labels are shown in the UI. */
export const BLOG_REACTION_EMOJIS = [
  { key: "heart", label: "Love", glyph: "❤️" },
  { key: "clap", label: "Applause", glyph: "👏" },
  { key: "lightbulb", label: "Insightful", glyph: "💡" },
  { key: "fire", label: "Fire", glyph: "🔥" },
  { key: "think", label: "Thought-provoking", glyph: "🤔" }
] as const;

export type BlogReactionKey = (typeof BLOG_REACTION_EMOJIS)[number]["key"];

const reactionKeySet = new Set<string>(BLOG_REACTION_EMOJIS.map((e) => e.key));

export function isBlogReactionKey(value: string): value is BlogReactionKey {
  return reactionKeySet.has(value);
}

export const BLOG_COMMENT_NAME_MAX = 100;
export const BLOG_COMMENT_BODY_MAX = 4000;
export const BLOG_COMMENT_MAX_LINKS = 4;
export const BLOG_COMMENT_MIN_FORM_MS = 3000;

export const ENGAGEMENT_VISITOR_COOKIE = "kzh_blog_vid";