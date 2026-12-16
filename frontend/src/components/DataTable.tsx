import { Empty, Table, type TableProps } from 'antd'
import { SkeletonBar } from './Skeletons'

const CELL_WIDTHS = ['74%', '56%', '84%', '62%', '48%', '70%']

export function DataTable<T extends object>({
  columns,
  data,
  loading,
  rowKey = 'id',
  onRow,
  pagination,
  emptyText = 'Chưa có dữ liệu',
  rowClassName,
  size = 'small',
  scrollX = true,
  skeletonRows = 5,
  rowSelection,
}: {
  columns: TableProps<T>['columns']
  data: T[]
  loading?: boolean
  rowKey?: string | ((record: T) => string)
  onRow?: TableProps<T>['onRow']
  pagination?: TableProps<T>['pagination']
  emptyText?: string
  rowClassName?: string | ((record: T, index: number) => string)
  size?: 'small' | 'middle' | 'large'
  scrollX?: boolean
  skeletonRows?: number
  rowSelection?: TableProps<T>['rowSelection']
}) {
  if (loading) {
    const resolvedColumns = (columns ?? []).map((column, colIdx) => ({
      ...column,
      render: (_value: unknown, _record: T, rowIdx: number) => (
        <SkeletonBar
          width={CELL_WIDTHS[(rowIdx + colIdx) % CELL_WIDTHS.length]}
          height={14}
        />
      ),
    }))

    const placeholderRows = Array.from({ length: skeletonRows }, (_, idx) => ({
      __bmSkeletonKey: `bm-sk-row-${idx}`,
    })) as unknown as T[]

    return (
      <Table<T>
        className="bm-table bm-table-skeleton"
        columns={resolvedColumns}
        dataSource={placeholderRows}
        loading={false}
        rowKey={(record) => (record as { __bmSkeletonKey?: string }).__bmSkeletonKey ?? 'sk'}
        size={size}
        scroll={scrollX ? { x: 'max-content' } : undefined}
        pagination={false}
      />
    )
  }

  return (
    <Table<T>
      className="bm-table bm-skeleton-reveal"
      columns={columns}
      dataSource={data}
      loading={false}
      rowKey={rowKey}
      onRow={onRow}
        rowClassName={rowClassName}
        size={size}
        scroll={scrollX ? { x: 'max-content' } : undefined}
        rowSelection={rowSelection}
      locale={{
        emptyText: (
          <div className="bm-empty">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
          </div>
        ),
      }}
      pagination={
        pagination === false
          ? false
          : {
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `${total} bản ghi`,
              pageSizeOptions: [10, 20, 50, 100],
              ...(pagination ?? {}),
            }
      }
    />
  )
}
