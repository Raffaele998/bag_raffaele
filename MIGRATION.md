# MTE - Migrazione da ExtJS a React

## 📋 Panoramica

Questo documento descrive la strategia di **migrazione graduale** dell'applicazione MapTime Explorer (MTE) da **Sencha ExtJS** a **React**.

### Versione Attuale
- **ExtJS 7.8** + OpenLayers 9.0
- ~19,000 linee di codice JavaScript
- Nessun bundler moderno
- Script tags diretti in HTML

### Versione Target
- **React 18.3** + OpenLayers 9.0
- Architettura modulare con componenti
- Vite come bundler
- State management con Zustand

---

## 🎯 Strategia di Migrazione

### Approccio: **IBRIDO GRADUALE**

✅ **Manteniamo ExtJS funzionante**
✅ **Aggiungiamo React in parallelo**
✅ **Migriamo feature per feature**
✅ **Testiamo ogni pezzo prima di continuare**

**NON** riscriviamo tutto da zero!

---

## 📁 Nuova Struttura

```
bag_raffaele/
├── app/                    # ExtJS esistente (da migrare)
│   ├── main.js            # ❌ Inizializzazione ExtJS
│   ├── maptools.js        # ❌ 13K linee - MONOLITE da scomporre
│   ├── layout.js          # ❌ Layout ExtJS
│   └── ...
│
├── src-react/             # ✅ Nuova app React
│   ├── components/
│   │   └── Map/
│   │       ├── MapComponent.jsx    # ✅ Mappa OpenLayers in React
│   │       └── MapComponent.css
│   ├── store/
│   │   └── mapStore.js    # ✅ Zustand store (sostituisce ExtJS stores)
│   ├── utils/
│   │   └── api.js         # ✅ API wrapper (sostituisce Ext.Ajax)
│   ├── hooks/             # Custom hooks React
│   ├── styles/
│   │   ├── index.css
│   │   └── App.css
│   ├── App.jsx            # ✅ Root component
│   └── main.jsx           # ✅ Entry point React
│
├── index.html             # ExtJS entry point (esistente)
├── index-react.html       # ✅ React entry point (nuovo)
├── template.html          # ExtJS template (esistente)
├── package.json           # ✅ Dipendenze npm
├── vite.config.js         # ✅ Config Vite
└── dist-react/            # Output build React (gitignored)
```

---

## 🚀 Setup Iniziale

### 1. Installazione Dipendenze

```bash
npm install
```

Questo installerà:
- React 18.3
- OpenLayers 9.0 (già usato)
- Zustand (state management)
- Highcharts React wrapper
- Vite (bundler)

### 2. Avvio Dev Server

```bash
npm run dev
```

Apre server su `http://localhost:5173` con:
- ✅ Hot Module Replacement
- ✅ Mappa OpenLayers funzionante
- ✅ Layout base React

### 3. Build Produzione

```bash
npm run build
```

Output in `dist-react/` (non interferisce con ExtJS!)

---

## 📊 Piano di Migrazione Dettagliato

### FASE 1: Setup Base ✅ **COMPLETATO**

- [x] Creare package.json
- [x] Configurare Vite
- [x] Struttura cartelle React
- [x] Componente mappa base
- [x] Store Zustand
- [x] API utilities

### FASE 2: Core Mappa 🔄 **PROSSIMO**

Features da `maptools.js` → React:

- [ ] **Layer Management**
  - Caricamento layer tree da `datasets_*.json`
  - Add/Remove layers dinamicamente
  - Toggle visibilità
  - Riordinamento layers

- [ ] **Base Controls**
  - Zoom in/out
  - Pan
  - Extent reset
  - Measure tools

- [ ] **Interactions**
  - Click su feature → info popup
  - Hover highlighting
  - Select/multi-select features

### FASE 3: UI Panels 📅 **FUTURO**

- [ ] **Sidebar Layer Tree**
  - Sostituire ExtJS tree panel
  - Drag & drop layers
  - Search/filter layers

- [ ] **Info Panel**
  - Feature attributes table
  - Export CSV/Excel
  - Feature editing (se abilitato)

- [ ] **Header/Toolbar**
  - Login/logout
  - Settings
  - Theme switcher
  - Language selector

### FASE 4: Features Avanzate 📅 **FUTURO**

- [ ] **Time Series**
  - Grafici Highcharts
  - Data fetching da `graph.php`
  - Export grafici

- [ ] **Sistema Plugin**
  - Plugin loader
  - Plugin API
  - Migrare plugin esistenti

- [ ] **Mobile Support**
  - Responsive design
  - Touch interactions
  - Sostituire ExtJS Modern

### FASE 5: Completamento 📅 **FUTURO**

- [ ] Migrare tutti i plugin
- [ ] Test e2e completi
- [ ] Performance optimization
- [ ] Documentazione utente
- [ ] Rimuovere ExtJS completamente

---

## 🔄 Mapping ExtJS → React

### State Management

| ExtJS | React |
|-------|-------|
| `Ext.util.LocalStorage` | Zustand + localStorage |
| `Ext.data.Store` | Zustand store |
| `getCookie()` in utils.js | Zustand + localStorage |
| Global vars (`config`, `datasets`) | Zustand store |

### UI Components

| ExtJS Component | React Equivalent |
|----------------|------------------|
| `Ext.panel.Panel` | `<div>` + CSS |
| `Ext.tree.Panel` | Custom Tree component |
| `Ext.grid.Panel` | Custom Table component |
| `Ext.form.field.*` | HTML5 inputs + React state |
| `Ext.window.Window` | Modal component |
| `Ext.button.Button` | `<button>` + CSS |

### API Calls

| ExtJS | React |
|-------|-------|
| `Ext.Ajax.request()` | `fetch()` wrapper in `api.js` |
| Callbacks | async/await + Promises |
| Success/failure handlers | try/catch |

---

## 📦 Dipendenze

### Core
- `react` ^18.3.1
- `react-dom` ^18.3.1
- `ol` ^9.0.0 (OpenLayers)

### State & Utilities
- `zustand` ^4.5.2
- `proj4` ^2.11.0

### Charts
- `highcharts` ^11.4.0
- `highcharts-react-official` ^3.2.1

### Build Tools
- `vite` ^5.2.11
- `@vitejs/plugin-react` ^4.3.0

---

## 🧪 Testing

### Test Mappa Base

1. Avvia dev server: `npm run dev`
2. Apri `http://localhost:5173`
3. Verifica:
   - ✅ Mappa OSM caricata
   - ✅ Zoom controls funzionanti
   - ✅ Pan con mouse/touch
   - ✅ Info overlay visibile

### Test Build

```bash
npm run build
npm run preview
```

---

## 🎓 Risorse

### React + OpenLayers
- [React OpenLayers Example](https://openlayers.org/en/latest/examples/react.html)
- [OpenLayers API Docs](https://openlayers.org/en/latest/apidoc/)

### Zustand
- [Zustand GitHub](https://github.com/pmndrs/zustand)

### Vite
- [Vite Guide](https://vitejs.dev/guide/)

---

## 📝 Note Importanti

### Convivenza ExtJS + React

Durante la migrazione:
- ExtJS rimane in `app/` e usa `template.html`
- React vive in `src-react/` e usa `index-react.html`
- **Non si interferiscono** (build separate)

### Backend PHP

Il backend PHP in `/server/` **NON cambia**:
- Stesse API
- Stessi endpoint
- Stessa logica GIS
- Solo il frontend cambia!

### Performance

React + Vite offre:
- ⚡ Bundle più piccoli (tree-shaking)
- ⚡ Hot reload instantaneo
- ⚡ Code splitting automatico
- ⚡ Lazy loading componenti

---

## 👥 Team

Migrazione avviata: 2025-01-30
Sviluppatori: [Team MTE]

---

## 🆘 Troubleshooting

### Problema: npm install fallisce
**Soluzione**: Verifica Node.js >= 18

### Problema: Vite non parte
**Soluzione**: Controlla porta 5173 libera

### Problema: Mappa non si carica
**Soluzione**: Verifica console browser per errori OpenLayers

---

## ✅ Checklist Migrazione

Usa questa checklist per tracciare il progresso:

- [x] Setup React + Vite
- [x] Mappa base OpenLayers
- [x] Store Zustand
- [ ] Layer management
- [ ] Sidebar/Panels
- [ ] Time series
- [ ] Plugin system
- [ ] Mobile responsive
- [ ] Tests
- [ ] Deploy produzione
