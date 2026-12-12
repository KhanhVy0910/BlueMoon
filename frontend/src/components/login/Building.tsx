import type { BuildingProps } from './BuildingShared'
import { BlockATower } from './towers/BlockATower'
import { BlockBTower } from './towers/BlockBTower'
import { BlockCTower } from './towers/BlockCTower'
import { BlockDTower } from './towers/BlockDTower'

export type { BuildingProps }

export function Building(props: BuildingProps) {
    switch (props.name) {
        case 'Block A':
            return <BlockATower {...props} />
        case 'Block B':
            return <BlockBTower {...props} />
        case 'Block C':
            return <BlockCTower {...props} />
        case 'Block D':
            return <BlockDTower {...props} />
        default:
            return <BlockATower {...props} />
    }
}
