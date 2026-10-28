import { useEffect } from 'react'
import { Button, DatePicker, Drawer, Form, Input, InputNumber, Select, Space, Switch } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'

export type FieldType = 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' | 'date' | 'datetime' | 'switch'

export interface FieldDef {
  name: string
  label: string
  type?: FieldType
  required?: boolean
  placeholder?: string
  options?: { label: string; value: string | number }[]
  fullWidth?: boolean
  disabled?: boolean
  min?: number
  max?: number
  step?: number
  extra?: string
  rows?: number
}

interface CrudDrawerProps {
  open: boolean
  title: string
  fields: FieldDef[]
  initialValues?: Record<string, unknown> | null
  onClose: () => void
  onSubmit: (values: Record<string, unknown>) => Promise<void> | void
  loading?: boolean
  width?: number
  submitText?: string
}

const isDateField = (field: FieldDef) => field.type === 'date' || field.type === 'datetime'

export function CrudDrawer({
  open,
  title,
  fields,
  initialValues,
  onClose,
  onSubmit,
  loading,
  width = 480,
  submitText = 'Lưu',
}: CrudDrawerProps) {
  const [form] = Form.useForm()

  useEffect(() => {
    if (!open) return
    if (initialValues) {
      const normalized: Record<string, unknown> = { ...initialValues }
      fields.forEach((field) => {
        if (isDateField(field) && typeof normalized[field.name] === 'string') {
          normalized[field.name] = dayjs(normalized[field.name] as string)
        }
      })
      form.setFieldsValue(normalized)
    } else {
      form.resetFields()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValues])

  const handleFinish = async (values: Record<string, unknown>) => {
    const output: Record<string, unknown> = { ...values }
    fields.forEach((field) => {
      if (isDateField(field)) {
        const value = output[field.name]
        if (value && dayjs.isDayjs(value)) {
          const date = value as Dayjs
          output[field.name] =
            field.type === 'date' ? date.format('YYYY-MM-DD') : date.format('YYYY-MM-DDTHH:mm:ss')
        } else if (!value) {
          output[field.name] = null
        }
      }
    })
    await onSubmit(output)
  }

  return (
    <Drawer
      open={open}
      title={title}
      size={width}
      onClose={onClose}
      destroyOnHidden
      forceRender
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="primary" loading={loading} onClick={() => form.submit()}>
            {submitText}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" requiredMark onFinish={handleFinish}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          {fields.map((field) => (
            <div key={field.name} style={{ gridColumn: field.fullWidth || field.type === 'textarea' ? '1 / -1' : 'auto' }}>
              <Form.Item
                name={field.name}
                label={field.label}
                extra={field.extra}
                valuePropName={field.type === 'switch' ? 'checked' : undefined}
                rules={[{ required: field.required, message: `Vui lòng nhập ${field.label.toLowerCase()}` }]}
              >
                {field.type === 'textarea' ? (
                  <Input.TextArea rows={field.rows ?? 4} placeholder={field.placeholder} disabled={field.disabled} />
                ) : field.type === 'select' ? (
                  <Select
                    options={field.options}
                    placeholder={field.placeholder ?? 'Chọn'}
                    disabled={field.disabled}
                    showSearch
                    optionFilterProp="label"
                    allowClear={!field.required}
                  />
                ) : field.type === 'number' ? (
                  <InputNumber
                    style={{ width: '100%' }}
                    placeholder={field.placeholder}
                    disabled={field.disabled}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                  />
                ) : field.type === 'date' || field.type === 'datetime' ? (
                  <DatePicker
                    style={{ width: '100%' }}
                    showTime={field.type === 'datetime'}
                    format={field.type === 'date' ? 'DD/MM/YYYY' : 'DD/MM/YYYY HH:mm'}
                    disabled={field.disabled}
                    placeholder={field.placeholder}
                  />
                ) : field.type === 'switch' ? (
                  <Switch disabled={field.disabled} />
                ) : (
                  <Input
                    type={field.type === 'password' ? 'password' : field.type === 'email' ? 'email' : 'text'}
                    placeholder={field.placeholder}
                    disabled={field.disabled}
                    autoComplete={field.type === 'password' ? 'new-password' : 'off'}
                  />
                )}
              </Form.Item>
            </div>
          ))}
        </div>
      </Form>
    </Drawer>
  )
}
