"use client";
import { useEffect, useRef, useState } from "react";
import {
  overviewSections,
  canViewOverviewSection,
} from "@/lib/gateway/overview-navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { useSidebar } from "@/context/SidebarContext";
import { pages, hasPage } from "@/lib/gateway/permissions";
import {
  GridIcon,
  ChevronDownIcon,
  PlugInIcon,
  LockIcon,
  BoxCubeIcon,
  PieChartIcon,
  GroupIcon,
  UserCircleIcon,
  ListIcon,
  PencilIcon,
  DocsIcon,
} from "@/icons";
import { useTranslations } from "next-intl";
import { blogCatalogSchema, type BlogApp } from "@/lib/gateway/blog";
import { blogRequest } from "@/lib/gateway/blog-client";
const icons = {
  overview: GridIcon,
  endpoints: PlugInIcon,
  "api-keys": LockIcon,
  models: BoxCubeIcon,
  apps: BoxCubeIcon,
  activity: ListIcon,
  requests: PieChartIcon,
  users: GroupIcon,
  settings: LockIcon,
  "blog-editor": PencilIcon,
  prompts: DocsIcon,
};
export default function AppSidebar({
  user,
}: {
  user: { role: string; page_permissions: string };
}) {
  const {
    isExpanded,
    isMobileOpen,
    isHovered,
    setIsHovered,
    toggleMobileSidebar,
  } = useSidebar();
  const pathname = usePathname();
  const [overviewOpen, setOverviewOpen] = useState(true);
  const [teamMenu, setTeamMenu] = useState({
    path: pathname,
    open: pathname.startsWith("/users"),
  });
  const [blogMenu, setBlogMenu] = useState({
    path: pathname,
    open: pathname.startsWith("/blog-editor"),
  });
  const [promptsMenu, setPromptsMenu] = useState({
    path: pathname,
    open: pathname.toLowerCase().startsWith("/prompts"),
  });
  const [blogsV11Open, setBlogsV11Open] = useState(
    pathname.toLowerCase().startsWith("/blog-editor-v1.1/posts"),
  );
  const [v11Apps, setV11Apps] = useState<BlogApp[]>([]);
  const v11Fetched = useRef(false);

  useEffect(() => {
    if (!blogsV11Open || v11Fetched.current) return;
    v11Fetched.current = true;
    blogRequest("", "apps", blogCatalogSchema, undefined, {}, "/blog-editor-v1.1/api")
      .then((catalog) => {
        setV11Apps(catalog.apps.filter((a) => a.configured));
      })
      .catch(() => {/* sidebar is non-critical — silently ignore */});
  }, [blogsV11Open]);
  const t = useTranslations("sidebar");
  const copy = useTranslations("gateway");
  const expanded = isExpanded || isMobileOpen || isHovered;
  const entries = [
    ...pages
      .filter((p) => hasPage(user, p.id))
      .map((p) => ({ ...p, Icon: icons[p.id] })),
    {
      id: "profile",
      path: "/profile",
      title: "User profile",
      Icon: UserCircleIcon,
    },
  ];
  return (
    <aside
      className={
        "fixed start-0 top-0 z-50 flex h-full flex-col border-e border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 dark:border-gray-800 dark:bg-gray-900 " +
        (expanded ? "w-72.5" : "w-22.5") +
        " " +
        (isMobileOpen
          ? "translate-x-0"
          : "-translate-x-full rtl:translate-x-full") +
        " xl:translate-x-0 xl:rtl:translate-x-0"
      }
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={
          "flex py-8 " + (expanded ? "justify-start" : "justify-center")
        }
      >
        <Link
          href="/"
          aria-label={copy("brand")}
          className="text-xl font-semibold text-brand-500"
        >
          {expanded ? copy("brand") : "AG"}
        </Link>
      </div>
      <div className="no-scrollbar flex flex-col overflow-y-auto">
        <nav aria-label={copy("navigation")} className="mb-6">
          <h2
            className={
              "mb-4 text-xs text-gray-400 uppercase " +
              (expanded ? "" : "text-center")
            }
          >
            {expanded ? copy("workspace") : "···"}
          </h2>
          <ul className="flex flex-col gap-1">
            {entries.map(({ id, path, Icon }) => {
              if (id === "overview") {
                const active =
                  pathname === "/" || pathname.startsWith("/overview/");
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-label={t("items.overview")}
                      aria-expanded={expanded && overviewOpen}
                      aria-controls="overview-submenu"
                      onClick={() => setOverviewOpen((open) => !open)}
                      className={
                        "group menu-item w-full " +
                        (active ? "menu-item-active" : "menu-item-inactive")
                      }
                    >
                      <Icon className="size-6 shrink-0" />
                      {expanded && (
                        <>
                          <span className="menu-item-text">
                            {t("items.overview")}
                          </span>
                          <ChevronDownIcon
                            className={
                              "ms-auto size-4 shrink-0 transition-transform " +
                              (overviewOpen ? "rotate-180" : "")
                            }
                          />
                        </>
                      )}
                    </button>
                    {expanded && overviewOpen && (
                      <ul
                        id="overview-submenu"
                        className="ms-5 mt-2 space-y-1 border-s border-gray-200 ps-4 dark:border-gray-800"
                      >
                        {overviewSections
                          .filter((item) =>
                            canViewOverviewSection(user, item.id),
                          )
                          .map((item) => (
                            <li key={item.id}>
                              <Link
                                href={item.path}
                                aria-current={
                                  pathname === item.path ? "page" : undefined
                                }
                                onClick={() => {
                                  if (isMobileOpen) toggleMobileSidebar();
                                }}
                                className={
                                  "menu-item text-sm " +
                                  (pathname === item.path
                                    ? "menu-item-active"
                                    : "menu-item-inactive")
                                }
                              >
                                {t("overviewChildren." + item.label)}
                              </Link>
                            </li>
                          ))}
                      </ul>
                    )}
                  </li>
                );
              }
              if (id === "users" || id === "blog-editor" || id === "prompts") {
                const isBlog = id === "blog-editor";
                const isPrompts = id === "prompts";
                const active =
                  pathname.toLowerCase() === path.toLowerCase() ||
                  pathname.toLowerCase().startsWith(path.toLowerCase() + "/") ||
                  (isBlog &&
                    (pathname.toLowerCase() === "/blog-editor-v1.1" ||
                      pathname.toLowerCase().startsWith("/blog-editor-v1.1/")));
                const menu = isBlog
                  ? blogMenu
                  : isPrompts
                    ? promptsMenu
                    : teamMenu;
                const open = menu.path === pathname ? menu.open : active;
                const setMenu = isBlog
                  ? setBlogMenu
                  : isPrompts
                    ? setPromptsMenu
                    : setTeamMenu;
                const sections = isBlog
                  ? [
                      { id: "new", path: "/blog-editor/new" },
                      { id: "posts", path: "/blog-editor/posts" },
                      { id: "new-v1.1", path: "/blog-editor-v1.1/new" },
                      { id: "posts-v1.1", path: "/blog-editor-v1.1/posts" },
                    ]
                  : isPrompts
                    ? [
                        { id: "list", path: "/Prompts/list" },
                        { id: "new", path: "/Prompts/new" },
                      ]
                    : [
                        { id: "requests", path: "/users/requests" },
                        { id: "members", path: "/users/members" },
                        { id: "invite", path: "/users/invite" },
                      ];
                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-label={t("items." + id)}
                      aria-expanded={expanded && open}
                      aria-controls={`${id}-submenu`}
                      onClick={() => setMenu({ path: pathname, open: !open })}
                      className={
                        "group menu-item w-full " +
                        (active ? "menu-item-active" : "menu-item-inactive")
                      }
                    >
                      <span
                        className={
                          active
                            ? "menu-item-icon-active"
                            : "menu-item-icon-inactive"
                        }
                      >
                        <Icon className="size-6" />
                      </span>
                      {expanded && (
                        <>
                          <span className="menu-item-text">
                            {t("items." + id)}
                          </span>
                          <ChevronDownIcon
                            className={
                              "ms-auto size-4 shrink-0 transition-transform " +
                              (open ? "rotate-180" : "")
                            }
                          />
                        </>
                      )}
                    </button>
                    {expanded && open && (
                      <ul
                        id={`${id}-submenu`}
                        className="ms-5 mt-2 space-y-1 border-s border-gray-200 ps-4 dark:border-gray-800"
                      >
                        {sections.map((section) => {
                          const sectionActive =
                            pathname === section.path ||
                            (section.id === "posts" &&
                              (pathname === "/blog-editor" ||
                                pathname.startsWith("/blog-editor/edit/"))) ||
                            (section.id === "posts-v1.1" &&
                              (pathname === "/blog-editor-v1.1" ||
                                pathname.startsWith("/blog-editor-v1.1/edit/")));
                          const translationKey = section.id.startsWith("new")
                            ? "new"
                            : section.id.startsWith("posts")
                              ? "posts"
                              : section.id;

                          // "Blogs (V1.1)" — renders as an expandable website dropdown
                          if (section.id === "posts-v1.1") {
                            const v11PostsActive =
                              pathname === "/blog-editor-v1.1" ||
                              pathname.startsWith("/blog-editor-v1.1/posts") ||
                              pathname.startsWith("/blog-editor-v1.1/edit/");
                            return (
                              <li key="posts-v1.1">
                                <button
                                  type="button"
                                  aria-expanded={blogsV11Open}
                                  aria-controls="blog-v11-websites-submenu"
                                  onClick={() => setBlogsV11Open((o) => !o)}
                                  className={
                                    "menu-item text-sm w-full " +
                                    (v11PostsActive
                                      ? "menu-item-active"
                                      : "menu-item-inactive")
                                  }
                                >
                                  <span className="menu-item-text">
                                    {t("blogChildren.posts")} (V1.1)
                                  </span>
                                  <ChevronDownIcon
                                    className={
                                      "ms-auto size-3.5 shrink-0 transition-transform " +
                                      (blogsV11Open ? "rotate-180" : "")
                                    }
                                  />
                                </button>
                                {blogsV11Open && (
                                  <ul
                                    id="blog-v11-websites-submenu"
                                    className="ms-3 mt-1 space-y-1 border-s border-gray-200 ps-3 dark:border-gray-800"
                                  >
                                    {v11Apps.length === 0 && (
                                      <li className="py-1 text-xs text-gray-400 dark:text-gray-500">
                                        {t("blogChildren.loadingWebsites")}
                                      </li>
                                    )}
                                    {v11Apps.map((app) => {
                                      const appPath = `/blog-editor-v1.1/posts?app=${encodeURIComponent(app.key)}`;
                                      const appActive =
                                        pathname.startsWith("/blog-editor-v1.1/posts") &&
                                        typeof window !== "undefined"
                                          ? window.location.search.includes(`app=${app.key}`)
                                          : false;
                                      return (
                                        <li key={app.key}>
                                          <Link
                                            href={appPath}
                                            aria-current={appActive ? "page" : undefined}
                                            onClick={() => {
                                              if (isMobileOpen) toggleMobileSidebar();
                                            }}
                                            className={
                                              "menu-item text-xs " +
                                              (appActive
                                                ? "menu-item-active"
                                                : "menu-item-inactive")
                                            }
                                          >
                                            {app.label}
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </li>
                            );
                          }

                          return (
                            <li key={section.id}>
                              <Link
                                href={section.path}
                                aria-current={sectionActive ? "page" : undefined}
                                onClick={() => {
                                  if (isMobileOpen) toggleMobileSidebar();
                                }}
                                className={
                                  "menu-item text-sm " +
                                  (sectionActive
                                    ? "menu-item-active"
                                    : "menu-item-inactive")
                                }
                              >
                                {t(
                                  (isBlog
                                    ? "blogChildren."
                                    : isPrompts
                                      ? "promptsChildren."
                                      : "teamChildren.") + translationKey,
                                )}
                                {isBlog &&
                                  section.id.endsWith("-v1.1") &&
                                  " (V1.1)"}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              }
              const active =
                path === "/"
                  ? pathname === "/"
                  : pathname === path || pathname.startsWith(path + "/");
              return (
                <li key={id}>
                  <Link
                    href={path}
                    aria-current={active ? "page" : undefined}
                    aria-label={t("items." + id)}
                    title={!expanded ? t("items." + id) : undefined}
                    onClick={() => {
                      if (isMobileOpen) toggleMobileSidebar();
                    }}
                    className={
                      "group menu-item " +
                      (active ? "menu-item-active" : "menu-item-inactive") +
                      (!expanded ? " lg:justify-center" : "")
                    }
                  >
                    <span
                      className={
                        active
                          ? "menu-item-icon-active"
                          : "menu-item-icon-inactive"
                      }
                    >
                      <Icon className="size-6" />
                    </span>
                    {expanded && (
                      <span className="menu-item-text">{t("items." + id)}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
