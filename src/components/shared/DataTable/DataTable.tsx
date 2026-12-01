"use client";

import React, { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { TablePagination } from "./TablePagination";

export interface Column<T> {
  header: string;
  headerRender?: () => ReactNode;
  accessor?: keyof T;
  render?: (item: T, index: number) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  hideOnMobile?: boolean;
}

interface DataTableProps<T> {
  title?: string;
  headerSlot?: ReactNode;
  columns: Column<T>[];
  data: T[];
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
  getRowKey: (item: T) => string;
  isRowSelected?: (item: T) => boolean;
  getRowClassName?: (item: T, index: number) => string | undefined;
  renderExpandedRow?: (item: T, index: number) => ReactNode;
  className?: string;
  tableClassName?: string;
  showPagination?: boolean;
  currentPage?: number;
  totalItems?: number;
  itemsPerPage?: number;
  itemLabel?: string;
  onPageChange?: (page: number) => void;
  itemsPerPageOptions?: number[];
  onItemsPerPageChange?: (items: number) => void;
}

export function DataTable<T>({
  title,
  headerSlot,
  columns,
  data,
  emptyMessage = "No data found",
  onRowClick,
  getRowKey,
  isRowSelected,
  getRowClassName,
  renderExpandedRow,
  className,
  tableClassName,
  showPagination = false,
  currentPage = 1,
  totalItems = 0,
  itemsPerPage = 10,
  itemLabel = "items",
  onPageChange,
  itemsPerPageOptions,
  onItemsPerPageChange,
}: DataTableProps<T>) {
  return (
    <div className={cn("flex w-full flex-col", className)}>
      <div
        className={cn(
          "w-full overflow-hidden rounded-2xl border border-border-primary bg-surface-card",
          tableClassName,
        )}
      >
        {(title || headerSlot) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-border-primary">
            {title && (
              <h2 className="text-base font-bold text-text-primary tracking-tight">
                {title}
              </h2>
            )}
            {headerSlot && (
              <div
                className={cn(
                  !title ? "w-full" : "flex items-center gap-2 shrink-0",
                )}
              >
                {headerSlot}
              </div>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="w-full">
            <TableHeader>
              <TableRow className="border-border-primary hover:bg-transparent bg-surface-table-header">
                {columns.map((column, index) => (
                  <TableHead
                    key={index}
                    className={cn(
                      "h-auto px-3 sm:px-5 py-4 text-xs font-semibold whitespace-nowrap text-text-muted uppercase tracking-wider",
                      column.hideOnMobile && "hidden md:table-cell",
                      column.headerClassName,
                    )}
                  >
                    {column.headerRender
                      ? column.headerRender()
                      : column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-text-muted"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, rowIndex) => {
                  const selected = isRowSelected?.(item) ?? false;

                  const expandedContent = renderExpandedRow?.(item, rowIndex);
                  return (
                    <React.Fragment key={getRowKey(item)}>
                      <TableRow
                        className={cn(
                          "border-border-primary transition-colors",
                          onRowClick && "cursor-pointer",
                          selected
                            ? "bg-surface-hover"
                            : "hover:bg-surface-hover/60",
                          getRowClassName?.(item, rowIndex),
                        )}
                        onClick={() => onRowClick?.(item)}
                        data-state={selected ? "selected" : undefined}
                      >
                        {columns.map((column, colIndex) => (
                          <TableCell
                            key={colIndex}
                            className={cn(
                              "px-3 sm:px-5 py-4 text-sm whitespace-nowrap text-text-secondary",
                              column.hideOnMobile && "hidden md:table-cell",
                              column.cellClassName,
                            )}
                          >
                            {column.render
                              ? column.render(item, rowIndex)
                              : column.accessor
                                ? String(item[column.accessor as keyof T])
                                : null}
                          </TableCell>
                        ))}
                      </TableRow>
                      {expandedContent && (
                        <TableRow className="hover:bg-transparent bg-surface-main/60 border-border-primary">
                          <TableCell
                            colSpan={columns.length}
                            className="p-3 sm:p-5"
                          >
                            {expandedContent}
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination — inside the card */}
        {showPagination && totalItems > 0 && onPageChange && (
          <div className="border-t border-border-primary px-5 py-3 bg-surface-table-header">
            <TablePagination
              currentPage={currentPage}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              itemLabel={itemLabel}
              onPageChange={onPageChange}
              itemsPerPageOptions={itemsPerPageOptions}
              onItemsPerPageChange={onItemsPerPageChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
