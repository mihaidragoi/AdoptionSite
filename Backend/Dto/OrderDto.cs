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
    List<OrderItemDto> Items
);

public record AdminOrderDto(
    int Id,
    DateTime CreatedAt,
    string Status,
    decimal TotalAmount,
    string UserName,
    string UserEmail,
    List<OrderItemDto> Items
);
