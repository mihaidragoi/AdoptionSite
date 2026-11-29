# Pet Alliance — corespondența cu baremul

Pentru fiecare cerință din barem există **un singur loc** în cod unde se demonstrează.
Căile sunt relative la rădăcina proiectului (`AdoptionSite/`).

Stack: React + TypeScript + Vite (frontend) · ASP.NET Core minimal API + EF Core + PostgreSQL (backend).

---

## NOTA 2 — Funcționalități de bază și arhitectura aplicației

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Baza de date în 3NF | `backend/Data/Db.cs`, entități în `backend/Models/`. Fiecare entitate are cheie primară proprie și atribute care depind doar de ea. Datele repetabile sunt în tabele separate (`PetMedia`, `OrderItem`, `CartItem`, `Favourite`), iar legăturile se fac prin chei străine. Nu sunt stocate câmpuri derivate (`Pet.IsAdopted` este ignorat în DB prin `e.Ignore(...)`). |
| 02 | Minimum 4 scenarii complete | `backend/Endpoints/CartEndpoints.cs` — adăugare, vizualizare și ștergere din coș. Împreună cu `PaymentEndpoints.cs` (adopție prin plată) și `FavouriteEndpoints.cs`, aplicația are mai mult de 4 scenarii funcționale. |
| 03 | Arhitectură software (MVC, Repository etc.) | `backend/Services/` — strat de servicii (ex. `CartService.cs`), separat de `backend/Endpoints/` (controllere), `backend/Models/` (model) și `backend/Dto/`. Frontend-ul are rolul de View (`frontend/src/pages/`). Accesul la date se face prin `Db` (EF Core, pattern Unit of Work). |
| 04 | Imagini, text, tabele, linkuri | `frontend/src/pages/AdminSettings/AdminSettings.tsx` linia ~306 — `<table className="admin-table">`. Imaginile apar în `PetCard.tsx`, textul în toate paginile, linkurile prin `<Link>` (ex. `NavBar.tsx`). Audio este opțional și nu este folosit. |

## NOTA 3 — Programare orientată pe obiecte și controlul accesului

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Minimum 3 clase | `backend/Models/User.cs`, `Pet.cs`, `Order.cs` (clasele `User`, `Pet`, `Order`, `OrderItem`, `PetMedia` etc.). |
| 02 | Cel puțin o interfață | `backend/Services/IFileStorageService.cs`, implementată de `FileStorageService.cs` și înregistrată în DI în `backend/Program.cs`. |
| 03 | Autentificare | `backend/Endpoints/AuthEndpoints.cs` — `/api/auth/login` verifică parola cu BCrypt (`AuthService.cs`) și emite cookie-ul `auth` (configurat în `Program.cs`, `AddAuthentication`). |
| 04 | Autorizare pe roluri | `backend/Endpoints/AdminPetsEndpoints.cs` linia 5 — `RequireRole("Admin")`. Pe frontend, ruta este păzită de `frontend/src/auth/AdminRoute.tsx`. |

## NOTA 4 — Concepte OOP și elemente interactive

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Moștenire | `backend/Models/UserPetLink.cs` (clasă abstractă de bază), moștenită de `CartItem` (`CartItem.cs`) și `Favourite` (`Favourite.cs`). |
| 02 | Minimum 2 tipuri de excepții tratate | `backend/Services/PaymentService.cs` — `HttpRequestException`, `JsonException`, `KeyNotFoundException` și `DbUpdateException`. În plus, `AuthService.cs` tratează `PostgresException`, iar `CsrfMiddleware.cs` tratează `AntiforgeryValidationException`. |
| 03 | Carusel de imagini | `frontend/src/components/Slideshow/Slideshow.tsx`, folosit în `frontend/src/pages/Home/Home.tsx` (`<Slideshow images={slides} />`). Schimbă automat imaginea la 4 secunde și are indicatori. |
| 04 | Animație | `frontend/src/components/Spinner/Spinner.css` — `@keyframes spinner-rotate`. |

## NOTA 5 — Stilizare și design responsive

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Minimum 2 fișiere CSS, minimum 10 proprietăți distincte | `frontend/src/index.css` (stiluri globale, variabile) și câte un `.css` pe componentă/pagină (20 de fișiere), ex. `frontend/src/pages/Home/Home.css`. |
| 02 | Design responsive (desktop / tabletă / telefon) | `frontend/src/pages/ViewPets/ViewPets.css` — grilă fluidă `repeat(auto-fill, minmax(18rem, 1fr))` care se adaptează la lățime (desktop → tabletă → telefon), plus `@media (max-width: 600px)` / `700px` / `480px` în `NavBar.css`, `CartItem.css` ș.a. Meta `viewport` în `frontend/index.html`. |

## NOTA 6 — Testare și automatizarea dezvoltării

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Minimum 5 teste unitare | `frontend/tests/petAlliance.test.mjs` — 7 teste (`npm test` în `frontend/`, rulează cu `node --test`). |
| 02 | Versionare cu Git | Repository-ul Git din rădăcina proiectului (`.git/`, `.gitignore`). |
| 03 | CI/CD cu GitHub Actions | `.github/workflows/ci.yml` — la fiecare push/PR rulează testele unitare și build-ul frontend, plus build-ul backend .NET. |

## NOTA 7 — Monitorizare și publicarea aplicației

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Logging al activităților | `backend/Logging/ActivityLogMiddleware.cs` — fiecare cerere către `/api` este scrisă în `backend/logs/activity-AAAA-LL-ZZ.log` (dată, user, IP, metodă, cale, cod HTTP). |
| 02 | Găzduire online | Se face în afara codului. Adresa publică folosită în `frontend/public/sitemap.xml` este `https://mihaidragoi.github.io/AdoptionSite/`. Nu am putut verifica de aici dacă este activă. |

## NOTA 8 — Optimizare și servicii externe

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | SEO ≥ 90 în Lighthouse | `frontend/index.html` — `<title>`, `meta description`, `meta viewport`, `lang="ro"`, `canonical`, Open Graph; `frontend/public/robots.txt` (cu sitemap absolut) și `frontend/public/sitemap.xml`. |
| 02 | Plăți online | `backend/Services/PaymentService.cs` — integrare Stripe Checkout (`CreateCheckoutSession`, `ConfirmPayment`), expusă prin `backend/Endpoints/PaymentEndpoints.cs`. |

## NOTA 9 — Securitate, nivelul I

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Protecție CSRF | `backend/Security/CsrfMiddleware.cs` — validează token-ul antiforgery din header-ul `X-CSRF-TOKEN` pe orice POST/PUT/DELETE de pe `/api`. Clientul îl trimite din `frontend/src/api/apiFetch.ts`. |
| 02 | Protecție XSS | `backend/Security/SecurityHeadersMiddleware.cs` — `Content-Security-Policy` pe API. Pe frontend, CSP-ul din `frontend/public/.htaccess` (`script-src 'self'`). React escapează implicit textul, iar proiectul nu folosește `dangerouslySetInnerHTML`. |
| 03 | Protecție SQL Injection | `backend/Services/CartService.cs` (și toate celelalte servicii) — interogări LINQ/EF Core, parametrizate; nu există SQL construit prin concatenare. |
| 04 | Limită de 12 MB la fișiere | `backend/Services/FileStorageService.cs` linia 4 — `MaxFileSize = 12 * 1024 * 1024`, verificată în `ValidateFile`. Limita este setată și la nivel de server în `Program.cs` (`MultipartBodyLengthLimit`). |
| 05 | Extensii aprobate | `backend/Services/FileStorageService.cs` linia 7 — `AllowedExtensions = [".jpg", ".jpeg", ".png"]`. |

## NOTA 10 — Securitate, nivelul II

| # | Cerință | Unde se întâmplă |
|---|---|---|
| 01 | Rate limiting (100 cereri/minut) | `backend/Security/RateLimiting.cs` — maximum 100 de cereri/minut pe IP, apoi `429 Too Many Requests`. |
| 02 | CAPTCHA | `backend/Services/CaptchaService.cs` (generare și verificare, unică folosință, valabil 5 minute), cerut la login și înregistrare în `AuthEndpoints.cs`. Afișat în `frontend/src/components/Captcha/Captcha.tsx`. |
| 03 | Protecție împotriva steganografiei | `backend/Services/FileStorageService.cs` — metoda `IsSafeImage`: verifică magic bytes, respinge date lipite după markerul de final (JPEG `FFD9` / PNG `IEND`) și respinge `<script` / `<?php`. |
| 04 | Security Headers Inspector — calificativ A | `backend/Security/SecurityHeadersMiddleware.cs` (API) și `frontend/public/.htaccess` (site). Setează HSTS, CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. |
| 05 | Protejare prin `.htaccess` | `frontend/public/.htaccess` — `Options -Indexes` și `Require all denied` pentru `.env`, `.log`, `.cs`, `.json`, `.sql`, `.bak`, `.md` și fișierele ascunse. |

---

## Note
- Verificat local: cele 7 teste trec și `tsc` nu raportează erori. Build-ul backend (.NET 10) nu a putut fi rulat în mediul în care am lucrat, deci va fi validat prima oară de workflow-ul GitHub Actions.
- Arhiva primită nu conținea `src/assets/` (imagini) și nici folderul `backend/Migrations/`. Fără imagini, `npm run build` pică. Fără migrări, `MigrateAsync()` nu creează tabelele. Generează-le cu `dotnet ef migrations add InitialCreate` în `backend/`.
- Cerința Stripe funcționează real doar cu `Stripe:SecretKey` setat. Fără cheie, backend-ul intră în modul demo, care nu trebuie folosit în producție.
