/**
 * Created by Luigi Marotta @ariespace s.r.l <luigi.marotta@ariespace.com> on 27/03/15.
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston,
 * MA 02110-1301, USA.
 */

var geolocation,accuracyFeature,trackPositionFeature,trackVector,lastTrack=null;
var BaseProj='EPSG:3857';//'EPSG:3035';//3857
function mapInit()
{
    var bbox=config.bbextent;
    var extent = ol.proj.transform([bbox.left, bbox.bottom, bbox.right, bbox.top], 'EPSG:900913', BaseProj);

    scaleLineControl = new ol.control.ScaleLine();

    var mousePositionControl = new ol.control.MousePosition({
        className: 'mouse_position',
        coordinateFormat: function(coord){ //ol.coordinate.createStringXY(4),
            var template='<p>&nbsp;&nbsp;Long.:{x}, Lat.:{y} (WGS84 EPSG:4326)&nbsp;&nbsp;</p>';
            return ol.coordinate.format(coord,template,4);
        },
        projection: 'EPSG:4326',
        // comment the following two lines to have the mouse position
        // be placed within the map.
        //className: 'custom-mouse-position',
        //target: document.getElementById('mouse-position'),
        undefinedHTML: '&nbsp;'
    });

    //view
    var view = new ol.View({
        projection: BaseProj,
        zoom: config.view.zoom,
        minZoom: config.view.minZoom,
        maxZoom: config.view.maxZoom
    });

    //map
    map = new ol.Map({
        target: 'map',
        renderer: 'canvas',
        view: view,
        controls: ol.control.defaults({
          attributionOptions: /** @type {olx.control.AttributionOptions} */ ({
            collapsible: false
          })
        }).extend([
          scaleLineControl,mousePositionControl
        ])
    });

    //first zoom on map extent;
    map.getView().fit(extent,map.getSize());//map.getView().fitExtent(extent, map.getSize());

    // MapManager
    //set map
    MM.setMap(map);
    MM.setExtent(extent);
    //set container panel for info grid
    MM.setDataContainer('south');

    //add base layers to map
    if(config.baseLayers==undefined){
        MM.addLayer({
            visible: true,
            preload: Infinity,
            source: new ol.source.BingMaps({
                key: config.bingKey,
                imagerySet: 'AerialWithLabels'
            }),
            MTConfig : {
                group : 'baselayer',
                name : 'Bing Aerial',
                title : 'Bing Aerial',
                tools : []
            }
        });

        MM.addLayer({
            visible: false,
            source: new ol.source.OSM(),
            MTConfig : {
                group : 'baselayer',
                name : 'OSM_basic',
                title : 'Open Street Map',
                tools : []
            }
        });
    }
    else{
        var canBeVisible=true;
        for(var i in config.baseLayers){
            if(!config.baseLayers[i].disabled){
                switch(config.baseLayers[i].type){
                    case "Bing":
                        MM.addLayer({
                            visible: canBeVisible&&config.baseLayers[i].visible,
                            preload: Infinity,
                            source: new ol.source.BingMaps({
                                key: config.bingKey,
                                imagerySet: config.baseLayers[i].imagerySet
                            }),
                            MTConfig : {
                                group : 'baselayer',
                                name : 'baselayer'+i,
                                title : config.baseLayers[i].title,
                                tools : []
                            }
                        });
                    break;
                    case "OSM":
                        MM.addLayer({
                            visible: canBeVisible&&config.baseLayers[i].visible,
                            source: new ol.source.OSM({
                                url: 'https://{a-c}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                            }),
                            MTConfig : {
                                group : 'baselayer',
                                name : 'baselayer'+i,
                                title : config.baseLayers[i].title,
                                tools : []
                            }
                        });
                    break;
                    default:
                        console.info("Base layer "+config.baseLayers[i].name+" not implemented!");
                    break;
                }
                canBeVisible=canBeVisible&&(!config.baseLayers[i].visible);
            }
        }

    }
    //add layers
    layersInsert();
    //add marker for info
    MM.addMarkerLayer();
    //add measurement
    MM.addMeasuresLayer();

    //add layer panel to layout
    Ext.getCmp('west').add(MM.layerPanel());
    //add legend panel to layout
    Ext.getCmp('west').add(MM.legendPanel());
    //add preferences panel to layout
    Ext.getCmp('west').add(MM.prefPanel());
    //add plugins panel to layer
    for (var idx in plugins.plugins){
        var p=plugins.plugins;
        if(p[idx].type==undefined){
            p[idx].type='panel';
        };
        console.info("Configuring plugin:"+p[idx].title+" ("+p[idx].id+"); type: "+ p[idx].type);
        if((p[idx].type=='tbar')||(p[idx].type=='panel')){
            if(p[idx].region==undefined){
                p[idx].region='west';
            }
            if(config.layout[p[idx].region]!=undefined){
                if(config.layout[p[idx].region].width==0){
                    Ext.getCmp(p[idx].region).setWidth(400);
                }
            }
            if(p[idx].type=='panel'){
                if(Ext.getCmp('pluginspanel-'+p[idx].region)==undefined){
                    Ext.getCmp(p[idx].region).add(MM.pluginsPanel({region:p[idx].region}));
                }
            }
            else if(p[idx].type=='tbar'){
                Ext.getCmp(p[idx].region).addDocked(Ext.getCmp(p[idx].id));
            }
        }
        else if(p[idx].type=='tabpanel'){
            if((p[idx].region!='east')&&(p[idx].region!='west')){
                console.info('tabpanel can be put only in east or west region: '+p[idx].region+' not implemented.');
            }
            else{
                if(p[idx].id instanceof Array){
                    for (var i in p[idx].id){
                        Ext.getCmp(p[idx].region).add(Ext.getCmp(p[idx].id[i]));
                    }
                }
                else{
                    Ext.getCmp(p[idx].region).add(Ext.getCmp(p[idx].id));
                }
            }
        }
        else if(p[idx].type=='auto'){
            if((p[idx].region!='east')&&(p[idx].region!='west')&&(p[idx].region!='north')){
                console.info('tabpanel can be put only in east, west or north region: '+p[idx].region+' not implemented.');
            }
            else{
                plugins_data[p[idx].id].init()
            }
        }
    }


    Ext.getCmp('west').setActiveTab(0);
    //add mapToolBar to layout;
    Ext.getCmp('mapPanel').addDocked(MM.mapToolBar());

    //goelocation;
    geolocation = new ol.Geolocation({
      projection: view.getProjection()
    });
    accuracyFeature = new ol.Feature();
    trackPositionFeature = new ol.Feature();
    trackPositionFeature.setStyle(new ol.style.Style({
      image: new ol.style.Circle({
        radius: 6,
        fill: new ol.style.Fill({
          color: '#3399CC'
        }),
        stroke: new ol.style.Stroke({
          color: '#fff',
          width: 2
      })
      })
    }));
    geolocation.on('change:position', function() {
      var coordinates = geolocation.getPosition();
      trackPositionFeature.setGeometry(coordinates ? new ol.geom.Point(coordinates) : null);
      if((lastTrack == null)||((coordinates[0]!=lastTrack[0])&&(coordinates[1]!=lastTrack[1]))){
        map.getView().setCenter(coordinates);
        lastTrack=coordinates;
      }
    });
}

function startTrack(boolean)
{
  if(boolean){
    if(!geolocation.getTracking()){
      trackVector=new ol.layer.Vector({
        map: map,
        source: new ol.source.Vector({
          features: [accuracyFeature, trackPositionFeature]
        })
      });
      geolocation.setTracking(true);
    }
  }
  else{
    if(geolocation.getTracking()){
      geolocation.setTracking(false);
      lastTrack=null;
      trackVector.getSource().clear();
    }
  }
}

var __pendingTiles=0;
var __maxPendigTiles=0;

function layersInsert()
{
    var date,params;
    var visible=false;
    var def=true;
    var timeGroup;
    for(var j = datasets.length-1 ;j >=0; j--) {
        var items = datasets[j].items;
        var Config;
        var i;
        for (var ii = 0; ii<items.length; ii++) {

            ///order_layer
            //debugger;
            if(!config.dirictOrderLayer){
                i=ii; 
            }else{
                i=items.length-ii-1;
            }
            console.log(i);
            if (typeof items[i].visibility != 'undefined') {
                visible = items[i].visibility;
            } else {
                visible = false;
            }

            def = (typeof items[i].default != 'undefined') ? items[i].default : true;
            var timeGroup=(typeof items[i].timegroup != 'undefined') ? items[i].timegroup : null;
            var geoserverurl=(typeof items[i].references.geoserverurl != 'undefined')?items[i].references.geoserverurl:config.geoserver.url;
            var geoserverurlsrv=(typeof items[i].references.geoserverurlsrv != 'undefined')?items[i].references.geoserverurlsrv:config.geoserver.urlsrv;
            geoserverurlsrv=(typeof geoserverurlsrv==undefined)?geoserverurl:geoserverurlsrv;
            switch (items[i].type) {
                case 'raster':
                case 'vector':
                    params={'LAYERS': items[i].references.geoserver, 'TILED': true};
                    if(typeof items[i].references.extraParams!= 'undefined'){
                        var xPar=items[i].references.extraParams;
                        for(var k in xPar){
                            params[k]=xPar[k];
                        }
                    }
                    var source={};
                    if(rasCheck(geoserverurl)){
                        source=new ol.source.TileWMS(({
                            url: geoserverurl,
                            params: params,
                            projection: 'EPSG:3035',
                            serverType: 'geoserver'
                        }))
                    }
                    else{
                        source=new ol.source.TileWMS(({
                            url: geoserverurl,
                            params: params,
                            serverType: 'geoserver'
                        }))
                    }
                    Config = {
                        visible: visible,
                        source: source,
                        MTConfig: {
                            group: datasets[j].name,
                            groupTitle: datasets[j].title,
                            groupExpanded: datasets[j].expanded,
                            type:items[i].type,
                            name: items[i].name,
                            title: items[i].title,
                            titlePrefix: items[i].title,
                            tools: items[i].tools,
                            actioncolumn: items[i].actioncolumn,
                            toolbar:items[i].toolbar,
                            idfield: items[i].references.idfield,
                            references: items[i].references,
                            grid:items[i].grid,
                            default: def,
                            timeGroup: timeGroup,
                            geoserverurlsrv:geoserverurlsrv
                        }
                    };
                break;
                case 'tsraster':
                    var xdatex;
                    date = items[i].date[items[i].date.length - 1];
                    if((items[i].references.type!=undefined)&&(items[i].references.type=='rasdaman')){
                        xdatex='"'+dateToRas(date)+'"';
                    }
                    else{
                        xdatex=date;
                    }
                    params= {'LAYERS': items[i].references.geoserver + xdatex, 'TILED': true};
                    var source={};
                    if(rasCheck(geoserverurl)){
                        source=new ol.source.TileWMS(({
                            url: geoserverurl,
                            params: params,
                            projection: 'EPSG:3035',
                            serverType: 'geoserver'
                        }))
                    }
                    else{
                        source=new ol.source.TileWMS(({
                            url: geoserverurl,
                            params: params,
                            serverType: 'geoserver'
                        }))
                    }
                    if(typeof items[i].references.extraParams!= 'undefined'){
                        var xPar=items[i].references.extraParams;
                        for(var k in xPar){
                            params[k]=xPar[k];
                        }
                    }
                    Config = {
                        visible: visible,
                        source: source,
                        MTConfig: {
                            group: datasets[j].name,
                            groupTitle: datasets[j].title,
                            groupExpanded: datasets[j].expanded,
                            type:items[i].type,
                            name: items[i].name,
                            title: items[i].title + ' (' + date + ')',
                            titlePrefix: items[i].title,
                            date: date,
                            tools: items[i].tools,
                            allDate: items[i].date,
                            references: items[i].references,
                            grid:items[i].grid,
                            default: def,
                            timeGroup:timeGroup,
                            geoserverurlsrv:geoserverurlsrv
                        }
                    };
                break;
        		case 'tsvector':
                  params={'LAYERS': items[i].references.geoserver, 'TILED': true};
                  if(typeof items[i].references.extraParams!= 'undefined'){
                      var xPar=items[i].references.extraParams;
                      for(var k in xPar){
                          params[k]=xPar[k];
                      }
                  }
                  Config = {
                      visible: visible,
                      source: new ol.source.TileWMS(({
                          url: geoserverurl,
                          params: params,
                          serverType: 'geoserver'
                      })),
                      MTConfig: {
                          group: datasets[j].name,
                          groupTitle: datasets[j].title,
                          groupExpanded: datasets[j].expanded,
                          type:items[i].type,
                          name: items[i].name,
                          title: items[i].title,
                          titlePrefix: items[i].title,
                          tools: items[i].tools,
                          actioncolumn: items[i].actioncolumn,
                          tsactioncolumn: items[i].tsactioncolumn,
                          toolbar:items[i].toolbar,
                          tstoolbar:items[i].tstoolbar,
                          idfield: items[i].references.idfield,
                          references: items[i].references,
                          grid:items[i].grid,
                          default: def,
                          timeGroup: timeGroup,
                          geoserverurlsrv:geoserverurlsrv
                      }
                  };
        		break;
            }
            //tile load monitorig
            Config.source.on('tileloadstart', function(){
                if(__pendingTiles==0){
                    p.updateProgress(0,'Layer starts loading...');
                }
                __pendingTiles++;
                if(__pendingTiles>__maxPendigTiles){
                    __maxPendigTiles=__pendingTiles;
                }
            });
            Config.source.on('tileloadend', function(){
                if(__pendingTiles>0){
                    __pendingTiles--;
                    var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                    p.updateProgress(perc,Math.round(perc*100)+'%',true)
                }
                if(__pendingTiles==0){
                    p.updateProgress(0,'Ready...');
                }
            });
            Config.source.on('tileloaderror', function(){
                if(__pendingTiles>0){
                    __pendingTiles--;
                    var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                    p.updateProgress(perc,Math.round(perc*100)+'%',true)
                }
                if(__pendingTiles==0){
                    p.updateProgress(0,'Ready...');
                }
            });

            Config.MTConfig.MMHidden=(typeof items[i].hidden != 'undefined') ? items[i].hidden : false;
            if(typeof items[i].graphParams != 'undefined'){
                Config.MTConfig.graphParams = items[i].graphParams;
            }
            else{
                if (typeof items[i].bounds != 'undefined'){
                    if (items[i].bounds.length == 2){
                        if ((typeof items[i].bounds[0] == 'number') && (typeof items[i].bounds[1] == 'number')){
                            Config.MTConfig.bounds = items[i].bounds;
                        }
                    }
                }
                if (typeof items[i].um != 'undefined') {
                    Config.MTConfig.um = items[i].um;
                }
                if (typeof items[i].chart != 'undefined') {
                    Config.MTConfig.chart = items[i].chart;
                }
                if (typeof items[i].chartMode != 'undefined') {
                    Config.MTConfig.chartMode =items[i].chartMode;
                }
            }

            if(items[i].icon != undefined){
                Config.MTConfig.icon = items[i].icon;
            }

            if(items[i].edit != undefined){
              Config.MTConfig.edit=items[i].edit;
            }

            MM.addLayer(Config);
        }
    }
}

function rasCheck(url)
{
    var checked=false;
    var a=url.split('/');
    for (var i in a){
        if(a[i]=='rasdaman'){
            checked=true;
        }
    };
    return checked;
}