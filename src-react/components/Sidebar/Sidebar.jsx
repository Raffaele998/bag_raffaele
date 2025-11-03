import React, { useState } from 'react'
import { useDatasets } from '../../hooks/useConfig'
import LayerTreeItem from './LayerTreeItem'
import './Sidebar.css'

/**
 * Sidebar con Layer Tree
 *
 * Sostituisce il pannello west di ExtJS (layout.js)
 * con il tree panel dei layer.
 *
 * Funzionalità:
 * - Mostra gerarchia layer da datasets
 * - Checkbox per visibilità layer
 * - Expand/collapse gruppi
 * - Info layer
 */
const Sidebar = ({ isOpen, onToggle }) => {
  const datasets = useDatasets()
  const [searchTerm, setSearchTerm] = useState('')

  // Filtra layer per ricerca
  const filteredDatasets = searchTerm
    ? datasets.map(group => ({
        ...group,
        items: group.items?.filter(layer =>
          layer.title.toLowerCase().includes(searchTerm.toLowerCase())
        )
      })).filter(group => group.items?.length > 0)
    : datasets

  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      {/* Header */}
      <div className="sidebar-header">
        <h2>Layer Tree</h2>
        <button
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label={isOpen ? 'Chiudi sidebar' : 'Apri sidebar'}
        >
          {isOpen ? '←' : '→'}
        </button>
      </div>

      {isOpen && (
        <>
          {/* Search */}
          <div className="sidebar-search">
            <input
              type="text"
              placeholder="Cerca layer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button
                className="search-clear"
                onClick={() => setSearchTerm('')}
                aria-label="Cancella ricerca"
              >
                ×
              </button>
            )}
          </div>

          {/* Layer Tree */}
          <div className="sidebar-content">
            {filteredDatasets.length === 0 ? (
              <div className="no-results">
                {searchTerm ? 'Nessun layer trovato' : 'Nessun layer disponibile'}
              </div>
            ) : (
              filteredDatasets.map((group) => (
                <LayerTreeItem
                  key={group.name}
                  item={group}
                  level={0}
                />
              ))
            )}
          </div>

          {/* Footer */}
          <div className="sidebar-footer">
            <small>
              {datasets.length} gruppi · {' '}
              {datasets.reduce((sum, g) => sum + (g.items?.length || 0), 0)} layer
            </small>
          </div>
        </>
      )}
    </aside>
  )
}

export default Sidebar
