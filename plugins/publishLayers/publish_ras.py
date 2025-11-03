# provvede alla pubblicazione di un vettoriale in geoserver

import sys
import psycopg2

from geo.Geoserver import Geoserver

if len(sys.argv)==1:
  print("USAGE: publish_ras.py WORKSPACE FNAME LAYER STYLE")
  quit()

ws = sys.argv[1]
fname = sys.argv[2]
layer = sys.argv[3]
style = sys.argv[4]

host = 'http://localhost:8080/ariesgeos'
geo = Geoserver(host,username='admin',password='61yogurt')

geo.create_coveragestore(
  workspace=ws,
  layer_name=layer, 
  path=fname
)

geo.publish_style(
  workspace=ws,
  layer_name=layer,
  style_name=style
)