# Backend

## Secrete

```
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Port=5432;Database=petalliance;Username=postgres;Password=PASSWORD"
dotnet user-secrets set "Stripe:SecretKey" "sk_test_..."
dotnet user-secrets set "Turnstile:SecretKey" "CHEIA_SECRETA_TURNSTILE"
```

## Migrare pentru modificările curente

Modelul are coloane noi: `Pet.Price` (numeric(10,2), implicit 100) și pe `Order` programarea vizitei
(`AppointmentDate`, `AppointmentTime`, `AppointmentMinutes`, toate nullable, plus index pe dată):

```
dotnet tool install --global dotnet-ef
dotnet ef migrations add AddPriceAndAppointments
```

Dacă ai generat deja `AddPetPrice`, rulează doar `dotnet ef migrations add AddAppointments`.

## Programări

Program adăpost: luni–vineri 09:00–18:00, sâmbătă 10:00–14:00, duminică închis.
Se poate programa de mâine până la 60 de zile în avans, din 15 în 15 minute, pentru 15, 30 sau 60 de minute.
Valorile sunt în `Services/AppointmentService.cs`.

Migrarea se aplică automat la pornire (`MigrateAsync` din `Program.cs`).

## Cloudflare Turnstile

1. Intră pe https://dash.cloudflare.com → Turnstile → Add widget.
2. Hostname: `localhost` pentru dezvoltare și domeniul real pentru producție. Widget mode: Managed.
3. Copiezi **Site Key** în `frontend/.env.local` (sau `.env.production`):
   `VITE_TURNSTILE_SITE_KEY=0x4AAAAAA...`
4. Copiezi **Secret Key** în user-secrets (comanda de mai sus) sau ca variabilă de mediu `Turnstile__SecretKey` pe server.

În Development sunt deja setate cheile de test oficiale Cloudflare (trec mereu verificarea):
- site key: `1x00000000000000000000AA` în `frontend/.env.development`
- secret key: `1x0000000000000000000000000000000AA` în `appsettings.Development.json`

Pentru a testa eșecul se pot folosi cheile `2x00000000000000000000AB` (site) și `2x0000000000000000000000000000000AA` (secret).
