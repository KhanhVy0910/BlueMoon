import { useMemo, useState } from 'react'
import { App as AntApp, Button, Input, Modal, Select, Tag } from 'antd'
import { CommentOutlined, StarFilled, StarOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { MiniBarChart, ReportChart } from '../../components/Charts'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, number, serviceLabels } from '../../lib/format'
import type { Feedback } from '../../types'

export function FeedbackPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Feedback[]>('/feedback')
  const [search, setSearch] = useState('')
  const [service, setService] = useState<string | undefined>()
  const [rating, setRating] = useState<number | undefined>()
  const [replyStatus, setReplyStatus] = useState<string | undefined>()
  const [replying, setReplying] = useState<Feedback | null>(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!service || item.service === service) &&
          (!rating || item.rating === rating) &&
          (!replyStatus || item.replyStatus === replyStatus) &&
          (!search ||
            item.residentName.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase()) ||
            item.content?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, service, rating, replyStatus, search],
  )

  const stats = useMemo(() => {
    const source = data ?? []
    const avg = source.length ? source.reduce((sum, item) => sum + item.rating, 0) / source.length : 0
    const pending = source.filter((item) => item.replyStatus === 'PENDING').length
    const replied = source.filter((item) => item.replyStatus === 'REPLIED').length
    return { avg, pending, replied, total: source.length, rate: source.length ? (replied / source.length) * 100 : 0 }
  }, [data])

  const distribution = [1, 2, 3, 4, 5].map((star) => ({
    label: `${star} sao`,
    value: (data ?? []).filter((item) => item.rating === star).length,
  }))

  const monthly = useMemo(() => {
    const labels: string[] = []
    const values: number[] = []
    for (let index = 5; index >= 0; index--) {
      const month = dayjs().subtract(index, 'month')
      labels.push(`T${month.format('MM')}`)
      const items = (data ?? []).filter((item) => dayjs(item.createdAt).isSame(month, 'month'))
      values.push(items.length ? items.reduce((sum, item) => sum + item.rating, 0) / items.length : 0)
    }
    return { labels, values }
  }, [data])

  const submitReply = async () => {
    if (!replying || !reply.trim()) {
      message.warning('Vui lòng nhập nội dung phản hồi')
      return
    }
    setSending(true)
    try {
      await api.patch(`/feedback/${replying.id}/reply`, { reply })
      message.success('Đã gửi phản hồi tới cư dân')
      setReplying(null)
      setReply('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <PageHeader title="Đánh giá dịch vụ" subtitle="Lắng nghe phản hồi của cư dân và theo dõi chất lượng dịch vụ." />

      <div className="bm-grid bm-grid-4">
        <KpiCard
          label="Điểm đánh giá trung bình"
          value={stats.avg.toFixed(1)}
          sub={`${number(stats.total)} lượt đánh giá`}
          icon={<StarFilled />}
          tone="amber"
          trend={`${Math.round((stats.avg / 5) * 100)}% hài lòng`}
        />
        <KpiCard label="Chờ phản hồi" value={stats.pending} sub="Đánh giá chưa được xử lý" icon={<CommentOutlined />} tone="red" />
        <KpiCard label="Đã phản hồi" value={stats.replied} sub="Ban quản lý đã trả lời" icon={<StarOutlined />} tone="green" />
        <KpiCard label="Tỷ lệ phản hồi" value={`${stats.rate.toFixed(0)}%`} sub="Trên tổng số đánh giá" icon={<CommentOutlined />} tone="teal" />
      </div>

      <div className="bm-grid bm-grid-2" style={{ marginTop: 14 }}>
        <Panel title="Phân bố điểm đánh giá" subtitle="Số lượt đánh giá theo số sao">
          <MiniBarChart labels={distribution.map((item) => item.label)} values={distribution.map((item) => item.value)} color="#F3A62D" height={220} />
        </Panel>
        <Panel title="Điểm trung bình theo tháng" subtitle="Xu hướng chất lượng dịch vụ 6 tháng gần nhất">
          <ReportChart labels={monthly.labels} series={[{ name: 'Điểm trung bình', data: monthly.values }]} type="line" moneyFormat={false} height={220} />
        </Panel>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel>
          <div className="bm-toolbar">
            <Input.Search
              className="bm-toolbar-search"
              placeholder="Tìm cư dân, căn hộ hoặc nội dung"
              allowClear
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              allowClear
              placeholder="Dịch vụ"
              style={{ width: 150 }}
              value={service}
              onChange={setService}
              options={['Thang máy', 'Vệ sinh', 'An ninh', 'Kỹ thuật', 'Lễ tân'].map((item) => ({ label: item, value: item }))}
            />
            <Select
              allowClear
              placeholder="Số sao"
              style={{ width: 120 }}
              value={rating}
              onChange={setRating}
              options={[1, 2, 3, 4, 5].map((item) => ({ label: `${item} sao`, value: item }))}
            />
            <Select
              allowClear
              placeholder="Trạng thái phản hồi"
              style={{ width: 170 }}
              value={replyStatus}
              onChange={setReplyStatus}
              options={[
                { label: 'Chờ phản hồi', value: 'PENDING' },
                { label: 'Đã phản hồi', value: 'REPLIED' },
              ]}
            />
            <div className="bm-toolbar-spacer" />
            <span className="bm-small bm-muted">{filtered.length} đánh giá</span>
          </div>

          <DataTable<Feedback>
            columns={[
              { title: 'Cư dân', dataIndex: 'residentName', width: 170 },
              { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
              { title: 'Dịch vụ', dataIndex: 'service', width: 110, render: (value) => serviceLabels[value] ?? value },
              {
                title: 'Điểm',
                dataIndex: 'rating',
                width: 110,
                render: (value: number) => (
                  <span className="bm-feedback-stars">
                    {Array.from({ length: 5 }).map((_, index) =>
                      index < value ? <StarFilled key={index} /> : <StarOutlined key={index} style={{ color: '#D7DBE1' }} />,
                    )}
                  </span>
                ),
              },
              { title: 'Nội dung', dataIndex: 'content', width: 280, ellipsis: true },
              { title: 'Ngày gửi', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
              {
                title: 'Trạng thái',
                dataIndex: 'replyStatus',
                width: 130,
                render: (value) => <StatusTag status={value} />,
              },
              {
                title: 'Thao tác',
                key: 'actions',
                width: 100,
                align: 'center',
                render: (_: unknown, record: Feedback) => (
                  <Button
                    size="small"
                    type={record.replyStatus === 'PENDING' ? 'primary' : 'default'}
                    onClick={() => {
                      setReplying(record)
                      setReply(record.reply ?? '')
                    }}
                  >
                    {record.replyStatus === 'PENDING' ? 'Phản hồi' : 'Xem'}
                  </Button>
                ),
              },
            ]}
            data={filtered}
            loading={loading}
            emptyText="Chưa có đánh giá nào"
          />
        </Panel>
      </div>

      <Modal
        open={!!replying}
        title={replying ? `Phản hồi đánh giá · ${replying.residentName}` : ''}
        okText="Gửi phản hồi"
        cancelText="Hủy"
        onCancel={() => setReplying(null)}
        onOk={submitReply}
        confirmLoading={sending}
      >
        {replying ? (
          <div className="bm-stack">
            <div className="bm-note">
              <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                <span>{replying.service}</span>
                <span className="bm-feedback-stars">
                  {Array.from({ length: replying.rating }).map((_, index) => (
                    <StarFilled key={index} />
                  ))}
                </span>
              </div>
              <div style={{ marginTop: 6 }}>{replying.content}</div>
            </div>
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Nội dung phản hồi
              </div>
              <Input.TextArea rows={4} value={reply} onChange={(event) => setReply(event.target.value)} />
            </div>
            {replying.replyStatus === 'REPLIED' ? (
              <Tag color="green">Đánh giá này đã được phản hồi trước đó</Tag>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  )
}
