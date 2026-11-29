import { toPetData, type PetData } from './pet'

export type PetItemData = PetData

export function toPetItems(data: any[]): PetItemData[] {
    return toPetData(data)
}
