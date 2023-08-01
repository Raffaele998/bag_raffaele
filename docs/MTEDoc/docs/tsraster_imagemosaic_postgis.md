Implementazione di una serie temporale raster (tsraster) con i dati inseriti in un imagemosaic geoserver l&apos;idea &egrave; realizzare le serie temporali di raster non pi&ugrave; con una lista di layer singoli con un nome opportuno, ma come un unico layer imagemosaic col parametro temporale.

&Egrave; richiesta per la gestione via rest una versione minima di geoserver pari alla ....

## Preparazione dei dati

Serve sull&apos;host:

1. una cartella, che sia scrivibile da tomcat, per ogni layer in cui vanno i tif originali pi&ugrave; i metadati dell&apos;imagemosaic;
2. una tabella in un db per ogni layer;
3. una versione modificata del pubblicatore eocalc/mte.

&Egrave; necessario almeno un primo raster ( eventualmente modificabile dopo ) per avviare l&apos;imagemosaic geoserver

## Pubblicazione dei dati in geoserver

Segue il caricamento di un imagemosaic "serie temporale", per cui va fatto:

1. trasferimento nella cartella dell&apos;imagemosaic del file .tif
2. caricamento nella tabella del db del record corrispondente (richiede la conoscenza del BB del raster)

cfr. <a href="https://docs.geoserver.org/latest/en/user/tutorials/imagemosaic_timeseries/imagemosaic_timeseries.html" target="_blank">https://docs.geoserver.org/latest/en/user/tutorials/imagemosaic_timeseries/imagemosaic_timeseries.html</a>

** Setup del datasets.json

Nel blocco `references`: il valore `type` va settato ad `"imagemosaic" `, tutto il resto va configurato come un tsraster standard.