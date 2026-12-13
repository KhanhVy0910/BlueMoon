import { Empty, Table, type TableProps } from 'antd'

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
}) {
  return (
    <Table<T>
      className="bm-table"
      columns={columns}
      dataSource={data}
      loading={loading}
      rowKey={rowKey}
      onRow={onRow}
      rowClassName={rowClassName}
      size={size}
      scroll={scrollX ? { x: 'max-content' } : undefined}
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
