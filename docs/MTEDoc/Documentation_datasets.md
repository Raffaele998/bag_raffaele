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

  * [`disabled`: boolean](#disabled-boolean)
  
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
    * [`datumedit`: string](#datumedit-string)
    * [`fidfield`: string](#fidfield-string)
    * [`idfield`: string](#idfield-string)
    * [`precalculated`: boolean](#precalculated-boolean)
    * [`projection`: string](#projection-string)
    * [`geoserverurlsrv`: string (?)](#geoserverurlsrv-string)
    * [`extraParams` (?)](#extraparams)
    * [`extraStyles`: vector of string or object](#extrastyles-vector-string)
    * [`cors`: string|null|undefined](#cors)
    * [`datumprj` : string](#datumprj)
    * [`dynamicStyle` : string](#dynamicStyle)
  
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
  
  * [`edit`: object](#edit)
    
    * [`editable`:boolean](#editable).
    * [`editableGeometry`:boolean](#editableGeometry),
    * [`drawGeometry`: string](#drawGeometry),
    * [`add`: string](#add)
  
  * [`geometryEdit`: object](#geometryEdit-object)
    
    * [`nameField`: string](#nameField-string)
    * [`geometryType`: string](#geometryType-string)
    * [`geometryField`: string](#geometryField-string)
    * [`geometrySRID`: string](#geometrySRID-string)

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
Nel caso in cui la lista delle date (per le serie temporali), venga preparata a partire da informazioni nel database (ad esempio nel caso dell&apos;EOCALC),
il valore di name **deve** corrispondere al valore assunto nella colonna _**layer**_ nella tabella _mte.datasets_.

```json
"items": [
    {   "name": "parcels",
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
  
    Default: `false`.

<div id='default-boolean' />

* ### `default`: boolean
  
    Indica se il layer deve essere visibile nell'albero dei layers presente nel Left Panel.
  
    Se è `true`, si attiva il flag *"In Layer Tree"* nel tab *"Preferences"* del Left Panel.
  
    Default: `true`.

<div id='disabled-boolean'></div>

* ### `disabled`: boolean

    Se settato come `true` il layer o il ramo verrà ignorato nella costruzione dell&apos;albero dei layer.

    Default: `false`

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
      {"dataIndex":"livello_name","text":"Livello","hidden":false, "editable":true,"editMode":"combo","extras":{"allowBlank":false}},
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
      
      Il campo nel database che verrà editato sarà nomecampo_id quindi il layer deve essere pubblicato in modo che venga joinato con una tabela ausiliaria "nomecampo" con le colonne id e name che contengono i valori possibili.
    
    * ### extras: objects
      
      Un oggetto che contenga i _"config"_ _ExtJs_ compatibili con il tipo (ad esempio **_allowBlank:false_** per rendere obbligatorio il campo).
      
      **ATTENZIONE**
      I campi che si vogliono far editare devono essere nella tabella indicata nel campo **datum** **e non di una eventuale tebella ad esso joinata**. La tabella indicata nel campo **datum** non dovr&agrave; essere una **vista**.

<div id='edit'/>

* ### `edit` : object
  
  Abilita la possibilità di aggiungere ad un vettoriale un record con una geometria disegnata su mappa (con lo strumento disegna?). L'oggetto ha i seguenti parametri:
  
  <div id='editable' />
  
  * editable: boolean (true o false);

  <div id='editableGeometry'/>
  *editableGeometry: boolean (true o false) false default;
  
  <div id='drawgeometry' />
  
  * drawGeometry: string ("geometry type");
    **Attenzione ad eventuali constraint sulla geometria della tabella collegata al vettoriale**
  
  <div id='add' />
  
  * add : string plugin.method usato per aggiungere la geometria (standard.vector.add, metodo del plugin standard vector).
    Es.
    
    ```json
    "edit": {
    "editable":true,
    "editableGeometry":true,
    "drawGeometry": "Point",
    "add": "standard.vector.add"
    }
    ```
    
    **Attenzione indicare correttamente il sistema di riferimento del layer di destinazione (editabile), nella proprit&agrve; _datumprj_ nel blocco _references_.**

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
  * 3 - l&apso;anno dall'ultima data presente;
  * 4 - un anno (valore di default);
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
    * `"xyz"`;
    * `"imagemosaic"` (per le serie temporali pubblicate su geoserver come ***imagemosaic***).
  
  <div id='datum-string' />
  
  * #### `datum`: string
    
    Se `items.type: "vector"`, definisce il nome della tabella del DB postgres.
    
    Se `items.type: "raster"`, definisce il nome del file fisico del raster.
    
    Se `items.type: "tsraster"`, definisce la prima parte del nome del file fisico del raster presente nella cartella "raster". Il formato del nome completo è il valore di `"datum"` concatenato con il valore `"date"`.
    
    Se `items.type: "tsraster"` e `items.references.type: "xyz"`, definisce l'endpoint del layer delle serie temporali del rispettivo raster.

  <div id='datumedit-string'/>
  * ### `datumedit`: string

    Il datumedit, se presente, viene usato lato server nella fasi di editazione del layer se diverso dal datum.
  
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
    
    * "style" il nome dello stile;

    * "url" l'immagine per la legenda (opzionale).
      
      ```json
      extraStyels:[
      { "name":"stile 1", "style":"polygon"},
      { "name":"stile 2", "style":"polygon_with_label"}
      ]
      ```
  
  <div id='cors'></div>
  
  * ### `cors`: string or null or undefined
    
    Stringa o null o non definitio. Se non definito assume il valore di default "Anonymous".
    *Aattenzione* per i server che non usano il CrosOrigin, come quello dell&apos;Agenzia delle Entrate (<b>comunque quando il nome dell&apos;host del server OGC &egrave; diverso da quello dell&apos;MTE</b>), va valorizzato come null (senza virgolette).
  
  <div id='datumprj'></div>
  
  * ### `datumprj`: string
    
    il codice _epsg_ del sistema di riferimento del layer se il layer ha la geometria editabile (vedi il gruppo _edit_).

  <div id='dynamicStyle'></div>

  * ### `dynamicStyle`: strig 

    l&apos;id del plugin che lo gestir&agrave; (verr&agrave; chiamato il **metodo exec** del plugin.)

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
    
    * ##### `color`: string
      
      Il colore, in esadecimale, che verrà usato per il grafico non principale. Per il principale verrà utilizzato quello del punto.
      Se non definito verr&agrave; usato quello del punto.
  
  <div id='geometryEdit-object' />
  
  * #### `geometryEdit`: object
    
    Se nel custom.json si attiva il salvataggio delle geometrie disegnate dagli utenti (vedere la sezione _**userGeometrySave**_ della documentazione del custom.json). I layer nei quali si vorrà far salvare le geometrie disegnate dovranno avere, **necessariamente** questa sezione definita (altrimenti quando si tenterà di salvare il combo box che permetterà la scelta del layer in cui salvare risulterà vuoto)!
    
    Questo oggetto dovrà essere del tipo:
    
    ```json
      "geometryEdit":{
        "nameField":"name",
        "geometryField":"the_geom",
        "geometrySRID":"32633"
      }
    ```
    
    <div id='nameField-string'/>
    
    * #### `nameField`: string
      
      Il nome del campo, nella tabella del layer in cui viene salvato il nome della geometria disegnata.
    
    <div id='geometryField-string'/>
    
    * #### `geometryField`: string
      
      Il nome del campo che contiene la geometria nella tabella del layer.
    
    <div id='geometrySRID-string'/>
    
    * #### `geometrySRID`: string
      
      Il sistema di riferimento della tabella associata al layer. 

------

<button type="button">[Torna su ↑](#table-of-contents)</button>
