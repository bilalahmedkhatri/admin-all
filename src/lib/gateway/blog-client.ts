import { z } from "zod";
import type { ImageAttribution } from "@/components/blog/imageAttribution";
import type { BlogApp } from "./blog";
export const categorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});
export const assetSchema = z.object({
  id: z.number().int().positive(),
  public_url: z.string().url(),
  media_type: z.string(),
  original_filename: z.string(),
  size_bytes: z.number(),
});
export const postSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string(),
  locale: z.string(),
  version: z.number().int().positive(),
  status: z.enum(["draft", "published", "archived"]),
  category_id: z.number().nullable(),
  cover_asset_id: z.number().nullable(),
  author_name: z.string(),
  author_designation: z.string().nullable(),
  creator_id: z.number().int().positive().nullable().optional(),
  content_json: z.record(z.unknown()).nullable().optional(),
  metadata_json: z.record(z.unknown()),
  blog_details_json: z.record(z.unknown()).nullable().optional(),
  updated_at: z.string(),
  created_at: z.string().optional(),
  published_at: z.string().nullable().optional(),
});
export type BlogPost = z.infer<typeof postSchema>;
export type BlogCategory = z.infer<typeof categorySchema>;
export type BlogAsset = z.infer<typeof assetSchema> & {
  alt_text?: string;
  attribution?: ImageAttribution;
};
const imageAttributionSchema = z.object({
  credit: z.string(),
  sourceUrl: z.string(),
  license: z.string(),
  licenseUrl: z.string(),
});
export const seoDetailsSchema = z.object({
  seo_title: z.string().max(100).optional().nullable(),
  meta_description: z.string().max(320).optional().nullable(),
  primary_keyword: z.string().max(100).optional().nullable(),
  secondary_keywords: z.array(z.string().max(80)).max(15).optional(),
});
export type SeoDetails = z.infer<typeof seoDetailsSchema>;

export const blogDetailsSchema = z.object({
  featured_image: z.object({
    asset_id: z.number().int().positive(),
    alt_text: z.string(),
    attribution: imageAttributionSchema,
    url: z.string().url().optional(),
  }).nullable(),
  content_images: z.array(z.object({
    asset_id: z.number().int().positive(),
    alt_text: z.string(),
    attribution: imageAttributionSchema,
    url: z.string().url().optional(),
  })).max(3),
  author_image: z.object({ url: z.string().url().nullable(), alt_text: z.string() }).optional(),
  seo: seoDetailsSchema.optional().nullable(),
});
export type BlogDetails = z.infer<typeof blogDetailsSchema>;
export type BlogEditorInitialData = {
  app: BlogApp;
  post: BlogPost;
  categories: BlogCategory[];
  assets: BlogAsset[];
  publicBlogUrl: string | null;
};
export class BlogRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function blogRequest<T>(
  app: string,
  resource: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
  extra: Record<string, string> = {},
  endpoint = "/blog-editor/api",
): Promise<T> {
  const query = new URLSearchParams({ app, resource, ...extra });
  const response = await fetch(endpoint + "?" + query, {
    ...init,
    cache: "no-store",
    credentials: "same-origin",
  });
  const data: unknown = await response.json();
  if (!response.ok)
    throw new BlogRequestError(
      z.object({ error: z.string() }).safeParse(data).data?.error ||
        "Blog request failed",
      response.status,
    );
  const result = schema.safeParse(data);
  if (!result.success) throw new Error("Invalid blog response");
  return result.data;
}

export const postListSchema = z.object({
  items: z.array(postSchema),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
  scope: z.enum(["own", "all"]),
  counts: z.object({
    mine: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
});
export const categoryListSchema = z.object({
  items: z.array(categorySchema),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
});
export const assetListSchema = z.object({
  assets: z.array(assetSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});

// --- Creator list (admin dropdown) ---
export const creatorSchema = z.object({
  verified: z.boolean().optional(),
  id: z.number().int().positive(),
  slug: z.string(),
  name: z.string(),
  role: z.string(),
  department: z.string().nullable(),
  avatar: z.string().nullable(),
});
export type Creator = z.infer<typeof creatorSchema>;
export const creatorProfileSchema = creatorSchema.extend({
  bio: z.string().nullable(),
  website_url: z.string().nullable().optional(),
  socials: z.record(z.string()).optional(),
});
export type CreatorProfile = z.infer<typeof creatorProfileSchema>;
export const creatorEnvelopeSchema = z.object({
  creator: creatorProfileSchema,
  audit_recorded: z.boolean().nullable(),
});

export const creatorListSchema = z.object({
  creators: z.array(creatorSchema),
});

export const authorProfileSchema = z.object({
  name: z.string(),
  designation: z.string().nullable(),
  avatar_url: z.string().url().nullable(),
  description: z.string().nullable(),
  complete: z.boolean(),
  missing_fields: z.array(z.string()),
});
export type AuthorProfile = z.infer<typeof authorProfileSchema>;

export const avatarUploadSchema = z.object({
  url: z
    .string()
    .url()
    .refine(
      (value) => new URL(value).protocol === "https:",
      "Expected a public HTTPS avatar URL",
    ),
  upload_token: z.string().min(1).optional(),
});
