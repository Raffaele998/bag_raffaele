import React, { useEffect, useRef, useState } from 'react'
import OLMap from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import ImageLayer from 'ol/layer/Image'
import VectorLayer from 'ol/layer/Vector'
import OSM from 'ol/source/OSM'
import TileWMS from 'ol/source/TileWMS'
import ImageWMS from 'ol/source/ImageWMS'
import VectorSource from 'ol/source/Vector'
import GeoJSON from 'ol/format/GeoJSON'
import { defaults as defaultControls } from 'ol/control'
import { fromLonLat, transformExtent } from 'ol/proj'
import { bbox as bboxStrategy } from 'ol/loadingstrategy'
import useMapStore from '../../store/mapStore'
import { useViewConfig, useBBExtent } from '../../hooks/useConfig'
import 'ol/ol.css'
import './MapComponent.css'

/**
 * Crea layer OpenLayers da configurazione
 *
 * Sostituisce la logica in maptools.js per creare layer WMS/WFS
 */
function createLayer(layerData) {
  const { id, title, type, references } = layerData

  if (!references) {
    console.warn(`⚠️ Layer "${title}" non ha references`, layerData)
    return null
  }

  const { geoserver, extraParams, type: refType } = references

  try {
    // URL GeoServer (assumiamo localhost per ora, TODO: da config)
    const geoserverUrl = 'http://localhost:8080/geoserver/wms'

    if (type === 'vector' || refType === 'postgis') {
      // Layer vettoriale WFS
      return new VectorLayer({
        title: title,
        source: new VectorSource({
          format: new GeoJSON(),
          url: function(extent) {
            const baseUrl = 'http://localhost:8080/geoserver/wfs'
            const params = new URLSearchParams({
              service: 'WFS',
              version: '1.1.0',
              request: 'GetFeature',
              typename: geoserver,
              outputFormat: 'application/json',
              srsname: 'EPSG:3857',
              bbox: extent.join(',') + ',EPSG:3857'
            })
            // Aggiungi extraParams se presenti
            if (extraParams) {
              Object.entries(extraParams).forEach(([key, value]) => {
                params.append(key, value)
              })
            }
            return `${baseUrl}?${params.toString()}`
          },
          strategy: bboxStrategy
        }),
        zIndex: 100,
        visible: true
      })
    } else if (type === 'raster' || refType === 'wms') {
      // Layer raster WMS
      const params = {
        LAYERS: geoserver,
        TILED: true,
        ...extraParams
      }

      return new TileLayer({
        title: title,
        source: new TileWMS({
          url: geoserverUrl,
          params: params,
          serverType: 'geoserver',
          transition: 0
        }),
        zIndex: 50,
        visible: true
      })
    }

    console.warn(`⚠️ Tipo layer non supportato: ${type}`)
    return null

  } catch (error) {
    console.error(`❌ Errore creazione layer "${title}":`, error)
    return null
  }
}

/**
 * Componente mappa OpenLayers - React wrapper
 *
 * Questo componente sostituirà progressivamente la logica in app/maptools.js
 *
 * Features da migrare da ExtJS:
 * - Layer management (raster, vector, timeseries)
 * - Controls (zoom, pan, measure, draw)
 * - Interactions (click, hover, select)
 * - Integration con backend PHP
 */
const MapComponentNew = () => {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  // Usa esplicitamente il Map nativo JavaScript, non quello di OpenLayers
  const layersRef = useRef(new (globalThis.Map || window.Map)())
  const [mapReady, setMapReady] = useState(false)

  // Store
  const layers = useMapStore(state => state.layers)
  const layerVisibility = useMapStore(state => state.layerVisibility)
  const setMap = useMapStore(state => state.setMap)

  // Config
  const viewConfig = useViewConfig()
  const bbextent = useBBExtent()

  // Inizializza mappa
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return

    console.log('🗺️ Inizializzando mappa OpenLayers...')

    const map = new OLMap({
      target: mapRef.current,
      layers: [
        // Layer base OSM
        new TileLayer({
          source: new OSM(),
          title: 'OpenStreetMap',
          zIndex: 0
        })
      ],
      view: new View({
        center: fromLonLat([12.5, 42.5]),
        zoom: viewConfig.zoom || 6,
        minZoom: viewConfig.minZoom || 0,
        maxZoom: viewConfig.maxZoom || 19
      }),
      controls: defaultControls({
        attribution: true,
        zoom: true,
        rotate: false
      })
    })

    mapInstance.current = map
    setMap(map)
    setMapReady(true)

    console.info('✅ Mappa OpenLayers inizializzata')

    // Cleanup
    return () => {
      if (mapInstance.current) {
        mapInstance.current.setTarget(null)
        mapInstance.current = null
      }
    }
  }, [])

  // Gestione layer dinamici
  useEffect(() => {
    if (!mapInstance.current || !mapReady) return

    console.log('🔍 Layer effect triggered, layers:', layers.length)

    // Controllo difensivo: verifica che layersRef sia un Map valido
    const JSMap = globalThis.Map || window.Map
    if (!(layersRef.current instanceof JSMap)) {
      console.warn('⚠️ layersRef corrotto, re-inizializzo come Map')
      layersRef.current = new JSMap()
    }

    const map = mapInstance.current

    // Aggiorna visibility dei layer esistenti
    layers.forEach(layerData => {
      const olLayer = layersRef.current.get(layerData.id)
      const isVisible = layerVisibility[layerData.id] ?? false

      if (olLayer) {
        // Layer già esiste, aggiorna solo visibilità
        olLayer.setVisible(isVisible)
        console.info(`🗺️ Layer "${layerData.title}" → ${isVisible ? 'visible' : 'hidden'}`)
      } else if (isVisible) {
        // Layer non esiste e deve essere visibile → crealo
        const newLayer = createLayer(layerData)
        if (newLayer) {
          layersRef.current.set(layerData.id, newLayer)
          map.addLayer(newLayer)
          console.info(`➕ Layer aggiunto: "${layerData.title}"`, layerData)
        }
      }
    })

    // Rimuovi layer che non sono più nella lista
    // Converte Map in array per evitare problemi con forEach
    const currentLayers = Array.from(layersRef.current.entries())
    currentLayers.forEach(([layerId, olLayer]) => {
      if (!layers.find(l => l.id === layerId)) {
        map.removeLayer(olLayer)
        layersRef.current.delete(layerId)
        console.info(`➖ Layer rimosso: ${layerId}`)
      }
    })

  }, [layers, layerVisibility, mapReady])

  return (
    <div className="map-container">
      <div
        ref={mapRef}
        className="map-viewport"
        role="application"
        aria-label="Mappa interattiva"
      />

      {/* Info overlay - da popolare progressivamente */}
      <div className="map-info">
        <div className="map-info-item">
          <strong>Status:</strong> {mapReady ? 'Pronto' : 'Caricamento...'}
        </div>
        <div className="map-info-item">
          <strong>Versione:</strong> OpenLayers 9.0 + React 18
        </div>
      </div>
    </div>
  )
}

export default MapComponentNew
