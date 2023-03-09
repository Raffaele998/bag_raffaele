# custom.json Doc

# [**Table of contents**](#table-of-contents)


* [**`bingkey`: string**](#bingkey-string)

* [**`baseLayers`: array**](#baselayers-array)

    * [`type`: string](#type-string)
    * [`imagerySet`: string](#imageryset-string)
    * [`title`: string](#title-string1)
    * [`visible`: boolean](#visible-boolean)
    * [`disabled`: boolean](#disabled-boolean1)

* [**`bbextent`: object**](#bbextent-object)

    * [`left`: number](#left-number)
    * [`bottom`: number](#bottom-number)
    * [`right`: number](#right-number)
    * [`top`: number](#top-number)

* [**`opacita` (?): number**](#opacita-number)

* [**`polyColor`: string**](#polyColor-string)

* [**`view`: object**](#view-object)

    * [`zoom`: number](#zoom-number)
    * [`minZoom`: number](#minzoom-number)
    * [`maxZoom`: number](#maxzoom-number)

* [**`drawGeometry`: string**](#drawgeometry-string)

* [**`userGeometryRemoteSave`: boolean**](#usergeometryremotesave-boolean)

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
    * [`infoMultiLayer`: boolean**](#enabled-boolean)
    * [`timeNavigator`: boolean** or object**](#enabled-boolean)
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
    },
    {   "type":"Bing",
        "imagerySet":"Aerial",
        "visible":false,
        "title":"Bing Aerial",
        "disabled":false
    },
    {   "type":"OSM", 
        "visible":false,
        "title":"Open Street Map",
        "disabled":false
    },
    {   "type":"MapTiler",
        "visible":true,
        "title":"MapTiler",
        "disabled":false,
        "key": "GLtAaQR1no6zTjXnGWCP"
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

## `opacita`: number

Opacità della mappa.

```json
"opacita":0.75
```
<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>

------

<div id='polyColor-string'/>

##  `polyColor`: string

Se definito le geometrie visualizzate in mappa (per la selezione o interrogazione), diverse da punti avranno il coloro indicato.
La stringa deve essere un colore in formato esadecimale.
Se non definito verranno seguito il ciclo dei colori per i [grafici](#graph-object).

```json
"polyColor":"#03d3fc"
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

<div id='usergeometryremotesave-boolean' />

## `userGeometryRemoteSave`: boolean

Se impostato come true abilita la possibilità di poter salvare la geometria disegnata nell layer dell'albero selezionato. Questo layer deve avere essere specificato nel dataset.json (vedi la propriet&agrave; _"edit"_ nel dataset.json).

<div id='usergeometrysave-object' />

## `userGeometrySave`: object

Definisce l'eventuale plugin per il salvataggio della geometria.
**NB non usare _userGeometryRemoteSave_=false**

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
**N.b.** Aggiungere al layer al quale verrà aggiunto la geometria disegnata il blocco _**geometryEdit**_ (vedere la voce nella documentazione del dataset.json)!

<div id='remote-boolean1' />

* ### `remote`: boolean

    Indica se il dato deve essere salvato in remoto.

<div id='url-string1' />

* ### `url`: string

    Url chiamato per il salvataggio dei dati.

<div id='params-object1' />

* ### `params`: object

    Parametri usati per il salvataggio dei dati in remoto (devono essere settati per il caso specifico).
    Viene passato un parametro aggiuntivo dalla UI chiamato geojson con il geojson delle features disegnate.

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

* ### `infoMultiLayer`: boolean

    Se settato *true* mostra le info di tutti i layer visibili (accessi), in un&apos;unica finestra.
    Attivo solo se **infoInWindow** &egrave; settato come ***true***.
    Valore di default: ***false***.

* ### `timeNavigator`: boolean or object

    Se settato *true* per la navigazione temporale delle mappe vine utilizzato il **time navigator** in una finestra e non sulla *toolbar* della mappa.
    Valore di default: ***false***.
    Se settato come oggetto deve contenero la propriet&agrave; _booleana_: **calendar**. Se **calendar** &egrave; settato a _**true**_ nella finestra di navigazione la data verr&agrave; riportata con un trigger che mostrer&agrave; un calendario per la navigazione delle date.
    es.:
    ```json
    "timeNavigator":{
        "calendar":true
    }
    ```

* ### `tabLegend`: boolean

    Se settato *false* le leggende non vengono visualizzate nel *tab* delle leggende ma in un pannello al disotto dell&apos;albero dei *layers*.
    Valore di default: ***true***.

----

<br>

<button type="button">[Torna su ↑](#table-of-contents)</button>