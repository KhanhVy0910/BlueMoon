import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Rate, Select, Tag } from 'antd'
import { PlusOutlined, StarFilled } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime } from '../../lib/format'
import type { Feedback } from '../../types'

const services = ['Ban quản lý', 'Bảo vệ / lễ tân', 'Kỹ thuật', 'Vệ sinh', 'Tiện ích chung', 'Dịch vụ khác']

export function ResidentFeedbackPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Feedback[]>('/resident/feedback')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const average = useMemo(() => {
    if (!data?.length) return 0
    return data.reduce((sum, item) => sum + item.rating, 0) / data.length
  }, [data])

  const replied = useMemo(() => (data ?? []).filter((item) => item.replyStatus === 'REPLIED').length, [data])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/feedback', values)
      message.success('Cảm ơn bạn đã gửi đánh giá dịch vụ')
      setOpen(false)
      form.resetFields()
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Đánh giá dịch vụ"
        subtitle="Chia sẻ trải nghiệm của bạn về các dịch vụ của Blue Moon và theo dõi phản hồi từ ban quản lý."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields()
              form.setFieldsValue({ service: services[0], rating: 5 })
              setOpen(true)
            }}
          >
            Gửi đánh giá
          </Button>
        }
      />

      <div className="bm-grid bm-grid-4">
        <div className="bm-note">
          <div className="bm-small bm-muted">Tổng lượt đánh giá</div>
          <strong style={{ fontSize: 22 }}>{data?.length ?? 0}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Điểm trung bình</div>
          <strong style={{ fontSize: 22, color: '#F46B35' }}>{average.toFixed(1)} / 5</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Đã được phản hồi</div>
          <strong style={{ fontSize: 22, color: '#18A66A' }}>{replied}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Chờ phản hồi</div>
          <strong style={{ fontSize: 22 }}>{(data?.length ?? 0) - replied}</strong>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel title="Lịch sử đánh giá" subtitle="Các đánh giá bạn đã gửi" noPadding>
          <DataTable<Feedback>
            columns={[
              { title: 'Dịch vụ', dataIndex: 'service', width: 180 },
              {
                title: 'Điểm',
                dataIndex: 'rating',
                width: 130,
                render: (value: number) => (
                  <span className="bm-feedback-stars">
                    {Array.from({ length: value }).map((_, index) => (
                      <StarFilled key={index} />
                    ))}
                  </span>
                ),
              },
              { title: 'Nội dung', dataIndex: 'content', ellipsis: true },
              { title: 'Ngày gửi', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
              {
                title: 'Trạng thái',
                dataIndex: 'replyStatus',
                width: 140,
                render: (value) => <StatusTag status={value} />,
              },
              { title: 'Phản hồi từ ban quản lý', dataIndex: 'reply', width: 280, ellipsis: true },
            ]}
            data={data ?? []}
            loading={loading}
            emptyText="Bạn chưa gửi đánh giá dịch vụ nào"
          />
        </Panel>
      </div>

      <Modal
        open={open}
        title="Gửi đánh giá dịch vụ"
        width={540}
        okText="Gửi đánh giá"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="service" label="Dịch vụ" rules={[{ required: true, message: 'Chọn dịch vụ cần đánh giá' }]}>
            <Select options={services.map((item) => ({ label: item, value: item }))} />
          </Form.Item>
          <Form.Item name="rating" label="Mức độ hài lòng" rules={[{ required: true, message: 'Chọn số sao' }]}>
            <Rate />
          </Form.Item>
          <Form.Item name="content" label="Nội dung đánh giá">
            <Input.TextArea rows={4} placeholder="Chia sẻ trải nghiệm của bạn về dịch vụ..." />
          </Form.Item>
          <Tag color="blue">Ban quản lý sẽ phản hồi trong thời gian sớm nhất</Tag>
        </Form>
      </Modal>
    </>
  )
}
