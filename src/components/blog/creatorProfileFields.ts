import type { CreatorProfile } from "@/lib/gateway/blog-client";

export interface CreatorOptionalDraft {
  website_url: string;
  socials: Record<string, string>;
  verified: boolean;
}

export function creatorExtraDraft(
  profile?: CreatorProfile | null,
): CreatorOptionalDraft {
  return {
    website_url: profile?.website_url ?? "",
    socials: { ...profile?.socials },
    verified: profile?.verified ?? false,
  };
}

export function creatorOptionalPayload(
  draft: CreatorOptionalDraft,
  original?: CreatorProfile | null,
) {
  const before = creatorExtraDraft(original);
  const socials: Record<string, string | null> = {};
  for (const platform of new Set([
    ...Object.keys(before.socials),
    ...Object.keys(draft.socials),
  ])) {
    if ((draft.socials[platform] ?? "") !== (before.socials[platform] ?? "")) {
      socials[platform] = draft.socials[platform]?.trim() || null;
    }
  }
  return {
    ...(draft.website_url !== before.website_url
      ? { website_url: draft.website_url.trim() || null }
      : {}),
    ...(draft.verified !== before.verified ? { verified: draft.verified } : {}),
    ...(Object.keys(socials).length ? { socials } : {}),
  };
}
