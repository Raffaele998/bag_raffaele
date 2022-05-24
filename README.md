# README #

MTE è una web-app GIS che consente di visualizzare e navigare dati geografici di tipo ***raster***; ***vettoriali*** e ***serie temperali***.
Di seguito vengono riportate le istruzione dei due principali file di configuarzione dell'applicazione:
- **custom.json***
- ***datasets.json***.
----------------

# custom.json Doc

# [**Table of contents**](#table-of-contents)

<details><summary><b>bingkey: string</b></summary>

* [**`bingkey`: string**](#bingkey-string)

</details>

<details><summary><b>baseLayers</b></summary>

* [**`baseLayers`: array**](#baselayers-array)

    * [`type`: string](#type-string)
    * [`imagerySet`: string](#imageryset-string)
    * [`title`: string](#title-string1)
    * [`visible`: boolean](#visible-boolean)
    * [`disabled`: boolean](#disabled-boolean1)

</details>infoInWindow

<details><summary><b>bbextent</b></summary>

* [**`bbextent`: object**](#bbextent-object)

    * [`left`: number](#left-number)
    * [`bottom`: number](#bottom-number)
    * [`right`: number](#right-number)
    * [`top`: number](#top-number)

</details>

* [**`opacita` (?): number**](#opacita-number)

* [**`view`: object**](#view-object)

    * [`zoom`: number](#zoom-number)
    * [`minZoom`: number](#minzoom-number)
    * [`maxZoom`: number](#maxzoom-number)

* [**`drawGeometry`: string**](#drawgeometry-string)

* [**`userGeometrySave`: object**](#usergeometrysave-object)

    * [`remote`: boolean](#remote-boolean1)
    * [`url`: string](#url-string1)
    * [`params`: object](#params-object1)

* [**`userGeometryDelete`: object**](#usergeometrydelete-object)

    * [`remote`: boolean](#remote-boolean2)
    * [`url`: string](#url-string2)
    * [`params`: object](#params-object2)

* [**`button`: object**](#button-object)

    * [`icon`: boolean](#icon-boolean1)
    * [`text`: boolean](#text-boolean1)
    * [`iconAlign`: string](#iconalign-string1)
    * [`textAlign`: string](#textalign-string1)
        * [`icon`: boolean](#icon-boolean2)
        * [`text`: boolean](#text-boolean2)
        * [`iconAlign`: string](#iconalign-string2)
        * [`textAlign`: string](#textalign-string2)

* [**`tracking`: object**](#tracking-object)

    * [`disabled`: boolean](#disabled-boolean2)
    * [`hidden`: boolean](#hidden-boolean1)

* [**`print`: object**](#print-object)

* [**`usepaging`: boolean**](#usepaging-boolean)

* [**`layout`: object**](#layout-object)

    * [`language`: string](#language-string)
    * [`width`: number, string](#width-number-string1)
    * [`title`: string](#title-string2)
    * [`infosInSouth`: boolean](#infosInSouth)
    * [`north`, `south`: object](#north-south-object)
        
        * [`height`: number, string](#height-number-string)
        * [`collapsible`: boolean](#collapsible-boolean1)
        * [`collapsed`: boolean](#collapsed-boolean1)

    * [`east`, `west`: object](#east-west-object)
        * [`title`: string](#title-string3)
        * [`width`: number, string](#width-number-string2)
        * [`collapsible`: boolean](#collapsible-boolean2)
        * [`collapsed`: boolean](#collapsed-boolean2)
        * [`hidden`: boolean](#hidden-boolean2)
        * [`icon`: string](#icon-string)
        * [`iconCls`: string](#iconcls-string)

* [**`pluginTitle`: object**](#plugintitle-object)

* [**`header`,`footer` : object**](#header-footer-object)

    * [`left`, `right` : array](#left-right-array)

        * [`image` : string](#image-string)
        * [`url` : string](#url-string3)


* [**`geoserver`: object**](#geoserver-object)

    * [`url`: string](#url-string4)
    * [`urlsrv`: string](#urlsrv-string)
    * [`printUrl`: string](#printurl-string)
    * [`defaultWorkspace`: string](#defaultworkspace-string)

* [**`userprj`: array**](#userprj-array)

    * [`srs`: string](#srs-string)
    * [`def`: string](#def-string)
    * [`enabled`: boolean](#enabled-boolean)

* [**`skipGetCapabilities`: boolean**](#skipgetcapabilities-boolean)

* [**`graph`: object**](#graph-object)

    * [`colors`: array](#colors-array)

* [**`more-params`**]

    * [`infoInWindow`: boolean**](#enabled-boolean)
    * [`timeNavigator`: boolean**](#enabled-boolean)
    * [`tabLegend`: boolean**](#enabled-boolean)

------

<br>
<br>
<br>
<br>

------

# **Documentation**: ***custom.json***

<br>

Opzioni generali per la configurazione del MTE.

Si possono definire i layers di base e il layout delle diverse aree dell'applicazione.

<br>

------

<div id='bingkey-string' />

## `bingkey`: string 

Chiave di autenticazione per le Mappe Bing.

```json
{
  "bingKey":"AkakbAJ8Rv9M5qxPXcTjraIU3gWVCMTBIbu7G1KyAQYrCqgEwjlVIHIBvlEYbBez"
}
```

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>


------

<div id='baselayers-array' />

## `baseLayers`: array

Definisce le proprietà relative ai layers di base presenti nella struttura ad albero nel pannello sinistro dell'applicazione (Left Panel).  

```json
"baseLayers":[
    {   
        "type":"Bing",
        "imagerySet":"AerialWithLabels",
        "visible":false,
        "title":"Bing Aerial (with labels)",
        "disabled":false
    }
]
```
<div id='type-string' />

* ### `type`: string  

    Tipo di mappa.

    Possibili valori:  

    * `"Bing"`: Mappe di Bing;

    * `"OSM"`: Mappe di Open Street Map.

<div id='imageryset-string' />

* ### `imagerySet`: string  

    Solo se `"type": "Bing"`.  
    Tipo di layer della mappa che viene visualizzato nel Mapviewer.  

    Possibili valori:

    * `"Aerial"`: immagini aeree.

    * `"AerialWithLabels"` (Sconsigliato): immagini aeree con sovrapposizione di un layer che mostra le strade con relative etichette, usando lo static tile service. Per le nuove applicazioni è consigliato l'uso del layer `AerialWithLabelsOnDemand`.

    * `"AerialWithLabelsOnDemand"`: immagini aeree con sovrapposizione di un layer che mostra le strade con relative etichette, usando il dynamic tile service.

    * `"Birdseye"`: immagini che mostrano la vista a volo d'uccello (Bird’s eye view) con un angolo obliquo.

    * `"BirdseyeWithLabels"`: immagini che mostrano la vista a volo d'uccello (Bird’s eye view) con strade e relative etichette sovrapposte.

    * `"BirdseyeV2"`: seconda generazione di immagini che mostrano la vista a volo d'uccello (Bird’s eye view) con un angolo obliquo.

    * `"BirdseyeV2WithLabels"`: seconda generazione di immagini che mostrano la vista a volo d'uccello (Bird’s eye view), con un angolo obliquo, con strade e relative etichette sovrapposte.

    * `"CanvasDark"`: versione scura della mappa stradale.

    * `"CanvasLight"`: versione più chiara della mappa stradale.

    * `"CanvasGray"`: versione in scala di grigi della mappa stradale.

    * `"Road"`(Sconsigliato): immagini vettoriali di strade attraverso una mappa statica.

    * `"RoadOnDemand"`: immagini vettoriali di strade attraverso una mappa dinamica.

    * `"Streetside"`: immagini che mostrano la Street view.

<div id='title-string1' />

* ### `title`: string  

    Nome dello specifico layer mostrato nel Left Panel.

<div id='visible-boolean' />

* ### `visible`: boolean  

    Indica se il layer deve essere visibile nel MapViewer nello stato iniziale.

<div id='disabled-boolean1' />

* ### `disabled`: boolean  

    Indica se il layer deve essere nascosto dalla struttura ad albero.  

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='bbextent-object' />

## `bbextent`: object

```json
"bbextent":{
    "left":16215455.97,
    "bottom":-4184812.24,
    "right":16281976.99,
    "top":-4094613.97
}
```

<div id='left-number' />

* ### `left`: number

    Definisce l'estensione sinistra del Mapviewer. Sistema di riferimento: EPSG:3857.

<div id='bottom-number' />

* ### `bottom`: number  

    Definisce l'estensione inferiore del Mapviewer. Sistema di riferimento: EPSG:3857.

<div id='right-number' />

* ### `right`: number  

    Definisce l'estensione destra del Mapviewer. Sistema di riferimento: EPSG:3857.

<div id='top-number' />

* ### `top`: number  

    Definisce l'estensione superiore del Mapviewer. Sistema di riferimento: EPSG:3857.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='opacita-number' />

## `opacita` (?): number

Opacità della mappa.

```json
"opacita":0.75
```
<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='view-object' />

## `view`: object

Non in uso. Vedi line 339 di *maptools.js*.

```json
"view":{
    "zoom":15,
    "minZoom":0,
    "maxZoom":19
}
```

<div id='zoom-number' />

* ### `zoom`: number

    Zoom di default della mappa all'atto del caricamento. (?)

<div id='minzoom-number' />

* ### `minZoom`: number

    Minimo zoom possibile della mappa. (?)

<div id='maxzoom-number' />

* ### `maxZoom`: number

    Massimo zoom possibile della mappa. (?)

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='drawgeometry-string' />

## `drawGeometry`: string

Tipo di geometria che può essere disegnata di default sulla mappa cliccando sul tasto *"Disegna"* nella Toolbar.

```json
"drawGeometry":"Polygon"
```

Possibili valori:

* `"Point"`;
* `"LineString"`;
* `"LinearRing"`;
* `"Polygon"`;
* `"MultiPoint"`;
* `"MultiLineString"`;
* `"MultiPolygon"`;
* `"GeometryCollection"`;
* `"Circle"`.  

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='usergeometrysave-object' />

## `userGeometrySave`: object

Definisce le proprietà per il salvataggio della geometria.

```json
"userGeometrySave":{
    "remote":false,
    "url":"plugins/landsupport/landsupport.php",
    "params":{
        "act":"usergeom",
        "sub":"create"
    }
}
```

<div id='remote-boolean1' />

* ### `remote`: boolean

    Indica se il dato deve essere salvato in remoto.

<div id='url-string1' />

* ### `url`: string

    Url chiamato per il salvataggio dei dati.

<div id='params-object1' />

* ### `params`: object

    Parametri usati per il salvataggio dei dati in remoto (devono essere settati per il caso specifico).

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='usergeometrydelete-object' />

## `userGeometryDelete`: object

Definisce le proprietà per la cancellazione della geometria.

```json
"userGeometryDelete":{
    "remote":false,
    "url":"plugins/landsupport/landsupport.php",
    "params":{
        "act":"usergeom",
        "sub":"deleteUL"
    }
}
```

<div id='remote-boolean2' />

* ### `remote`: boolean

    Indica se il dato deve essere cancellato in remoto.

<div id='url-string2' />

* ### `url`: string

    Url chiamato per la cancellazione dei dati.

<div id='params-object2' />

* ### `params`: object

    Parametri usati per la cancellazione dei dati in remoto (devono essere settati per il caso specifico).

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='button-object' />

## `button`: object

Definisce le proprietà del testo e delle icone per i bottoni presenti nella Toolbar.

```json
"button":{
    "icon":true,
    "text":true,
    "iconAlign":"left",
    "textAlign":"center",
    "menu":{
        "icon":true,
        "text":true,
        "iconAlign":"left",
        "textAlign":"center"
    }
}
```

<div id='icon-boolean1' />

* ### `icon`: boolean  

    Indica se mostrare l'icona all'interno dei bottoni.

<div id='text-boolean1' />

* ### `text`: boolean

    Indica se mostrare il testo all'interno dei bottoni.

<div id='iconalign-string1' />

* ### `iconAlign`: string

    Allineamento dell'icona all'interno dei bottoni.

<div id='textalign-string1' />

* ### `textAlign`: string

    Allineamento del testo all'interno dei bottoni.

<div id='menu-object' />

* ### `menu`: object

    Definisce le proprietà del testo e delle icone degli elementi del menù aperto all'atto del click su un bottone della Toolbar.

    <div id='icon-boolean2' />

    * #### `icon`: boolean  

        Indica se mostrare l'icona per gli elementi del menù.

    <div id='text-boolean2' />

    * #### `text`: boolean

        Indica se mostrare il testo per gli elementi del menù.

    <div id='iconalign-string2' />

    * #### `iconAlign`: string

        Allineamento dell'icona all'iterno del menù.

    <div id='textalign-string2' />

    * #### `textAlign`: string

        Allineamento del testo all'interno del menù.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='tracking-object' />

## `tracking`: object

Proprietà del tasto *"Tracking"* presente nella Toolbar.

```json
"tracking":{
    "disabled": false,
    "hidden":false
}
```

<div id='disabled-boolean2' />

* ### `disabled`: boolean

Indica se il tasto deve essere disabilitato.

<div id='hidden-boolean1' />

* ### `hidden`: boolean

Indica se il tasto deve essere mostrato.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='print-object' />

## `print`: object

Questa funzionalità non è in uso.

```json
"print":{
    "disabled": true,
    "hidden":true,
    "dpi": 150,
    "dpiList":[
        {"value":75, "description":"75 dpi"},
        {"value":150, "description":"150 dpi"},
        {"value":300, "description":"300 dpi"}
    ],
    "printProfile": "BagA4Landscape",
    "printProfiles":[
        {   "name":"BagA4Portrait",
            "title":"A4 portrait"
        },{
            "name":"BagA4Landscape",
            "title":"A4 landscape"
        }
    ]
}
```

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='usepaging-boolean' />

## `usepaging`: boolean

Definisce la modalità di visualizzazione della tabella degli attributi nella'area inferiore della pagina (Table/Chart viewer):

* se è `false`, la tabella viene visualizzata con un scroll infinito;
* se è `true`, la tabella viene visualizzata per pagine.

```json
"usepaging":false
```

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='layout-object' />

## `layout`: object

Definisce le proprietà del layot della differenti aree dell'applicazione.

Gli oggetti `north`, `south`, `east`, `west` indicano rispettivamente le proprietà del pannello superiore, inferiore, destro e sinistro.

```json
"layout":{
    "language":"en",
    "width": 1000, 
    "title":"MTE - COALA DEMO",
    "infosInSouth":true,
    "north": {
        "height": 0,
        "collapsible": true
    },
    "south": {
        "height": 0,
        "collapsible": false
    },
    "east": {
        "title":"Header definition in custom.js",
        "width": "0",
        "collapsible": true,
        "collapsed":true,
        "hidden":false
    },
    "west": {
        "title":"Layers",
        "icon": "",
        "iconCls": "",
        "width": "25%",
        "collapsible": true,
        "collapsed": false
    }
}
```

<div id='language-string' />

* ### `language`: string

    Definisce la lingua impostata di default.

<div id='width-number-string1' />

* ### `width`: number

    Non in uso.

<div id='title-string2' />

* ### `title`: string

    Titolo dell'applicazione mostrato sulla scheda del browser.

<div id='infosInSouth' />

* ### `infosInSouth`: boolean

    **true** per mostrare tabella degli attributi e grafici nell&apos;area _south_ (opzione di default), **false** per mostrarla nell&apos;area _center_ sotto la mappa.

<div id='north-south-object' />

* ### `north`, `south`: object  

    <div id='height-number-string' />

    * #### `height`: number, string  

        Altezza del pannello.  

        Per l'oggetto `north`, se `height` è 0 (number), il pannello viene nascosto.

        Per l'oggetto `south`, se `height` è 0 (number), usa le impostazioni di default (`"height": 300`), altrimenti usa le impostazioni settate.

        Possibili valori:  

        * `number`: l'altezza è in pixel;  
        * `string`: l'altezza è una percentuale (es. "25%").

    <div id='collapsible-boolean1' />

    * #### `collapsible`: boolean  

        Indica la possibilità di chiudere il pannello.

    <div id='collapsed-boolean1' />  

    * #### `collapsed`: boolean  

        Indica se il pannello è chiuso nello stato iniziale.

<div id='east-west-object' />

* ### `east`, `west`: object

    <div id='title-string3' />

    * #### `title`: string

        Nome del pannello mostrato nell'applicazione.

    <div id='width-number-string2' />

    * #### `width`: number, string  

        Larghezza del pannello.  

        Per l'oggetto `west`, se `width` è "0" (string), il sistema usa le impostazioni di default; altrimenti, usa le impostazioni settate.  

        Possibili valori:

        * `number`: la larghezza è in pixel;  
        * `string`: la larghezza è una percentuale (es. "25%").

    <div id='collapsible-boolean2' />

    * #### `collapsible`: boolean  

        Indica la possibilità di chiudere il pannello.

    <div id='collapsed-boolean2' />  

    * #### `collapsed`: boolean  

        Indica se il pannello è chiuso nello stato iniziale.

    <div id='hidden-boolean2' /> 

    * #### `hidden`: boolean 

        Indica se il pannello deve essere nascosto.

        Solo per l'oggetto `east`.
      
    <div id='icon-string' />

    * #### `icon`: string  

        Url dell'icona fisica.

    <div id='iconcls-string' />

    * #### `iconCls`: string  

        Classe CSS dell'icona.

        Solo per l'oggetto `west`.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='plugintitle-object' />

## `pluginTitle`: object

Non in uso.  

```json
"pluginTitle":{
    "east":""
}
```

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='header-footer-object' />

## `header`, `footer`: object

Proprietà dell'header e del footer nella schermata di accesso.  

```json
"header":{
    "left":[
    ],
    "right":[
        {
            "image":"logo_aries.jpg",
            "url":"http://www.ariespace.com/"
        }
    ]
}
 "footer":{
    "left":[

    ],
    "right":[
        {
            "image":"logo_aries.jpg",
            "url":"http://www.ariespace.com/"
        }
    ]
}
```

<div id='left-right-array' />

* ### `left`, `right` : array.<*object*>

    <div id='image-string' />

    * #### `image`: string  

        Nome dell'icona fisica che viene mostrata a sinistra/destra dell'header.

    <div id='url-string3' />

    * #### `url`: string  

        Url aperto all'atto del click sull'icona definita in `image`.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='geoserver-object' />

## `geoserver`: object

Informazioni per lo scambio di dati con geoserver.

```json
"geoserver":{
    "url":"http://188.213.169.177/geoserver/wms",
    "urlsrv":"http://188.213.169.177/geoserver/wms",
    "printUrl":"",
    "defaultWorkspace":"coala"
}
```

<div id='url-string4' />

* ### `url`: string

    Url di geoserver lato client.

<div id='urlsrv-string' />

* ### `urlsrv`: string

    Url di geoserver lato server.

<div id='printUrl-string' />

* ### `printUrl`: string

    Server di stampa.

<div id='defaultWorkspace-string' />

* ### `defaultWorkspace`: string

    Wokspace di default dell'app.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='userprj-array' />

## `userprj`: array

Proiezioni che vengono aggiunte al sistema.

```json
"userprj":[
    {
        "srs": "EPSG:4326",
        "def": "+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs "
    },
    {
        "srs": "EPSG:32755",
        "def": "+proj=utm +zone=55 +south +datum=WGS84 +units=m +no_defs"
    },
    {
        "srs": "EPSG:4258",
        "def": "+proj=longlat +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +no_defs"
    },
    {
        "srs": "EPSG:32630",
        "def": "+proj=utm +zone=30 +datum=WGS84 +units=m +no_defs"
    },
    {
        "srs": "EPSG:32633",
        "def": "+proj=utm +zone=33 +datum=WGS84 +units=m +no_defs"
    },
    {
        "srs": "EPSG:3035",
        "def": "+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +units=m +axis=neu +no_defs"
    },
    {
        "srs": "EPSG:3004",
        "def": "+proj=tmerc +lat_0=0 +lon_0=15 +k=0.9996 +x_0=2520000 +y_0=0 +ellps=intl +units=m +no_defs"
    },
    {
        "srs": "EPSG:3857",
        "def": "+proj=merc +a=6378137 +b=6378137 +lat_ts=0.0 +lon_0=0.0 +x_0=0.0 +y_0=0 +k=1.0 +units=m +nadgrids=@null +wktext  +no_defs"
    }
]
```

<div id='srs-string' />

* ### `srs`: string

    Codice Spaced Repetition System.

<div id='def-string' />

* ### `def`: string

    Definizione del sistema di riferimento PRJ4.

<div id='enabled-boolean' />

* ### `enabled`: boolean

    Abilita la proiezione in un (?) menù a tendina sul sistema.

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='skipgetcapabilities-boolean' />

## `skipGetCapabilities`: boolean

Indica se è abilitato il tasto *"Zoom sul Layer"* quando viene selezionato un layer.

Se è `true` il tasto è inattivo, e viceversa.

```json
"skipGetCapabilities":false
```

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='graph-object' />

## `graph`: object

Proprietà del grafico delle serie temporali che viene mostrato nel Table/Chart viewer.

`width`, `height`, `style` non vengono usati per settare il tipo di grafico per ogni layer.

Per le altre caratteristiche del grafico consultare il file *datasets.json*.

```json
"graph": {
    "width": 0,
    "height": 0,
    "style": "line",
    "colors": ["#d43c39","#277aa6","#87a453","#2e9689","#d97721","#c5447d","#3366a5"]
}
```

<div id='colors-array' />

* ### `colors`: array

    Sequenza di colori che definiscono, sul grafico, i punti selezionati sulla mappa. Una volta usati tutti i colori, il sistema ritorna al primo colore della sequenza.

------

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

<div id='more-params'/>
 
 ## `Ulteriori parametri`

 Ulteriori parametri non obbligatori sono:

 * ### `infoInWindow`: boolean

    Se settato *true* mostra l&apos;info dell&apos;interrogazione di un layer in una finestra anzicch&egrave; nell&apos;area in basso.
    Valore di default: ***false***.

* ### `timeNavigator`: boolean

    Se settato *true* per la navigazione temporale delle mappe vine utilizzato il **time navigator** in una finestra e non sulla *toolbar* della mappa.
    Valore di default: ***false***.

* ### `tabLegend`: boolean

    Se settato *false* le leggende non vengono visualizzate nel *tab* delle leggende ma in un pannello al disotto dell&apos;albero dei *layers*.
    Valore di default: ***true***.

----

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

# datasets.json Doc

# [**Table of contents**](#table-of-contents)

* [`name`: string](#name-string1)

* [`title`: string](#title-string1)

* [`expanded`: boolean](#expanded-boolean)

* [`items`: array](#items-array)
  
  * [`name`: string](#name-string2)
  
  * [`title`: string](#title-string2)
  
  * [`type`: string](#type-string1)
  
  * [`menu`: array](#menu-array)
  
  * [`tools`: array](#tools-array)
  
  * [`date`: array](#date-array)
  
  * [`visibility`: boolean](#visibility-boolean)
  
  * [`default`: boolean](#default-boolean)
  
  * [`group`: string (?)](#group-string)
  
  * [`groupTitle`: string (?)](#grouptitle-string)
  
  * [`groupExpanded`: boolean (?)](#groupexpanded-boolean)
  
  * [`actioncolumn`: array (?)](#actioncolumn)
  
  * [`tsactioncolumn`: array (?)](#tsactioncolumn)
  
  * [`toolbar`: array (?)](#toolbar)
  
  * [`tstoolbar`: array (?)](#tstoolbar)

  * [`toolAction`: object](#toolAction)
  
  * [`grid`: object](#grid)
  
  * [`edit`: object](#edit)
  
  * [`allDate`: array (?)](#alldate)
  
  * [`titlePrefix`: string (?)](#titleprefix)
  
  * [`titleSuffix`: string (?)](#titlesuffix)
  
  * [`timeGroup`: string (?)](#timegroup)
  
  * [`icon`: string (?)](#icon-string)
  
  * [`hidden`: boolean (?)](#hidden-boolean)
  
  * [`um`: string (?)](#um-string1)
  
  * [`chartMode`: string (?)](#chartmode)
  
  * [`chartNavigator`: string (?)](#chartNavigator)
  
  * [`rangeSelected`: integer (?)](#rangeSelected)
  
  * [`references`: object](#references-object)
    
    * [`geoserver`: string](#geoserver-string)
    * [`geoserverurl`: string](#geoserverurl-string)
    * [`styleUrl`: string](#styleurl-string)
    * [`type`: string](#type-string2)
    * [`datum`: string](#datum-string)
    * [`fidfield`: string](#fidfield-string)
    * [`idfield`: string](#idfield-string)
    * [`precalculated`: boolean](#precalculated-boolean)
    * [`projection`: string](#projection-string)
    * [`geoserverurlsrv`: string (?)](#geoserverurlsrv-string)
    * [`extraParams` (?)](#extraparams)
    * [`extraStyles`: vector of string or object](#extrastyles-vector-string)
    * [`cors`: string|null|undefined](#cors)
  
  * [`chart`: string](#chart-string1)
  
  * [`bounds`: array](#bounds-array1)
  
  * [`decimalPrecision`: integer](#decimalPrecision-integer1)
  
  * [`graphParams`: object](#graphparams-object)
    
    * [`yaxis`: array](#yaxis-array)
      
      * [`name`: string](#name-string3)
      * [`um`: string](#um-string2)
      * [`title`: string](#title-string3)
      * [`position`: string](#position-string)
      * [`bounds`: array](#bounds-array2)
    
    * [`charts`: array](#charts-array)
      
      * [`layer`: string](#layer-string)
      * [`chart`: string](#chart-string2)
      * [`yaxis`: string](#yaxis-string)
      * [`dashStyle`: string](#dashstyle-string)

------

<br>
<br>
<br>
<br>

------

# **Documentation**: ***datasets.json***

<br>

Opzioni per la configurazione dei diversi layers, raster e vettoriali, che vengono visualizzati nel pannello sinistro (Left Panel) dell'applicazione e dei relativi grafici delle serie temporali mostrati nel pannello inferiore (Table/Chart Viewer) della stessa.

<br>

------

<div id='name-string1' />

## `name`: string

Valore univico che identifica ciascun gruppo di layers (primo livello o ramo dell'albero) mostrato del Left Panel.

```json
{
  "name": "generali"
}
```

------

<div id='title-string1' />

## `title`: string

Nome di uno specifico gruppo di layers che viene mostrato nel Left Panel.

```json
{
  "title": "Vector Data"
}
```

------

<div id='expanded-boolean' />

## `expanded`: boolean

Indica se lo specifico gruppo di layers è aperto nello stato iniziale, in modo da mostrare i layers collegati ad esso.

```json
{
  "expanded": false
}
```

------

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='items-array' />

## `items`: array.<*object*>

Tale oggetto definisce le proprietà di ciascun layer (foglia dell'albero) del Left Panel.

```json
"items": [
    { "name": "parcels",
        "title": "Parcels",
        "type": "vector",
        "menu": [],
        "tools" : [ "info", "attributesT", "ZSVector","downloadlayer"],
        "visibility": true,
        "default": true,
        "references": {
            "geoserver": "coala:parcels",
            "type": "postgis",
            "datum": "parcels",
            "fidfield": "gid",
      "idfield": "gid",
            "precalculated": false
        }
    }
]
```

<div id='name-string2' />

* ### `name`: string
  
    Valore univico che identifica ciascun layer (foglia dell'albero) del Left Panel.

<div id='title-string2' />

* ### `title`: string
  
    Nome del layer mostrato nel Left Panel.

<div id='type-string1' />

* ### `type`: string
  
    Tipo di layer.
  
    Possibili valori:
  
  * `"vector"`;
  
  * `"raster"`;
  
  * `"tsvector"`;
  
  * `"tsraster"`.
    
    Default a `"raster"`.

<div id='menu-array' />

* ### `menu`: array
  
    Non in uso.

<div id='tools-array' />

* ### `tools`: array.<*string*>
  
    Abilita i tasti nella Toolbar e le funzionalità per lo zonal statistics quando vengono inseriti, all'interno di tale array, uno o più dei seguenti valori:
  
    `info`: abilita il tasto *"Info"* della Toolbar;  
    `infoT`: abilita il tasto *"Serie temporale"* della Toolbar;
    `attributesT`: abilita il tasto *"Tabella degli attributi"* della Toolbar;  
    `timetools`: abilita il tasto *"Time tools"* della Toolbar;  
    `downloadlayer`: abilita il tasto *"Download"* della Toolbar;  
    `deleteUL`: abilita il tasto *"Elimina layer utente"* della Toolbar;  
    `ZSVector`: permette di effettuare lo zonal statistics rispetto lo specifico layer vettoriale;
    `ZSRaster`: permette di effettuare lo zonal statistics rispetto lo specifico raster. In questo modo, tale raster viene mostrato nel menù a tendina presente sopra la tabella degli attributi del layer vettoriale selezionato per lo zonal statistics.

<div id='date-array' />

* ### `date`: array.<*string*>
  
  Date per cui è possibile visualizzare sul grafico, mostrato nel Table/Chart Viewer, le serie temporali dello specifico layer.
  
  Questo array è presente se `items.type: "tsraster"` oppure `items.type: "tsvector"`.
  
  Di seguito un caso per cui nell'array `items` è presente l'array `date`.
  
  ```json
  "items": [
      { "name": "jrc_",
        "title": "Irrigated area",
        "type": "tsraster",
        "menu": [],
        "tools": ["info", "timetools"],
        "date": [
            "20190903","20190915","20190918","20190928","20190930",
            "20191003","20191010","20191013","20191015","20191018",
            "20191020","20191023","20191028","20191104","20191107",
            "20191112","20191114","20191117","20191119","20191122",
            "20191124","20191127","20191129","20191204","20191209",
            "20191212","20191214","20191217","20191222","20191224",
            "20191227","20200101","20200103","20200108","20200111",
            "20200113","20200116","20200118","20200121","20200126",
            "20200131","20200205","20200210","20200212","20200215",
            "20200217","20200220","20200222","20200225","20200227",
            "20200301","20200306","20200308","20200311","20200313",
            "20200316","20200318","20200321","20200323","20200326",
            "20200331","20200405","20200412","20200415","20200417",
            "20200505","20200510","20200512","20200515","20200520"
          ],
        "visibility": false,
        "default": true,
        "chart": "line",
        "bounds": [0, 1]
    }
  ]
  ```

------

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='visibility-boolean' />

* ### `visibility`: boolean
  
    Indica se il layer deve essere attivato, quindi visibile sulla mappa, allo stato iniziale.
  
    Default a `false`.
  
  ```json
  {
    "visibility": false
  }
  ```

<div id='default-boolean' />

* ### `default`: boolean
  
    Indica se il layer deve essere visibile nell'albero dei layers presente nel Left Panel.
  
    Se è `true`, si attiva il flag *"In Layer Tree"* nel tab *"Preferences"* del Left Panel.
  
    Default a `true`.
  
  ```json
  {
    "default": true
  }
  ```
  
  <div id='group-string' />

* ### `group`: string

<div id='grouptitle-string' />

* ### `groupTitle`: string

<div id='groupExpanded-boolean' />

* ### `groupexpanded`: boolean

<div id='actioncolumn-boolean' />

* ### `actioncolumn`: array
  
  Action column da utilizzare nella tabella degli attributi dello specifico vettoriale.
  Ogni elemento del vettore deve essere del tipo:
  * name: 'identificativo dell&apos;azione';
  * title: 'tooltip dell&apos;icona';
  * icon: 'css class per l&apos;icona':
  * action: plugins.(nome del plugin da usare).(nome del metodo del plugin da usare).
    Al plugin verranno passati i parametri:
  * lay: nome del layer (string);
  * record: il record della riga della tabella;
  * custom: {refreshStore:grid.store}

<div id='tsactioncolumn-array' />

* ### `tsactioncolumn`: array
  
  Action column da mettere nella tabella degli attributi dei tsvector vedi ANAS
  Ogni elemento del vettore deve essere del tipo:
  * name: 'identificativo dell&apos;azione';
  * title: 'tooltip dell&apos;icona';
  * icon: 'css class per l&apos;icona':
  * action: plugins.(nome del plugin da usare).(nome del metodo del plugin da usare).
    Al plugin verranno passati i parametri:
  * lay: nome del layer (string);
  * record: il record della riga della tabella;
  * custom: {refreshStore:grid.store}

<div id='toolbar-array' />

* ### `toolbar`: array
  
  Array di "button" extjs da mettere nella toolbar della tabella degli attributi di un layer vettoriale.
  * name: 'identificativo dell&apos;azione';
  * title: 'testo del bottone';
  * icon: 'css class per l&apos;icona':
  * action: plugins.(nome del plugin da usare).(nome del metodo del plugin)
    Al plugin verranno passati i parametri:
  * lay: nome del layer (string);
  * record: il record della riga della tabella;

<div id='tstoolbar-array' />

* ### `tstoolbar`: array
  
  Array di "button" extjs da mettere nella toolbar della tabella degli attributi di un layer vettoriale.
  * name: 'identificativo dell&apos;azione';
  * title: 'testo del bottone';
  * icon: 'css class per l&apos;icona':
  * action: plugins.(nome del plugin da usare).(nome del metodo del plugin)
    Al plugin verranno passati i parametri:
  * lay: nome del layer (string);
  * record: il record della riga della tabella;

<div id='toolActions />

* ### `goolActions` : object

  &Egrave; un oggetto che consente ad un plugin di sostituire &apos;l&apos;azione dell&apos;info.
  Esempio:
  ```json
  "toolActions":{
    "info": "plugins.infoimage.info"
  }
  ```


<div id='grid' />

* ### `grid` : object
  
  &Egrave; un oggetto nel quale vengono descritte alcune caratteristiche della tabella degli attributi. Ovviamente il layer deve essere di tipo vettoriale e deve essere possibile mostrare la tabella degli attributi.
  L&apos;oggetto &egrave; del tipo:
  
  ```json
  "grid": {
    "fields": [
      {"dataIndex":"gid","text":"GID","hidden":false, "editable":false},
      {"dataIndex":"comune","text":"Codice Comune","hidden":false, "editable":false},
      {"dataIndex":"foglio","text":"Foglio","hidden":false, "editable":false},
      {"dataIndex":"mappale","text":"Particella","hidden":false, "editable":false},
      {"dataIndex":"livello_name","text":"Livello","hidden":false, "editable":true,"editMode":"combo"},
      {"dataIndex":"livello_id","text":"Livello","hidden":true, "editable":false,"editMode":"combo"},
      {"dataIndex":"livello","text":"Livello","hidden":false, "editable":true},
      {"dataIndex":"cancellato","text":"Cancellato","hidden":false, "editable":false,"delfield":true}
    ]
  }
  ```
  
  * ### `fields`: array of objects
    
    * ### dataIndex: string
      
      Il campo restituito del servizio VFS;
    
    * ### text: string
      
      Il testo del campo da mostrare nella tabella degli attributi;
    
    * ### hidden: boolean
      
      Se valorizzato con *true* il campo risulter&agrave; nascosto (potr&agrave; essere mostrato da interfaccia);
    
    * ### editable: boolean
      
      Se valorizzato con *true* compari&agrave; nella colonna delle azioni un pulsante tramite il quale si aprir&agrave; un form per la modifica dello stesso.
    
    * ### delfield: boolean
      
      Il campo che, eventualmente, deve essere usato per "cancellare" virutalmente il record. Il campo deve essere un buleano, valorizzato con *true* per cancellare il record e deve essere correttamente pubblicato il dato in modo che non visualizzi i record con questo campo settato a true. Se più di un campo viene ad avere delfield:true solo il primo sar&agrave; usato.
    
    * ### editMode: string
      
      Valori possibili "combo". Il dataIndex **deve essere nella forma**: nomecampo**_name** e **deve essere presente un ulteriore campo con dataIndex nella forma**: nomecampo**_id**. Il secondo campo **non deve essere editabile** ed eventualmente pu&ograve; essere hidden (nascosto).
      
      **ATTENZIONE**
      I campi che si vogliono far editare devono essere nella tabella indicata nel campo **datum** **e non di una eventuale tebella ad esso joinata**. La tabella indicata nel campo **datum** non dovr&agrave; essere una **vista**.

<div id='edit'/>

* ### `edit` : object
  
  Abilita la possibilità di aggiungere ad un vettoriale un record con una geometria disegnata su mappa (con lo strumento disegna?). L'oggetto ha i seguenti parametri:
  * editable: boolean (true o false);
  * drawGeometry:["geometry type"];
  * add plugin.method usato per aggiungere la geometria (standard.vector.add, metodo del plugin standard vector).
    Es.
    
    ```json
    "edit": {
    "editable":true,
    "drawGeometry":["Point"],
    "add": "standard.vector.add"
    }
    ```

<div id='alldate-array' />

* ### `allDate`: array

<div id='titleprefix-string' />

* ### `titlePrefix`: string

<div id='titlesuffix-string' />

* ### `titleSuffix`: string

<div id='timegroup-string' />

* ### `timeGroup`: string

<div id='icon-string' />

* ### `icon`: string

<div id='hidden-boolean' />

* ### `hidden`: boolean

<div id='um-string1' />

* ### `um`: string

<div id='chartmode-string' />

* ### `chartMode`: string
  
  Indica il tipo di grafico da usare per le serie temporali.
  Possibili valori: "highchart", "highstock".
  Default: "highchart".

<div id='chartNavigator-string' />

* ### `chartNavigator`: boolean
  
  Se `chartMode` &egrave; settato come "highstock" abilita o disabilita la preview sotto il grafico.
  Default: false.

<div id='rangeSelected-integerr' />

* ### `rangeSelected`: integer
  
  Se `chartMode` &egrave; settato come "highstock" definisci il periodo di visualizzazione iniziale.
  Possibili valori:
  * 0 - un mese;
  * 1 - tre mesi;
  * 2 - sei mesi;
  * 3 - un anno dall'ultima data presente (valore di default);
  * 4 - un anno;
  * 5 - tutto il periodo disponibile.

<div id='references-object' />

------

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

* ### `references`: object
  
  ```json
  "references": {
      "geoserver": "coala:parcels",
      "type": "postgis",
      "datum": "parcels",
      "fidfield": "gid",
      "idfield": "gid",
      "precalculated": false
  }
  ```
  
  <div id='geoserver-string' />
  
  * #### `geoserver`: string
    
    Nome del layer su geoserver.
  
  <div id='geoserverurl-string' />
  
  * #### `geoserverurl`: string
    
    Url del server xyz.
    
    Solo se `items.references.type: "xyz"`.
  
  <div id='styleurl-string' />
  
  * #### `styleUrl`: string
    
    Url dell'immagine della legenda mostrata nel tab *"Legenda"* nel Left Panel.
  
  <div id='type-string2' />
  
  * #### `type`: string
    
    Possibili valori:
    
    * `"postgis"`;
    * `"GEOjson"`;
    * `"xyz"`.
  
  <div id='datum-string' />
  
  * #### `datum`: string
    
    Se `items.type: "vector"`, definisce il nome della tabella del DB postgres.
    
    Se `items.type: "raster"`, definisce il nome del file fisico del raster.
    
    Se `items.type: "tsraster"`, definisce la prima parte del nome del file fisico del raster presente nella cartella "raster". Il formato del nome completo è il valore di `"datum"` concatenato con il valore `"date"`.
    
    Se `items.type: "tsraster"` e `items.references.type: "xyz"`, definisce l'endpoint del layer delle serie temporali del rispettivo raster.
  
  <div id='fidfield-string' />
  
  * #### `fidfield`: string
    
    Campo identificativo del layer presente nel DB di geoserver.
    
    Solo se  `items.type: "vector"` e `items.references.type: "postgis"`.
  
  <div id='idfield-string' />
  
  * #### `idfield`: string
    
    Campo identificativo del layer nel Database Postgis.
    
    Solo se  `items.type: "vector"` e `items.references.type: "postgis"`.
  
  <div id='precalculated-boolean' />
  
  * #### `precalculated`: boolean
    
    Non in uso.
  
  <div id='projection-string' />
  
  * #### `projection`: string
    
    Sistema di riferimento per la visualizzazione del layer.
  
  <div id='geoserverurlsrv-string' />
  
  * #### `geoserverurlsrv`: string
  
  <div id='extraparams' />
  
  * #### `extraParams`
  
  <div id='extrastyles-vector-string' />
  
  * ### `extraStyles`: vector of strings or objects
    
    Vettore contenenti i nomi di eventuali stili alternativi eccetto quello di default. <b>Non inserire se non ce ne sono</b>; oppure degli oggetti con due propriet&agrave;:
    
    * "name" il nome che viene mostrato nell&epos;interfaccia;
    * "style" il nome dello stile.
      
      ```json
      extraStyels:[
      { "name":"stile 1", "style":"polygon"},
      { "name":"stile 2", "style":"polygon_with_label"}
      ]
      ```
  
  <div id='cors' />
  
  * ### `cors`: string or null or undefined
    
    Stringa o null o non definitio. Se non definito assume il valore di default "Anonymous".
    *Aattenzione* per i server che non usano il CrosOrigin, come quello dell&apos;Agenzia delle Entrate (<b>comunque quando il nome dell&apos;host del server OGC &egrave; diverso da quello dell&apos;MTE</b>), va valorizzato come null (senza virgolette).

------

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='chart-string1' />

* ### `chart`: string
  
  Definisce il tipo di grafico delle serie temporali mostrato nel Table/Chart Viewer, per lo specifico layer, se non è definito l'oggetto `graphParams`.
  
    Possibili valori:
  
  * `“line”`;
  
  * `“bar”`;
  
  * `“area”`;
  
  * `“areaspline”`;
  
  * `“column”`;
  
  * `“pie”`;
  
  * `“scatter”`;
  
  * `“spline”`.
    
    Riferito a Highcharts.com.

<div id='bounds-array1' />

* ### `bounds`: array.<*number*>
  
  Limiti dell'asse y del grafico delle serie temporali, mostrato nel Table/Chart Viewer, per lo specifico layer, se non è definito l'oggetto `graphParams`.

<div id='decilmalPrecision-integer1' />

* ### `decimalPrecision`: ingeger
  
  Numero di cifre decimali da usare per l&apos;<i>info</i> ed i grafici.
  Valore di default: 2.

<div id='graphparams-object' />

* ### `graphParams`: object
  
  Paramentri che definiscono il tipo di grafico di ciascun layer nel caso di visualizzazione contemporanea di serie temporali realtiva a due o più layers.
  
  Presente solo se `items.type: "tsraster"`.
  
  ```json
  "graphParams":{
      "yaxis":[
          {    "name":"albedo_",
            "um":"",
            "title":"Albedo",
            "bounds":[0,1]
          },
          {    "name":"cwr_",
            "title":"CRW",
            "um":"",
            "position":"right",
            "bounds":[0,5]
          }
      ],
      "charts":[
          {    "layer":"cwr_",
            "chart":"line",
            "yaxis":"cwr_",
            "dashStyle":"ShortDashDot"
          },
          { "layer":"albedo_",
            "chart":"column",
            "yaxis":"albedo_",
            "dashStyle":"solid"
          }
      ]
  }
  ```
  
  <div id='yaxis-array' />
  
  * #### `yaxis`: array.<*object*>
    
    Proprietà dell'asse y del grafico.
    
    <div id='name-string3' />
    
    * ##### `name`: string
      
      Nome identificativo dell'asse y.
    
    <div id='um-string2' />
    
    * ##### `um`: string
      
      Unità di misura.
    
    <div id='title-string3' />
    
    * ##### `title`: string
      
      Nome dell'asse y mostrato nell'applicazione.
    
    <div id='position-string' />
    
    * ##### `position`: string
      
      Posizione dell'asse y sul grafico.
    
    <div id='bounds-array2' />
    
    * ##### `bounds`: array.<*number*>
      
      Estremi dell'asse y.
  
  <div id='charts-array' />
  
  * #### `charts`: array.<*object*>
    
    <div id='layer-string' />
    
    * ##### `layer`: string
      
      Nome del layer per cui devono valere le proprietà definite.
    
    <div id='chart-string2' />
    
    * ##### `chart`: string
      
      Tipo di grafico.
      
      Possibili valori:
      
      * `“line”`;
      * `“bar”`;
      * `“area”`;
      * `“areaspline”`;
      * `“column”`;
      * `“pie”`;
      * `“scatter”`;
      * `“spline”`.
      
      Riferito a Highcharts.com.
    
    <div id='yaxis-string' />
    
    * ##### `yaxis`: string
      
      Nome identificativo dell'asse y riferito a `yaxis.name`.
    
    <div id='dashstyle-string' />
    
    * ##### `dashStyle`: string
      
      Definisce il tipo di punto che deve essere mostrato sul grafico.
      
      Possibili valori:
      
      * `"Dash"`;
      * `"DashDot"`;
      * `"Dot"`;
      * `"LongDash"`;
      * `"LongDashDot"`;
      * `"LongDashDotDot"`;
      * `"ShortDash"`;
      * `"ShortDashDot"`;
      * `"ShortDashDotDot"`;
      * `"ShortDot"`;
      * `"Solid"`.
      
      Riferito a Highcharts.com.
      
      Default a `"Solid"`.

------

<button type="button">[Torna su ↑](#table-of-contents)</button>
