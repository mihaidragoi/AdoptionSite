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

export type PetDetails = Omit<PetData, 'imageUrl'> & {
    isNeutered: string
    isVaccinated: string
    isAdopted: boolean
    media: PetMedia[]
}

export type PetMediaAdminData = PetMedia & {
    id: number
    sortOrder: number
}

export type PetAdminData = {
    id: number
    name: string
    type: string
    breed: string | null
    sex: string
    size: string
    birthDate: string | null
    shelterDate: string
    adoptedDate: string | null
    description: string
    isNeutered: string
    isVaccinated: string
    isAdopted: boolean
    price: number
    media: PetMediaAdminData[]
}

export type PetSuggestion = {
    id: number
    name: string
    breed: string | null
    type: string
    imageUrl: string | null
    price: number
}

export type Paged<T> = {
    items: T[]
    page: number
    pageSize: number
    totalCount: number
}

export type PetSearchResult = Paged<PetData> & {
    counts: Record<string, number>
}

export type OrderItemData = {
    petId: number
    petName: string
    imageUrl: string | null
    unitPrice: number
}

export type OrderData = {
    id: number
    createdAt: string
    status: string
    totalAmount: number
    userId: number
    userName: string
    userEmail: string
    appointmentDate: string | null
    appointmentTime: string | null
    appointmentMinutes: number | null
    items: OrderItemData[]
}

export type AdminUserDetails = {
    id: number
    email: string
    phoneNumber: string
    firstName: string
    lastName: string
    role: string
    createdAt: string
    orderCount: number
    cancelledOrderCount: number
    totalSpent: number
    favouriteCount: number
    cartCount: number
}

export function toPetData(item: any): PetData {
    return {
        id: String(item.id),
        name: item.name,
        birthDate: item.birthDate ?? null,
        description: item.description ?? '',
        imageUrl: item.imageUrl ?? null,
        price: Number(item.price ?? 0),
        type: item.type,
        breed: item.breed ?? null,
        sex: item.sex,
        size: item.size,
        shelterDate: item.shelterDate,
    }
}
