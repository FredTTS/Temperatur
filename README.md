# Temperaturlogg

Webbapp för att logga temperatur i 8 rum, max en gång per rum per dag. Data sparas i ett GitHub-repo och kan delas mellan flera telefoner. Export till Excel.

## Så här använder du appen

1. **Skapa ett repo på GitHub**  
   Gå till [github.com/new](https://github.com/new) och skapa ett nytt, tomt repo (t.ex. `temperatur-data`). Du behöver inte lägga in några filer.

2. **Skapa en Personal Access Token**  
   GitHub → Settings → Developer settings → Personal access tokens → Generate new token.  
   Ge token åtkomst till **repo**. Kopiera token (den visas bara en gång).

3. **Öppna appen** (lokal fil eller GitHub Pages) och fyll i under Inställningar:
   - **GitHub Personal Access Token** – klistra in token
   - **GitHub-användare** – ditt användarnamn (ägare till repot)
   - **Reponamn** – namnet på repot (t.ex. `temperatur-data`)  
   Klicka på **Spara inställningar**.

4. **Registrera temperatur**  
   Välj datum, fyll i grader för de rum du vill, klicka **Spara temperaturer**. Samma datum kan uppdateras (max en post per datum).

5. **Flera telefoner**  
   På varje telefon: öppna samma app-URL, ange samma token, användare och reponamn, spara. Då delar ni samma data.

6. **Exportera till Excel**  
   Klicka **Ladda ner Excel** – filen `temperaturlogg.xlsx` laddas ner med alla sparade dagar.

## Hosting på GitHub Pages

1. Skapa ett repo för **appen** (t.ex. `temperatur-app`).
2. Ladda upp filerna: `index.html`, `styles.css`, `app.js`.
3. Repo → Settings → Pages → Source: **Deploy from a branch** → branch **main** (eller master) → mapp **/ (root)** → Save.
4. Sidan finns på `https://ditt-användarnamn.github.io/temperatur-app/`.

Data lagras i ett **annat** repo (t.ex. `temperatur-data`), som du anger i appens inställningar. App-repot och data-repot kan vara samma om du vill, men då ligger `temperatures.json` i samma repo som appen.

## Filer

- `index.html` – sidstruktur
- `styles.css` – layout och mobilvy
- `app.js` – inställningar, GitHub API, formulär, export

Data i GitHub sparas som `temperatures.json` i roten av det repo du anger (skapas automatiskt vid första sparande).
