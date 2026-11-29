using Microsoft.EntityFrameworkCore;

public class OrderService(Db db)
{
    public Task<PagedResult<OrderDto>> GetOrders(int? userId, int? page, int? pageSize)
    {
        var orders = db.Orders.AsNoTracking();
        if (userId is not null)
            orders = orders.Where(o => o.UserId == userId);

        return orders
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Select(o => new OrderDto(
                o.Id,
                o.CreatedAt,
                o.Status.ToString(),
                o.TotalAmount,
                o.UserId,
                o.User.FirstName + " " + o.User.LastName,
                o.User.Email,
                o.AppointmentDate,
                o.AppointmentTime,
                o.AppointmentMinutes,
                o.Items.Select(i => new OrderItemDto(
                    i.PetId,
                    i.Pet.Name,
                    i.Pet.Media
                        .Where(m => m.IsCover)
                        .Select(m => m.Url)
                        .FirstOrDefault(),
                    i.UnitPrice
                )).ToList()))
            .ToPagedAsync(page, pageSize);
    }

    public async Task<Result<bool>> CancelOrder(int orderId)
    {
        var order = await db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null)
            return Result<bool>.Failure("OrderNotFound");
        if (order.Status == OrderStatus.Cancelled)
            return Result<bool>.Failure("OrderAlreadyCancelled");

        var petIds = order.Items.Select(i => i.PetId).ToList();
        var pets = await db.Pets.Where(p => petIds.Contains(p.Id)).ToListAsync();

        order.Status = OrderStatus.Cancelled;
        foreach (var pet in pets)
            pet.AdoptedDate = null;

        await db.SaveChangesAsync();
        return Result<bool>.Success(true);
    }
}
