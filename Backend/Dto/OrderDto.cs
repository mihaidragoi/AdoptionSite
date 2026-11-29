public record OrderItemDto(
    int PetId,
    string PetName,
    string? ImageUrl,
    decimal UnitPrice
);

public record OrderDto(
    int Id,
    DateTime CreatedAt,
    string Status,
    decimal TotalAmount,
    int UserId,
    string UserName,
    string UserEmail,
    DateOnly? AppointmentDate,
    TimeOnly? AppointmentTime,
    int? AppointmentMinutes,
    List<OrderItemDto> Items
);
