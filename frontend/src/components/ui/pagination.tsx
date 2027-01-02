"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { MoreHorizontal } from "lucide-react";
import * as React from "react";

import { BlockButton } from "@/components/ui/block-button";

export function getPageRange(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", total];
  }

  if (current >= total - 3) {
    return [1, "ellipsis", total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export const Pagination = ({ currentPage, totalPages, onPageChange, className }: PaginationProps) => {
  if (totalPages <= 1) return null;

  const pages = getPageRange(currentPage, totalPages);

  return (
    <nav aria-label="Pagination" className={className}>
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          <BlockButton variant="stone" size="sm" iconOnly
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Previous page"
          >
            <PixelArrow name="arrow-left" />
          </BlockButton>
        </li>

        {pages.map((page, i) =>
          page === "ellipsis" ? (
            <li key={`ellipsis-${i}`} aria-hidden="true">
              <span className="flex h-9 w-9 items-center justify-center text-muted-foreground">
                <MoreHorizontal className="h-4 w-4" />
              </span>
            </li>
          ) : (
            <li key={page}>
              <BlockButton
                variant={page === currentPage ? "blue" : "stone"}
                size="sm"
                iconOnly
                onClick={() => onPageChange(page)}
                aria-current={page === currentPage ? "page" : undefined}
                aria-label={`Page ${page}`}
              >
                {page}
              </BlockButton>
            </li>
          )
        )}

        <li>
          <BlockButton variant="stone" size="sm" iconOnly
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Next page"
          >
            <PixelArrow name="arrow-right" />
          </BlockButton>
        </li>
      </ul>
    </nav>
  );
};
