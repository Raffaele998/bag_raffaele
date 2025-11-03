import React, { useState } from 'react'
import MapComponent from './components/Map/MapComponent'
import Sidebar from './components/Sidebar/Sidebar'
import { useConfig } from './hooks/useConfig'
import useMapStore from './store/mapStore'
import './styles/App.css'

/**
 * Componente principale dell'applicazione React MTE
 *
 * Questo è il punto di partenza della migrazione da ExtJS.
 * Progressivamente sostituiremo i componenti ExtJS con componenti React.
 */
function App() {
  // Carica config e datasets
  const { loading, error } = useConfig('test', 'it')

  // Stato sidebar
  const sidebarOpen = useMapStore(state => state.sidebarOpen)
  const toggleSidebar = useMapStore(state => state.toggleSidebar)

  // Loading state
  if (loading) {
    return (
      <div className="mte-app">
        <div className="mte-loading">
          <div className="spinner"></div>
          <p>Caricamento configurazione...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="mte-app">
        <div className="mte-error">
          <h2>❌ Errore Caricamento</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Ricarica Pagina
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mte-app">
      <header className="mte-header">
        <h1>MTE - React Migration</h1>
        <div className="mte-header-info">
          MapTime Explorer v2.19.0 - React Edition
        </div>
      </header>

      <main className="mte-main">
        {/* Sidebar con layer tree */}
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />

        {/* Mappa OpenLayers */}
        <MapComponent />
      </main>

      <footer className="mte-footer">
        <span>Powered by React + OpenLayers</span>
      </footer>
    </div>
  )
}

export default App
