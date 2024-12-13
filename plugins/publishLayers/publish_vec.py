# provvede alla pubblicazione di un vettoriale in geoserver

import sys
import psycopg2

from geo.Geoserver import Geoserver

if len(sys.argv)==1:
  print("USAGE: publish.py WORKSPACE STORE LAYER TABLENAME STYLE SRID [DBNAME]")
  quit()

ws = sys.argv[1]
st = sys.argv[2]
layer = sys.argv[3]
tablename = sys.argv[4]
style = sys.argv[5]
srid = sys.argv[6]

if srid=='auto':
  dbname = sys.argv[7]
  connection = 'host=localhost dbname={} user=postgres password=ariespac3'.format(dbname)
  conn = psycopg2.connect(connection)
  cur = conn.cursor()
  sql = "SELECT st_srid(the_geom) as srid FROM {} LIMIT 1;".format(tablename)
  cur.execute(sql)
  r = cur.fetchone()
  srid = r[0]
 
host ='http://localhost:8080/ariesgeos'

sql = 'SELECT gid as myid,* from {}'.format(tablename)

print("-- HOST",host)
print("-- SQL ",sql)
print("-- WS  ",ws)
print("-- ST  ",st)
print("-- LAY ",layer)
print("-- SRID",srid)

geo = Geoserver(host,username='admin',password='61yogurt')

geo.publish_featurestore_sqlview(
  workspace=ws,
  store_name=st,
  name=layer,
  sql=sql,
  key_column='myid',
  srid=srid
)

geo.publish_style(
  workspace=ws,
  layer_name=layer,
   style_name=style
)