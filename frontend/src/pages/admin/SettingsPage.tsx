import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, Select, Spin } from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import type { Setting } from '../../types'

export function SettingsPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Setting[]>('/settings')
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    data.forEach((item) => {
      form.setFieldValue([item.settingKey], item.settingValue ?? '')
    })
  }, [data, form])

  const descriptions = useMemo(() => {
    const map: Record<string, string> = {}
    ;(data ?? []).forEach((item) => {
      if (item.description) map[item.settingKey] = item.description
    })
    return map
  }, [data])

  const save = async () => {
    try {
      await form.validateFields()
      const values: Record<string, string> = {}
      ;(data ?? []).forEach((item) => {
        values[item.settingKey] = String(form.getFieldValue([item.settingKey]) ?? '')
      })
      setSaving(true)
      await api.put('/settings', values)
      message.success('Lưu cài đặt hệ thống thành công')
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
        title="Cài đặt hệ thống"
        subtitle="Cấu hình thông tin thương hiệu, quy tắc tài chính và tùy chọn vận hành."
        actions={
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={save}>
            Lưu cài đặt
          </Button>
        }
      />

      <Spin spinning={loading}>
        <Form form={form} layout="vertical" requiredMark>
          <div className="bm-grid bm-grid-2">
            <Panel title="Thông tin hệ thống" subtitle="Hiển thị trên giao diện và cổng cư dân">
              <div className="bm-grid bm-grid-2">
                <Form.Item
                  name={['system.name']}
                  label="Tên hệ thống"
                  extra={descriptions['system.name']}
                  rules={[{ required: true, message: 'Nhập tên hệ thống' }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item name={['system.short_name']} label="Tên viết tắt" extra={descriptions['system.short_name']}>
                  <Input />
                </Form.Item>
                <Form.Item name={['system.hotline']} label="Hotline" extra={descriptions['system.hotline']}>
                  <Input />
                </Form.Item>
                <Form.Item name={['system.email']} label="Email hỗ trợ" extra={descriptions['system.email']}>
                  <Input />
                </Form.Item>
              </div>
            </Panel>

            <Panel title="Quy tắc tài chính" subtitle="Áp dụng cho hóa đơn và cảnh báo chỉ số">
              <div className="bm-grid bm-grid-2">
                <Form.Item
                  name={['finance.due_days']}
                  label="Số ngày đến hạn mặc định"
                  extra="Số ngày tính từ ngày kết thúc kỳ thanh toán"
                  rules={[{ required: true, message: 'Nhập số ngày' }]}
                >
                  <Input type="number" />
                </Form.Item>
                <Form.Item name={['finance.late_alert_days']} label="Ngưỡng cảnh báo quá hạn" extra="Đơn vị: ngày">
                  <Input type="number" />
                </Form.Item>
                <Form.Item name={['finance.meter_warning_percent']} label="Ngưỡng cảnh báo tiêu thụ" extra="Đơn vị: %">
                  <Input type="number" />
                </Form.Item>
                <Form.Item name={['security.max_login_attempts']} label="Số lần đăng nhập sai tối đa">
                  <Input type="number" />
                </Form.Item>
              </div>
            </Panel>

            <Panel title="Thông báo" subtitle="Tùy chọn gửi thông báo tới cư dân">
              <Form.Item name={['notification.email_enabled']} label="Gửi thông báo qua email" extra={descriptions['notification.email_enabled']}>
                <Select
                  options={[
                    { label: 'Bật', value: 'true' },
                    { label: 'Tắt', value: 'false' },
                  ]}
                />
              </Form.Item>
              <div className="bm-note">
                Trong phiên bản demo, thông báo được hiển thị trực tiếp trong website. Tích hợp email và thông báo đẩy
                là phần mở rộng khi triển khai thực tế.
              </div>
            </Panel>

            <Panel title="Tiện ích cộng đồng" subtitle="Các tính năng mở rộng của hệ thống">
              <Form.Item name={['booking.enabled']} label="Đặt tiện ích cộng đồng" extra={descriptions['booking.enabled']}>
                <Select
                  options={[
                    { label: 'Bật', value: 'true' },
                    { label: 'Tắt', value: 'false' },
                  ]}
                />
              </Form.Item>
              <div className="bm-note warning" style={{ marginTop: 12 }}>
                Các thay đổi cấu hình được ghi nhật ký và áp dụng cho các nghiệp vụ phát sinh sau thời điểm lưu.
              </div>
            </Panel>
          </div>
        </Form>
      </Spin>
    </>
  )
}
