export function getAgeInMonths(birthDate: Date | string, today: Date = new Date()): number {
    const birth = new Date(birthDate)

    let months =
        (today.getFullYear() - birth.getFullYear()) * 12 +
        (today.getMonth() - birth.getMonth())

    if (today.getDate() < birth.getDate()) {
        months--
    }

    return Math.max(0, months)
}
