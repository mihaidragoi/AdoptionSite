import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'
import { toastConnectionError, toastResponseError } from '@/api/errors'

import './AppointmentPicker.css'

export type AppointmentValue = {
    date: string
    time: string
    minutes: number
}

type BusySlot = { time: string; minutes: number }

type DayInfo = {
    date: string
    open: string | null
    close: string | null
    busy: BusySlot[]
}

const DURATIONS = [15, 30, 60]
const STEP_MINUTES = 15
const MAX_DAYS_AHEAD = 60

function toMinutes(time: string) {
    const [h, m] = time.split(':').map(Number)
    return h * 60 + m
}

function toTime(minutes: number) {
    const h = String(Math.floor(minutes / 60)).padStart(2, '0')
    const m = String(minutes % 60).padStart(2, '0')
    return `${h}:${m}`
}

function isoDate(date: Date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

function addDays(days: number) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return isoDate(date)
}

function buildSlots(day: DayInfo, minutes: number) {
    if (!day.open || !day.close) return []
    const open = toMinutes(day.open)
    const close = toMinutes(day.close)
    const busy = day.busy.map((b) => ({ start: toMinutes(b.time), end: toMinutes(b.time) + b.minutes }))

    const slots: { time: string; free: boolean }[] = []
    for (let start = open; start + minutes <= close; start += STEP_MINUTES) {
        const end = start + minutes
        const free = !busy.some((b) => b.start < end && start < b.end)
        slots.push({ time: toTime(start), free })
    }
    return slots
}

type AppointmentPickerProps = {
    value: AppointmentValue
    onChange: (value: AppointmentValue) => void
}

export default function AppointmentPicker({ value, onChange }: AppointmentPickerProps) {
    const [day, setDay] = useState<DayInfo | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!value.date) return
        const controller = new AbortController()

        async function fetchDay() {
            setLoading(true)
            try {
                const res = await fetch(`/api/appointments?date=${value.date}`, {
                    signal: controller.signal,
                })
                if (!res.ok) {
                    await toastResponseError(res)
                    setDay(null)
                    return
                }
                setDay(await res.json())
            } catch (e) {
                if ((e as Error).name !== 'AbortError') toastConnectionError()
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        fetchDay()
        return () => controller.abort()
    }, [value.date])

    const slots = day && day.date === value.date ? buildSlots(day, value.minutes) : []
    const closed = day !== null && day.date === value.date && !day.open

    function selectDuration(minutes: number) {
        const stillFree =
            day && buildSlots(day, minutes).some((s) => s.time === value.time && s.free)
        onChange({ ...value, minutes, time: stillFree ? value.time : '' })
    }

    return (
        <div className='appointment'>
            <h3>{translate('appointment.title')}</h3>
            <p className='appointment-hint'>{translate('appointment.hint')}</p>

            <label className='appointment-field'>
                <span>{translate('appointment.date')}</span>
                <input
                    type='date'
                    value={value.date}
                    min={addDays(1)}
                    max={addDays(MAX_DAYS_AHEAD)}
                    onChange={(e) => onChange({ ...value, date: e.target.value, time: '' })}
                />
            </label>

            <div className='appointment-field'>
                <span>{translate('appointment.duration')}</span>
                <div className='appointment-durations'>
                    {DURATIONS.map((m) => (
                        <button
                            key={m}
                            type='button'
                            className={value.minutes === m ? 'is-active' : ''}
                            onClick={() => selectDuration(m)}
                        >
                            {translate(m === 60 ? 'appointment.oneHour' : 'appointment.minutes', {
                                count: m,
                            })}
                        </button>
                    ))}
                </div>
            </div>

            {value.date && (
                <div className='appointment-field'>
                    <span>{translate('appointment.time')}</span>
                    {loading ? (
                        <p className='appointment-note'>{translate('common.loading')}</p>
                    ) : closed ? (
                        <p className='appointment-note'>{translate('appointment.closed')}</p>
                    ) : slots.length === 0 ? (
                        <p className='appointment-note'>{translate('appointment.noSlots')}</p>
                    ) : (
                        <div className='appointment-slots'>
                            {slots.map((slot) => (
                                <button
                                    key={slot.time}
                                    type='button'
                                    className={value.time === slot.time ? 'is-active' : ''}
                                    disabled={!slot.free}
                                    onClick={() => onChange({ ...value, time: slot.time })}
                                    title={slot.free ? undefined : translate('appointment.taken')}
                                >
                                    {slot.time}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {value.date && value.time && (
                <p className='appointment-summary'>
                    {translate('appointment.summary', {
                        date: new Date(`${value.date}T00:00`).toLocaleDateString(),
                        start: value.time,
                        end: toTime(toMinutes(value.time) + value.minutes),
                    })}
                </p>
            )}
        </div>
    )
}
