import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  App as AntApp,
  Button,
  DatePicker,
  Image,
  Input,
  Select,
  Spin,
  Tag,
} from 'antd'
import { ArrowLeftOutlined, SendOutlined, StarFilled, UserSwitchOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, priorityColors, priorityLabels } from '../../lib/format'
import type { MaintenanceRequest } from '../../types'

export function RequestDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message, modal } = AntApp.useApp()
  const { data, loading, error, reload } = useFetch<MaintenanceRequest>(id ? `/requests/${id}` : null)
  const { data: technicians } = useFetch<{ id: number; name: string }[]>('/operations/technicians')
  const [comment, setComment] = useState('')
  const [internal, setInternal] = useState(false)
  const [sending, setSending] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignedTo, setAssignedTo] = useState<string | undefined>()
  const [priority, setPriority] = useState('NORMAL')
  const [dueDate, setDueDate] = useState<Dayjs | null>(null)
  const [savingAssign, setSavingAssign] = useState(false)
  const [status, setStatus] = useState('NEW')
  const [statusNote, setStatusNote] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (data) {
      setStatus(data.status)
      setAssignedTo(data.assignedTo)
      setPriority(data.priority)
      setDueDate(data.dueDate ? dayjs(data.dueDate) : null)
    }
  }, [data])

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  const isManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'
  const isTechnician = user?.role === 'TECHNICIAN'

  const sendComment = async () => {
    if (!comment.trim()) return
    setSending(true)
    try {
      await api.post(`/requests/${data.id}/comments`, { content: comment, internalNote: internal })
      message.success('Đã gửi phản hồi')
      setComment('')
      setInternal(false)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSending(false)
    }
  }

  const saveAssign = async () => {
    setSavingAssign(true)
    try {
      await api.patch(`/requests/${data.id}/assign`, {
        assignedTo,
        priority,
        dueDate: dueDate ? dueDate.format('YYYY-MM-DDTHH:mm:ss') : null,
      })
      message.success('Phân công yêu cầu thành công')
      setAssignOpen(false)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSavingAssign(false)
    }
  }

  const updateStatus = async () => {
    if (status === data.status && !statusNote.trim()) {
      message.warning('Chọn trạng thái mới hoặc nhập ghi chú cập nhật')
      return
    }
    if ((status === 'REJECTED' || status === 'PAUSED') && !statusNote.trim()) {
      message.warning('Vui lòng nhập lý do khi từ chối hoặc tạm hoãn yêu cầu')
      return
    }
    setUpdating(true)
    try {
      await api.patch(`/requests/${data.id}/status`, { status, note: statusNote })
      message.success('Cập nhật trạng thái thành công')
      setStatusNote('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setUpdating(false)
    }
  }

  return (
    <>
      <PageHeader
        title={`Yêu cầu ${data.code}`}
        subtitle={`${data.apartmentCode || 'Không gắn căn hộ'} · ${data.category} · Tạo lúc ${dateTime(data.createdAt)}`}
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/requests')}>
              Quay lại
            </Button>
            {isManager ? (
              <Button icon={<UserSwitchOutlined />} onClick={() => setAssignOpen((value) => !value)}>
                Phân công
              </Button>
            ) : null}
          </>
        }
      />

      <div className="bm-request-layout">
        <Panel title="Thông tin sự cố" subtitle="Mô tả và ngữ cảnh do cư dân cung cấp">
          <div className="bm-stack">
            <div className="bm-inline" style={{ gap: 6 }}>
              <Tag color={priorityColors[data.priority]}>{priorityLabels[data.priority]}</Tag>
              <StatusTag status={data.status} />
              {data.overdue ? <Tag color="red">Quá hạn xử lý</Tag> : null}
            </div>
            <div>
              <div className="bm-small bm-muted">Tiêu đề</div>
              <div style={{ fontWeight: 650, fontSize: 14, marginTop: 2 }}>{data.title}</div>
            </div>
            <div>
              <div className="bm-small bm-muted">Mô tả</div>
              <p style={{ margin: '4px 0 0', fontSize: 12, lineHeight: 1.65 }}>{data.description || 'Chưa có mô tả'}</p>
            </div>
            <div className="bm-meta-grid" style={{ padding: 0, gridTemplateColumns: '1fr 1fr' }}>
              <div className="bm-meta-item">
                <span>Căn hộ</span>
                <strong>{data.apartmentCode || '—'}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Vị trí</span>
                <strong>{data.location || '—'}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Người gửi</span>
                <strong>{data.residentName || '—'}</strong>
              </div>
              <div className="bm-meta-item">
                <span>Hạn xử lý</span>
                <strong style={{ color: data.overdue ? '#E45151' : undefined }}>{dateTime(data.dueDate)}</strong>
              </div>
            </div>
            {data.rating ? (
              <div className="bm-note">
                <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                  <span>Đánh giá của cư dân</span>
                  <span className="bm-feedback-stars">
                    {Array.from({ length: data.rating }).map((_, index) => (
                      <StarFilled key={index} />
                    ))}
                  </span>
                </div>
                {data.ratingComment ? <div style={{ marginTop: 6 }}>{data.ratingComment}</div> : null}
              </div>
            ) : null}
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 6 }}>
                Ảnh đính kèm ({data.attachments?.length ?? 0})
              </div>
              {data.attachments?.length ? (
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
              ) : (
                <div className="bm-note">Chưa có ảnh đính kèm cho yêu cầu này.</div>
              )}
            </div>
          </div>
        </Panel>

        <Panel
          title="Tiến trình xử lý"
          subtitle={`${data.comments?.length ?? 0} trao đổi`}
          extra={<span className="bm-small bm-muted">Cập nhật mới nhất ở cuối</span>}
        >
          <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
            {(data.comments ?? []).map((item) => (
              <div key={item.id} className={`bm-timeline-comment ${item.internalNote ? 'internal' : ''}`}>
                <div className="bm-timeline-head">
                  <strong>
                    {item.userName}
                    {item.internalNote ? <Tag color="gold" style={{ marginLeft: 6 }}>Nội bộ</Tag> : null}
                  </strong>
                  <span>{dateTime(item.createdAt)}</span>
                </div>
                <p>{item.content}</p>
              </div>
            ))}
            {!data.comments?.length ? <div className="bm-muted bm-small">Chưa có trao đổi nào.</div> : null}
          </div>
          <div style={{ marginTop: 12 }}>
            <Input.TextArea
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Nhập phản hồi hoặc ghi chú xử lý..."
            />
            <div className="bm-inline" style={{ marginTop: 8, justifyContent: 'space-between' }}>
              {isManager ? (
                <label className="bm-small bm-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} />
                  Ghi chú nội bộ
                </label>
              ) : (
                <span />
              )}
              <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={sendComment}>
                Gửi phản hồi
              </Button>
            </div>
          </div>
        </Panel>

        <div className="bm-stack">
          {assignOpen && isManager ? (
            <Panel title="Phân công xử lý" subtitle="Chọn nhân viên và hạn hoàn thành">
              <div className="bm-stack">
                <div>
                  <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                    Nhân viên phụ trách
                  </div>
                  <Select
                    style={{ width: '100%' }}
                    value={assignedTo}
                    onChange={setAssignedTo}
                    options={(technicians ?? []).map((item) => ({ label: item.name, value: item.name }))}
                  />
                </div>
                <div>
                  <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                    Mức ưu tiên
                  </div>
                  <Select
                    style={{ width: '100%' }}
                    value={priority}
                    onChange={setPriority}
                    options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))}
                  />
                </div>
                <div>
                  <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                    Hạn xử lý
                  </div>
                  <DatePicker
                    showTime
                    style={{ width: '100%' }}
                    value={dueDate}
                    onChange={(value) => setDueDate(value)}
                    format="DD/MM/YYYY HH:mm"
                  />
                </div>
                <Button type="primary" loading={savingAssign} onClick={saveAssign} block>
                  Lưu phân công
                </Button>
              </div>
            </Panel>
          ) : null}

          <Panel title="Điều phối" subtitle="Trạng thái và người phụ trách">
            <div className="bm-stack">
              <div className="bm-meta-grid" style={{ padding: 0, gridTemplateColumns: '1fr 1fr' }}>
                <div className="bm-meta-item">
                  <span>Phụ trách</span>
                  <strong>{data.assignedTo || 'Chưa phân công'}</strong>
                </div>
                <div className="bm-meta-item">
                  <span>Ưu tiên</span>
                  <strong>{priorityLabels[data.priority]}</strong>
                </div>
              </div>
              <div>
                <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                  Cập nhật trạng thái
                </div>
                <Select
                  style={{ width: '100%' }}
                  value={status}
                  onChange={setStatus}
                  options={[
                    { label: 'Mới tạo', value: 'NEW' },
                    { label: 'Đã tiếp nhận', value: 'RECEIVED' },
                    { label: 'Đang xử lý', value: 'PROCESSING' },
                    { label: 'Đã hoàn thành', value: 'COMPLETED' },
                    { label: 'Tạm hoãn', value: 'PAUSED' },
                    { label: 'Từ chối', value: 'REJECTED' },
                  ]}
                />
              </div>
              <div>
                <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                  Ghi chú cập nhật
                </div>
                <Input.TextArea
                  rows={3}
                  value={statusNote}
                  onChange={(event) => setStatusNote(event.target.value)}
                  placeholder="Lý do hoặc kết quả xử lý..."
                />
              </div>
              <Button type="primary" loading={updating} onClick={updateStatus} block>
                Cập nhật trạng thái
              </Button>
              {isTechnician && !data.assignedTo ? (
                <div className="bm-note warning">Yêu cầu chưa được phân công cho bạn nên không thể cập nhật.</div>
              ) : null}
              <Button
                block
                onClick={() =>
                  modal.info({
                    title: 'Lịch sử trạng thái',
                    content: (
                      <div className="bm-small">
                        <div>Mới tạo: {dateTime(data.createdAt)}</div>
                        {data.completedAt ? <div>Hoàn thành: {dateTime(data.completedAt)}</div> : null}
                        <div style={{ marginTop: 8 }}>
                          Mọi thay đổi trạng thái và phân công đều được ghi vào nhật ký hoạt động.
                        </div>
                      </div>
                    ),
                  })
                }
              >
                Xem lịch sử trạng thái
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
