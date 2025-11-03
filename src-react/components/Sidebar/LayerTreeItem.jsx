import React, { useState } from 'react'
import useMapStore from '../../store/mapStore'

/**
 * Singolo item del layer tree (gruppo o layer)
 *
 * Sostituisce i nodi del tree ExtJS.
 *
 * Features:
 * - Expand/collapse se è un gruppo
 * - Checkbox per visibilità
 * - Info icon per dettagli
 * - Supporta gerarchia ricorsiva
 */
const LayerTreeItem = ({ item, level = 0 }) => {
  const isGroup = item.items && item.items.length > 0
  const [expanded, setExpanded] = useState(item.expanded ?? false)

  const layerVisibility = useMapStore(state => state.layerVisibility)
  const toggleLayerVisibility = useMapStore(state => state.toggleLayerVisibility)
  const addLayer = useMapStore(state => state.addLayer)

  const isVisible = layerVisibility[item.name] ?? item.visibility ?? false

  const handleToggleVisibility = (e) => {
    e.stopPropagation()

    // Se il layer non è ancora nello store, aggiungilo
    if (!(item.name in layerVisibility) && !isGroup) {
      addLayer({
        id: item.name,
        title: item.title,
        type: item.type,
        references: item.references,
        tools: item.tools,
        visible: !isVisible
      })
    } else {
      toggleLayerVisibility(item.name)
    }

    console.info(`🗺️ Layer "${item.title}" → ${!isVisible ? 'ON' : 'OFF'}`)
  }

  const handleToggleExpand = () => {
    if (isGroup) {
      setExpanded(!expanded)
    }
  }

  const handleInfo = (e) => {
    e.stopPropagation()
    // TODO: Mostra modal con info layer
    console.info('ℹ️ Info layer:', item)
    alert(`Layer: ${item.title}\nType: ${item.type || 'group'}\nName: ${item.name}`)
  }

  return (
    <div className="tree-item" style={{ '--level': level }}>
      <div className="tree-item-header" onClick={handleToggleExpand}>
        {/* Expand/Collapse icon (solo per gruppi) */}
        {isGroup && (
          <span className="tree-expand-icon">
            {expanded ? '▼' : '▶'}
          </span>
        )}

        {/* Checkbox visibilità (solo per layer) */}
        {!isGroup && (
          <input
            type="checkbox"
            checked={isVisible}
            onChange={handleToggleVisibility}
            onClick={(e) => e.stopPropagation()}
            className="tree-checkbox"
            aria-label={`Toggle ${item.title}`}
          />
        )}

        {/* Icona tipo */}
        <span className="tree-icon" title={item.type || 'group'}>
          {getIcon(item.type || 'group')}
        </span>

        {/* Titolo */}
        <span className="tree-title" title={item.qtip || item.title}>
          {item.title}
        </span>

        {/* Info button */}
        {!isGroup && (
          <button
            className="tree-info-btn"
            onClick={handleInfo}
            aria-label={`Info ${item.title}`}
          >
            ℹ️
          </button>
        )}
      </div>

      {/* Children (ricorsivo) */}
      {isGroup && expanded && (
        <div className="tree-item-children">
          {item.items.map((child) => (
            <LayerTreeItem
              key={child.name}
              item={child}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// Helper: icone per tipo layer
function getIcon(type) {
  const icons = {
    group: '📁',
    vector: '🗺️',
    raster: '🖼️',
    timeseries: '📊',
    wms: '🌐',
    postgis: '🗄️'
  }
  return icons[type] || '📄'
}

export default LayerTreeItem
