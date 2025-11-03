
#
# carica uno stile
# il nome dello stile e' derivato dal filename
#
import sys

from geo.Geoserver import Geoserver

if len(sys.argv)==1:
  print("USAGE: publish.py STYLENAME STYLEFILE")
  quit()

stylename = sys.argv[1]
stylefile = sys.argv[2]

host ='http://localhost:8080/ariesgeos'

geo = Geoserver(host,username='admin',password='61yogurt')

print("--REMOVE--")
try:
  geo.delete_style(style_name=stylename)
except:
  pass
print("--ADD--")
try:
  geo.upload_style(path=stylefile)
except:
  pass
print("--DONE--")
