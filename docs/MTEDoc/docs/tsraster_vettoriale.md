Tsraster su base vettoriale

## Preaprazione dati nel DB

I nomi delle tabelle sono abbastanza liberi.

### Tabella con le geometrie:

```sql 
CREATE TABLE volumigrid(gid integer,the_geom geometry(MultiPolygon,32632));
```

### Tabella con i dati "temporali":

```sql 
CREATE TABLE volumidata(gid integer,basedate timestamp without time zone,volume numeric);
```

## Pubblicazione in geoserver

### *sql_view*

Va creato un layer "sql_view" con una query del genere:

```sql 
SELECT volumigrid.gid as myid,volumigrid.gid, the_geom,volume 
FROM volumidata 
INNER JOIN volumigrid ON volumidata.gid=volumigrid.gid 
WHERE basedate='%date%'
```

la *sql_view* deve fare il *join* tra la tabella delle geometrie e quella dei dati; e deve avere un parametro `%date%` per vincolare la data della serie temporale.

### Stile pubblicazione

Lo stile deve essere compatibile con un layer vettoriale e pu&ograve;/deve essere basato sui campi **"valoriali"** della tabella dei dati.

### datasets.json

Dal punto di vista dell'MTE e' comunque un layer raster e la sua definizione __deve__ essere di questo tipo:

```json
{       "name": "volumi",
        "title": "Volumi",
        "type": "tsraster",
        "date": [
                "20200101","20200201","20200301",
                "20200401","20200501","20200601",
                "20200701","20200801","20200901",
                "20201001","20201101","20201201"
        ],
        "chartMode":"highstock",
        "menu": [],
        "tools": ["info","infoT","timetools","downloadlayer"],
        "visibility": false,
        "default": true,
        "references": {
                "geoserver": "meteo:volumi",
                "type": "postgis",
                "datum": "SELECT to_char(basedate,'YYYYMMDD') as date,volume as v FROM volumidata INNER JOIN volumigrid ON volumigrid.gid=volumidata.gid WHERE st_intersects(volumigrid.the_geom,st_transform(st_setsrid(%pp%,32632))",
                "datumdb": "meteo",
                "fidfield": "gid",
                "idfield": "gid",
                "precalculated": false,
                "cors": null
        }
}
```

!!! note annotate "NOTE:"

        * `"type": "tsraster"`: &egrave; una serie temporale di rasters; 
        * `"geoserver": "meteo:volumi"`: questa &egrave; la definizione "standard" per le serie temporali, notare che esiste un unico layer pubblicato a quel nome:
        * `"type": "postgis"`: va usato `"postgis"` come subtype del dato in modo che MTE riconosce la particolarit&agrave; del layer:
        * `"datum": "SELECT to_char(basedate,'YYYYMMDD') as date,volume as v FROM volumidata INNER JOIN volumigrid ON volumigrid.gid=volumidata.gid WHERE st_intersects(volumigrid.the_geom,st_transform(st_setsrid(%pp%,32632))"`: il `datum`, usato dalla parte server per estrarre la serie temporale per il grafico va scritto ad "arte", deve tornare 2 colonne **"date"** e **"v"** con le coppie **"data/valore"**. Deve avere nella parte where il filtro **"spaziale"**. Il pezzo `%pp%` &egrave; necessario e sar&agrave; cura del server sostituirlo con un POINT ricevuto dal client poich&egrave; il client passa le coordinate del punto in 3857 probabilmente &egrave; necessario la funzione `st_transform(....)`; nel nostro caso sia ha:
        ```sql
        SELECT 
                to_char(basedate,'YYYYMMDD') as date,                                  -- LE DUE COLONNE CON DATA E VALORE
                volume as v 
        FROM volumidata                                                                -- LA TABELLA CON I DATI 
        INNER JOIN volumigrid ON volumigrid.gid=volumidata.gid                         -- JOIN CON LA TABELLA DELLE GEOMETRIE    
        WHERE st_intersects(volumigrid.the_geom,st_transform(st_setsrid(%pp%,32632))   -- FILTRO SPAZIALE ( %pp% E' PASSATO DAL CLIENT AL SERVER )
        ```
        * `"datumdb": "meteo"`: il database in cui sono storati i dati
        * `"fidfield": "gid"` e `"idfield": "gid"`: sono analoghi agli equivalenti nei layer vector (gid as myid ....)       