import { Breadcrumb } from 'antd'
import { Link } from 'react-router-dom'

export interface HierarchyItem {
  label: string
  to?: string
}

export function HierarchyBar({ items }: { items: HierarchyItem[] }) {
  return (
    <Breadcrumb
      className="bm-hierarchy"
      items={items.map((item, index) => ({
        title:
          item.to && index < items.length - 1 ? (
            <Link to={item.to}>{item.label}</Link>
          ) : (
            <span>{item.label}</span>
          ),
      }))}
    />
  )
}
