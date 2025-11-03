import { useEffect, useState } from 'react'
import { loadConfig, loadDatasets } from '../utils/api'
import useMapStore from '../store/mapStore'

/**
 * Hook per caricare configurazione e datasets
 *
 * Sostituisce il caricamento in main.js:
 * - custom.json (config base)
 * - datasets_*.json (layer tree)
 *
 * @param {string} datasetsFile - Nome file datasets (default: 'test')
 * @param {string} locale - Lingua (default: 'it')
 */
export function useConfig(datasetsFile = 'test', locale = 'it') {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const setConfig = useMapStore(state => state.setConfig)
  const setDatasets = useMapStore(state => state.setDatasets)

  useEffect(() => {
    console.log('🔍 useConfig: Effect avviato')

    async function loadData() {
      try {
        console.log('🔍 useConfig: Inizio caricamento...')
        setLoading(true)

        console.log('🔍 useConfig: Fetching config...')
        const configData = await loadConfig()
        console.log('✅ useConfig: Config ricevuto:', configData)

        console.log(`🔍 useConfig: Fetching datasets_${datasetsFile}.json...`)
        const datasetsResponse = await fetch(`/etc/datasets_${datasetsFile}.json`)
        console.log('✅ useConfig: Response datasets ricevuto, status:', datasetsResponse.status)

        const datasetsData = await datasetsResponse.json()
        console.log('✅ useConfig: Datasets parsed:', datasetsData)

        console.log('🔍 useConfig: Salvando nello store...')
        setConfig(configData)
        setDatasets(datasetsData)
        console.log('✅ useConfig: Store aggiornato')

        setLoading(false)
        console.log('✅ useConfig: Caricamento completato!')
      } catch (err) {
        console.error('❌ useConfig: ERRORE:', err)
        console.error('❌ useConfig: Stack:', err.stack)
        setError(err.message)
        setLoading(false)
      }
    }

    loadData()
  }, [datasetsFile, locale])  // RIMOSSO setConfig e setDatasets dalle dipendenze!

  return { loading, error }
}

/**
 * Hook per accedere ai base layers
 */
export function useBaseLayers() {
  const config = useMapStore(state => state.config)
  return config?.baseLayers || []
}

/**
 * Hook per accedere ai datasets (layer tree)
 */
export function useDatasets() {
  const datasets = useMapStore(state => state.datasets)
  return datasets || []
}

/**
 * Hook per accedere alla view config
 */
export function useViewConfig() {
  const config = useMapStore(state => state.config)
  return config?.view || { zoom: 6, minZoom: 0, maxZoom: 19 }
}

/**
 * Hook per accedere al bounding box
 */
export function useBBExtent() {
  const config = useMapStore(state => state.config)
  return config?.bbextent || null
}
