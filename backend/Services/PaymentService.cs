using System.Globalization;
using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;

public class PaymentService(Db db, HttpClient http, IConfiguration config, AppointmentService appointments)
{
    private const string StripeSessionsUrl = "https://api.stripe.com/v1/checkout/sessions";

    public const string Currency = "ron";

    public async Task<Result<string>> CreateCheckoutSession(int userId, CheckoutDto dto)
    {
        if (!AppointmentService.TryCreate(dto.Date, dto.Time, dto.Minutes, out var appointment))
            return Result<string>.Failure("BadAppointmentTime");

        var appointmentError = AppointmentService.Validate(appointment);
        if (appointmentError is not null)
            return Result<string>.Failure(appointmentError);

        if (!await appointments.IsFree(appointment))
            return Result<string>.Failure("AppointmentTaken");

        var pets = await db.CartItems
            .Where(c => c.UserId == userId && c.Pet.AdoptedDate == null)
            .Select(c => new { c.PetId, c.Pet.Name, c.Pet.Price })
            .ToListAsync();

        if (pets.Count == 0)
            return Result<string>.Failure("CartEmpty");

        var secretKey = config["Stripe:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey))
            return Result<string>.Failure("PaymentFailed");

        var frontendUrl = config["App:FrontendUrl"] ?? "http://localhost:5173";
        var items = string.Join(",", pets.Select(p => $"{p.PetId}:{p.Price.ToString(CultureInfo.InvariantCulture)}"));

        var form = new List<KeyValuePair<string, string>>
        {
            new("mode", "payment"),
            new("client_reference_id", userId.ToString()),
            new("success_url", $"{frontendUrl}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"),
            new("cancel_url", $"{frontendUrl}/cart"),
            new("metadata[items]", items),
            new("metadata[appointment]", $"{dto.Date}T{dto.Time}"),
            new("metadata[minutes]", appointment.Minutes.ToString(CultureInfo.InvariantCulture))
        };

        for (var i = 0; i < pets.Count; i++)
        {
            form.Add(new($"line_items[{i}][quantity]", "1"));
            form.Add(new($"line_items[{i}][price_data][currency]", Currency));
            form.Add(new($"line_items[{i}][price_data][unit_amount]", ((long)Math.Round(pets[i].Price * 100m)).ToString()));
            form.Add(new($"line_items[{i}][price_data][product_data][name]", $"Adoption fee - {pets[i].Name}"));
        }

        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, StripeSessionsUrl)
            {
                Content = new FormUrlEncodedContent(form)
            };
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", secretKey);

            var res = await http.SendAsync(req);
            if (!res.IsSuccessStatusCode)
                return Result<string>.Failure("PaymentFailed");

            using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync());
            var url = doc.RootElement.GetProperty("url").GetString();
            return url is null
                ? Result<string>.Failure("PaymentFailed")
                : Result<string>.Success(url);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or KeyNotFoundException or JsonException)
        {
            return Result<string>.Failure("PaymentFailed");
        }
    }

    public async Task<Result<bool>> ConfirmPayment(int userId, string? sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId) || sessionId.Length > 200)
            return Result<bool>.Failure("PaymentFailed");

        var existing = await FindOrderResult(userId, sessionId);
        if (existing != null)
            return existing;

        var secretKey = config["Stripe:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey))
            return Result<bool>.Failure("PaymentFailed");

        Dictionary<int, decimal> prices;
        Appointment? appointment = null;

        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, $"{StripeSessionsUrl}/{Uri.EscapeDataString(sessionId)}");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", secretKey);

            var res = await http.SendAsync(req);
            if (!res.IsSuccessStatusCode)
                return Result<bool>.Failure("PaymentFailed");

            using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync());
            var root = doc.RootElement;

            var refId = root.GetProperty("client_reference_id").GetString();
            var status = root.GetProperty("payment_status").GetString();
            if (refId != userId.ToString() || status != "paid")
                return Result<bool>.Failure("PaymentNotCompleted");

            var rawItems = root.GetProperty("metadata").GetProperty("items").GetString() ?? "";
            prices = ParseItems(rawItems);

            var metadata = root.GetProperty("metadata");
            if (metadata.TryGetProperty("appointment", out var rawAppointment)
                && metadata.TryGetProperty("minutes", out var rawMinutes)
                && int.TryParse(rawMinutes.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out var minutes))
            {
                var parts = (rawAppointment.GetString() ?? "").Split('T');
                if (parts.Length == 2 && AppointmentService.TryCreate(parts[0], parts[1], minutes, out var parsed))
                    appointment = parsed;
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or KeyNotFoundException or InvalidOperationException or JsonException)
        {
            return Result<bool>.Failure("PaymentFailed");
        }

        if (prices.Count == 0)
            return Result<bool>.Failure("PaymentNotCompleted");

        var petIds = prices.Keys.ToList();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        await using var tx = await db.Database.BeginTransactionAsync();

        var order = new Order
        {
            UserId = userId,
            StripeSessionId = sessionId,
            Status = OrderStatus.Paid,
            TotalAmount = prices.Values.Sum(),
            AppointmentDate = appointment?.Date,
            AppointmentTime = appointment?.Time,
            AppointmentMinutes = appointment?.Minutes,
            Items = prices.Select(p => new OrderItem
            {
                PetId = p.Key,
                UnitPrice = p.Value
            }).ToList()
        };

        db.Orders.Add(order);

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            pg.SqlState == "23505" &&
            pg.ConstraintName == "IX_Orders_StripeSessionId")
        {
            await tx.RollbackAsync();
            db.ChangeTracker.Clear();

            return await FindOrderResult(userId, sessionId)
                ?? Result<bool>.Failure("PaymentFailed");
        }

        var updated = await db.Pets
            .Where(p => petIds.Contains(p.Id) && p.AdoptedDate == null)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.AdoptedDate, today));

        if (updated != petIds.Count)
        {
            await tx.RollbackAsync();
            db.ChangeTracker.Clear();
            return Result<bool>.Failure("PetUnavailable");
        }

        await db.CartItems
            .Where(c => petIds.Contains(c.PetId))
            .ExecuteDeleteAsync();

        await db.Favourites
            .Where(f => petIds.Contains(f.PetId))
            .ExecuteDeleteAsync();

        await tx.CommitAsync();
        return Result<bool>.Success(true);
    }

    private static Dictionary<int, decimal> ParseItems(string raw)
    {
        var result = new Dictionary<int, decimal>();
        foreach (var part in raw.Split(',', StringSplitOptions.RemoveEmptyEntries))
        {
            var pieces = part.Split(':');
            if (pieces.Length == 2
                && int.TryParse(pieces[0], NumberStyles.None, CultureInfo.InvariantCulture, out var id)
                && decimal.TryParse(pieces[1], NumberStyles.Number, CultureInfo.InvariantCulture, out var price))
                result[id] = price;
        }
        return result;
    }

    private async Task<Result<bool>?> FindOrderResult(int userId, string sessionId)
    {
        var order = await db.Orders
            .AsNoTracking()
            .Where(o => o.StripeSessionId == sessionId)
            .Select(o => new { o.UserId })
            .FirstOrDefaultAsync();

        if (order == null)
            return null;

        return order.UserId == userId
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("PaymentFailed");
    }
}
