import { useMemo, useState } from 'react'
import {
  Alert,
  App as AntApp,
  Badge,
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tabs,
  Tag,
  Tooltip,
} from 'antd'
import { CheckOutlined, CloseOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, roleLabels } from '../../lib/format'
import type { ApprovalStatus, Resident, RoleInfo, User } from '../../types'

type FilterTab = 'ALL' | ApprovalStatus

export function UsersPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<User[]>('/users')
  const { data: roles } = useFetch<RoleInfo[]>('/roles')
  const { data: unlinkedResidents, reload: reloadUnlinked } = useFetch<Resident[]>('/users/unlinked-residents')

  const [tab, setTab] = useState<FilterTab>('ALL')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [saving, setSaving] = useState(false)

  const [approveTarget, setApproveTarget] = useState<User | null>(null)
  const [selectedResidentId, setSelectedResidentId] = useState<number | undefined>(undefined)
  const [approving, setApproving] = useState(false)

  const [rejectTarget, setRejectTarget] = useState<User | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)

  const [form] = Form.useForm()

  const users = data ?? []
  const pendingCount = useMemo(
    () => users.filter((u) => u.approvalStatus === 'PENDING').length,
    [users],
  )
  const filteredUsers = useMemo(() => {
    if (tab === 'ALL') return users
    return users.filter((u) => (u.approvalStatus ?? 'APPROVED') === tab)
  }, [users, tab])

  const roleOptions = (roles ?? []).map((r) => ({ label: roleLabels[r.code] ?? r.name, value: r.code }))
  const residentOptions = (unlinkedResidents ?? []).map((r) => ({
    value: r.id,
    label: [r.fullName, r.residentCode, r.apartmentCode, r.idNumber].filter(Boolean).join(' · '),
  }))

  const reloadAll = () => {
    reload()
    reloadUnlinked()
  }

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setOpen(true)
  }

  const openEdit = (record: User) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      username: record.username, fullName: record.fullName, email: record.email,
      phone: record.phone, role: record.role,
    })
    setOpen(true)
  }

  const openApprove = (record: User) => {
    setApproveTarget(record)
    const m = record.matchedResident
    setSelectedResidentId(m && !m.alreadyLinked ? m.id : undefined)
    reloadUnlinked()
  }

  const openReject = (record: User) => {
    setRejectTarget(record)
    setRejectReason('')
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/users/${editing.id}`, values)
        message.success('Cập nhật tài khoản thành công')
      } else {
        await api.post('/users', values)
        message.success('Tạo tài khoản thành công')
      }
      setOpen(false)
      reloadAll()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const submitApprove = async () => {
    if (!approveTarget) return
    if (!selectedResidentId) {
      message.error('Chọn hồ sơ cư dân trước khi duyệt tài khoản')
      return
    }
    try {
      setApproving(true)
      await api.patch(`/users/${approveTarget.id}/approve`, {
        residentId: selectedResidentId ?? null,
      })
      message.success(`Đã phê duyệt tài khoản ${approveTarget.username}`)
      setApproveTarget(null)
      reloadAll()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setApproving(false)
    }
  }

  const submitReject = async () => {
    if (!rejectTarget) return
    try {
      setRejecting(true)
      await api.patch(`/users/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim() || null,
      })
      message.success(`Đã từ chối tài khoản ${rejectTarget.username}`)
      setRejectTarget(null)
      reloadAll()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setRejecting(false)
    }
  }

  const toggleLock = async (record: User) => {
    try {
      await api.patch(`/users/${record.id}/lock`, { locked: !record.isLocked })
      message.success('Đã cập nhật trạng thái tài khoản')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const renderStatus = (record: User) => {
    const status = record.approvalStatus ?? 'APPROVED'
    if (status === 'PENDING') return <Tag color="warning">Chờ duyệt</Tag>
    if (status === 'REJECTED') {
      return record.rejectionReason ? (
        <Tooltip title={`Lý do: ${record.rejectionReason}`}>
          <Tag color="default">Từ chối</Tag>
        </Tooltip>
      ) : (
        <Tag color="default">Từ chối</Tag>
      )
    }
    if (record.isLocked) return <Tag color="error">Đã khóa</Tag>
    return <Tag color="success">Hoạt động</Tag>
  }

  const renderResidentInfo = (record: User) => {
    if (record.residentCode) {
      return <span>{record.residentName} ({record.residentCode})</span>
    }
    if (record.approvalStatus === 'PENDING') {
      const m = record.matchedResident
      if (!m) return <Tag color="default">Chưa khớp hồ sơ</Tag>
      if (m.warnings.length > 0) {
        return (
          <Tooltip title={m.warnings.join(' · ')}>
            <Tag color="orange">Khớp có cảnh báo ({m.residentCode})</Tag>
          </Tooltip>
        )
      }
      return <Tag color="blue">Khớp hồ sơ ({m.residentCode})</Tag>
    }
    return <span style={{ color: '#24B47E' }}>—</span>
  }

  return (
    <div>
      <PageHeader
        title="Tài khoản"
        subtitle="Quản lý tài khoản đăng nhập và phê duyệt đăng ký cư dân"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={reloadAll}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm tài khoản</Button>
          </Space>
        }
      />
      <Panel noPadding>
        <div style={{ padding: '0 20px' }}>
          <Tabs
            activeKey={tab}
            onChange={(key) => setTab(key as FilterTab)}
            style={{ marginBottom: 0 }}
            items={[
              { key: 'ALL', label: `Tất cả (${users.length})` },
              {
                key: 'PENDING',
                label: (
                  <Space size={6}>
                    <span>Chờ duyệt</span>
                    <Badge count={pendingCount} size="small" color={pendingCount > 0 ? '#4F2AE8' : '#A0A3B1'} />
                  </Space>
                ),
              },
              { key: 'APPROVED', label: 'Đã duyệt' },
              { key: 'REJECTED', label: 'Từ chối' },
            ]}
          />
        </div>
        <DataTable<User>
          columns={[
            { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username' },
            {
              title: 'Họ tên',
              dataIndex: 'fullName',
              key: 'fullName',
              render: (_: unknown, record: User) => (
                <div>
                  <div>{record.fullName}</div>
                  {record.approvalStatus === 'PENDING' && (record.requestedApartmentCode || record.requestedIdNumber) ? (
                    <div style={{ fontSize: 12, color: '#777B8B' }}>
                      {[
                        record.requestedApartmentCode ? `Căn hộ: ${record.requestedApartmentCode}` : null,
                        record.requestedIdNumber ? `CCCD: ${record.requestedIdNumber}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  ) : null}
                </div>
              ),
            },
            { title: 'Email', dataIndex: 'email', key: 'email' },
            { title: 'Vai trò', dataIndex: 'role', key: 'role', render: (v: string) => roleLabels[v] ?? v },
            { title: 'Hồ sơ cư dân', key: 'resident', render: (_: unknown, record: User) => renderResidentInfo(record) },
            { title: 'Đăng nhập cuối', dataIndex: 'lastLoginAt', key: 'lastLoginAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', key: 'status', render: (_: unknown, record: User) => renderStatus(record) },
            {
              title: '',
              key: 'actions',
              width: 220,
              render: (_: unknown, record: User) =>
                record.approvalStatus === 'PENDING' ? (
                  <Space size={4}>
                    <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => openApprove(record)}>
                      Duyệt
                    </Button>
                    <Button size="small" danger icon={<CloseOutlined />} onClick={() => openReject(record)}>
                      Từ chối
                    </Button>
                  </Space>
                ) : (
                  <Space size={4}>
                    <Button size="small" type="link" onClick={() => openEdit(record)}>Sửa</Button>
                    <Button size="small" type="link" danger={!record.isLocked} onClick={() => toggleLock(record)}>
                      {record.isLocked ? 'Mở khóa' : 'Khóa'}
                    </Button>
                  </Space>
                ),
            },
          ]}
          data={filteredUsers}
          loading={loading}
        />
      </Panel>

      <Modal open={open} title={editing ? 'Sửa tài khoản' : 'Thêm tài khoản'} onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Lưu" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: 'Nhập tên đăng nhập' }]}>
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Email hợp lệ' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Điện thoại">
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Vai trò" rules={[{ required: true, message: 'Chọn vai trò' }]}>
            <Select options={roleOptions} />
          </Form.Item>
          {!editing && (
            <Form.Item name="password" label="Mật khẩu (mặc định 123456)">
              <Input.Password />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        open={!!approveTarget}
        title={`Phê duyệt tài khoản · ${approveTarget?.username ?? ''}`}
        onCancel={() => setApproveTarget(null)}
        onOk={submitApprove}
        confirmLoading={approving}
        okText="Xác nhận duyệt"
        okButtonProps={{ disabled: !selectedResidentId }}
        cancelText="Hủy"
        width={580}
      >
        {approveTarget ? (
          <Space direction="vertical" size={14} style={{ width: '100%' }}>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Họ tên">{approveTarget.fullName}</Descriptions.Item>
              <Descriptions.Item label="Tên đăng nhập">{approveTarget.username}</Descriptions.Item>
              <Descriptions.Item label="Email">{approveTarget.email}</Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">{approveTarget.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="CCCD khai báo">{approveTarget.requestedIdNumber || '—'}</Descriptions.Item>
              <Descriptions.Item label="Căn hộ khai báo">{approveTarget.requestedApartmentCode || '—'}</Descriptions.Item>
            </Descriptions>

            {approveTarget.matchedResident ? (
              <Alert
                type={approveTarget.matchedResident.warnings.length > 0 ? 'warning' : 'success'}
                showIcon
                title={`Đối chiếu: khớp hồ sơ ${approveTarget.matchedResident.fullName} (${approveTarget.matchedResident.residentCode})${approveTarget.matchedResident.apartmentCode ? ` · Căn hộ ${approveTarget.matchedResident.apartmentCode}` : ''}`}
                description={
                  <div>
                    <div style={{ fontSize: 12.5 }}>
                      CCCD: {approveTarget.matchedResident.idNumber || '—'} · SĐT: {approveTarget.matchedResident.phone || '—'} · Email: {approveTarget.matchedResident.email || '—'}
                    </div>
                    {approveTarget.matchedResident.warnings.length > 0 ? (
                      <ul style={{ margin: '6px 0 0 18px', padding: 0, color: '#4F2AE8' }}>
                        {approveTarget.matchedResident.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                }
              />
            ) : (
              <Alert
                type="info"
                showIcon
                title="Chưa tìm thấy hồ sơ cư dân khớp tự động theo CCCD, SĐT hoặc Email."
                description="Phải chọn hồ sơ cư dân chưa có tài khoản ở ô bên dưới trước khi duyệt."
              />
            )}

            <div>
              <div style={{ marginBottom: 6, fontWeight: 500 }}>Liên kết với hồ sơ cư dân (bắt buộc)</div>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Chọn hồ sơ cư dân chưa có tài khoản..."
                style={{ width: '100%' }}
                value={selectedResidentId}
                onChange={(v) => setSelectedResidentId(v)}
                options={residentOptions}
              />
            </div>
          </Space>
        ) : null}
      </Modal>

      <Modal
        open={!!rejectTarget}
        title={`Từ chối tài khoản · ${rejectTarget?.username ?? ''}`}
        onCancel={() => setRejectTarget(null)}
        onOk={submitReject}
        confirmLoading={rejecting}
        okText="Xác nhận từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
      >
        <div style={{ marginBottom: 8 }}>
          Nhập lý do từ chối yêu cầu đăng ký của <strong>{rejectTarget?.fullName}</strong>:
        </div>
        <Input.TextArea
          rows={3}
          placeholder="Ví dụ: Thông tin CCCD / căn hộ không khớp với danh sách cư dân..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  )
}
