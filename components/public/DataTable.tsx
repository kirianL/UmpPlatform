import { useEffect, useMemo, useState } from "react";
import { cn } from "@/helpers/classname-helper";

export type Column<T> = {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
  filterOptions?: { label: string; value: string }[];
  getFilterValue?: (item: T) => string;
  // biome-ignore lint/suspicious/noExplicitAny: la columna puede recibir valores de cualquier forma de fila
  filterMatch?: (itemValue: any, filterValue: string) => boolean;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  emptyState?: React.ReactNode;
  className?: string;
  pageSize?: number;
};

const FunnelIconSvg = ({ active }: { active: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn(
      "size-3 cursor-pointer transition-colors",
      active
        ? "text-accent-9 fill-accent-9/10"
        : "text-grayscale-8 hover:text-grayscale-11",
    )}
  >
    <title>Filtrar columna</title>
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

export default function DataTable<T>({
  columns,
  data,
  keyExtractor,
  emptyState,
  className,
  pageSize: initialPageSize = 10,
}: DataTableProps<T>) {
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>(
    {},
  );
  const [openFilterKey, setOpenFilterKey] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  // Filter data locally based on active filters
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      for (const [key, value] of Object.entries(activeFilters)) {
        if (!value) continue;
        const col = columns.find((c) => c.key === key);
        const itemVal = col?.getFilterValue
          ? col.getFilterValue(item)
          : (item as Record<string, unknown>)[key];

        if (col?.filterMatch) {
          if (!col.filterMatch(itemVal, value)) return false;
        } else {
          if (String(itemVal) !== value) return false;
        }
      }
      return true;
    });
  }, [data, activeFilters, columns]);

  // Reset page when filter or pageSize changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: reiniciar la pagina es el proposito del efecto
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilters, pageSize]);

  // Total pages
  const totalPages = Math.ceil(filteredData.length / pageSize);

  // Paginated data
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const isInitialDataEmpty = data.length === 0;

  if (isInitialDataEmpty && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div
      className={cn("card-shell flex min-h-[280px] w-full flex-col", className)}
    >
      <div className="card-panel flex-1 overflow-x-auto no-scrollbar">
        <table className="w-full min-w-[600px] text-left">
          <thead>
            <tr className="border-b border-[var(--card-divider)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "relative select-none px-5 py-3.5 text-[11px] font-medium font-mono uppercase tracking-[0.06em] text-grayscale-9",
                    col.className,
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {col.filterOptions && (
                      <button
                        type="button"
                        aria-label={`Filtrar por ${col.header}`}
                        onClick={() =>
                          setOpenFilterKey(
                            openFilterKey === col.key ? null : col.key,
                          )
                        }
                        className={cn(
                          "inline-flex cursor-pointer rounded-md p-1 transition-colors hover:bg-grayscale-2 dark:hover:bg-grayscale-3",
                          activeFilters[col.key]
                            ? "bg-accent-2/60 dark:bg-accent-2/20"
                            : "",
                        )}
                      >
                        <FunnelIconSvg active={!!activeFilters[col.key]} />
                      </button>
                    )}
                  </div>

                  {col.filterOptions && openFilterKey === col.key && (
                    <>
                      <button
                        type="button"
                        aria-label="Cerrar filtro"
                        tabIndex={-1}
                        className="fixed inset-0 z-40 cursor-default"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenFilterKey(null);
                        }}
                      />
                      <div className="menu-pop absolute left-4 top-full z-50 mt-1 min-w-[140px] rounded-xl border border-grayscale-4 bg-grayscale-1 p-1 font-sans normal-case shadow-[0_12px_32px_-16px_rgba(28,22,16,0.35)] dark:border-grayscale-4 dark:bg-grayscale-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFilters((prev) => {
                              const next = { ...prev };
                              delete next[col.key];
                              return next;
                            });
                            setOpenFilterKey(null);
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-grayscale-2 dark:hover:bg-grayscale-3",
                            !activeFilters[col.key]
                              ? "bg-grayscale-2 font-medium text-grayscale-12 dark:bg-grayscale-3"
                              : "text-grayscale-11",
                          )}
                        >
                          Todos
                        </button>
                        {col.filterOptions.map((opt) => {
                          const isSelected =
                            activeFilters[col.key] === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setActiveFilters((prev) => ({
                                  ...prev,
                                  [col.key]: opt.value,
                                }));
                                setOpenFilterKey(null);
                              }}
                              className={cn(
                                "flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-grayscale-2 dark:hover:bg-grayscale-3",
                                isSelected
                                  ? "bg-grayscale-2 font-medium text-grayscale-12 dark:bg-grayscale-3"
                                  : "text-grayscale-11",
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--card-divider)]">
            {paginatedData.map((item) => (
              <tr
                key={keyExtractor(item)}
                className="transition-colors duration-150 hover:bg-grayscale-2/50 dark:hover:bg-white/[0.02]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-5 py-3.5 text-[13px] text-grayscale-11",
                      col.className,
                    )}
                  >
                    {col.render(item)}
                  </td>
                ))}
              </tr>
            ))}

            {filteredData.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-12 text-center text-[11px] font-mono uppercase tracking-[0.06em] text-grayscale-8"
                >
                  Sin resultados para el filtro seleccionado
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {filteredData.length > 5 && (
        <div className="flex select-none flex-col items-center justify-between gap-3 px-5 py-3 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.04em] text-grayscale-9">
            <div>
              Mostrando{" "}
              <span className="num font-semibold text-grayscale-12">
                {(currentPage - 1) * pageSize + 1}
              </span>{" "}
              -{" "}
              <span className="num font-semibold text-grayscale-12">
                {Math.min(currentPage * pageSize, filteredData.length)}
              </span>{" "}
              de{" "}
              <span className="num font-semibold text-grayscale-12">
                {filteredData.length}
              </span>{" "}
              registros
            </div>
            <div className="flex items-center gap-1.5 border-l border-grayscale-4 pl-3">
              <span className="text-[10px]">Filas:</span>
              <div className="flex items-center gap-1">
                {[5, 10, 25, 50].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPageSize(size)}
                    className={cn(
                      "num cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                      pageSize === size
                        ? "bg-grayscale-12 text-grayscale-1"
                        : "text-grayscale-8 hover:bg-grayscale-3 hover:text-grayscale-11",
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              {/* Previous button */}
              <button
                type="button"
                aria-label="Página anterior"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-10 transition-colors hover:bg-grayscale-2 active:scale-95 disabled:pointer-events-none disabled:opacity-40 dark:bg-grayscale-2"
              >
                <span aria-hidden className="text-xs">
                  ←
                </span>
              </button>

              {/* Page numbers */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((page) => {
                  return (
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1
                  );
                })
                .map((page, index, arr) => {
                  const showEllipsisBefore =
                    index > 0 && page - arr[index - 1] > 1;
                  const isSelected = page === currentPage;

                  return (
                    <div key={page} className="flex items-center gap-1.5">
                      {showEllipsisBefore && (
                        <span className="num font-mono text-[10px] text-grayscale-8">
                          ...
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={cn(
                          "num flex size-7 cursor-pointer items-center justify-center rounded-md border text-[11px] font-mono font-medium transition-colors active:scale-95",
                          isSelected
                            ? "border-grayscale-12 bg-grayscale-12 font-semibold text-grayscale-1"
                            : "border-grayscale-4 bg-grayscale-1 text-grayscale-10 hover:bg-grayscale-2 dark:bg-grayscale-2",
                        )}
                      >
                        {page}
                      </button>
                    </div>
                  );
                })}

              {/* Next button */}
              <button
                type="button"
                aria-label="Página siguiente"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-10 transition-colors hover:bg-grayscale-2 active:scale-95 disabled:pointer-events-none disabled:opacity-40 dark:bg-grayscale-2"
              >
                <span aria-hidden className="text-xs">
                  →
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
