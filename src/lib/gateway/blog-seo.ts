import type { BlogPost, SeoDetails } from "./blog-client";

type SeoPost = Pick<BlogPost, "title" | "excerpt" | "metadata_json" | "blog_details_json">;

export interface BlogSeoFields {
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function keywords(value: unknown): string[] | undefined {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value
    : undefined;
}

function savedOverrides(post?: SeoPost | null) {
  const seo = record(record(post?.blog_details_json).seo);
  const metadata = record(post?.metadata_json);
  // SEO must remain readable even if unrelated, older image details are incomplete.
  return {
    seoTitle: text(seo.seo_title) ?? text(metadata.seo_title),
    metaDescription: text(seo.meta_description) ?? text(metadata.meta_description),
    primaryKeyword: text(seo.primary_keyword) ?? text(metadata.primary_keyword),
    secondaryKeywords: keywords(seo.secondary_keywords) ?? keywords(metadata.secondary_keywords),
  };
}

export function savedBlogSeo(post?: SeoPost | null): BlogSeoFields {
  const seo = savedOverrides(post);
  const metadata = record(post?.metadata_json);
  return {
    seoTitle: seo.seoTitle ?? text(metadata.title) ?? post?.title ?? "",
    metaDescription: seo.metaDescription ?? text(metadata.description) ?? post?.excerpt ?? "",
    primaryKeyword: seo.primaryKeyword ?? "",
    secondaryKeywords: seo.secondaryKeywords?.join(", ") ?? "",
  };
}

export function blogSeoPayload(fields: BlogSeoFields, post?: SeoPost | null): SeoDetails | null {
  const overrides = savedOverrides(post);
  const displayed = savedBlogSeo(post);
  // An unchanged generated value stays automatic when the article title/excerpt changes.
  const seoTitle = overrides.seoTitle === undefined && fields.seoTitle === displayed.seoTitle
    ? null : fields.seoTitle.trim() || null;
  const metaDescription = overrides.metaDescription === undefined && fields.metaDescription === displayed.metaDescription
    ? null : fields.metaDescription.trim() || null;
  const primaryKeyword = fields.primaryKeyword.trim() || null;
  const secondaryKeywords = fields.secondaryKeywords.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 15);
  return seoTitle || metaDescription || primaryKeyword || secondaryKeywords.length
    ? { seo_title: seoTitle, meta_description: metaDescription, primary_keyword: primaryKeyword, secondary_keywords: secondaryKeywords }
    : null;
}
