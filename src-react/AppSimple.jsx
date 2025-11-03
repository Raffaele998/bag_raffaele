import React, { useState } from 'react'
import useMapStore from './store/mapStore'
import './styles/App.css'

/**
 * Versione SEMPLIFICATA di App per debug
 * Senza caricamento config, solo UI base
 */
function AppSimple() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="mte-app">
      <header className="mte-header">
        <h1>🔧 MTE - Debug Mode</h1>
        <div className="mte-header-info">
          Versione semplificata per test - NO config loading
        </div>
      </header>

      <main className="mte-main">
        {/* Sidebar semplice */}
        <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`} style={{
          width: sidebarOpen ? '320px' : '50px',
          background: 'white',
          borderRight: '1px solid #ddd',
          transition: 'width 0.3s'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem',
            background: '#0066cc',
            color: 'white'
          }}>
            {sidebarOpen && <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Layer Tree</h2>}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                background: 'rgba(255,255,255,0.2)',
                border: 'none',
                color: 'white',
                padding: '0.25rem 0.5rem',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
            >
              {sidebarOpen ? '←' : '→'}
            </button>
          </div>

          {sidebarOpen && (
            <div style={{ padding: '1rem' }}>
              <h3>✅ Sidebar Funziona!</h3>
              <p>Se vedi questo, la sidebar è OK.</p>

              <div style={{ marginTop: '1rem' }}>
                <h4>📁 Layers Mock:</h4>
                <div style={{ paddingLeft: '1rem' }}>
                  <div style={{ padding: '0.5rem' }}>
                    <input type="checkbox" id="layer1" />
                    <label htmlFor="layer1"> 🗺️ Layer Test 1</label>
                  </div>
                  <div style={{ padding: '0.5rem' }}>
                    <input type="checkbox" id="layer2" />
                    <label htmlFor="layer2"> 🗺️ Layer Test 2</label>
                  </div>
                </div>
              </div>

              <div style={{
                marginTop: '2rem',
                padding: '1rem',
                background: '#fff3cd',
                borderRadius: '4px',
                fontSize: '0.875rem'
              }}>
                <strong>⚠️ Nota:</strong><br/>
                Questa è una versione semplificata.<br/>
                NO config loading<br/>
                NO datasets JSON<br/>
                Solo UI test
              </div>
            </div>
          )}
        </aside>

        {/* Mappa placeholder */}
        <div style={{
          flex: 1,
          background: '#f0f0f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          padding: '2rem'
        }}>
          <h2>🗺️ Mappa Placeholder</h2>
          <p>Qui andrebbe la mappa OpenLayers</p>
          <p style={{ marginTop: '2rem', color: '#666' }}>
            Se vedi la sidebar a sinistra, React funziona correttamente!
          </p>
        </div>
      </main>

      <footer className="mte-footer">
        <span>Debug Mode - React funzionante</span>
      </footer>
    </div>
  )
}

export default AppSimple
