import { useTranslation } from "react-i18next";
import { Link } from "react-router";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  pageTitle: string;
  items?: BreadcrumbItem[];
}

const PageBreadcrumb: React.FC<BreadcrumbProps> = ({ pageTitle, items }) => {
  const { t } = useTranslation("common");

  const defaultItems: BreadcrumbItem[] = [
    { label: t("home"), href: "/" },
    { label: pageTitle },
  ];

  const breadcrumbItems = items || defaultItems;

  return (
    <div className="mb-6 flex flex-col gap-2 border-b border-[#E8EAF0] pb-4 transition-colors duration-200 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 dark:border-white/[0.08]">
      <h2 className="min-w-0 text-xl font-extrabold tracking-tight text-[#18181B] dark:text-white">
        {pageTitle}
      </h2>
      <nav className="shrink-0">
        <ol className="flex items-center gap-1.5 font-mono text-xs">
          {breadcrumbItems.map((item, index) => {
            const isLast = index === breadcrumbItems.length - 1;

            return (
              <li key={index} className="flex items-center gap-1.5">
                {!isLast && item.href ? (
                  <>
                    <Link
                      className="inline-flex items-center gap-1.5 text-[#6B7280] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white transition-colors"
                      to={item.href}
                    >
                      {item.label}
                    </Link>
                    <svg
                      className="stroke-current text-gray-400 dark:text-gray-600"
                      width="14"
                      height="14"
                      viewBox="0 0 17 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M6.0765 12.667L10.2432 8.50033L6.0765 4.33366"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </>
                ) : (
                  <span className="text-[var(--color-accent)] font-semibold">
                    {item.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
};

export default PageBreadcrumb;
