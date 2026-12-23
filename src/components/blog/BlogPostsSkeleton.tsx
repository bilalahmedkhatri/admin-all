"use client";
import { useTranslations } from "next-intl";

const pulse = "animate-pulse rounded bg-gray-200 dark:bg-gray-800";
export function BlogCountsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-gray-200 bg-white px-4 py-2 sm:grid-cols-3 xl:grid-cols-6 dark:border-gray-800 dark:bg-gray-900"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-w-0 items-center gap-3 py-0.5">
          <div className={`${pulse} h-3 w-16 max-w-full`} />
          <div className={`${pulse} h-6 w-12`} />
        </div>
      ))}
    </div>
  );
}

export function BlogTableSkeleton({ isAdmin = true }: { isAdmin?: boolean }) {
  const columns = isAdmin ? 8 : 7;
  return (
    <div
      aria-hidden="true"
      className="min-h-0 min-w-0 max-h-[60dvh] flex-1 overflow-auto rounded-2xl border border-gray-200 bg-white lg:max-h-none dark:border-gray-800 dark:bg-gray-900"
    >
      <table className="w-full">
        <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
          <tr>
            {Array.from({ length: columns }, (_, index) => (
              <th key={index} className="px-5 py-4">
                <div
                  className={`${pulse} h-4 ${index === 0 ? "w-44" : "w-20"}`}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {Array.from({ length: 5 }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }, (_, column) => (
                <td key={column} className="px-5 py-5">
                  <div
                    className={`${pulse} ${column === 0 ? "h-5 w-48" : column === columns - 1 ? "size-8" : "h-5 w-24"}`}
                  />
                  {column === 0 && <div className={`${pulse} mt-2 h-3 w-8`} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BlogPostsSkeleton() {
  const t = useTranslations("blog");
  return (
    <div aria-busy="true" className="min-w-0 space-y-3">
      <p className="sr-only" role="status">
        {t("loadingPosts")}
      </p>
      <BlogCountsSkeleton />
      <div
        aria-hidden="true"
        className="grid gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 sm:grid-cols-2 xl:grid-cols-4 dark:border-gray-800 dark:bg-gray-900"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-1">
            <div className={`${pulse} h-3 w-20`} />
            <div className={`${pulse} h-9 w-full`} />
          </div>
        ))}
      </div>
      <BlogTableSkeleton />
    </div>
  );
}
