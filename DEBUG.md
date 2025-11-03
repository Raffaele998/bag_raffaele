# 🔍 Debug Caricamento Lento

## Possibili Cause

### 1. **Primo Avvio Vite** (NORMALE)
Al primo `npm run dev`, Vite deve:
- Pre-bundare le dipendenze (OpenLayers ~2MB)
- Creare la cache in `node_modules/.vite`
- **Tempo normale: 5-15 secondi al primo avvio**
- Successivi reload: istantanei (<1 secondo)

### 2. **OpenLayers Pesante**
OpenLayers è una libreria GIS completa:
- Dimensione: ~2MB non compressa
- Molti moduli da caricare
- Tiles OSM da scaricare da internet

### 3. **WSL2 + Windows**
Noto dal path (`/mnt/c/Users/...`) che usi WSL:
- File I/O tra Windows/Linux può essere lento
- Consiglio: spostare progetto in filesystem Linux (`~/projects/`)

---

## 🔧 Steps Diagnostici

### Step 1: Verifica Server Vite

Quando lanci `npm run dev`, dovresti vedere:

```
  VITE v5.2.11  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

**Tempo normale:** 200-500ms dopo la prima volta
**Tempo primo avvio:** 3-10 secondi

### Step 2: Verifica Console Browser

1. Apri http://localhost:5173
2. Premi **F12** (Dev Tools)
3. Vai su tab **Console**

**Dovresti vedere:**
```
🔍 Debug: HTML caricato
🔍 Debug: Script module iniziato
🔍 Debug: React importato
🔍 Debug: React component mounted
✅ Mappa OpenLayers inizializzata in React
```

**Se vedi errori:**
- Copia e inviameli!

### Step 3: Verifica Network Tab

1. Premi F12
2. Vai su tab **Network**
3. Ricarica pagina (Ctrl+R)

**Guarda:**
- Quali file impiegano più tempo?
- Ci sono richieste fallite (rosso)?
- Quanto tempo totale? (in basso)

**Tempi normali:**
- `main.jsx`: 50-200ms
- `ol` (OpenLayers): 200-800ms
- Tiles OSM: 100-300ms ciascuna
- **Totale primo caricamento: 1-3 secondi**

### Step 4: Test Debug Semplificato

Ho creato una pagina di test SENZA OpenLayers:

```bash
# Se il server è già avviato, aprila direttamente
```

Apri: http://localhost:5173/index-react-debug.html

Questa pagina:
- ✅ Carica solo React (veloce)
- ✅ NO OpenLayers
- ✅ Mostra step per step cosa sta caricando
- ✅ Timing nella console

**Se questa è veloce** → problema è OpenLayers
**Se questa è lenta** → problema è setup Vite/React

---

## 🚀 Ottimizzazioni

### Fix 1: Spostare Progetto in Linux FS (WSL)

```bash
# Sposta tutto in home Linux (molto più veloce!)
cd ~
mkdir -p projects
cp -r /mnt/c/Users/raffa/Desktop/bag_raffaele ~/projects/mte
cd ~/projects/mte
npm run dev
```

**Guadagno:** 3-5x più veloce su WSL2

### Fix 2: Pre-bundle OpenLayers

Aggiungi a `vite.config.js`:

```js
export default defineConfig({
  optimizeDeps: {
    include: ['ol', 'ol/Map', 'ol/View', 'ol/layer/Tile', 'ol/source/OSM']
  }
})
```

### Fix 3: Lazy Load OpenLayers

Solo se non serve subito:

```jsx
// MapComponent.jsx
import { lazy, Suspense } from 'react';

const MapComponent = lazy(() => import('./components/Map/MapComponent'));

function App() {
  return (
    <Suspense fallback={<div>Caricamento mappa...</div>}>
      <MapComponent />
    </Suspense>
  );
}
```

---

## 📊 Benchmark Attesi

| Scenario | Tempo Atteso |
|----------|-------------|
| **Primo `npm run dev`** | 3-10 sec |
| **Successivi avvii server** | 200-500ms |
| **Primo caricamento pagina** | 1-3 sec |
| **Hot reload (salvataggio file)** | <100ms |
| **Secondo caricamento pagina** | 300-800ms (cache browser) |

---

## 🆘 Cosa Fare

1. **Lancia il server** (se non l'hai fatto):
   ```bash
   npm run dev
   ```

2. **Apri la pagina debug**:
   http://localhost:5173/index-react-debug.html

3. **Guarda la console** (F12) e dimmi:
   - ✅ Cosa vedi nei messaggi console?
   - ✅ Quanto tempo impiega? (guarda "Total load")
   - ✅ Ci sono errori?

4. **Poi apri la pagina vera**:
   http://localhost:5173/

5. **Dimmi:**
   - Quanto tempo impiega?
   - La mappa si carica alla fine?
   - Vedi le tiles OpenStreetMap?

---

## 🐛 Errori Comuni

### "Failed to fetch dynamically imported module"
**Causa:** Vite non trova i moduli
**Fix:** Riavvia server (`Ctrl+C` poi `npm run dev`)

### Pagina bianca
**Causa:** Errore JavaScript
**Fix:** Controlla console (F12) per errori

### Tiles non si caricano
**Causa:** Problema rete o CORS
**Fix:** Controlla Network tab

### Lentezza persistente
**Causa:** WSL2 + Windows FS
**Fix:** Sposta progetto in `~/projects/`

---

**Dammi questi dettagli e ti aiuto a risolvere!** 🚀
