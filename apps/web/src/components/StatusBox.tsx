interface StatusBoxProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
}

export function StatusBox({
  loading,
  error,
  empty,
  emptyMessage = 'No records found.',
  onRetry,
}: StatusBoxProps) {
  if (loading) {
    return (
      <div
        className="status-box skeleton-stack"
        role="status"
        aria-live="polite"
        aria-label="Loading data"
      >
        <div className="skeleton-line skeleton-wide" />
        <div className="skeleton-line skeleton-mid" />
        <span className="sr-only">Loading data...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="status-box error" role="alert">
        <span>{error}</span>
        {onRetry && (
          <button type="button" className="btn-secondary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }
  if (empty) {
    return <div className="status-box empty">{emptyMessage}</div>;
  }
  return null;
}
