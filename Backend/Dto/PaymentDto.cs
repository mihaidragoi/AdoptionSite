public record CheckoutResponseDto(string Url);

public record ConfirmPaymentDto(string SessionId);

public record CheckoutDto(string? Date, string? Time, int Minutes);

public record AppointmentSlotDto(string Time, int Minutes);

public record AppointmentDayDto(string Date, string? Open, string? Close, List<AppointmentSlotDto> Busy);
