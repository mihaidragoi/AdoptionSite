# Publicare: frontend pe GitHub Pages, backend pe calculatorul tău

```
browser ──HTTPS──▶ https://<user>.github.io/<repo>/        (React static, GitHub Pages)
        ──HTTPS──▶ https://<adresa-tunel>/api/...          (Cloudflare Tunnel)
                          └──▶ http://localhost:5054        (backend .NET pe calculatorul tău)
```

GitHub Pages este HTTPS, deci și backend-ul trebuie să fie HTTPS (browserul blochează cererile
HTTP dintr-o pagină HTTPS). Un IP public simplu (`http://86.x.x.x:5054`) nu merge din acest motiv.
Cloudflare Tunnel rezolvă asta: dă o adresă HTTPS gratuită, fără port forwarding la router.

## 1. Pornește tunelul către backend

Instalare (o singură dată):

```
winget install --id Cloudflare.cloudflared
```

Varianta rapidă (adresa se schimbă la fiecare pornire):

```
cloudflared tunnel --url http://localhost:5054
```

În consolă apare o adresă de forma `https://ceva-aleator.trycloudflare.com`. Aceasta este `API_URL`.

Varianta stabilă (adresa rămâne aceeași) cere un domeniu adăugat în Cloudflare:
https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/create-local-tunnel/

## 2. Configurează backend-ul

```
dotnet user-secrets set "App:FrontendUrl" "https://<user>.github.io/<repo>"
dotnet user-secrets set "App:CrossSite" "true"
```

`FrontendUrl` se folosește pentru CORS și pentru redirectul după plata Stripe.
`CrossSite=true` face cookie-urile de autentificare și CSRF `SameSite=None; Secure`, necesar fiindcă
frontend-ul și backend-ul sunt pe domenii diferite.

Pornește backend-ul normal (`dotnet run`), apoi tunelul.

## 3. Configurează GitHub

În repo, **Settings → Pages → Build and deployment → Source: GitHub Actions**.

În **Settings → Secrets and variables → Actions → Variables** adaugă:

| Nume | Valoare |
|---|---|
| `API_URL` | adresa tunelului, fără `/` la final, ex. `https://ceva-aleator.trycloudflare.com` |
| `TURNSTILE_SITE_KEY` | Site Key-ul Turnstile |

La fiecare push pe `main`, workflow-ul `deploy-pages.yml` rulează testele, face build-ul și publică
site-ul. Poate fi pornit și manual din tab-ul **Actions → Deploy frontend to GitHub Pages → Run workflow**.
Dacă se schimbă adresa tunelului, actualizezi variabila `API_URL` și rulezi din nou workflow-ul.

## 4. Turnstile și Stripe

- În dashboard-ul Turnstile adaugă la Hostnames: `<user>.github.io`.
- Stripe nu are nevoie de altă configurare; redirectul folosește `App:FrontendUrl`.

## Limitări

- Calculatorul, backend-ul, PostgreSQL și tunelul trebuie să fie pornite ca site-ul să meargă.
- Safari blochează cookie-urile între domenii diferite, deci login-ul funcționează în Chrome, Edge și
  Firefox, dar nu în Safari.
- GitHub Pages nu permite antete HTTP proprii (CSP, HSTS etc.) și nici `.htaccess`. Verificarea cu
  Security Headers Inspector se face pe adresa backend-ului sau pe o găzduire Apache, unde se aplică
  `public/.htaccess`.
- `canonical`, `robots.txt` și `sitemap.xml` indică spre `https://mihaidragoi.github.io/AdoptionSite/`.
  Dacă repo-ul are alt nume sau alt cont, actualizează-le în `index.html` și în `public/`.
