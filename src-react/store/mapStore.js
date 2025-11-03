import { create } from 'zustand'

/**
 * Store Zustand per lo stato della mappa
 *
 * Sostituisce progressivamente:
 * - Ext.util.LocalStorage in main.js
 * - Cookie management in utils.js
 * - ExtJS stores (projstore, etc.)
 *
 * Gestisce:
 * - Stato mappa (centro, zoom, proiezione)
 * - Layers attivi e loro visibilità
 * - Features selezionate
 * - UI state (panels aperti, loading, etc.)
 */

const useMapStore = create((set, get) => ({
  // ===== MAP STATE =====
  map: null,
  mapReady: false,
  center: [12.5, 42.5], // Centro default Italia
  zoom: 6,
  projection: 'EPSG:3857',

  setMap: (map) => set({ map, mapReady: true }),
  setCenter: (center) => set({ center }),
  setZoom: (zoom) => set({ zoom }),

  // ===== LAYERS STATE =====
  // Corrisponde a localStore.getItem('layersPosition') in main.js
  layers: [],
  activeLayers: [],
  layerVisibility: {},

  addLayer: (layer) => set((state) => ({
    layers: [...state.layers, layer],
    layerVisibility: { ...state.layerVisibility, [layer.id]: true }
  })),

  removeLayer: (layerId) => set((state) => ({
    layers: state.layers.filter(l => l.id !== layerId),
    activeLayers: state.activeLayers.filter(id => id !== layerId)
  })),

  toggleLayerVisibility: (layerId) => set((state) => ({
    layerVisibility: {
      ...state.layerVisibility,
      [layerId]: !state.layerVisibility[layerId]
    }
  })),

  // ===== USER LAYERS =====
  // Corrisponde a localStore.getItem('userLayers') in main.js
  userLayers: [],
  setUserLayers: (userLayers) => set({ userLayers }),

  // ===== SELECTED FEATURES =====
  selectedFeatures: [],
  setSelectedFeatures: (features) => set({ selectedFeatures: features }),

  // ===== UI STATE =====
  loading: false,
  error: null,
  sidebarOpen: true,
  infoPanelOpen: false,

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleInfoPanel: () => set((state) => ({ infoPanelOpen: !state.infoPanelOpen })),

  // ===== CONFIG =====
  // Corrisponde a variabile globale 'config' in main.js
  config: null,
  datasets: null,

  setConfig: (config) => set({ config }),
  setDatasets: (datasets) => set({ datasets }),

  // ===== USER & AUTH =====
  // Corrisponde a getCookie('logged') in main.js
  user: null,
  logged: false,

  setUser: (user) => set({ user, logged: !!user }),
  logout: () => set({ user: null, logged: false }),

  // ===== PERSISTENCE =====
  // Salva stato in localStorage (come fa ExtJS LocalStorage)
  saveToLocalStorage: () => {
    const state = get()
    try {
      localStorage.setItem('MTE_REACT', JSON.stringify({
        center: state.center,
        zoom: state.zoom,
        layerVisibility: state.layerVisibility,
        userLayers: state.userLayers,
        sidebarOpen: state.sidebarOpen
      }))
    } catch (e) {
      console.error('Errore salvataggio localStorage:', e)
    }
  },

  loadFromLocalStorage: () => {
    try {
      const saved = localStorage.getItem('MTE_REACT')
      if (saved) {
        const state = JSON.parse(saved)
        set({
          center: state.center || [12.5, 42.5],
          zoom: state.zoom || 6,
          layerVisibility: state.layerVisibility || {},
          userLayers: state.userLayers || [],
          sidebarOpen: state.sidebarOpen ?? true
        })
      }
    } catch (e) {
      console.error('Errore caricamento localStorage:', e)
    }
  }
}))

export default useMapStore
