import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, Alert, Button, Checkbox, Tag } from 'antd'
import { SaveOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { roleLabels } from '../../lib/format'
import type { Permission, RoleInfo } from '../../types'

interface RolesResponse {
  roles: RoleInfo[]
  modules: string[]
  permissions: Record<string, Permission[]>
}

const moduleLabels: Record<string, string> = {
  dashboard: 'Tổng quan',
  property: 'Mặt bằng',
  residents: 'Cư dân',
  finance: 'Tài chính',
  requests: 'Phản ánh & sửa chữa',
  announcements: 'Thông báo',
  feedback: 'Đánh giá dịch vụ',
  vehicles: 'Phương tiện',
  visitors: 'Khách ra vào',
  facilities: 'Tài sản & thiết bị',
  maintenance: 'Lịch bảo trì',
  reports: 'Báo cáo',
  users: 'Tài khoản',
  roles: 'Vai trò',
  audit: 'Nhật ký',
  settings: 'Cài đặt',
}

const actions: { key: keyof Permission; label: string }[] = [
  { key: 'view', label: 'Xem' },
  { key: 'create', label: 'Tạo' },
  { key: 'edit', label: 'Sửa' },
  { key: 'delete', label: 'Xóa/Hủy' },
  { key: 'approve', label: 'Phê duyệt' },
]

export function RolesPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<RolesResponse>('/roles')
  const [selectedRole, setSelectedRole] = useState('ADMIN')
  const [matrix, setMatrix] = useState<Record<string, Permission[]>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (data?.permissions) setMatrix(JSON.parse(JSON.stringify(data.permissions)))
  }, [data])

  const current = useMemo(() => matrix[selectedRole] ?? [], [matrix, selectedRole])
  const isAdminRole = selectedRole === 'ADMIN'

  const updatePermission = (module: string, action: keyof Permission, checked: boolean) => {
    setMatrix((prev) => ({
      ...prev,
      [selectedRole]: (prev[selectedRole] ?? []).map((item) =>
        item.module === module ? { ...item, [action]: checked } : item,
      ),
    }))
  }

  const save = async () => {
    setSaving(true)
    try {
      await api.put(`/roles/${selectedRole}/permissions`, current)
      message.success('Cập nhật phân quyền thành công')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Vai trò và phân quyền"
        subtitle="Thiết lập quyền truy cập của từng vai trò theo phân hệ và thao tác."
        actions={
          <Button
            type="primary"
            icon={<SaveOutlined />}
            disabled={isAdminRole}
            loading={saving}
            onClick={save}
          >
            Lưu phân quyền
          </Button>
        }
      />

      <div className="bm-grid bm-grid-3">
        {(data?.roles ?? []).map((role) => (
          <button
            key={role.code}
            type="button"
            className="bm-panel"
            onClick={() => setSelectedRole(role.code)}
            style={{
              textAlign: 'left',
              padding: 15,
              cursor: 'pointer',
              borderColor: selectedRole === role.code ? '#F46B35' : undefined,
              background: selectedRole === role.code ? '#FFF8F5' : '#fff',
              fontFamily: 'inherit',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    background: selectedRole === role.code ? '#F46B35' : '#E5F4F4',
                    color: selectedRole === role.code ? '#fff' : '#0F5964',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SafetyCertificateOutlined />
                </span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 650 }}>{role.name}</div>
                  <div className="bm-small bm-muted">@{role.code.toLowerCase()}</div>
                </div>
              </div>
              {role.code === 'ADMIN' ? <Tag color="orange">Toàn quyền</Tag> : null}
            </div>
            <div style={{ fontSize: 10.5, color: '#7C8492', marginTop: 8, lineHeight: 1.5 }}>{role.description}</div>
          </button>
        ))}
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel
          title={`Ma trận quyền · ${roleLabels[selectedRole] ?? selectedRole}`}
          subtitle="Chọn các quyền được phép cho vai trò trong từng phân hệ"
          noPadding
        >
          {isAdminRole ? (
            <div style={{ padding: '0 16px 12px' }}>
              <Alert
                type="info"
                showIcon
                title="Vai trò Quản trị viên có toàn quyền trên hệ thống và không thể thay đổi."
              />
            </div>
          ) : null}
          <div className="bm-permission-matrix">
            <DataTable<Permission>
              columns={[
                {
                  title: 'Phân hệ',
                  dataIndex: 'module',
                  width: 260,
                  render: (value: string) => (
                    <div>
                      <div style={{ fontWeight: 600 }}>{moduleLabels[value] ?? value}</div>
                      <div className="bm-small bm-muted">{value}</div>
                    </div>
                  ),
                },
                ...actions.map((action) => ({
                  title: action.label,
                  dataIndex: action.key,
                  width: 110,
                  render: (value: boolean, record: Permission) => (
                    <Checkbox
                      checked={!!value}
                      disabled={isAdminRole || loading}
                      onChange={(event) => updatePermission(record.module, action.key, event.target.checked)}
                    />
                  ),
                })),
              ]}
              data={current}
              loading={loading}
              rowKey={(record) => record.module}
              pagination={false}
              scrollX={false}
              emptyText="Không có dữ liệu phân quyền"
            />
          </div>
        </Panel>
      </div>

      <div className="bm-note warning" style={{ marginTop: 12 }}>
        Quyền truy cập phải được kiểm soát ở backend, không chỉ ẩn nút trên giao diện. Mọi thay đổi quyền được ghi vào
        nhật ký hoạt động.
      </div>
    </>
  )
}
