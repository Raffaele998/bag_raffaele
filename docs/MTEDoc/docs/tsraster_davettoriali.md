Implementazione di una serie temporale raster (tsraster) con dati di tipo vettoriale: l&apos;idea &egrave; realizzare una serie temporale di mappe raster con i dati non conservati in una serie di immagini tif ma dentro una opportuna stuttura dati in un database.
 
## Preparazione dei dati

Sono necessarie 2 tabelle:

1. la tabella con le geometrie che chiameremo in questo documento GRID;
2. la tabella con i dati per le singole geometrie e per ogni data che chiameremo DATA.

La tabella GRID deve almeno avere le seguenti colonne:

1. una colonna univoca (intera) identificativa del poligono;
2. una colonna contenente la geometria, questa geometria pu&ograve; essere sia un punto che un rettangolo.

La tabella DATA deve avere almeno le seguenti colonne:

1. una colonna intera che referenzia la colonna univoca di GRID;
2. una colonna di tipo `date` o `timestamp` con la data del "dato".

Inoltre deve avere una o pi&ugrave; colonne contenenti i valori delle grandezze, in questa maniera una sola struttura dati pu&ograve; contenere i dati di pi&ugrave; serie temporali purch&eacute; queste condividano la struttura geometrica e la lista delle date. 

## Pubblicazione layer in geoserver


## Setup del datasets.json 

nel blocco "references" : 
il valore "type" va settato a "postgis",
il valore "datum" va settato a "" 

tutto il resto va configurato come un tsraster standard

### esempio di preparazione dei dati: un ipotetico sistema per i dati meteo era5

#### La struttura della GRID

```sql
CREATE TABLE GRID
(
  id integer NOT NULL,
  lat double precision,
  lon double precision,
  cover double precision,
  height double precision,
  geom geometry,             -- questa &egrave; la colonna delle geometrie
  i integer,
  j integer,
  k integer                  -- questa &egrave; la colonna con l&apos;identificativo della poligono
);
```

#### La struttura della DATA:

```sql
CREATE TABLE DATA
(
  id integer NOT NULL,
  i integer,
  j integer,
  k integer,                                 -- questa &egrave; il riferimento nella GRID 
  basedate timestamp without time zone,      -- questa &egrave; la colonna con le date
  meteodate timestamp without time zone,
  u10 double precision,                      -- questa &egrave; le successive sono le colonne con i valori 
  v10 double precision,
  d2 double precision,
  t2 double precision,
  ssr double precision,
  str double precision,
  sp double precision,
  ssrd double precision,
  strd double precision,
  tp double precision,
  wind double precision
); 
``` 
