import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

export function Pagination({
  page,
  totalPages,
  onChange,
}) {
  if (totalPages <= 1) {
    return null;
  }

  const aller = (nouvellePage) => {
    if (
      nouvellePage < 1 ||
      nouvellePage > totalPages ||
      nouvellePage === page
    ) {
      return;
    }

    onChange(nouvellePage);
  };

  return (
    <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Page{' '}
        <span className="font-semibold text-foreground">
          {page}
        </span>{' '}
        sur{' '}
        <span className="font-semibold text-foreground">
          {totalPages}
        </span>
      </p>

      <div className="flex items-center justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => aller(page - 1)}
          disabled={page <= 1}
          className="gap-1"
        >
          <ChevronLeft className="h-4 w-4" />

          <span className="hidden sm:inline">
            Précédent
          </span>
        </Button>

        <div className="flex h-9 min-w-10 items-center justify-center rounded-md border bg-muted/40 px-3 text-sm font-semibold tabular-nums">
          {page}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => aller(page + 1)}
          disabled={page >= totalPages}
          className="gap-1"
        >
          <span className="hidden sm:inline">
            Suivant
          </span>

          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}