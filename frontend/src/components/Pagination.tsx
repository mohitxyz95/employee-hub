interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

// Shows at most 5 page numbers around the current page
function getPageNumbers(page: number, pageCount: number): number[] {
  const start = Math.max(1, Math.min(page - 2, pageCount - 4));
  const end = Math.min(pageCount, start + 4);
  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);
  return pages;
}

export default function Pagination({ page, pageCount, total, pageSize, onPageChange }: PaginationProps) {
  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const buttonBase =
    'rounded-xl border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row">
      <p className="text-sm text-slate-600">
        Showing {from}-{to} of {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          className={`${buttonBase} border-slate-200 text-slate-600 hover:bg-slate-50`}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </button>
        {getPageNumbers(page, pageCount).map((number) => (
          <button
            key={number}
            onClick={() => onPageChange(number)}
            className={`${buttonBase} ${
              number === page
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {number}
          </button>
        ))}
        <button
          className={`${buttonBase} border-slate-200 text-slate-600 hover:bg-slate-50`}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}