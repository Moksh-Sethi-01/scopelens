import { z } from "zod";

export const CATEGORIES = ["deliverable", "feature", "pages", "content", "style", "deadline", "budget", "done", "constraint", "other"] as const;
export const STATUSES = ["confirmed", "unclear", "missing", "excluded", "later"] as const;
export const OWNERS = ["freelancer", "client", "unknown"] as const;

export const CategorySchema = z.enum(CATEGORIES);
export const StatusSchema = z.enum(STATUSES);
export const OwnerSchema = z.enum(OWNERS);
export type Category = z.infer<typeof CategorySchema>;
export type Status = z.infer<typeof StatusSchema>;
export type Owner = z.infer<typeof OwnerSchema>;

/** What the AI (or basic mode) is allowed to return. It is never trusted as is: see verify.ts. */
export const RawItemSchema = z.object({
  category: CategorySchema,
  status: z.enum(["confirmed", "unclear", "excluded", "later"]),
  text: z.string().describe("Short plain description, using only facts in the message"),
  quote: z.string().describe("Exact words copied from the message"),
  owner: OwnerSchema,
  question: z.string().describe("One short question for the client if unclear, otherwise empty"),
});
export type RawItem = z.infer<typeof RawItemSchema>;
export const RawAskSchema = z.object({
  about: z.enum(["feature", "pages", "images", "deadline", "budget", "done", "special"]).describe("What the message never mentions. special: something people in this business often forget to say"),
  label: z.string().describe("Two to four plain words naming the gap"),
  question: z.string().describe("One short question written for this exact business"),
});
export type RawAsk = z.infer<typeof RawAskSchema>;
export const RawAnalysisSchema = z.object({ items: z.array(RawItemSchema), ask: z.array(RawAskSchema).optional().describe("Always fill this in: one entry for each value of about, and up to two for special") });

export const RawChangeSchema = RawItemSchema.extend({
  kind: z.enum(["answer", "change", "new"]),
  targetId: z.string().describe("Id of the brief item this answers or changes, or empty for a new request"),
  check: z.string().describe("A pass/fail check the client stated in their own words, otherwise empty"),
});
export type RawChange = z.infer<typeof RawChangeSchema>;
export const RawReplySchema = z.object({ changes: z.array(RawChangeSchema) });

export const RawFollowUpsSchema = z.object({
  questions: z.array(z.object({ category: CategorySchema, question: z.string() })),
});

export const SourceKindSchema = z.enum(["message", "reply", "answer"]);
export const SourceSchema = z.object({
  id: z.string().max(40),
  kind: SourceKindSchema,
  label: z.string().max(200),
  text: z.string().max(8000),
});
export type Source = z.infer<typeof SourceSchema>;

export const ItemSchema = z.object({
  id: z.string().max(40),
  category: CategorySchema,
  status: StatusSchema,
  text: z.string().max(1000),
  owner: OwnerSchema,
  /** "quote" = client's words, "choice" = picked in a preview, "freelancer" = added by hand, "none" = nothing stated */
  origin: z.enum(["quote", "choice", "freelancer", "none"]),
  sourceId: z.string().max(40).nullable(),
  quote: z.string().max(2000),
  start: z.number().int().min(0).nullable(),
  end: z.number().int().min(0).nullable(),
  question: z.string().max(500),
  /** The client's own test for "finished". Never written by the AI. */
  check: z.string().max(1000),
  note: z.string().max(500),
  /** Id of the website template the client chose, if this item is about one. */
  ref: z.string().max(60).default(""),
  clientApproval: z.enum(["stated", "approved", "pending"]),
  freelancerApproval: z.enum(["pending", "approved"]),
});
export type Item = z.infer<typeof ItemSchema>;

export const BlockedSchema = z.object({ text: z.string().max(1000), reason: z.string().max(300) });
export type Blocked = z.infer<typeof BlockedSchema>;

export const EngineSchema = z.enum(["gemini", "basic", "manual", "client"]);
export type Engine = z.infer<typeof EngineSchema>;

export const ProjectSchema = z.object({
  app: z.literal("scopelens"),
  version: z.literal(2),
  title: z.string().max(200),
  createdAt: z.string().max(40),
  engine: EngineSchema,
  sources: z.array(SourceSchema).max(40),
  items: z.array(ItemSchema).max(200),
  blocked: z.array(BlockedSchema).max(100),
  uncovered: z.array(z.string().max(2000)).max(100),
  /** Item ids in the order the questions were last shown, so "1. yes" can be matched. */
  asked: z.array(z.string().max(40)).max(50),
  /** Requests from replies that the freelancer put on hold. They are never part of the brief. */
  held: z.array(ItemSchema).max(100).default([]),
});
export type Project = z.infer<typeof ProjectSchema>;

export type Change = {
  id: string;
  kind: "answer" | "change" | "new";
  target: Item | null;
  next: Item;
  warning: string;
};

export const MAX_MESSAGE = 6000;
