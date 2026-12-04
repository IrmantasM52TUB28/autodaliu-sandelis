# Autodalių sandėlis – internetinės sistemos projektas

Šis projektas yra PWA paruoštukas Android telefonui ir kompiuteriui. Jis naudoja:
- Supabase Auth prisijungimui
- Supabase PostgreSQL duomenų bazei
- Supabase Storage privačioms detalių nuotraukoms
- Vercel nemokamam statinių failų talpinimui (pagal jų tuo metu galiojančias sąlygas)

## 1. Sukurk Supabase projektą
1. Eik į https://supabase.com ir susikurk nemokamą paskyrą.
2. Sukurk naują projektą ir išsisaugok duomenų bazės slaptažodį saugioje vietoje.
3. Atidaryk projekto **SQL Editor**.
4. Įklijuok visą `schema.sql` turinį ir paspausk **Run**.
5. Eik į **Project Settings -> API** (arba API Keys).
6. Nukopijuok **Project URL** ir **anon/public key** (NE service_role / secret key).
7. Įrašyk juos į `config.js`:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

Niekada nedėk `service_role` ar secret key į naršyklės kodą.

## 2. Sukurk prisijungimo vartotoją
1. Supabase -> **Authentication -> Users**.
2. Pasirink **Add user** / **Create new user**.
3. Įvesk savo el. paštą ir stiprų slaptažodį.
4. Jei kuriamas vartotojas nepatvirtintas automatiškai, patvirtink jį administravimo lange.
5. Programėlėje nėra viešos registracijos – prisijungti galės tik Supabase administratoriaus sukurtas vartotojas.

## 3. Įkelk svetainę į Vercel
1. Susikurk paskyrą https://vercel.com.
2. Įdiek GitHub paskyrą (jei jos neturi, susikurk).
3. Sukurk GitHub repository ir įkelk šio projekto failus.
4. Vercel pasirink **Add New -> Project**, importuok repository.
5. Framework preset pasirink **Other**, Build Command ir Output Directory palik tuščius / numatytuosius.
6. Deploy. Vercel suteiks internetinį `*.vercel.app` adresą.

Alternatyva: galima naudoti kitą statinių svetainių talpinimą, kuris palaiko HTTPS.

## 4. Įsidiek Android telefone
1. Atidaryk Vercel suteiktą adresą per Chrome telefone.
2. Prisijunk.
3. Chrome meniu (trys taškai) pasirink **Install app** arba **Add to Home screen**.
4. Programėlės piktograma atsiras telefono ekrane.

## Saugumas ir ribojimai
- Duomenų lentelėms įjungtas Row Level Security (RLS): vartotojas mato tik savo įrašus.
- Nuotraukų saugykla yra privati; programėlė rodo trumpalaikes pasirašytas nuorodas.
- Nuotraukos iki 8 MB; telefonas gali pateikti HEIC, JPEG, PNG arba WebP.
- `anon/public key` skirtas naudoti naršyklėje tik kartu su teisingomis RLS taisyklėmis. `service_role` raktas yra slaptas ir negali būti įkeltas į svetainę.
- Tai pirmoji versija. Prieš naudojant kaip vienintelę apskaitos sistemą, pridėkime atsarginių kopijų tvarką, redagavimą, detalių perkėlimą, pardavimo kainos ir savikainos apskaitą.
- PWA baziniai failai gali būti atidaromi iš cache, bet darbui su duomenimis reikalingas interneto ryšys.

## Projekto failai
- `index.html` – puslapio struktūra
- `styles.css` – dizainas, pritaikytas telefonui
- `app.js` – prisijungimas ir sandėlio funkcijos
- `config.js` – Supabase projekto adresas ir viešasis anon raktas
- `schema.sql` – lentelės, RLS ir nuotraukų saugykla
- `manifest.webmanifest`, `sw.js`, `assets/icon.svg` – PWA palaikymas

## Dabartinės funkcijos
- El. pašto ir slaptažodžio prisijungimas
- Automobilių įtraukimas
- Detalių įtraukimas su nuotrauka iš telefono kameros / galerijos
- OEM kodas, būklė, kaina ir sandėlio vieta
- Sandėlio vietų kūrimas
- Detalių paieška ir filtravimas
- Detalės pažymėjimas kaip parduotos
- Įrašų trynimas
