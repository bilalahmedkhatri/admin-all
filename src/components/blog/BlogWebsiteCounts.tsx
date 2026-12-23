"use client";
import { useTranslations } from "next-intl";
import type { BlogPostGroup } from "./useBlogPosts";

export default function BlogWebsiteCounts({
  groups,
  inline = false,
}: {
  groups: BlogPostGroup[];
  inline?: boolean;
}) {
  const t = useTranslations("blog");
  if (!groups.length) return null;
  return (
    <section
      aria-label={t("websiteCounts")}
      className={inline ? "" : "rounded-xl border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900"}
    >
      <dl className={inline ? "flex flex-wrap gap-x-4 gap-y-1" : "grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 xl:grid-cols-6"}>
        {groups.map((group) => (
          <div key={group.app.key} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <dt className="text-sm text-gray-500 dark:text-gray-400">
              {group.app.label}
            </dt>
            <dd
              aria-label={
                group.counts
                  ? t("ownAndTotal", {
                      mine: group.counts.mine,
                      total: group.counts.total,
                    })
                  : t("postsError")
              }
              className={`flex items-center gap-1.5 font-semibold whitespace-nowrap ${inline ? "text-sm" : "text-lg"}`}
            >
              <span className="text-success-600 dark:text-success-400">
                {group.error ? "—" : (group.counts?.mine ?? "—")}
              </span>
              <span aria-hidden="true" className="text-gray-400">
                -
              </span>
              <span className="text-black dark:text-white">
                {group.error ? "—" : (group.counts?.total ?? "—")}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
