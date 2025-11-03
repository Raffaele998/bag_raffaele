# MTE - React Migration - Quick Start

## 🚀 Comandi Rapidi

```bash
# Installa dipendenze (già fatto!)
npm install

# Avvia dev server React
npm run dev

# Build produzione
npm run build

# Preview build
npm run preview
```

## 📂 Struttura

```
src-react/          # Codice React
├── components/     # Componenti React
├── store/          # Zustand state
├── utils/          # Utilities e API
└── styles/         # CSS

app/               # ExtJS esistente (da migrare)
```

## ✅ Setup Completato

- [x] Package.json creato
- [x] Vite configurato
- [x] React + OpenLayers installati
- [x] Struttura base creata
- [x] Mappa funzionante
- [x] Store Zustand pronto
- [x] API wrapper creato

## 🎯 Prossimi Passi

### Adesso puoi:

1. **Testare l'app React**
   ```bash
   npm run dev
   ```
   Apri http://localhost:5173

2. **Iniziare la migrazione vera e propria**
   - Migrare layer management da maptools.js
   - Creare componente sidebar/tree
   - Aggiungere controls mappa

3. **Integrare nel template esistente**
   - Opzionale: caricare React in template.html
   - Convivenza temporanea ExtJS + React

## 📝 File Chiave Creati

| File | Descrizione |
|------|-------------|
| `package.json` | Dipendenze npm |
| `vite.config.js` | Config bundler |
| `index-react.html` | Entry point HTML |
| `src-react/main.jsx` | Entry point React |
| `src-react/App.jsx` | Root component |
| `src-react/components/Map/MapComponent.jsx` | Mappa OpenLayers |
| `src-react/store/mapStore.js` | State management |
| `src-react/utils/api.js` | API wrapper |
| `MIGRATION.md` | Documentazione completa |

## 🔍 Differenze Principali ExtJS → React

| Aspetto | ExtJS | React |
|---------|-------|-------|
| **Components** | `Ext.create('Ext.panel.Panel')` | `<Panel />` JSX |
| **State** | `Ext.util.LocalStorage` | Zustand store |
| **API** | `Ext.Ajax.request()` | `fetch()` async/await |
| **Rendering** | Imperative | Declarative |
| **Bundling** | Script tags | Vite |

## 🐛 Troubleshooting

### Port 5173 già in uso
```bash
# Vite userà automaticamente porta successiva
npm run dev
```

### Errori OpenLayers
Controlla console browser - potrebbero essere path CSS mancanti

### Backend PHP non risponde
Assicurati che il server PHP locale sia attivo

## 📖 Documentazione

Leggi `MIGRATION.md` per la strategia completa di migrazione!

---

**Migrazione avviata**: 2025-01-30
**Status**: ✅ Setup base completato - pronto per sviluppo
