export type PetData = {
    id: string
    name: string
    birthDate: string | null
    description: string
    imageUrl: string | null
    price: number
    type: string
    breed: string | null
    sex: string
    size: string
    shelterDate: string
}

export type PetMedia = {
    url: string
    type: string
    isCover: boolean
}

export type PetDetails = {
    id: string
    name: string
    type: string
    breed: string | null
    sex: string
    size: string
    birthDate: string | null
    shelterDate: string
    description: string
    isNeutered: string
    isVaccinated: string
    price: number
    isAdopted: boolean
    media: PetMedia[]
}

export function toPetData(data: any[]): PetData[] {
    return data.map((item) => ({
        id: String(item.id),
        name: item.name,
        birthDate: item.birthDate,
        description: item.description,
        imageUrl: item.imageUrl,
        price: Number(item.price ?? 0),
        type: item.type,
        breed: item.breed ?? null,
        sex: item.sex,
        size: item.size,
        shelterDate: item.shelterDate,
    }))
}
