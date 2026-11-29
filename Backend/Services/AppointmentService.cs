using System.Globalization;
using Microsoft.EntityFrameworkCore;

public record Appointment(DateOnly Date, TimeOnly Time, int Minutes);

public class AppointmentService(Db db)
{
    public static readonly int[] AllowedDurations = [15, 30, 60];
    public const int SlotStepMinutes = 15;
    public const int MinDaysAhead = 1;
    public const int MaxDaysAhead = 60;

    private static readonly TimeZoneInfo LocalZone = FindZone();

    public static DateOnly Today() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, LocalZone));

    public static (TimeOnly Open, TimeOnly Close)? OpeningHours(DateOnly date) => date.DayOfWeek switch
    {
        DayOfWeek.Sunday => null,
        DayOfWeek.Saturday => (new TimeOnly(10, 0), new TimeOnly(14, 0)),
        _ => (new TimeOnly(9, 0), new TimeOnly(18, 0))
    };

    public static bool TryCreate(string? date, string? time, int minutes, out Appointment appointment)
    {
        appointment = default!;
        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)
            || !TimeOnly.TryParseExact(time, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var t))
            return false;

        appointment = new Appointment(d, t, minutes);
        return true;
    }

    public static bool IsDateInRange(DateOnly date)
    {
        var today = Today();
        return date >= today.AddDays(MinDaysAhead) && date <= today.AddDays(MaxDaysAhead);
    }

    public static string? Validate(Appointment a)
    {
        if (!AllowedDurations.Contains(a.Minutes))
            return "BadAppointmentDuration";

        if (!IsDateInRange(a.Date))
            return "BadAppointmentDate";

        var hours = OpeningHours(a.Date);
        if (hours is null)
            return "AppointmentClosedDay";

        var (open, close) = hours.Value;
        var start = a.Time.ToTimeSpan();
        var end = start + TimeSpan.FromMinutes(a.Minutes);

        if (a.Time.Minute % SlotStepMinutes != 0 || a.Time.Second != 0
            || start < open.ToTimeSpan() || end > close.ToTimeSpan())
            return "BadAppointmentTime";

        return null;
    }

    public async Task<List<AppointmentSlotDto>> GetBusy(DateOnly date)
    {
        var slots = await db.Orders
            .Where(o => o.Status == OrderStatus.Paid
                && o.AppointmentDate == date
                && o.AppointmentTime != null
                && o.AppointmentMinutes != null)
            .Select(o => new { Time = o.AppointmentTime!.Value, Minutes = o.AppointmentMinutes!.Value })
            .ToListAsync();

        return slots
            .OrderBy(s => s.Time)
            .Select(s => new AppointmentSlotDto(s.Time.ToString("HH:mm", CultureInfo.InvariantCulture), s.Minutes))
            .ToList();
    }

    public async Task<AppointmentDayDto?> GetDay(DateOnly date)
    {
        if (!IsDateInRange(date))
            return null;

        var hours = OpeningHours(date);
        var busy = hours is null ? new List<AppointmentSlotDto>() : await GetBusy(date);

        return new AppointmentDayDto(
            date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            hours?.Open.ToString("HH:mm", CultureInfo.InvariantCulture),
            hours?.Close.ToString("HH:mm", CultureInfo.InvariantCulture),
            busy);
    }

    public async Task<bool> IsFree(Appointment a)
    {
        var start = a.Time.ToTimeSpan();
        var end = start + TimeSpan.FromMinutes(a.Minutes);

        foreach (var slot in await GetBusy(a.Date))
        {
            var busyStart = TimeOnly.ParseExact(slot.Time, "HH:mm", CultureInfo.InvariantCulture).ToTimeSpan();
            var busyEnd = busyStart + TimeSpan.FromMinutes(slot.Minutes);
            if (busyStart < end && start < busyEnd)
                return false;
        }

        return true;
    }

    private static TimeZoneInfo FindZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Bucharest");
        }
        catch (Exception ex) when (ex is TimeZoneNotFoundException or InvalidTimeZoneException)
        {
            return TimeZoneInfo.Local;
        }
    }
}
