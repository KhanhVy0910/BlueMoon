import { useMemo, useState } from 'react'
import { Button, DatePicker, Input, Select } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { dateTime, exportCsv } from '../../lib/format'
import type { AuditLog } from '../../types'

export function AuditLogsPage() {
  const { data, loading } = useFetch<AuditLog[]>('/audit-logs')
  const [search, setSearch] = useState('')
  const [username, setUsername] = useState<string | undefined>()
  const [entityType, setEntityType] = useState<string | undefined>()
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null)

  const users = Array.from(new Set((data ?? []).map((item) => item.username)))
  const entities = Array.from(new Set((data ?? []).map((item) => item.entityType)))

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!username || item.username === username) &&
          (!entityType || item.entityType === entityType) &&
          (!search ||
            item.action.toLowerCase().includes(search.toLowerCase()) ||
            item.details?.toLowerCase().includes(search.toLowerCase())) &&
          (!range ||
            (dayjs(item.createdAt).isAfter(range[0].startOf('day')) &&
              dayjs(item.createdAt).isBefore(range[1].endOf('day')))),
      ),
    [data, username, entityType, search, range],
  )

  const exportData = () => {
    exportCsv(
      'nhat-ky-hoat-dong.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'createdAt', label: 'Thời gian' },
        { key: 'username', label: 'Người thực hiện' },
        { key: 'action', label: 'Thao tác' },
        { key: 'entityType', label: 'Đối tượng' },
        { key: 'entityId', label: 'Mã đối tượng' },
        { key: 'details', label: 'Chi tiết' },
        { key: 'result', label: 'Kết quả' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Nhật ký hoạt động"
        subtitle="Tra cứu các thao tác quan trọng đã thực hiện trên hệ thống."
        actions={
          <Button icon={<DownloadOutlined />} onClick={exportData}>
            Xuất nhật ký
          </Button>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm thao tác hoặc chi tiết"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Người thực hiện"
            style={{ width: 170 }}
            value={username}
            onChange={setUsername}
            options={users.map((item) => ({ label: item, value: item }))}
          />
          <Select
            allowClear
            placeholder="Loại đối tượng"
            style={{ width: 170 }}
            value={entityType}
            onChange={setEntityType}
            options={entities.map((item) => ({ label: item, value: item }))}
          />
          <DatePicker.RangePicker
            value={range}
            onChange={(value) => setRange(value as [Dayjs, Dayjs] | null)}
            format="DD/MM/YYYY"
            style={{ width: 240 }}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} bản ghi</span>
        </div>

        <DataTable<AuditLog>
          columns={[
            { title: 'Thời gian', dataIndex: 'createdAt', width: 160, render: (value) => dateTime(value) },
            { title: 'Người thực hiện', dataIndex: 'username', width: 140 },
            { title: 'Thao tác', dataIndex: 'action', width: 250 },
            { title: 'Đối tượng', dataIndex: 'entityType', width: 130 },
            { title: 'Mã đối tượng', dataIndex: 'entityId', width: 120 },
            { title: 'Chi tiết', dataIndex: 'details', width: 320, ellipsis: true },
            { title: 'Kết quả', dataIndex: 'result', width: 110, render: (value) => <StatusTag status={value} /> },
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa có nhật ký hoạt động"
        />
        <div className="bm-note" style={{ marginTop: 12 }}>
          Nhật ký hoạt động chỉ được đọc, không cho phép sửa hoặc xóa. Dữ liệu phục vụ truy vết các nghiệp vụ nhạy cảm
          như hủy hóa đơn, điều chỉnh thanh toán và thay đổi quyền.
        </div>
      </Panel>
    </>
  )
}
