# Changelog

* ##### 20240920
    Aggiunto lo swipe.<br/>
    <h6>Versione 2.18.0</h6>

* ##### 20240913
    Introdotta la possibilità di richiedere i dati delle serie temporale direttamente a GeoServer con l'estensione ncwms.<br/>
    <h6>Versione 2.18.0</h6>

* ##### 20240902
    Corretto baco nel mobile in caso di folder vuoto nel layerTree.<br/>
    <h6>Versione 2.18.0</h6>

* ##### 20240801
    Grafico multitemporale mobile con 30 date intorno alla data visualizzata (il numero di date è configurabile dal parametro numberOfDate nel custom.json).<br/> 
    Aggiunto il tracking al mobile.<br/>
    <h6>Versione 2.17.3</h6><br/>

* ##### 20240730
    Modificata la req.php in modo che produca l&apos;xls della tabella degli attributi con gli stessi campi visualizzati sull&apos;MTE.<br/>
    <h6>Versione 2.17.2</h6><br/>

* ##### 20240725
    Aggiunto l'attributo "role" (un intero), per gli utenti il valore -1 è riservato ad un utente con un ruolo di massimo livello; 0 è il valore di default per gli utenti normali.<br/>
    Aggiunta il manuale di configurazione e la lista dei "changelog" per gli utenti con "role" = -1.<br/>
    Aggironate le fontawesome alla versione 6.5.2.<br/>
    Corretto un baco nell'estrazione del bounding box e la proiezione del getCapabilities in caso di un unico layer.<br/>
    Corretto un problema alla versione mobiel per il quale non scorrevano le info.<br/>
    Aggiunto grafici con zoom e marker.<br/>
    Aggiunte alcune correzioni e miglioramenti sul layer editabile.<br/>
    <h6>Versione 2.17.1</h6><br/>

* ##### 20240708
    Aggiunta la possibilitò di poter includere, nel datasets.json pezzi scritti in altri file json. All'interno degli items possono essere agginti un nuovo tipo di elemento:
    * { "INCLUDE":"nomefile.json"} ed il contenuto del nomefile.json (il file deve essere nella directori etc), viene incluso nel datasets. L'elementeo deve essere un oggetto ossia una intera foglia o un intero ramo.<br/>

    Migliorata la Versione "mobile". Aggiunti i grafici alla Versione "mobile".<br/>Migliorato il settaggio del bbox dal getCapabilities.<br/>
    Aggiornato ExtJS alla Versione 7.8.0.<br/>Implementata l'autoselezione del mobile.<br/>Aggiunta la possibilità di fare incluede con replace per il datasets.json.<br/>Aggiornata la documentazione.<br/>
    <h6>Versione 2.17.0</h6><br/>
* ##### 20240619
    Riscritta la parte mobile usando le Ext-modern.<br/>
    Corretto baco sulla scelta del periodo per i grafici.<br/>Aggiunta la possibilità di far selezionare tutto il periodo.<br/>
    <h6>Versione 2.16.1</h6><br/>    
* ##### 20240503
    Corretto problema con info.<br/>Aggiornato OpenLayers alla Versione 9.0.0.<br/>Corretto baco sulla grid dei gruppi temporali.<br/>Aggiunta la toolbar della scelta del periodo per i grafici delle serie temporali.<br/>
    <h6>Versione 2.16.0</h6><br/>
* ##### 20240209
    Aggiunta la possibilità di scaricare i raster locali e il subset rispetto alla visualizzazione.<br/>
    <h6>Versione 2.15.0</h6><br/>
* ##### 20240208
    Migliorata l'interfaccia di download.<br/>
    <h6>Versione 2.14.1</h6><br/>
* ##### 20240119
    Corretto problema sulla layer marker.<br/>Aggiunta la possibilità di definire un thema (extjs) nel custom.json (layout.mainTeme::string)<br/>    Aggiunta la possibilità di non mostrare la versione nel template configurgabile nel custom.json (layout.showMTEVersio::boolean)<br/>Aggiunta la possibilità di definire l'altezza della toolbar della mappa nel custom.json (layout.mapToolBarHeight::integer).<br/>Aggiunta la possiblità di far caricare layer utenti.<br/>Aggiunta l'estrazione dei metadati dal getCapabilities.<br/>
    <h6>Versione 2.14.0</h6><br/>
* ##### 20231106
    Correzione baco stampa.<br/>Migliorato lo script mteupdate.sh.<br/>Aggiornata la doucmentazione<br/>Aggiunta la possibilità di modificare, al volo, la posizione della legenda.<br/>Eliminati i gruppi temporali se non presenti.<br/>Aggiornata la libreria geocoder.<br/>Aggiunta la password criptata md5 e la possibilità di modificarla (user.json deve avere i permessi 766).<br/>
    <h6>Versione 2.13.0</h6><br/>
* ##### 20230808
    Corretto baco sulle serie temporali<br/>
    <h6>Versione 2.12.4</h6><br/>
* ##### 20230803
    Aggiornata la documentazione di configurazione con mkdocs.<br/>Aggiornata la documentazione di configurazione.<br/>Aggiunti i manuali con mkdocs.<br/>
    <h6>Versione 2.12.3</h6><br/>
* ##### 20230728
    Aggiunto datumedit.<br/>Corretto Baco Nella Stampa.<br/>
    <h6>Versione 2.12.2</h6><br/>
* ##### 20230621
    Aggiunta la possibilità di avere l'accesso senza login.<br/>Aggiunga la possibilità di ignorare un elemento del dataset (ramo o foglia), tramite il parametro disabled.<br/>
    <h6>Versione 2.12.1</h6><br/>
* ##### 20230526
    Aggiunto il support per i plugins di stile dinamico.<br/>Prima Versione della stampa.<br/>Download nuove serie temporali.<br/>
    <h6>Versione 2.12.0</h6><br/>
* ##### 20230517
    Corretto un problema nello script di inizializzazione degli MTE.<br/>Aggiunta la possibilità di indicare l'url della legenda anche agli extrastyles.<br/>
    <h6>Versione 2.11.2</h6><br/>
* ##### 20230517
    Aggiunta la possibilità di indicare l'url della legenda anche agli extrastyles<br/>
    <h6>Versione 2.11.2</h6><br/>
* ##### 20230428
    Corretto un baco sulla getCapabilities.<br/>
    <h6>Versione 2.11.1</h6><br/>
* ##### 20230421
    Aggiunta la possibilità, per i layer editabili, di modificare le geometrie (vedi documentazione blocco edit del dataset.json).<br/>
    <h6>Versione 2.11.0</h6><br/>
* ##### 20230310
    Aggiunto l'autoaggiornamento della tabella degli attributi quando si disegna una nuova geometria.<br/>Aggiunto il supporto per il parametro edit.drawGeometry relativa alla geometria di editazione del layer editabile.<br/>Corretto baco sul disegno dei poligoni utente.<br/>
    <h6>Versione 2.10.3</h6><br/>
* ##### 20230306
    Il tasto info rimane sempre attivo se nel custom.json si configura "infoMultiLayer"= true.<br/>Icone diverse per i layer editabili.<br/>Menu a tendina con ricerca nei layer editabili.<br/>
    <h6>Versione 2.10.2</h6><br/>
* ##### 20230208
    Aggiunta la visualizzazione dell'area del poligono mentre si disegana.<br/>Aggiunta la possibilità della selezione della data da calendario nel timeNavigator vedi timeNavigator nella documentazione del custom.json.<br/> RangeSelected di default messo a 4 (vedi datasets.json).<br/>Aggiunta la possibilità di definire un colore che verrà utilizzato per tutte le geometrie (marker per la selezione o interrogazione), diversi dai punti usati in mappa.<br/>Spostato il combobox per la scelta degli "ambienti" (datasets), nella toolbar dell'albero dei layers.<br/>
    <h6>Versione 2.10.1</h6><br/>
* ##### 20230104
    Aggiunto MapTiler come baslayer.<br/>Aggiunta la possibilità di salvare un poligono come geometria di uno specifico layer nell'iterfaccia. Per il server fare riferimento a: userGeometrySave in custom.json e geometryEdit in dataset.json.<br/>Modificata la dipendenza del login dal custom.php info spostate nel projectinfo.json.<br/>Implementata la possibilità di un utente di avere più di una tripletta: custom.json, datasets.json, plugins.json.<br/>
    <h6>Versione 2.10.0</h6><br/>
* ##### 20221207
    Aggiunta la possibilità di salvare un poligono come geometria di uno specifico layer nell'iterfaccia. Per il server fare riferimento a: userGeometrySave in custom.json e geometryEdit in dataset.json.<br/>
    <h6>Versione 2.9.0</h6><br/>
* ##### 20221201
    Aggiunta la possibilità di visualizzare tutte le info dei layer visibili in un'unica finestra.<br/>Corretto un baco (feature?) per le serie temporali di raster da vettoriali.<br/>    Aggiunta la voce nella documentazione del datasets.json per gli "imagemosic".<br/>Aggiunto controllo sulla corretta registrazione del plugin in plugins_data.<br/>
    <h6>Versione 2.8.2</h6><br/>
* ##### 20220923
    Aggiunta la possibilità di avere campi obbligatori e non per la funzione "edit".<br/>
    <h6>Versione 2.8.1</h6><br/>
* ##### 20220905
    Sostituisce il marker con il cerchio se è firefox.<br/>Modificato il serialize per i filtri data.<br/>Prima versione del mobile.<br/>
    <h6>Versione 2.8.0</h6><br/>
* ##### 20220620
    Rimossa la colonna "Azioni" dalla tabella degli attributi se non ci sono azioni da fare.<br/>Aggiunta la chiusura automatica dell'are dati alla chiusuro dell'ultimo tab.<br/>Esportazione in pdf della tabella degli attributi sincronizzata con filtri ed ordinamento.<br/>
    <h6>Versione 2.7.0</h6><br/>
* ##### 20220526
    Aggiunta la possibilità di scaricare i vettoriali in formato shapefile, geojson e kml a scelta dell'utente.<br/>Aggiornato alla Versione di ExtJS 7.5.1.5.<br/>Aggiornato alla Versione di OpenLayers 6.14.1.<br/>
    <h6>Versione 2.6.2</h6><br/>
* ##### 20220512
    Aggiunta la registrazione nei cookie dei layer utenti non permanenti (non remoti).<br/>
    <h6>Versione 2.6.1</h6><br/>
* ##### 20220510
    Aggiunta la possibilità di visualizzare tabella degli attributi e grafico sotto la mappa nell'area center e non solo nell'area sud.<br/>Migliorata l'aggiunta delle nuova geometria ad un layer.<br/>Aggiunta la registrazione nei cookie della posizione dei layer.<br/>
    <h6>Versione 2.6.0</h6><br/>
* ##### 20220401
    Aggiunto la possibilità di inserire combobox nei layer editabili.<br/>Corretto baco relativo all'accensione espegnimento delle legende.<br/>Aggiunto il download dei file disegnati dall'utente.<br/>
    Aggiunta la possibilità di usare combobox nei layer con attributi editabili.<br/>
    <h6>Versione 2.5.5</h6><br/>
* ##### 20220318
    <h6>Versione 2.5.4</h6><br/>
* ##### 20220215
    corretto baco che mostrava nell'header delle info di una serie temporale la data sbagliate.<br/>Aggiunto il supporto per la gestione da plugin dell'info.<br/>
    Verisione 2.5.3</h6><br/>
* ##### 20201117
    Inserito il supporto per il cors e risolto errore quando il getCapabilities risponde male.<br/>
    <h6>Versione 2.5.2</h6><br/>
* ##### 20201111
    Corretto baco sullo zonastatistics con i dati BOKU.<br/>
    <h6>Versione 2.5.1</h6><br/>
* ##### 20211110
    Aggiunto il download per i dati BOKU.<br/>
    <h6>Versione 2.5.0</h6><br/>
* ##### 20211022
    Aggiunta la possibilità di avere un alias per gli stili.<br/>
    <h6>Versione 2.4.18</h6><br/>
* ##### 20211014
    Aggiunta la selezione degli stili alternativi.<br/>Aggiunto tasto per eliminazione layer.<br/>Ripristinato il minZoom level ed impostato a 16 lo zoom di poligoni piccoli o punti nella tabella degli attributi.<br/>
    <h6>Versione 2.4.17.02</h6><br/>
* ##### 20210804
    Aggiunta la possibilità di modificare i campi della tabella degli attributi (vedere sezione grid nella documentazione del datasets.json).<br/>
    <h6>Versione 2.4.17</h6><br/>
* ##### 20210702
    filtertoolbar alla tabella degli attributi.<br/>
    <h6>Versione 2.4.16</h6><br/>
* ##### 20210629
    ExtJS aggiornato alla version 7.4.0.<br/>
    <h6>Versione 2.4.15</h6><br/>
* ##### 20210514
    Miglioramento dei grifici highstock e possibilità di averli senza "navigation bar".<br/>Aggiunto lo slider per il controllo dell'opacità dei layer sotto il layerTree.<br/>Riorganizzato lo zIndex dei layer per il drag and drop.<br/>Aggiunta la possibilità di aggiungere e rimuovere i layer dalla toolbar dell'albero dei layers (rimossa la griglia del "layer manager").<br/>Aggiunta la possibilità di settatre il periodo di visualizzazione dell'highstock nel datasets.json "rangeSelected".<br/>
    <h6>Versione 2.4.14</h6><br/>
* ##### 20210420
    Aggiunta la possibilità di definire il numero di cifre decimale nel datasets.json ('decimalPrcision'), 2 valore di default..<br/>
    <h6>Versione 2.4.13</h6><br/>
* ##### 20210420
    Aggiunta la possibilità di avere le legende nello stesso tab dei layer in basso (volorizzare "tabLegend": false nel custom.json).<br/>
    <h6>Versione 2.4.12</h6><br/>
* ##### 20210420
    Aggiunta il "Time Navigator" (aggiungere il parametro "timeNavigator" valorizzato a true nel custom.json).<br/>
    <h6>Versione 2.4.11</h6><br/>
* ##### 20210313
    Aggiunta la ricerca nel layer tree.<br/>
    <h6>Versione 2.4.10</h6><br/>
* ##### 20210313
    Aggiunto il supporto per massimo e minimo zoom per layer xyz.<br/>Migliorata l'ux per il timeseries.<br/>Aggiunta la possibilità di avere l'info di un layer in una finestra (aggiungere al custom.json il parametro: infoInWindow:true).<br/>
    *<h6>Versione 2.4.9</h6><br/>
* ##### 20201130
    Supporto per la proiezione definita nel dataset.<br/>Aumentato lo zIndex dei layers disegnati.<br/>
    <h6>Versione 2.4.8</h6><br/>
* ##### 20200529
    Aggiunta la possibilità di configurare titolo ed icona dei tab dei layers e della mappa.<br/>Aggiunto il supporto per nascondere i pulsatni della toolbar della mappa.<br/>Aggiunta gestione per Geoserver SQL view parametriche.<br/>Aggiunta i metodi reloadLayer(MTConfig) e reloadLayerByName(layername) per refreshare un layer.<br/>Aggiunta della possibilità di selezionare un elemento del layer e di accendere un pulsante.<br/>Aggiornata ad OpenLayers 5.3.0.<br/>mapInit e startTrack è stato spostato in MM.<br/>è stato migliorato la creazione dei record nel layerTree a partire dail dataset.json.<br/>Aggiunta la possibilità di avere due o più grafici combinaCercati di serie temporali diversi in un'unico grafico.<br/>Aggiunta l'indicazione della Versione nella GUI (tab layer).<br/>Aggiunto l'ordinamento zIndex dei layer.<br/>Ottimizata l'acquisizione dei boundign box dei layer e Corretti alcuni bugs.<br/>Aggiunto il supporto per avere un grafico a partire dai punti usati per un altro.<br/>Aggiunto marker per punti.<br/>Aggiunto il support per il server xyz boku.<br/>
    <h6>Versione 2.4.7</h6><br/>
* ##### 20181001
    plugin posizionabile nella region o nella toolbar dei layer.<br/>server script to timeseries data extraction .<br/>modifica toolbar mappa in previsione dell'aggiunta di tasti da plugins (50%).<br/>personalizzazione dei campi nella tabella degli attributi.<br/>modifica toolbar mappa in previsione dell'aggiunta di tasti da plugins (100%).<br/>Aggiunto supporto per geoservers multipli da indicare nel dataset.<br/> Aggiunto metodo _showFeatureFromLayerId che consente di visualizzare una feature di un layer pubblicato tramite richiesta wfs.<br/>
    Aggiunta possibilità di utilizzare gli HighStock come grafici.<br/>
    <h6>Versione 2.2.3</h6><br/>