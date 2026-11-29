import React from 'react';
import Skeleton from 'react-loading-skeleton';
import { AdminNoData } from '../../../shared/components/ui/AdminNoData';

export interface TableColumn<T> {
  key: string;
  header: string;
  width?: string;
  render: (item: T) => React.ReactNode;
}

interface AdminTableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  isLoading: boolean;
  emptyMessage?: string;
  loadingMessage?: string;
  keyExtractor: (item: T) => string;
  rowStyle?: (item: T) => React.CSSProperties;
  skeletonRowCount?: number;
}

function AdminTableComponent<T>({ 
  columns, 
  data, 
  isLoading, 
  emptyMessage = "No data found matching this.", 
  keyExtractor,
  rowStyle,
  skeletonRowCount = 8
}: AdminTableProps<T>) {
  return (
    <div className="admin-table-card relative">
      <div className="table-responsive">
        <table className="admin-table w-full text-left">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={{ width: col.width }} className="text-sm font-bold text-text">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!isLoading && data.length > 0 ? (
              data.map((item) => (
                <tr key={keyExtractor(item)} style={rowStyle ? rowStyle(item) : undefined}>
                  {columns.map((col) => (
                    <td key={col.key} className="align-middle text-sm">
                      {col.render(item)}
                    </td>
                  ))}
                </tr>
              ))
            ) : !isLoading && data.length === 0 ? (
              <tr className="admin-empty-row">
                <td colSpan={columns.length} className="admin-empty-table-cell">
                  <AdminNoData description={emptyMessage} />
                </td>
              </tr>
            ) : (
              Array.from({ length: skeletonRowCount }).map((_, rowIndex) => (
                <tr key={`skeleton-row-${rowIndex}`} className="skeleton-row" style={{ opacity: 1 - rowIndex * 0.08 }}>
                  {columns.map((col, colIndex) => (
                    <td key={`skeleton-cell-${rowIndex}-${col.key || colIndex}`} className="skeleton-shimmer-cell align-middle">
                      <Skeleton
                        height={18}
                        width={colIndex === 0 ? '75%' : colIndex === columns.length - 1 ? '45%' : '85%'}
                        borderRadius={6}
                      />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const AdminTable = React.memo(AdminTableComponent) as typeof AdminTableComponent;
