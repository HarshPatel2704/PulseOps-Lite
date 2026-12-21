import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';
import ErrorMessage from './ErrorMessage';

const DataTable = ({ columns, data, loading, error, onRetry, emptyTitle, emptyDescription, emptyAction, rowKey = '_id' }) => {
  if (loading) return <LoadingSpinner message="Loading data..." />;
  if (error) return <ErrorMessage message={error} onRetry={onRetry} />;
  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }
  return (
    <div className="table-responsive">
      <table className="table table-dark-custom align-middle">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key || col.header} style={col.width ? { width: col.width } : undefined}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={row[rowKey] || idx}>
              {columns.map((col) => (
                <td key={col.key || col.header}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
