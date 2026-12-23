export type BlogSortField = "created_at" | "updated_at" | "published_at";
export interface BlogPostSort {
  field: BlogSortField;
  direction: "asc" | "desc";
}
export const defaultBlogSort: BlogPostSort = {
  field: "updated_at",
  direction: "desc",
};
export function nextBlogSort(
  current: BlogPostSort,
  field: BlogSortField,
): BlogPostSort {
  return {
    field,
    direction:
      current.field === field && current.direction === "desc" ? "asc" : "desc",
  };
}
