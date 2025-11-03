/**
 * Utilità per chiamate API al backend PHP
 *
 * Sostituisce le chiamate Ext.Ajax.request() presenti in maptools.js
 *
 * Endpoints principali da /server/:
 * - req.php - richieste dati/features
 * - layertree.php - struttura layer tree
 * - graph.php - grafici time series
 * - print.php - stampa mappa
 * - export.php - esportazione dati
 */

const API_BASE = '/server'

/**
 * Wrapper fetch con gestione errori
 */
async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE}/${endpoint}`

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    return data

  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error)
    throw error
  }
}

/**
 * Carica configurazione custom.json
 * Corrisponde a caricamento config in main.js
 */
export async function loadConfig() {
  try {
    const response = await fetch('/etc/custom.json')
    const config = await response.json()
    return config
  } catch (error) {
    console.error('Errore caricamento config:', error)
    return null
  }
}

/**
 * Carica datasets (layer tree structure)
 * Corrisponde a caricamento datasets in main.js
 */
export async function loadDatasets(locale = 'it') {
  try {
    const response = await fetch(`/etc/datasets_${locale}.json`)
    const datasets = await response.json()
    return datasets
  } catch (error) {
    console.error('Errore caricamento datasets:', error)
    return null
  }
}

/**
 * Richiesta features al backend
 * Corrisponde a chiamate in maptools.js verso req.php
 */
export async function getFeatures(params) {
  return fetchAPI('req.php', {
    method: 'POST',
    body: JSON.stringify(params)
  })
}

/**
 * Carica layer tree dal backend
 */
export async function getLayerTree() {
  return fetchAPI('layertree.php')
}

/**
 * Richiesta dati grafici time series
 * Corrisponde a chiamate verso graph.php
 */
export async function getGraphData(params) {
  return fetchAPI('graph.php', {
    method: 'POST',
    body: JSON.stringify(params)
  })
}

/**
 * Esporta dati
 */
export async function exportData(params) {
  return fetchAPI('export.php', {
    method: 'POST',
    body: JSON.stringify(params)
  })
}

/**
 * Login utente
 * Corrisponde a chiamate in login.js
 */
export async function login(username, password) {
  return fetchAPI('login.php', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  })
}

/**
 * Logout utente
 */
export async function logout() {
  return fetchAPI('logout.php', {
    method: 'POST'
  })
}

export default {
  loadConfig,
  loadDatasets,
  getFeatures,
  getLayerTree,
  getGraphData,
  exportData,
  login,
  logout
}
