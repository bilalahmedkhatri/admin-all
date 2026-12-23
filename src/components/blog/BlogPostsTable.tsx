"use client";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import { blogEditPath } from "@/lib/gateway/blog-navigation";
import type { BlogPostGroup } from "./useBlogPosts";
import BlogPostActions from "./BlogPostActions";
import {
  defaultBlogSort,
  nextBlogSort,
  type BlogPostSort,
  type BlogSortField,
} from "@/lib/gateway/blog-sort";

export default function BlogPostsTable({
  groups,
  isAdmin,
  canUpdate,
  onPageChange,
  basePath = "/blog-editor",
  sort = defaultBlogSort,
  onSortChange,
}: {
  groups: BlogPostGroup[];
  isAdmin: boolean;
  canUpdate: boolean;
  onPageChange?: (app: string, page: number) => void;
  basePath?: string;
  sort?: BlogPostSort;
  onSortChange?: (field: BlogSortField) => void;
}) {
  const t = useTranslations("blog");
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
  const calendarDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const clockTime = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "UTC" });
  const rows = groups.flatMap((group) =>
    group.items.map((post) => ({ app: group.app, post })),
  );
  const cell = "px-3 py-2 text-start text-sm";
  const dateColumns: Record<string, BlogSortField> = {
    createdDate: "created_at",
    updatedDate: "updated_at",
    publishedDate: "published_at",
  };
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <p className="shrink-0 px-5 py-3 text-xs text-gray-500 dark:text-gray-400">
        {t("dateHelp")}
      </p>
      <div role="region" aria-label={t("blogs")} tabIndex={0}
        className="custom-scrollbar min-h-0 min-w-0 max-h-[60dvh] flex-1 overflow-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-brand-500 lg:max-h-none">
        <div className="min-w-5xl">
        <Table className="w-full table-fixed">
          <caption className="sr-only">{t("blogs")}</caption>
          <colgroup>
            <col />
            <col className="w-28" />
            <col className="w-24" />
            {isAdmin && <col className="w-36" />}
            <col className="w-32" />
            <col className="w-32" />
            <col className="w-32" />
            <col className="w-24" />
          </colgroup>
          <TableHeader className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
            <TableRow>
              {[
                "title",
                "website",
                "status",
                ...(isAdmin ? ["createdBy"] : []),
                "createdDate",
                "updatedDate",
                "publishedDate",
                "actions",
              ].map((key) => {
                const field = dateColumns[key];
                const sortable = Boolean(field && onSortChange);
                const active = sortable && sort.field === field;
                return (
                  <TableCell
                    key={key}
                    isHeader
                    className={`${cell} font-medium ${field ? "whitespace-normal" : "whitespace-nowrap"}`}
                    aria-sort={
                      sortable
                        ? active
                          ? sort.direction === "desc"
                            ? "descending"
                            : "ascending"
                          : "none"
                        : undefined
                    }
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSortChange?.(field)}
                        aria-label={t("sortDate", {
                          column: t(key),
                          direction: t(
                            nextBlogSort(sort, field).direction === "desc"
                              ? "newestFirst"
                              : "oldestFirst",
                          ),
                        })}
                        className="inline-flex cursor-pointer items-center gap-1 rounded text-start hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:text-brand-400"
                      >
                        {t(key)}
                        <span aria-hidden="true" className="shrink-0">
                          {active
                            ? sort.direction === "desc"
                              ? "↓"
                              : "↑"
                            : "↕"}
                        </span>
                      </button>
                    ) : (
                      t(key)
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {!rows.length && (
              <TableRow>
                <td
                  colSpan={isAdmin ? 8 : 7}
                  className="px-5 py-12 text-sm text-gray-500 dark:text-gray-400"
                >
                  {t("noPosts")}
                </td>
              </TableRow>
            )}
            {rows.map(({ app, post }) => {
              return (
                <TableRow key={`${app.key}:${post.id}`} className="align-top">
                  <TableCell className={cell}>
                    <div className="flex items-start gap-2 leading-5">
                    <Link
                      href={blogEditPath(app.key, post.id, basePath)}
                      className="min-w-0 font-medium break-words text-gray-900 hover:text-brand-500 dark:text-white dark:hover:text-brand-400"
                    >
                      {post.title}
                    </Link>
                    <span className="shrink-0 rounded bg-gray-100 px-1 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      {post.locale}
                    </span>
                    </div>
                  </TableCell>
                  <TableCell className={`${cell} break-words`}>
                    {app.label}
                  </TableCell>
                  <TableCell className={cell}>
                    <Badge
                      size="sm"
                      color={
                        post.status === "published"
                          ? "success"
                          : post.status === "draft"
                            ? "warning"
                            : "light"
                      }
                    >
                      {t(post.status)}
                    </Badge>
                  </TableCell>
                  {isAdmin && (
                    <TableCell className={`${cell} break-words`}>
                      {post.author_name || "—"}
                    </TableCell>
                  )}
                  {(["created_at", "updated_at", "published_at"] as const).map(
                    (field) => {
                      const value = post[field];
                      const timestamp = value ? new Date(value) : null;
                      return (
                        <TableCell
                          key={field}
                          className={cell}
                        >
                          {timestamp && !Number.isNaN(timestamp.getTime()) ? (
                            <time dateTime={value ?? undefined} aria-label={date.format(timestamp)} className="block whitespace-normal">
                              <span className="block">{calendarDate.format(timestamp)}</span>
                              <span className="block text-xs text-gray-500 dark:text-gray-400">{clockTime.format(timestamp)}</span>
                            </time>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                      );
                    },
                  )}
                  <TableCell className={cell}>
                    <BlogPostActions
                      app={app.key}
                      post={post}
                      canUpdate={canUpdate}
                      basePath={basePath}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </div>
      </div>
      {onPageChange &&
        groups.some(
          (group) => !group.error && group.total > group.page_size,
        ) && (
          <div className="flex shrink-0 flex-wrap gap-3 border-t border-gray-200 px-3 py-1.5 dark:border-gray-800">
            {groups
              .filter((group) => !group.error && group.total > group.page_size)
              .map((group) => {
                const total = Math.ceil(group.total / group.page_size);
                return (
                  <label
                    key={group.app.key}
                    className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400"
                  >
                    <span>{group.app.label}</span>
                    <select
                      aria-label={t("pageForWebsite", {
                        website: group.app.label,
                      })}
                      value={group.page}
                      onChange={(event) =>
                        onPageChange(group.app.key, Number(event.target.value))
                      }
                      className="h-8 rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                    >
                      {Array.from({ length: total }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {t("page", { page: index + 1, total })}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
          </div>
        )}
    </div>
  );
}
