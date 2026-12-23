"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import Button from "@/components/ui/button/Button";
import BlogWebsiteCounts from "./BlogWebsiteCounts";
import { BlogCountsSkeleton, BlogTableSkeleton } from "./BlogPostsSkeleton";
import BlogPostsTable from "./BlogPostsTable";
import useBlogPosts from "./useBlogPosts";

export default function BlogPostsPage({
  isAdmin,
  canUpdate,
  apiEndpoint = "/blog-editor/api",
  basePath = "/blog-editor",
  singleWebsiteOnly = basePath === "/blog-editor-v1.1",
}: {
  isAdmin: boolean;
  canUpdate: boolean;
  apiEndpoint?: string;
  basePath?: string;
  singleWebsiteOnly?: boolean;
}) {
  const t = useTranslations("blog");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const appParam = singleWebsiteOnly ? (searchParams.get("app") ?? "") : "";
  const {
    apps,
    groups,
    filters,
    filter,
    loading,
    error,
    paginate,
    refresh,
    sort,
    sortBy,
  } = useBlogPosts(apiEndpoint, {
    singleWebsiteOnly,
    initialWebsite: appParam,
  });
  const [search, setSearch] = useState("");
  const prevAppParamRef = useRef(appParam);

  useEffect(() => {
    if (!singleWebsiteOnly) return;
    if (prevAppParamRef.current === appParam) return;
    prevAppParamRef.current = appParam;
    if (appParam !== filters.website) {
      filter({ ...filters, website: appParam });
    }
  }, [appParam, filter, filters, singleWebsiteOnly]);

  function handleWebsiteChange(website: string) {
    if (singleWebsiteOnly) {
      prevAppParamRef.current = website;
      const nextParams = new URLSearchParams(searchParams.toString());
      if (website) {
        nextParams.set("app", website);
      } else {
        nextParams.delete("app");
      }
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    }
    filter({ ...filters, website });
  }
  const control =
    "h-9 min-w-0 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
  return (
    <div data-blog-posts-page className="flex min-h-0 min-w-0 flex-col gap-3 lg:h-full">
      <h1 className="sr-only">{t("blogs")}</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          filter({ ...filters, search: search.trim() });
        }}
        className="flex min-w-0 shrink-0 flex-col gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 xl:flex-row xl:items-center dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="max-w-full shrink-0 xl:max-w-xs">
          {loading ? <BlogCountsSkeleton inline count={singleWebsiteOnly ? 1 : 6} /> : <BlogWebsiteCounts inline groups={groups} />}
        </div>
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">
          <span>{t("website")}</span>
          <select
            className={control}
            aria-label={t("website")}
            value={filters.website}
            onChange={(event) => handleWebsiteChange(event.target.value)}
          >
            <option value="">
              {t(singleWebsiteOnly ? "selectWebsite" : "allWebsites")}
            </option>
            {apps.map((app) => (
              <option key={app.key} value={app.key}>
                {app.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">
          <span>{t("status")}</span>
          <select
            className={control}
            aria-label={t("status")}
            value={filters.status}
            onChange={(event) =>
              filter({ ...filters, status: event.target.value })
            }
          >
            <option value="">{t("allStatuses")}</option>
            {["draft", "published", "archived"].map((status) => (
              <option key={status} value={status}>
                {t(status)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">
          <span>{t("searchTitle")}</span>
          <input
            aria-label={t("searchTitle")}
            type="search"
            maxLength={200}
            className={control}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="flex items-end">
          <Button size="sm" className="h-9 w-full py-1.5" type="submit" disabled={loading}>
            {t("search")}
          </Button>
        </div>
        </div>
      </form>
      {error && (
        <div
          role="alert"
          className="rounded-xl bg-error-50 p-4 text-sm text-error-600 dark:bg-error-500/10 dark:text-error-400"
        >
          {error}{" "}
          <button type="button" onClick={refresh} className="ms-2 underline">
            {t("retry")}
          </button>
        </div>
      )}
      <div aria-busy={loading} className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
        {loading ? (
          <>
            <p role="status" className="sr-only">
              {t("loadingPosts")}
            </p>
            <BlogTableSkeleton isAdmin={isAdmin} />
          </>
        ) : (
          <>
            {!apps.length && !error && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("noWebsites")}
              </p>
            )}
            {groups
              .filter((group) => group.error)
              .map((group) => (
                <p
                  key={group.app.key}
                  role="alert"
                  className="rounded-xl bg-error-50 p-4 text-sm text-error-600 dark:bg-error-500/10 dark:text-error-400"
                >
                  {group.app.label}: {group.error}{" "}
                  <button
                    type="button"
                    onClick={refresh}
                    className="ms-2 underline"
                  >
                    {t("retry")}
                  </button>
                </p>
              ))}
            {singleWebsiteOnly &&
            !filters.website &&
            apps.length > 0 &&
            !error ? (
              <p className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                {t("selectWebsitePrompt")}
              </p>
            ) : (
              <BlogPostsTable
                groups={groups.filter(
                  (group) =>
                    !filters.website || group.app.key === filters.website,
                )}
                isAdmin={isAdmin}
                canUpdate={canUpdate}
                basePath={basePath}
                onPageChange={paginate}
                sort={sort}
                onSortChange={
                  apiEndpoint !== "/blog-editor/api" ? sortBy : undefined
                }
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
