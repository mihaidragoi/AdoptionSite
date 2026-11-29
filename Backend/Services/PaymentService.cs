using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;

public class PaymentService(Db db, HttpClient http, IConfiguration config)
{
    private const string StripeSessionsUrl = "https://api.stripe.com/v1/checkout/sessions";

    public const long AdoptionFee = 10000; // 10000 bani = 100 RON
    public const string Currency = "ron";

    public async Task<Result<string>> CreateCheckoutSession(int userId)
    {
        var pets = await db.CartItems
            .Where(c => c.UserId == userId && c.Pet.AdoptedDate == null)
            .Select(c => new { c.PetId, c.Pet.Name })
            .ToListAsync();

        if (pets.Count == 0)
            return Result<string>.Failure("CartEmpty");

        var frontendUrl = config["App:FrontendUrl"] ?? "http://localhost:5173";
        var secretKey = config["Stripe:SecretKey"];

        if (string.IsNullOrWhiteSpace(secretKey))
        {
            var demoSessionId = $"demo_{userId}_{Guid.NewGuid():N}_{string.Join("-", pets.Select(p => p.PetId))}";
            return Result<string>.Success($"{frontendUrl}/payment/success?session_id={demoSessionId}");
        }

        var form = new List<KeyValuePair<string, string>>
        {
            new("mode", "payment"),
            new("client_reference_id", userId.ToString()),
            new("success_url", $"{frontendUrl}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"),
            new("cancel_url", $"{frontendUrl}/cart"),
            new("metadata[petIds]", string.Join(",", pets.Select(p => p.PetId)))
        };

        for (var i = 0; i < pets.Count; i++)
        {
            form.Add(new($"line_items[{i}][quantity]", "1"));
            form.Add(new($"line_items[{i}][price_data][currency]", Currency));
            form.Add(new($"line_items[{i}][price_data][unit_amount]", AdoptionFee.ToString()));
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
        catch (HttpRequestException)
        {
            return Result<string>.Failure("PaymentFailed");
        }
    }

    public async Task<Result<bool>> ConfirmPayment(int userId, string sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId))
            return Result<bool>.Failure("PaymentFailed");

        var existing = await FindOrderResult(userId, sessionId);
        if (existing != null)
            return existing;

        List<int> petIds;
        var secretKey = config["Stripe:SecretKey"];

        if (sessionId.StartsWith("demo_") && string.IsNullOrWhiteSpace(secretKey))
        {
            var parts = sessionId.Split('_');
            if (parts.Length != 4 || parts[1] != userId.ToString())
                return Result<bool>.Failure("PaymentNotCompleted");

            var parsed = parts[3].Split('-').Select(s => int.TryParse(s, out var id) ? id : (int?)null).ToList();
            if (parsed.Count == 0 || parsed.Any(i => i == null))
                return Result<bool>.Failure("PaymentNotCompleted");

            petIds = parsed.Select(i => i!.Value).ToList();
        }
        else
        {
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

                var rawIds = root.GetProperty("metadata").GetProperty("petIds").GetString() ?? "";
                petIds = rawIds.Split(',', StringSplitOptions.RemoveEmptyEntries)
                    .Select(s => int.TryParse(s, out var id) ? id : (int?)null)
                    .Where(i => i != null)
                    .Select(i => i!.Value)
                    .ToList();
            }
            catch (Exception ex) when (ex is HttpRequestException or KeyNotFoundException or JsonException)
            {
                return Result<bool>.Failure("PaymentFailed");
            }
        }

        petIds = petIds.Distinct().ToList();
        if (petIds.Count == 0)
            return Result<bool>.Failure("PaymentNotCompleted");

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var unitPrice = AdoptionFee / 100m;

        await using var tx = await db.Database.BeginTransactionAsync();

        var order = new Order
        {
            UserId = userId,
            StripeSessionId = sessionId,
            Status = OrderStatus.Paid,
            TotalAmount = petIds.Count * unitPrice,
            Items = petIds.Select(id => new OrderItem
            {
                PetId = id,
                UnitPrice = unitPrice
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
