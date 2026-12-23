"use client";
import { useTranslations } from "next-intl";
import type { CreatorOptionalDraft } from "./creatorProfileFields";

const platforms = [
  "linkedin",
  "facebook",
  "instagram",
  "twitter",
  "youtube",
  "tiktok",
  "github",
  "other",
] as const;

interface CreatorProfileLinksProps {
  value: CreatorOptionalDraft;
  onChange: (value: CreatorOptionalDraft) => void;
}

export default function CreatorProfileLinks({
  value,
  onChange,
}: CreatorProfileLinksProps) {
  const t = useTranslations("blog.authorProfile");
  const input =
    "mt-1 w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:text-gray-100";
  return (
    <div className="space-y-4">
      <label className="block">
        {t("website")}
        <input
          type="url"
          maxLength={2048}
          value={value.website_url}
          placeholder="https://"
          onChange={(event) =>
            onChange({ ...value, website_url: event.target.value })
          }
          className={input}
        />
      </label>
      <fieldset className="space-y-3">
        <legend className="font-medium">{t("socialLinks")}</legend>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t("optionalLinks")}
        </p>
        {platforms.map((platform) => (
          <label key={platform} className="block">
            {t(`platforms.${platform}`)}
            <input
              type="url"
              maxLength={2048}
              value={value.socials[platform] ?? ""}
              placeholder="https://"
              onChange={(event) =>
                onChange({
                  ...value,
                  socials: { ...value.socials, [platform]: event.target.value },
                })
              }
              className={input}
            />
          </label>
        ))}
      </fieldset>
      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={value.verified}
          onChange={(event) =>
            onChange({ ...value, verified: event.target.checked })
          }
          className="size-4 accent-brand-500 dark:accent-brand-400"
        />
        {t("verified")}
      </label>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {t("verifiedHelp")}
      </p>
    </div>
  );
}
