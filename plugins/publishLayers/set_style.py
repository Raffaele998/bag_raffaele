# provvede alla pubblicazione di un vettoriale in geoserver

import sys

from geo.Geoserver import Geoserver

if len(sys.argv)==1:
  print("USAGE: set_style.py WORKSPACE LAYER STYLE")
  quit()

ws = sys.argv[1]
layer = sys.argv[2]
style = sys.argv[3]

host = 'http://localhost:8080/ariesgeos'
geo = Geoserver(host,username='admin',password='61yogurt')

print("--SETSTYLE--")
geo.publish_style(workspace=ws,layer_name=layer,style_name=style)
print("--DONE--")
