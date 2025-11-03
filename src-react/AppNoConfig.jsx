import React, { useState } from 'react'
import MapComponentNew from './components/Map/MapComponentNew'
import Sidebar from './components/Sidebar/Sidebar'
import useMapStore from './store/mapStore'
import './styles/App.css'

/**
 * Versione App SENZA caricamento config
 * Per testare MapComponent senza dipendenze backend
 */
function AppNoConfig() {
  // Stato sidebar
  const sidebarOpen = useMapStore(state => state.sidebarOpen)
  const toggleSidebar = useMapStore(state => state.toggleSidebar)

  return (
    <div className="mte-app">
      <header className="mte-header">
        <h1>MTE - Test (No Config)</h1>
        <div className="mte-header-info">
          MapTime Explorer - Test senza caricamento configurazioni
        </div>
      </header>

      <main className="mte-main">
        {/* Sidebar con layer tree */}
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />

        {/* Mappa OpenLayers */}
        <MapComponentNew />
      </main>

      <footer className="mte-footer">
        <span>Powered by React + OpenLayers</span>
      </footer>
    </div>
  )
}

export default AppNoConfig
