import { useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { Alert, App as AntApp, Button, Image, Input, Rate, Spin, Steps, Tag } from 'antd'
import { ArrowLeftOutlined, SendOutlined, StarFilled } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, priorityColors, priorityLabels } from '../../lib/format'
import type { MaintenanceRequest } from '../../types'

export function ResidentRequestDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, error, reload } = useFetch<MaintenanceRequest>(id ? `/resident/requests/${id}` : null)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [rating, setRating] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [ratingLoading, setRatingLoading] = useState(false)

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  const step = data.status === 'NEW' ? 0 : data.status === 'RECEIVED' ? 1 : data.status === 'PROCESSING' ? 2 : data.status === 'COMPLETED' ? 3 : 2

  const sendComment = async () => {
    if (!comment.trim()) return
    setSending(true)
    try {
      await api.post(`/resident/requests/${data.id}/comments`, { content: comment })
      message.success('Đã gửi phản hồi')
      setComment('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSending(false)
    }
  }

  const submitRating = async () => {
    if (!rating) {
      message.warning('Vui lòng chọn số sao đánh giá')
      return
    }
    setRatingLoading(true)
    try {
      await api.patch(`/resident/requests/${data.id}/rating`, { rating, comment: ratingComment })
      message.success('Cảm ơn bạn đã đánh giá dịch vụ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setRatingLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        title={`Yêu cầu ${data.code}`}
        subtitle={`${data.category} · Gửi lúc ${dateTime(data.createdAt)}`}
        actions={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/resident/requests')}>
            Quay lại
          </Button>
        }
      />

      <div className="bm-grid bm-grid-60-40">
        <Panel title="Thông tin sự cố" subtitle="Nội dung bạn đã gửi tới ban quản lý">
          <div className="bm-stack">
            <div className="bm-inline" style={{ gap: 6 }}>
              <StatusTag status={data.status} />
              <Tag color={priorityColors[data.priority]}>{priorityLabels[data.priority]}</Tag>
              {data.overdue ? <Tag color="red">Quá hạn xử lý</Tag> : null}
            </div>
            <div style={{ fontSize: 16, fontWeight: 650 }}>{data.title}</div>
            <p style={{ margin: 0, fontSize: 12, lineHeight: 1.7 }}>{data.description}</p>
            {data.attachments?.length ? (
              <div>
                <div className="bm-small bm-muted" style={{ marginBottom: 6 }}>
                  Ảnh đính kèm ({data.attachments.length})
                </div>
                <Image.PreviewGroup>
                  <div className="bm-inline" style={{ flexWrap: 'wrap', gap: 8 }}>
                    {data.attachments.map((attachment) => (
                      <Image
                        key={attachment.id}
                        src={attachment.filePath}
                        alt={attachment.fileName}
                        width={104}
                        height={78}
                        style={{ objectFit: 'cover', borderRadius: 8, border: '1px solid #E6E8EC' }}
                      />
                    ))}
                  </div>
                </Image.PreviewGroup>
              </div>
            ) : null}
            <div className="bm-meta-grid" style={{ padding: 0, gridTemplateColumns: '1fr 1fr' }}>
              <div className="bm-meta-item">
                <span>Vị trí</span>
                <strong>{data.location || '—'}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Người phụ trách</span>
                <strong>{data.assignedTo || 'Chờ phân công'}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Hạn xử lý</span>
                <strong>{dateTime(data.dueDate)}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Hoàn thành lúc</span>
                <strong>{dateTime(data.completedAt)}</strong>
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Trạng thái xử lý" subtitle="Tiến độ do ban quản lý cập nhật">
          <Steps
            orientation="vertical"
            size="small"
            current={step}
            items={[
              { title: 'Mới tạo', content: 'Yêu cầu đã được ghi nhận' },
              { title: 'Đã tiếp nhận', content: 'Ban quản lý đã xem xét' },
              { title: 'Đang xử lý', content: 'Kỹ thuật đang khắc phục' },
              { title: 'Đã hoàn thành', content: 'Sự cố được xử lý xong' },
            ]}
          />
          {data.status === 'PAUSED' || data.status === 'REJECTED' ? (
            <Alert
              style={{ marginTop: 12 }}
              type="warning"
              showIcon
              title={data.status === 'PAUSED' ? 'Yêu cầu đang tạm hoãn' : 'Yêu cầu bị từ chối'}
              description="Vui lòng xem trao đổi bên dưới hoặc liên hệ ban quản lý để biết thêm chi tiết."
            />
          ) : null}
        </Panel>
      </div>

      <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
        <Panel title="Trao đổi với ban quản lý" subtitle={`${data.comments?.length ?? 0} phản hồi`}>
          <div style={{ maxHeight: 380, overflowY: 'auto', paddingRight: 4 }}>
            {(data.comments ?? []).map((item) => (
              <div key={item.id} className="bm-timeline-comment">
                <div className="bm-timeline-head">
                  <strong>{item.userName}</strong>
                  <span>{dateTime(item.createdAt)}</span>
                </div>
                <p>{item.content}</p>
              </div>
            ))}
            {!data.comments?.length ? <div className="bm-muted bm-small">Chưa có trao đổi nào.</div> : null}
          </div>
          <div style={{ marginTop: 12 }}>
            <Input.TextArea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Nhập nội dung trao đổi..." />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={sendComment}>
                Gửi phản hồi
              </Button>
            </div>
          </div>
        </Panel>

        <div className="bm-stack">
          <Panel title="Đánh giá dịch vụ" subtitle="Phản hồi của bạn giúp cải thiện chất lượng">
            {data.status !== 'COMPLETED' ? (
              <div className="bm-note">Bạn có thể đánh giá sau khi yêu cầu được xử lý hoàn tất.</div>
            ) : data.rating ? (
              <div className="bm-stack">
                <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                  <span className="bm-small bm-muted">Đánh giá của bạn</span>
                  <span className="bm-feedback-stars">
                    {Array.from({ length: data.rating }).map((_, index) => (
                      <StarFilled key={index} />
                    ))}
                  </span>
                </div>
                {data.ratingComment ? <div className="bm-note">{data.ratingComment}</div> : null}
              </div>
            ) : (
              <div className="bm-stack">
                <Rate value={rating} onChange={setRating} />
                <Input.TextArea rows={3} value={ratingComment} onChange={(event) => setRatingComment(event.target.value)} placeholder="Chia sẻ cảm nhận của bạn (không bắt buộc)" />
                <Button type="primary" loading={ratingLoading} onClick={submitRating}>
                  Gửi đánh giá
                </Button>
              </div>
            )}
          </Panel>
          <Panel title="Cần hỗ trợ thêm?" subtitle="Liên hệ ban quản lý Blue Moon">
            <div className="bm-note">
              Hotline: <strong>1900 6868</strong>
              <br />
              Email: <strong>support@bluemoon.vn</strong>
              <br />
              Văn phòng ban quản lý: Tầng 1 tòa A, giờ hành chính.
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
