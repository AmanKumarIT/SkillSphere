const LoadingSkeleton = ({ lines = 3, className = '' }) => (
  <div className={`space-y-3 ${className}`}>
    {Array.from({ length: lines }).map((_, i) => (
      <div key={i} className="skeleton h-4 rounded" style={{ width: `${100 - i * 15}%` }} />
    ))}
  </div>
);

const CardSkeleton = () => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-surface-100 animate-pulse">
    <div className="skeleton h-6 w-3/4 mb-4 rounded" />
    <div className="space-y-2">
      <div className="skeleton h-4 w-full rounded" />
      <div className="skeleton h-4 w-5/6 rounded" />
      <div className="skeleton h-4 w-2/3 rounded" />
    </div>
    <div className="flex gap-2 mt-4">
      <div className="skeleton h-8 w-20 rounded-full" />
      <div className="skeleton h-8 w-20 rounded-full" />
    </div>
  </div>
);

const TableSkeleton = ({ rows = 5 }) => (
  <div className="space-y-2">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-4 p-3">
        <div className="skeleton h-4 w-1/4 rounded" />
        <div className="skeleton h-4 w-1/3 rounded" />
        <div className="skeleton h-4 w-1/4 rounded" />
        <div className="skeleton h-4 w-1/6 rounded" />
      </div>
    ))}
  </div>
);

export { LoadingSkeleton, CardSkeleton, TableSkeleton };
