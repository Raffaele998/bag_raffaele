var MMM;
var BaseProj='EPSG:3857';//'EPSG:3035';//3857
var __labelFormat=0;
var __pendingTiles=0;
var __maxPendigTiles=0;

var __numberOfDate = 30;

var p;
var geolocation,accuracyFeature,trackPositionFeature,trackVector,lastTrack=null;
var lastTrack;

Ext.define('comboModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'name',   type:'string'},
        {name: 'id',     type: 'int'}
    ]
});

Ext.define('chartModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'date', type: 'date', dateFormat:'Ymd'},
        {name: 'value',   type: 'number', allowNull: true},
        {   name: 'time',
            type: 'integer',
            calculate: function(data) {
                return data.date.getTime();
            }
        },
        {   name: 'date2',   
            type: 'string',
            calculate: function(data) {
                return Ext.Date.format(data.date,"d/M\nY");
            }
        },
    ]
});

var envStore= Ext.create('Ext.data.Store',{
    model:'comboModel',
    storeId:'envStore',
    filterer:'bottomup',
    autoLoad:true,
    proxy:{
        type:'ajax',
        url: "server/env.php",
        reader: {
            type: 'json',
            rootProperty:'data'
        }
    }
});

function MapManagerMobile()
{
    this.bboxes= []; //boundigboxes container
    this.topLayersZIndex,
    this.map= null;
    this.extent= null;
    this.activeTimeSeries=0;

    this.setActiveTimeSeries=function(){
        var layers=MMM.map.getLayers().getArray();
        MMM.activeTimeSeries=0;
        for (var i in layers){
            if(layers[i].getProperties().MTConfig != undefined){
                if(layers[i].getProperties().MTConfig.type == 'tsraster'){
                    if(layers[i].getVisible()){
                        MMM.activeTimeSeries++;
                    }
                }
            }
        }
    }

    this.setTopLayersZIndex=function(number){
        this.topLayersZIndex=number;
    };

    this.layerStore= Ext.create('Ext.data.TreeStore',{
        storeId: 'layerStore',
        parentIdProperty: 'parentId',
        filterer:'bottomup',
        proxy:{
            url: 'server/layer_tree_store.php',
            type:'ajax',
            extraParams:{
                env:localStore.getItem('env')
            },
            reader:{
                type:'json',
                rootProperty:'data'
            }
        },
        filters:[
            function(item){
                if(item.data.dataset!=undefined){
                    var def= item.data.dataset.default == undefined ? true : item.data.dataset.default;
                    if(def){
                        return item;
                    }
                } else {
                    return item;
                }
            }
        ],
        root: {
            text: 'Home',
            expanded: true,
            //iconCls:'landsupport_xroot',
            children: []
        },
        listeners:{
            load: function(treestore, records, successful, operation, node, eOpts){
                if(successful){
                    MMM.setTopLayersZIndex(treestore.getTotalCount() + 100);
                    treestore.each(function(record){
                        if(record.get('dataset')!=undefined){
                            var zIndex=MMM.topLayersZIndex - record.get('iIndex');
                            record.get('dataset').zIndex=zIndex;
                            MMM.bldLayer(record.get('dataset'), record.get('id'));
                        }
                    },this,{filtered:true,collapsed:true});
                    MMM.getCapabilities();
                    MMM.setFirstDate();
                }
            }
        }
    });

    this.setFirstDate=function(){
        MMM.layerStore.each(function(record){
            if(record.isLeaf()){
                if(record.get('dataset') != undefined){
                    if(record.get('dataset').type=='tsraster' || record.get('dataset').type=='tsvector'){
                        if(record.get('checked')){
                            MMM.showSouth(record.get('data'));
                        }
                    }
                }
            }
        },this,{filtered:true,collapsed:true});
    }

    this.layerTreePanel=Ext.create(Ext.grid.Tree, {
        store: this.layerStore,
        scrollable:true,
        width: 300,
        listeners:{
            checkchange: function( cell, checked, record, e, eOpts ){
                MMM.treeRecourse(record,checked);
            },
            childlongpress: function(list, location,eOpts){
                var record=location.cell.getRecord();
                if(record.isRoot()){
                    MMM.map.getView().fit(MMM.extent, {size: MMM.map.getSize()});
                }
                else if(record.isLeaf()){
                    var layer=MMM.findLayerByName(record.get('id'));
                    if(record.get('checked')){
                        MMM.zoomToLayer(layer);
                    }
                }
            }
        }
    });

    this.treeRecourse=function(node,checked){
        if(node.isLeaf()){
            if(node.get('dataset').type=='tsraster' || node.get('dataset').type=='raster'){
                MMM._uncheckTSRastr(node.get('id'));
            }
            var layer=MMM.findLayerByName(node.get('id'));
            MMM.showMap(layer,checked);
        }
        else{
            if(node.hasChildNodes()){
                node.eachChild(function(child,a,b,c){
                    if(child!=undefined){
                        child.set('checked',checked);
                        MMM.treeRecourse(child,checked);
                    }
                });
            }
        }
    }

    this._uncheckTSRastr=function(id){
        this.layerStore.each(function(record){
            if(record.isLeaf()){
                if(record.get('dataset') != undefined){
                    if((record.get('dataset').type=='tsraster' || record.get('dataset').type=='raster') && record.get('id')!=id){
                        var layer=MMM.findLayerByName(record.get('id'));
                        MMM.showMap(layer,false);
                        record.set('checked',false);
                    }
                }
            }
        },this,{filtered:true,collapsed:true});
    }

    this.showMap=function(layer, visible){
        var type;
        if(layer!=-1){
            type=layer.getProperties().MTConfig.type;
            if(type=='raster' || type=='tsraster'){
                if(visible){
                    var layereconfig=layer.getProperties().MTConfig;
                    var layerTitle=layereconfig.title;
                    var geoserverUrl=layereconfig.references.geoserverurl!=undefined ? layereconfig.references.geoserverurl : config.geoserver.url;
                    if(geoserverUrl.indexOf('?')==-1){
                        geoserverUrl+='?';
                    }
                    else{
                        geoserverUrl+='&';
                    }
                    var geoserverLayer=layereconfig.references.geoserver;
                    var styleUrl=layereconfig.references.styleurl;
                    var legendUrl=styleUrl==undefined?geoserverUrl+'REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=20&HEIGHT=20&LAYER='+geoserverLayer : styleUrl;

                    var HTML="<h6>"+layerTitle.replaceAll(' ','\n')+"</h6><img src='"+legendUrl+"'>";
                    $('#raster-legend').html(HTML);
                    $('#fullLegend').show();
                } else {
                    $('#raster-legend').html('');
                    $('#fullLegend').hide();
                }
            }
            layer.setVisible(visible);
            Ext.getCmp('layerTreePanel').hide();
            if(MMM.checkTimeSeries(layer)){
                MMM.showSouth(layer.getProperties().MTConfig.data);
            }
        }
    }

    this.showSouth=function(date){
        if(date!=undefined){
            MMM.setActiveTimeSeries();
            var hidden=true;
            if(MMM.activeTimeSeries<=0){
                hidden=true;
            }
            else {
                hidden=false;
                Ext.getCmp('timeNavigatorButton1').setHtml(date);
            }
            Ext.getCmp('mapPanel').getTbar().setHidden(hidden);
            for(var i=0;i<3;i++){
                var id='timeNavigatorButton'+i;
                Ext.getCmp(id).setHidden(hidden);
            }   
        }
    }

    this.checkTimeSeries=function(layer){
        var isTimeSeries=false;
        if(layer.getProperties().MTConfig!=undefined){
            if(layer.getProperties().MTConfig.date!=undefined){
                isTimeSeries=true;
            }
        }
        return isTimeSeries;
    }

    this.setMap=function(map)
    {
        this.map= map;
    };

    this.markerLayer;
    /** Spercial layer: markers for info and time series */
    this.addMarkerLayer = function()
    {
        //marker
        var iconFeature = new ol.Feature({
            /*geometry: new ol.geom.Point([0, 0]),
            name: 'Selected pixel'*/
        });

        var iconStyle = new ol.style.Style({
            fill: new ol.style.Fill({
                color: 'rgba(255, 255, 255, 0.2)'
            }),
            stroke: new ol.style.Stroke({
                color: '#000000',
                width: 2
            }),
            image: new ol.style.Circle({
                radius: 7,
                fill: new ol.style.Fill({
                    color: '#688c35'
                }),
                stroke: new ol.style.Stroke({
                    color: '#ffffff',
                    width: 2
                })
            })
        });

        iconFeature.setStyle(iconStyle);

        var vectorSource = new ol.source.Vector({
            features: []//iconFeature]
        });

        var idx = 10000; //this.map.getLayers().getArray().length;
        var vectorLayer = new ol.layer.Vector({
            source: vectorSource,
            zIndex: 10000,
            visible: false,
            MTConfig: {
                group: "special",
                groupTitle: locale.special,
                idx: idx,
                name: "marker",
                title: locale.marker,
                type:'marker'
            }
        });

        this.map.addLayer(vectorLayer);

        this.markerLayer = vectorLayer;
    };

    this.setMarker = function(geometryType,coor,srs,id,colorH,layerID,infoType, title)
    {
        var labelTxt;
        var marker=this.markerLayer;

        var opacity = 0;

        if(typeof infoType == 'undefined'){
            infoType = 'info';
        }

        if(typeof colorH == 'undefined'){
            color = '#688c35';
            colorH=color;
        }

        var rgb = MMM._hexToRgb(colorH);

        if(typeof layerID == 'undefined'){
            layerID = -1;
        }

        if(id==0){
            this.markerRemoveFeatures();
        }

        var label = null;
        switch(infoType){
            case 'info':
                labelTxt = locale.info;
                break;
            case 'custom':
                labelTxt = (title==undefined) ? String(id) : title+'\n'+String(id);
                label = new ol.style.Text({
                    text: labelTxt,
                    font : 'bold 18px sans',
                    fill: new ol.style.Fill({color:  colorH}),
                    stroke: new ol.style.Stroke({color: '#ffffff', width: 3}),
                    textAlign: 'center'
                });
                break;
            default:
                labelTxt = (title==undefined) ? String(id) : title+'\n'+String(id);
                break;
        }
        var geometry;
        switch(geometryType) {
            case 'Point':
            default:
                geometry = new ol.geom.Point(coor);
                label = new ol.style.Text({
                    text: labelTxt,
                    fill: new ol.style.Fill({color:  colorH}),
                    stroke: new ol.style.Stroke({color: '#ffffff', width: 3}),
                    offsetY: -75/4,
                    textAlign: 'center'
                });
                break;
            case 'LineString':
                geometry = new ol.geom.LineString(coor);
                break;
            case 'LinearRing':
                geometry = new ol.geom.LinearRing(coor);
                break;
            case 'Polygon':
                geometry = new ol.geom.Polygon(coor);
                opacity = 0.2;
                break;
            case 'MultiPoint':
                geometry = new ol.geom.MultiPoint(coor);
                break;
            case 'MultiLineString':
                geometry = new ol.geom.MultiLineString(coor);
                break;
            case 'MultiPolygon':
                geometry = new ol.geom.MultiPolygon(coor);
                //opacity = 0.5;
                break;
            case 'GeometryCollection':
                geometry = new ol.geom.GeometryCollection(coor);
                break;
            case 'Circle':
                geometry = new ol.geom.Circle(coor);
                break;
        }

        geometry.transform(srs,this.map.getView().getProjection().getCode());

        var feature = new ol.Feature({
            geometry: geometry,
            name: 'Selected pixel',
            layerId : layerID
        });

        var color = 'rgba('+rgb.r+','+rgb.g+','+rgb.b+','+opacity+')';

        var iconStyleCfg={
            fill: new ol.style.Fill({
                color: color,
            }),
            stroke: new ol.style.Stroke({
                color: colorH,//'#000000',
                width: 6
            }),
            text: label
        }

        if( typeof InstallTrigger !== 'undefined'){ //if browser is firefox
            iconStyleCfg.image=new ol.style.Circle({
                radius: 12,
                fill: new ol.style.Fill({
                    color: colorH
                }),
                stroke: new ol.style.Stroke({
                    color: '#ffffff',
                    width: 3
                })
            });
        }
        else{
            iconStyleCfg.image=new ol.style.Icon({
                color: colorH,
                //crosOrigin: 'anonymous',
                //opacity: 0.5,
                scale: 0.25,
                anchor: [0.5, 1],
                //imgSize: [40,20],
                src: "resources/icone/marker.svg"
            });
        }

        var iconStyle = new ol.style.Style(iconStyleCfg);



        feature.setStyle(iconStyle);

        marker.getSource().addFeature(feature);
        //marker.setOpacity(opacity);

        if(!marker.get('visible')){
            marker.setVisible(true);
        }

        return geometry;
    };

    this.markerRemoveFeatures = function()
    {
        var marker=this.markerLayer;
        var features=marker.getSource().getFeatures();
        var fLength=features.length;
        for(var i=0;i<fLength;i++){
            marker.getSource().removeFeature(features[i]);
        }
    };

    this.markerRemoveFeaturesBy = function(param, value)
    {
        var marker=this.markerLayer;
        var features=marker.getSource().getFeatures();
        for (var i = 0; i < features.length; i++){
            var properties = features[i].getProperties();
            if(properties[param] == value){
                marker.getSource().removeFeature(features[i]);
            }
        }
    };

    this.markerGetFeatureById = function(id)
    {
        var marker=this.markerLayer;
        var features=marker.getSource().getFeatures();
        var foundFeatures=[];
        for (var i = 0; i < features.length; i++){
            var properties = features[i].getProperties();
            if(properties['layerId'] == id){
                foundFeatures.push(features[i]);
            }
        }
        return foundFeatures;
    }

    this._hexToRgb = function(hex)
    {
        var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    };

    this.setExtent=function(extent)
    {
        this.extent=extent;
    };

    this.mapInit=function()
    {
        var bbox=config.bbextent;
        var extent = ol.proj.transformExtent([bbox.left, bbox.bottom, bbox.right, bbox.top], 'EPSG:900913', 'EPSG:3857');

        MMM.setExtent(extent);

        scaleLineControl = new ol.control.ScaleLine();

        var mousePositionControl = new ol.control.MousePosition({
            className: 'mouse_position',
            coordinateFormat: function(coord){ //ol.coordinate.createStringXY(4),
                var template='<span>&nbsp;&nbsp;Long.:{x}, Lat.:{y} (WGS84 EPSG:4326)&nbsp;&nbsp;</span>';
                //todo infowin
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
            projection: 'EPSG:3857',
            zoom: config.view.zoom,
            minZoom: config.view.minZoom,
            maxZoom: config.view.maxZoom
        });

        var olLayer=new ol.layer.Tile({
            source: new ol.source.OSM()
        });

        var bingLayer=new ol.layer.Tile({
            visible: true,
            preload: Infinity,
            source: new ol.source.BingMaps({
                key: config.bingKey,
                imagerySet: 'AerialWithLabels'
            })
        });

        //map
        map = new ol.Map({
            target: 'map',
            renderer: 'canvas',
            view: view,
            controls: ol.control.defaults.defaults({
                attributionOptions: /** @type {olx.control.AttributionOptions} */ ({
                    collapsible: false
                })
            }).extend([
                scaleLineControl,mousePositionControl
            ]),
            layers: [
                bingLayer //,olLayer
            ]
        });

        map.once('postcompose',function(evnt){
            MMM.map.getView().fit(MMM.extent, {size: MMM.map.getSize()}); 
        });

        map.on('click', MMM.onMapClick);

        MMM.setMap(map);

        p = Ext.create('Ext.Progress', {
            renderTo: 'progressbar',
            text:'Ready',
            id:'pbar',
            cls:'left-align',
            value: 0
        });
        p.setValue(1);
        p.setText('Ready');

        MMM.addMarkerLayer();

        //goelocation;
        geolocation = new ol.Geolocation({
            projection: view.getProjection()
        });
        accuracyFeature = new ol.Feature();
        trackPositionFeature = new ol.Feature();
        geolocation.on('change:position', function() {
            var coordinates = geolocation.getPosition();
            var accuracy = geolocation.getAccuracy();
            trackPositionFeature.setStyle(new ol.style.Style({
                image: new ol.style.Circle({
                    radius: accuracy,
                    fill: new ol.style.Fill({
                        color: 'rgba(51, 153, 204, 0.40)'
                    }),
                    stroke: new ol.style.Stroke({
                        //color: '#fff',
                        color: '#3399CC',
                        width: 3
                    })
                })
            }));
            trackPositionFeature.setGeometry(coordinates ? new ol.geom.Point(coordinates) : null);
            if((lastTrack == null)||((coordinates[0]!=lastTrack[0])&&(coordinates[1]!=lastTrack[1]))){
                MMM.map.getView().setCenter(coordinates);
                MMM.map.getView().setZoom(18);
                lastTrack=coordinates;
            }
        });
    };

    this.startTrack= function(boolean)
    {
        if(boolean){
            if(!geolocation.getTracking()){
                trackVector=new ol.layer.Vector({
                    map: MMM.map,
                    source: new ol.source.Vector({
                        features: [accuracyFeature, trackPositionFeature]
                    })
                });
                geolocation.setTracking(true);
            }
            else if(lastTrack != null){
                MMM.map.getView().setCenter(lastTrack);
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
    
    this.onMapClick=function(evt){
        var ctrlKey= evt.originalEvent.ctrlKey;
        var pixel= evt.pixel;
        var coor= evt.coordinate;
        var srs= MMM.map.getView().getProjection().getCode();
        var viewResolution= MMM.map.getView().getResolution();
        var visibles=MMM.visibleLayers();

        MMM.setWinPos(0,0);
        if(visibles!=-1){
            Ext.getCmp('MAINPanel').setMasked(true);
            if(Ext.getCmp('infoPanel')!=undefined){
                MMM.infoPanelClear();
            }
            for(var i in visibles){
                if(visibles[i].getProperties().MTConfig.group!=undefined && visibles[i].getProperties().MTConfig.group=='special'){
                    //nulla;
                }
                else{
                    if(Ext.getCmp('infopanel')!=undefined){
                        if(!MMM.dialog.isHidden()){
                            MMM.dialog.hide();
                        }
                    }
                    var url= visibles[i].getSource().getFeatureInfoUrl(evt.coordinate, viewResolution, srs, {'INFO_FORMAT': 'application/json'});
                    if(visibles[i].getProperties().MTConfig.type=='tsraster'){
                        var gconfig={
                            visibles:visibles[i],
                            url:url,
                            coordinate:coor,
                            i:pixel[0],
                            j:pixel[1],
                            w:MMM.map.getView().getViewportSize_()[0],
                            h:MMM.map.getView().getViewportSize_()[1],
                            bbox: MMM.map.getView().calculateExtent()
                        }
                        MMM.showTimeSeries(gconfig); //visibles[i],url,coor);
                    }
                    else{
                        MMM.showLayerInfo(visibles[i],url,coor);
                    }
                }
            }
        }
    }

    this.infoPanelClear=function(){
        Ext.getCmp('infoPanel').setHtml('');
        nInfoBadge=0;
        Ext.getCmp('infoPanel').tab.setBadgeText('')
        Ext.getCmp('chartPanel').removeAt(1);
        Ext.getCmp('chartPanel').tab.setBadgeText('')
        MMM.markerRemoveFeatures();
    }

    this.dialog=Ext.create({
        xtype: 'dialog',
        maximizable:true,
        maxHeight: 500,
        scrollable:true,
        buttons: {   
            ok:function(){
                    this.up('dialog').hide();
            }
        },
        listeners:{
            close: function(panel, eOpts){
                MMM.markerRemoveFeatures();
            },
            hide: function(panel, eOpts){
                MMM.markerRemoveFeatures();
            },
            destroy: function(panel, eOpts){
                MMM.markerRemoveFeatures();
            } 
        }
    });

    this.bldLayer=function(dataset,id){
        var myConfig, timeGroup, date, params, visible=false, def=true, layer;
        if (typeof dataset.visibility != 'undefined') {
            visible = dataset.visibility;
        } else {
            visible = false;
        }
        def = (typeof dataset.default != 'undefined') ? dataset.default : true;
        var geoserverurl=(typeof dataset.references.geoserverurl != 'undefined')?dataset.references.geoserverurl: config.geoserver.url;
        var geoserverurlsrv=(typeof dataset.references.geoserverurlsrv != 'undefined')?dataset.references.geoserverurlsrv: config.geoserver.urlsrv;
        geoserverurlsrv=(typeof geoserverurlsrv==undefined)?geoserverurl:geoserverurlsrv;
        if(typeof dataset.references.projection=='undefined'){
            dataset.references.projection=null;
        }
        switch(dataset.type){
            case 'raster':
            case 'vector':
            case 'tsvector':
                var params={'LAYERS': dataset.references.geoserver, 'TILED': true};
                if(typeof dataset.references.extraParams!= 'undefined'){
                    var xPar=dataset.references.extraParams;
                    for(var k in xPar){
                        params[k]=xPar[k];
                    }
                }
                var source={};
                if((dataset.references.type!=undefined)&&(dataset.references.type=='xyz')){
                    source=new ol.source.XYZ(({
                        url: geoserverurl,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        serverType: 'xyz', 
                        maxZoom: (dataset.references.maxZoom!=undefined)? dataset.references.maxZoom: 42,
                        minZoom: (dataset.references.minZoom!=undefined)? dataset.references.minZoom: 0
                    }));
                }
                else if(rasCheck(geoserverurl)){
                    source=new ol.source.TileWMS(({
                        url: geoserverurl,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        params: params,
                        //projection: 'EPSG:3035',
                        projection: dataset.references.projection,
                        serverType: 'geoserver'
                    }))
                }
                else{
                    source=new ol.source.TileWMS(({
                        url: geoserverurl,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        params: params,
                        serverType: 'geoserver',
                        projection: dataset.references.projection
                    }))
                }
            break;
            case 'tsraster':
                var xdatex;
                date = dataset.date[dataset.date.length - 1];
                dataset.data=date;
                dataset.titlePrefix=dataset.title;
                if(dataset.references.type!=undefined) {
                    if (dataset.references.type=='rasdaman'){
                        xdatex = '"'+dateToRas(date)+'"';
                    }
                    else if(dataset.references.type=='postgis'){
                        xdatex = date; // dateToRas(date);
                    }
                    else if(dataset.references.type=='imagemosaic'){
                        xdatex = dateToRas(date);
                    }
                    else {
                        xdatex = date;
                    }	
                }
                else{
                    xdatex = date;
                }
                if((dataset.references.type!=undefined)&&(dataset.references.type=='imagemosaic')){
                    params = {'LAYERS': dataset.references.geoserver, 'TIME': xdatex, 'TILED': true};
                }
                else if((dataset.references.type!=undefined)&&(dataset.references.type=='postgis')){
                    params = {'LAYERS': dataset.references.geoserver, 'viewparams': "date:" + xdatex, 'TILED': true};
                }
                else {
                    params = {'LAYERS': dataset.references.geoserver + xdatex, 'TILED': true};
                }
                var source={};
                if((dataset.references.type!=undefined)&&(dataset.references.type=='xyz')){
                    var xyzdate=dateToRas(date);
                    var xyzurl=geoserverurl.replaceAll("{date}",xyzdate);
                    source=new ol.source.XYZ(({
                        url: xyzurl,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        //params: params,
                        //projection: 'EPSG:3035',
                        serverType: 'xyz',
                        maxZoom: (dataset.references.maxZoom!=undefined)? dataset.references.maxZoom: 42,
                        minZoom: (dataset.references.minZoom!=undefined)? dataset.references.minZoom: 0
                    }));
                }
                else if(rasCheck(geoserverurl)){
                    source=new ol.source.TileWMS(({
                        url: geoserverurl,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        params: params,
                        //projection: 'EPSG:3035',
                        serverType: 'geoserver',
                        projection: dataset.references.projection
                    }))
                }
                else{
                    source=new ol.source.TileWMS(({
                        url: geoserverurl,
                        params: params,
                        crossOrigin: (typeof dataset.references.cors == 'undefined') ? null : dataset.references.cors,
                        serverType: 'geoserver',
                        projection: dataset.references.projection
                    }))
                }
                if(typeof dataset.references.extraParams!= 'undefined'){
                    var xPar=dataset.references.extraParams;
                    for(var k in xPar){
                        params[k]=xPar[k];
                    }
                }
            break;
        }

        //tile load monitorig
        source.on('tileloadstart', function(){
            if(__pendingTiles==0){
                //p.updateProgress(0,'Layer starts loading...');
                p.setValue(0);
                p.setText('Layer starts loading...');
            }
            __pendingTiles++;
            if(__pendingTiles>__maxPendigTiles){
                __maxPendigTiles=__pendingTiles;
            }
        });
        source.on('tileloadend', function(){
            if(__pendingTiles>0){
                __pendingTiles--;
                var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                //p.updateProgress(perc,Math.round(perc*100)+'%',true)
                p.setValue(perc);
                p.setText(Math.round(perc*100)+'%');
            }
            if(__pendingTiles==0){
                //p.updateProgress(0,'Ready...');
                p.setValue(1);
                p.setText('Ready');
            }
        });
        source.on('tileloaderror', function(){
            if(__pendingTiles>0){
                __pendingTiles--;
                var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                //p.updateProgress(perc,Math.round(perc*100)+'%',true)
                p.setValue(perc);
                p.setText(Math.round(perc*100)+'%');
            }
            if(__pendingTiles==0){
                //p.updateProgress(0,'Ready...');
                p.setValue(1);
                p.setText('Ready');
            }
        });


        myConfig = {
            visible: visible,
            source: source,
            zIndex:dataset.zIndex,
            MTConfig: dataset
        }

        switch(dataset.type){
            case 'geoJSON':
            case 'GeoJSON':
                layer=new ol.layer.Vector(myConfig);
            break;
            case 'group':
                layer=new ol.layer.Group(myConfig);
            break;
            default:
                layer=new ol.layer.Tile(myConfig);
            break;
        }
        this.map.addLayer(layer);
        this.bboxes.push({name:dataset.references.geoserver});
        if(dataset.type=='tsraster' || dataset.type=='raster'){            
            MMM._uncheckTSRastr(id);
        }
        if(MMM.checkTimeSeries(layer)){
            if(layer.getVisible()){
                //MMM.activeTimeSeries++;
                //debugger;
                MMM.setActiveTimeSeries();
                MMM.showSouth();
            }
        }
    };

    this.findLayerByName=function(name){
        var layers=MMM.map.getLayers().getArray();
        for (var i in layers){
            if(layers[i].getProperties().MTConfig != undefined){
                var lname=layers[i].getProperties().MTConfig.name;
                if(lname==name){
                    return layers[i];
                }
            }
        }
        //console.error('Layer: '+name+' not found!')
        return -1;
    }

    this.visibleLayers=function(){
        var visibleLayers=new Array();
        var found=false;
        var layers=MMM.map.getLayers().getArray();
        for (var i in layers){
            if(layers[i].getProperties().MTConfig != undefined){
                if(layers[i].getVisible()){
                    visibleLayers.push(layers[i]);
                    found=true;
                }
            }
        }
        if(found){
            return visibleLayers;
        }
        else{
            return -1;
        }
    }

    this.getCapabilities= function()
    {
        var wmsServers = new Array;
        this.layerStore.each(function(record){
            var tmp, nameSpace, uri=null, present;
            if(record.get('leaf') && (record.get('group') != 'baselayer') && (record.get('dataset')!=undefined)){
                var urlsrv=(record.get('dataset').geoserverurlsrv==undefined)?config.geoserver.urlsrv: record.get('dataset').geoserverurlsrv;
                if(urlsrv.indexOf('?')==-1){
                    urlsrv+='?';
                }
                else{
                    urlsrv+='&';
                }
                var references=record.get('dataset').references;
                if((references.type==undefined)||(references.type=='geoserver')||(references.type=='postgis')){
                    nameSpace = references.geoserver.split(':')[0];
                    uri =  urlsrv + 'service=WMS&version=1.3.0&request=GetCapabilities&namespace=' + nameSpace;
                }
                else if(references.type!="xyz"){
                    uri =  urlsrv + 'service=WMS&version=1.3.0&request=GetCapabilities';//&namespace=' + nameSpace;
                }
                if(uri!=null){
                    present=false;

                    for(var i = 0;i < wmsServers.length; i++){

                        present = (wmsServers[i] == uri) ? true : false;

                    }

                    if(!present){
                        wmsServers.push(uri);
                    }
                }
            }
        }, this, {filtered:true, collapsed:true});
        if(!config.skipGetCapabilities){
            for(var i = 0; i < wmsServers.length; i++){
                var url = wmsServers[i];
                Ext.Ajax.request({
                    async: true,
                    url: 'server/proxy.php',
                    timeout : timeout,
                    params: {
                        url: url
                    },
                    success: function (response, opts) {
                        MMM._setBbox(response.responseText);
                    },
                    failure: function (response, opts) {
                        console.error('server-side failure with status code ' + response.status);
                    }
                });
            }
        }
    }

    this._setBbox = function(response)
    {
        var s0,s1,s2, data = new Array(),attr;
        var xmlJSON=null;
        try{
            xmlJSON = $.xml2json(response); //REQUIRE jquery.xml2json.js
        }
        catch(err){
            console.info(err);
        }
        if(xmlJSON!=null){
            if(xmlJSON.Capability!=undefined){
                var layers = xmlJSON.Capability.Layer.Layer;
                for (var i = 0; i < layers.length; i++) {
                    s0 = layers[i].Name; //WMS layer name
                    attr = layers[i].BoundingBox;
                    var bboxId=MMM._bboxToSet(s0);
                    if((bboxId!=null)&&(MMM.bboxesMissed!=0)){
                        if(Array.isArray(attr)){
                            for (var j = 0; j < attr.length; j++) {
                                if(attr[j].CRS.split(':')[0] == 'EPSG'){
                                    s1 = attr[j].CRS;
                                    if((attr[j].CRS.split(':')[1] == '4326')||(attr[j].CRS.split(':')[1] == BaseProj)){
                                        s2 = [
                                            Number(attr[j].miny),
                                            Number(attr[j].minx),
                                            Number(attr[j].maxy),
                                            Number(attr[j].maxx)
                                        ];
                                    }
                                    else{
                                        s2 = [
                                            Number(attr[j].minx),
                                            Number(attr[j].miny),
                                            Number(attr[j].maxx),
                                            Number(attr[j].maxy)
                                        ];
                                    }
                                    //data.push({name: s0, epsg: s1, bbox: s2});
                                    console.groupCollapsed('layerName: '+s0+' set!');
                                    console.table(s2);
                                    console.info('epsg: '+s1);
                                    console.groupEnd('layerName: '+s0+' set!');
                                }
                            }
                        }
                        else{
                            if(attr.CRS.split(':')[0] == 'EPSG'){
                                s1 = attr.CRS;
                                if(attr.CRS.split(':')[1] == '4326'){
                                    s2 = [
                                        Number(attr.miny),
                                        Number(attr.minx),
                                        Number(attr.maxy),
                                        Number(attr.maxx)
                                    ];
                                }
                                else{
                                    s2 = [
                                        Number(attr.minx),
                                        Number(attr.miny),
                                        Number(attr.maxx),
                                        Number(attr.maxy)
                                    ];
                                }
                                //data.push({name: s0, epsg: s1, bbox: s2});
                                console.groupCollapsed('layerName: '+s0+' set!');
                                console.table(s2);
                                console.info('epsg: '+s1);
                                console.groupEnd('layerName: '+s0+' set!');
                            }
                        }
                        MMM.bboxes[bboxId].epsg=s1;
                        MMM.bboxes[bboxId].bbox=s2;
                        MMM.bboxesMissed--;
                    }
                }
                console.time(layers.length+' layers in ');
            }
        }
        console.groupCollapsed('Seting Bounding Boxes Set');
        //this.bboxes = this.bboxes.concat(data);
        console.groupEnd('Seting Bounding Boxes Set');
    };

    this._getBbox = function(layerName)
    {
        var bbox = null;
        for(var i = 0; i < this.bboxes.length; i++){
            if(this.bboxes[i].name == layerName){
                bbox = {epsg: this.bboxes[i].epsg, bbox: this.bboxes[i].bbox};
                return bbox;
            }
            else if(this.bboxes[i].name==layerName.substring(0,this.bboxes[i].name.length)){
                bbox = {epsg: this.bboxes[i].epsg, bbox: this.bboxes[i].bbox};
                return bbox;
            }
        };

        return bbox;
    };

    this._bboxToSet = function(name)
    {
        var idx=null;
        
        for(var i=0;i<MMM.bboxes.length; i++){
            if(MMM.bboxes[i].name==name && MMM.bboxes[i].bbox==undefined){
                idx=i;
            }
            else if(MMM.bboxes[i].name==name.substring(0,MMM.bboxes[i].name.length)&& MMM.bboxes[i].bbox==undefined){
                idx=i;
            }
        }
        return idx;
    }

    this.zoomToLayer=function(layer){
        var layerName,bbox,extention;
        if(layer.getProperties().MTConfig.type == 'GeoJSON'){
            layerName = layer.getProperties().MTConfig.name;
            bbox = MMM._getBbox(layerName);
        }
        else if((layer.getProperties().MTConfig.references.extraParams!=undefined)&&(layer.getProperties().MTConfig.references.extraParams.viewparams!=undefined)){
            var name=layer.getProperties().MTConfig.name;
            Ext.Ajax.request({
                async: false,
                url: 'server/req.php',
                timeout : timeout,
                params: {
                    mode: 'bbox',
                    params:Ext.JSON.encode({
                        layer_name: name
                    })
                },
                success: function (response, opts) {
                    var result=Ext.JSON.decode(response.responseText);
                    if(result.success){
                        bbox=result.bbox;
                    }
                    else{
                        Ext.Msg.alert(locale.alert,result.errors.reason);                                        
                    }
                },
                failure: function (response, opts) {
                    console.error('server-side failure with status code ' + response.status);
                }
            });
        }
        else {
            layerName = layer.getSource().getParams().LAYERS;
            bbox = MMM._getBbox(layerName);
        }
        extention = (bbox.bbox != undefined) ? ol.proj.transformExtent(bbox.bbox, bbox.epsg, MMM.map.getView().getProjection().getCode()) : MMM.extent;
        MMM.map.getView().fit(extention, {size: MMM.map.getSize()});
    }

    this._urlMapServicesParser = function(url,geoserverurlsrv)
    {
        var splittedElement;
        var result = {};
        url = decodeURI(url);
        var tmp = url.split('?');

        result.url = (geoserverurlsrv==undefined)?tmp[0]:geoserverurlsrv;

        var urlsplitted = tmp[1].split('&');
        for(element in urlsplitted){
            var position=urlsplitted[element].search('=');
            result[urlsplitted[element].substring(0, position).toLowerCase()]=decodeURIComponent(urlsplitted[element].substring(position+1));
            /*splittedElement = urlsplitted[element].split('=');
            result[splittedElement[0].toLowerCase()]=decodeURIComponent(splittedElement[1]);*/
        }
        return result;
    }

    this.winX=0;
    this.winY=0;
    this.setWinPos=function(x,y){
        this.winX=x;
        this.winY=y;
    }

    var nInfoBadge=0;
    this.infoWindow=function(store){
        Ext.getCmp('MAINPanel').setMasked(false);
        var lay=store.lay;
        var coor=store.coor;
        var newTitle=store.lay.getProperties().MTConfig.title;
        var name=store.lay.getProperties().MTConfig.name;
        var html='<table class="info-table-m">';
        if(store.getCount()>0){
            for(var i=0; i<store.getCount(); i++){
                var record=store.getAt(i).data;
                if(lay.getProperties().MTConfig.type=='tsraster'){
                    newTitle=lay.getProperties().MTConfig.titlePrefix+' ('+lay.getProperties().MTConfig.data+')';
                }
                html+="<thead><tr style='background-color:"+/*infoMarker.color+*/" !important;'><th colspan='2'>"+/*infoMarker.number+"Info - "+*/newTitle+"</th></tr></thead>";
                for(var j in record){
                    if(j!='geometry'){
                        if(j=='id' && typeof(record[j])=='string' && record[j].indexOf('extModel')!=-1){
                            
                        } else if(j=="GRAY_INDEX"){
                            html+='<tr><td><b>Pixel value</b></td><td>'+record[j]+'</td></tr>';
                        } else{
                            html+='<tr><td><b>'+j+'</b></td><td>'+record[j]+'</td></tr>';
                        }
                    }
                }
            }
            html+='</tbody></table></div>';

            MMM.setMarker('Point', coor, MMM.map.getView().getProjection().getCode(), name, undefined, name, 'info', undefined)

            if(Ext.getCmp('infoPanel')!=undefined){
                html=Ext.getCmp('infoPanel').getHtml(html)+html;
                Ext.getCmp('infoPanel').setHtml(html);
                Ext.getCmp('infoPanel').tab.setBadgeText(++nInfoBadge);
                Ext.getCmp('MainTabPanel').setActiveItem(1);
            }
            else{                
                if(!MMM.dialog.isHidden()){
                    html=MMM.dialog.getHtml(html)+html;
                }
                MMM.dialog.setHtml(html);
                MMM.dialog.show();
            }

        }
    }

    this.showLayerInfo=function(lay, url, coor){
        var layerType = lay.getProperties().MTConfig.type;
        var layerName = lay.getProperties().MTConfig.name;
        var geoserverurlsrv = lay.getProperties().MTConfig.geoserverurlsrv!=undefined?lay.getProperties().MTConfig.geoserverurlsrv:config.geoserver.urlsrv;

        var baseUrl = lay.getSource().getUrls()[0].replace('ows','wms');
        var typeName = lay.getSource().getParams().LAYERS;
        var viewParams= (lay.getSource().getParams().viewparams!=undefined)? lay.getSource().getParams().viewparams: '';

        if(layerType != 'GeoJSON'){
            var requestParams;
            if(layerType=='tsvector'){
              requestParams={
                service:'DIRECT',
                layer_name:layerName,
                extraParams:lay.getProperties().MTConfig.extraParams,
                //gid:gid,
                coor:coor
              }
            }
            else if((layerType=='tsvector')&&(type=='tsvector0')){
              requestParams={
                service:'DIRECT',
                layer_name:layerName,
                extraParams:lay.getProperties().MTConfig.extraParams,
                //gid:gid,
                coor:coor
              }
            }
            else if(lay.getProperties().MTConfig.references.type=='xyz'){
                requestParams={
                    service:'DIRECT',
                    layer_name:layerName,
                    coor:coor,
                    //date:MM.selectedLayer.getProperties().MTConfig.date,
                    srid:MMM.map.getView().getProjection().getCode()
                }
            }
            else{
              requestParams = this._urlMapServicesParser(url,geoserverurlsrv);
              requestParams.layer_name=layerName;
            }
            if(lay.getProperties().MTConfig.references.pvconversion!=undefined){
                requestParams.pvconversion=lay.getProperties().MTConfig.references.pvconversion;
            }
            Ext.Ajax.request({
                url: 'server/req.php',
                timeout : timeout,
                lay:lay,
                params: {
                    mode:'fields', layer_type: layerType, params: JSON.stringify(requestParams)
                },
                callback: function(){},
                success: function (response, eOpts) {
                    var resp=Ext.JSON.decode(response.responseText);
                    var lay=eOpts.lay;
                    var propertiesStore = new Ext.data.Store({
                        storeId: lay.getProperties().MTConfig.name,
                        autoDestroy: true,
                        autoLoad: true,
                        fields:resp,
                        remoteFilter:true,
                        pageSize: 25,
                        remoteSort:true,
                        lay:lay,
                        coor:coor,
                        proxy: {
                            type: 'ajax',
                            url: 'server/req.php',
                            extraParams: {
                                coor:JSON.stringify(coor),mode:'build_store', layer_type: layerType, params: JSON.stringify(requestParams)
                            },
                            reader: {
                                rootProperty: 'data',
                                totalProperty: 'totaldata'
                            }
                        },
                        listeners:{
                            load:function(store, records, successful, operation, eOpts){
                                MMM.infoWindow(store);
                            }
                        }
                    });
                    propertiesStore.load();
                },
                failure: function (response, opts) {
                    console.error('Server-side failure with status code ' + response.status);
                }
            });
        }
    }

    this.showTimeSeries=function(gconfig){//lay, url, coor){
        var lay=gconfig.visibles;
        var url=gconfig.url;
        var coor=gconfig.coordinate
        MMM.showLayerInfo(lay,url,coor);
        var layerName = lay.getProperties().MTConfig.name;
        var env=localStore.getItem('env');
        var x=coor[0];
        var y=coor[1];
        var srs= MMM.map.getView().getProjection().getCode();
        var url="server/graph.php";
        var MTConfig=lay.getProperties().MTConfig;
        var chartType=MTConfig.chart;
        var precision=MTConfig.decimalPrecision == undefined ? 2: MTConfig.decimaPrecision;
        var currentDate=MTConfig.data;
        var numberOfDate=MTConfig.numberOfDate == undefined ? __numberOfDate : MTConfig.numberOfDate;
        var date=MTConfig.date;
        var currentPos=date.indexOf(currentDate);
        var toEnd= (date.length - currentPos) < numberOfDate/2 ? (date.length - currentPos -1) : numberOfDate/2;
        var fromStart = currentPos - (numberOfDate - toEnd) + 1;
        var start=date[fromStart];
        var end = date[currentPos + toEnd]; 
        //debugger;
        if(chartType != null && chartType  == 'column'){
            chartType = 'bar';
            xAxisType = 'category';
            xAxisFields='date2';
        } else {
            chartType = 'line';
            xAxisType='time';
            xAxisFields='time';
        }

        var store=Ext.create('Ext.data.Store', {
            model: 'chartModel',
            autoLoad:true,
            proxy: {
                type: 'ajax',
                url: url,
                startParam:'',
                limitParam:'',
                extraParams: {
                    env:env,
                    layer:layerName,
                    x:x,
                    y:y,
                    srs:srs,
                    start:start,
                    end:end,
                    i: gconfig.i,
                    j: gconfig.j,
                    w: gconfig.w,
                    h: gconfig.h,
                    bbox:"["+gconfig.bbox[0]+","+gconfig.bbox[1]+","+gconfig.bbox[2]+","+gconfig.bbox[3]+"]"
                },
                reader: {
                    type: 'json',
                    rootProperty: 'data'
                }
            }
        });

        var um=MTConfig.um;
        var chart=Ext.create('Ext.chart.CartesianChart', {
            store: store,
            reference: 'chart',
            minWidth: 300,
            fullscreen:true,
            insetPadding: '20 20 10 10',
            interactions: [{
                type: 'crosszoom',
                zoomOnPanGesture: true
            }],
            axes:[
                {   title: layerName + ' ' +um,
                    type: 'numeric',
                    position: 'left',
                    fields: 'value'
                },
                {   title: 'Date',
                    type: xAxisType,
                    dateFormat: 'd/M\nY',
                    position: 'bottom',
                    fields: xAxisFields
                }
            ],
            series: [
                {   type: chartType,
                    xField: xAxisFields,
                    yField: 'value',
                    marker: {
                        type: 'circle',
                        radius: 4
                    },
                    tooltip : {
                        trackMouse: true,
                        renderer: function(toolTip, record, item){
                            var value = record.get('value');
                            if(!Number.isInteger(value)){
                                value=value.toFixed(precision);
                            }
                            toolTip.setHtml(Ext.Date.format(record.get('date'), 'd/M/Y')+ ' : ' + value + ' ' + um);                            
                        }
                    }
                }
            ]
        });

        var interaction=chart.getInteractions('crosszoom');

        Ext.getCmp('chartPanel').add(chart);

        var button=interaction[0].getUndoButton();

        button.setText(locale.undoZoom);

        Ext.getCmp('chartPanel').getTbar().insert(0,button);

        Ext.getCmp('chartPanel').tab.setBadgeText('1')
    }

    this.moveTimeSeries= function(layer,dir){
        var actualDate=layer.getProperties().MTConfig.data;
        var availableDate=layer.getProperties().MTConfig.date;
        var pos=availableDate.indexOf(actualDate);
        var nextDate=null;
        switch(dir){
            case 'backward':                
                if(pos>0){
                    nextDate=availableDate[pos-1];
                }
            break;
            case 'forward':
                if(pos<(availableDate.length-1)){
                    nextDate=availableDate[pos+1];
                }
            break;
        }
        if(nextDate!=null){
            //MMM.setTimeSeriesDate(layer,nextDate);
            Ext.getCmp('timeNavigatorButton1').setHtml(nextDate);
            MMM.alignTimeSeries(nextDate);
        }
    }

    this.setTimeSeriesDate= function(layer,newDate){
        var name=layer.getProperties().MTConfig.name;
        var title=layer.getProperties().MTConfig.title;
        var layerStoreEl=MMM.layerStore.findNode('id',name);//MMM.layerStore.getAt(MMM.layerStore.findExact('id',name));

        var serverMapType=(layer.getProperties().MTConfig.references.type==undefined)?'normal':layer.getProperties().MTConfig.references.type;
        switch(serverMapType){
            case 'xyz':
                layer.getSource().clear();
                var xyzdate=dateToRas(newDate);
                var newXyzUrl=layer.getProperties().MTConfig.references.geoserverurl.replaceAll("{date}",xyzdate);
                layer.getSource().setUrl(newXyzUrl);
            break;
            default:
                var workspace = layer.getSource().getParams().LAYERS.split(':')[0];
                var newRef;
                if((layer.getProperties().MTConfig.references.type!=undefined)&&(layer.getProperties().MTConfig.references.type=='rasdaman')){
                    newRef = layer.getProperties().MTConfig.references.geoserver + '"'+dateToRas(newDate)+'"';
                }
				else if((layer.getProperties().MTConfig.references.type!=undefined)&&(layer.getProperties().MTConfig.references.type=='postgis')){
                    newRef = layer.getProperties().MTConfig.references.geoserver;
					var vp = "date:" + newDate;
					layer.getSource().updateParams({viewparams: vp});
				} 
                else if((layer.getProperties().MTConfig.references.type!=undefined)&&(layer.getProperties().MTConfig.references.type=='imagemosaic')){
                    newRef = layer.getProperties().MTConfig.references.geoserver;
					layer.getSource().updateParams({TIME: dateToRas(newDate)});
                }
                else{
                    newRef = layer.getProperties().MTConfig.references.geoserver + newDate;
                }
                layer.getSource().updateParams({LAYERS: newRef});
            break;
        }
        layer.getProperties().MTConfig.data=newDate;

        layerStoreEl.set('text',title+' ('+newDate+')');


    }

    this.alignTimeSeries=function(data){
        var timeseries=MMM.timeseries();
        if(timeseries!=-1){
            for(var i in timeseries){
                var pos=MMM.findClosestDate(timeseries[i].getProperties().MTConfig.date, data);
                if(pos!=-1){
                    var myDate=timeseries[i].getProperties().MTConfig.date[pos]
                    MMM.setTimeSeriesDate(timeseries[i],myDate);
                }
            }
        }
    }

    this.findClosestDate=function(dates,date){
        var pos=-1;
        var found=false;
        if(dates.indexOf(date)!=-1){
            pos=dates.indexOf(date);
            found=true;
        }
        else{
            for(var i in dates){
                if(!found){
                    if(i==(dates.length-1)){
                        pos=i;
                        found=true;
                    }
                    else{
                        if(Number(date)>=Number(dates[i])&&(Number(date)<Number(dates[i+1]))){
                            pos=i;
                            found=true;
                        }
                    }
                }
            }
        }
        return pos;
    }

    this.timeseries=function()
    {
        var timeseries=new Array();
        var found=false;
        var layers=MMM.map.getLayers().getArray();
        for (var i in layers){
            if(layers[i].getProperties().MTConfig!=undefined){
                if(layers[i].getProperties().MTConfig.date != undefined){
                    timeseries.push(layers[i]);
                    found=true;
                }
            }
        }
        if(found){
            return timeseries;
        }
        else{
            return -1;
        }
    }

    this.logout=function()
    {
        removeAllCookie();
        localStorage.clear();
        window.location.assign("index.html");
    }
}

function layoutInit()
{

    var mapHTML='<div id="progressbar" class="progressbar"></div><div id="map" style="width: 100%; height: 880px"></div>';
        mapHTML +=  '<div id="fullLegend" class="legend">'                
                +   '<p id="raster-legend"></p>'
                +   '<h6 id="showhide"><i class="fa-solid fa-up-right-and-down-left-from-center fa-beat-fade"></i>&nbsp;&nbsp;'+locale.legend+'</h6>'
                +   '</div>';
        mapHTML += '<div id="geolocation" class="geolocation"><h3><span class="fa-solid fa-crosshairs"></span></h3></div>';

    var panel=Ext.create('Ext.Panel',{
        autoSize: true,
        id:'MAINPanel',
		fullscreen: true,
        shadow: true,
        margin: 10,
        header:{
            title: ((config.layout.title!=undefined)?config.layout.title: "MTE")+" (V"+_MTEVersion_+")",
            titleAlign:'center'
        },
        tools: [
            {   iconCls:'fas fa-bars',
                docked:'left', 
                handler: function(){
                    var treeVisible=Ext.getCmp('layerTreePanel').isVisible();
                    if(treeVisible){
                        Ext.getCmp('layerTreePanel').hide();
                    } else {
                        Ext.getCmp('layerTreePanel').show();
                    }
                }
            },
            {   iconCls:'fas fa-person-to-door',
                text: 'Logout',
                handler: function(){
                    MMM.logout();
                }

            },
            "-"
        ],
        layout: {
            type: 'vbox',
            align: 'stretch'
        },
        items:[
            {   xtype:'tabpanel',
                id:'MainTabPanel',
                fullscreen:true,
                tabBar: {
                    docked: 'bottom',
                    defaults: {
                        iconAlign: 'top'
                    }
                },
                defaults: {
                    //scrollable: true,
                    //userSelectable: {
                    //    bodyElement: true
                    //}
                },
                items:[
                    {   html: mapHTML,
                        title: 'Map',
                        xtype:'panel',
                        id:'mapPanel',
                        cls:'card',
                        tbar:[
                            {   iconCls: 'fas fa-caret-left',
                                id:'timeNavigatorButton0',
                                hidden:true,
                                handler: function(btn, eOpts){
                                    var layer=MMM.visibleLayers();
                                    var layerToMove=-1;
                                    var z=-1;
                                    for(var i in layer){
                                        if(layer[i].getZIndex()>z){
                                            if(layer[i].getProperties().MTConfig.group!=undefined && layer[i].getProperties().MTConfig.group=='special'){

                                            }
                                            else if(layer[i].getProperties().MTConfig.type=='tsraster'){
                                                layerToMove=layer[i];
                                                z=layer[i].getZIndex();
                                            }
                                        }
                                    }
                                    if(layerToMove!=-1){
                                        MMM.moveTimeSeries(layerToMove,'backward');
                                    }
                                }
                            },
                            "->",
                            {   xtype:'container',
                                id:'timeNavigatorButton1',
                                hidden:true,
                                html:'', 
                                flex:1
                            },
                            "->",
                            {   iconCls:'fas fa-caret-right',
                                id:'timeNavigatorButton2',
                                hidden:true,
                                handler: function(btn, eOpts){
                                    var layer=MMM.visibleLayers();
                                    var layerToMove=-1;
                                    var z=-1;
                                    for(var i in layer){
                                        if(layer[i].getZIndex()>z){
                                            if(layer[i].getProperties().MTConfig.group!=undefined && layer[i].getProperties().MTConfig.group=='special'){

                                            }
                                            else if(layer[i].getProperties().MTConfig.type=='tsraster'){
                                                layerToMove=layer[i];
                                                z=layer[i].getZIndex();
                                            }
                                        }
                                    }
                                    if(layerToMove!=-1){
                                        MMM.moveTimeSeries(layerToMove,'forward');
                                    }
                                }
                            }
                        ]
                    },
                    {   title:'Info',
                        xtype:'panel',
                        id:'infoPanel',
                        cls:'card',
                        scrollable:true,
                        layout:'center',
                        tbar:[
                            "->",
                            {   text: "Svuota Info",
                                handler: function(){
                                    MMM.infoPanelClear();
                                }
                            }
                        ]
                    },
                    {   title:'Grafici',
                        xtype:'panel',
                        id:'chartPanel',
                        cls:'card',
                        layout:'fit',
                        tbar:[
                            "->",
                            {   text: "Svuota Info",
                                handler: function(){
                                    MMM.infoPanelClear();
                                }
                            }
                        ]
                    }
                ]
            },
            {   xtype:'panel',
                title: locale.layers,
                locales:["layers"],
                id:'layerTreePanel',
                docked: 'left',
                crollable:true,
                width: 350,
                layout: 'fit',
                hidden: true,
                tbar:[
                    {   id:'envcombo',
                        xtype:'combobox',
                        flex: 1,
                        label: locale.envPanel,
                        locales: ['envPanel'],
                        store: envStore,
                        queryMode: 'local',
                        displayField: 'name',
                        editable:false,
                        valueField: 'id',
                        value: localStore.getItem('env'),
                        listeners:{
                            select: function(combo, record, eOpts){
                                var newEnv = record.get('id');
                                if(Number(localStore.getItem('env')) != newEnv){
                                    localStore.setItem('env',newEnv);
                                    location.reload();
                                }
                            },
                            render:function( combo, eOpts ){
                            }
                        }
                    }
                ],
                items: [MMM.layerTreePanel],
                resizable: {
                    split: true,
                    edges: 'east'
                },
            }

        ],
        listeners:{
            resize: function () {
                var size = [document.getElementById(this.getId()).offsetWidth, document.getElementById(this.getId()).offsetHeight];
                //debugger;
                $('#map').attr('style', 'width: 100%;height: ' + (size[1] - 65) + 'px;');
                MMM.map.setSize(size);
                MMM.map.updateSize();
            },
            show: function(sender, eOpts){
                $('#fullLegend').hide();
                Ext.getCmp('mapPanel').getTbar().setHidden(true);
                MMM.mapInit();
                if(firstLayout){
                    MMM.map.getView().fit(MMM.extent, MMM.map.getSize());
                    firstLayout=false;
                    $('#geolocation').on("click",function(){
                        console.log(lastTrack);
                        if(lastTrack!=null){
                            MMM.startTrack(false);
                        }
                        else{
                            MMM.startTrack(true);
                        }
                    })
                }
                activateHideLegend();
            }
        }
    });
    panel.show();

}

var legendHidden=false;
function activateHideLegend(){
    $("#showhide").on("click",function(){
        if(legendHidden){
            legendHidden=false;
            $("#raster-legend").show();
        } else {
            legendHidden=true;
            $("#raster-legend").hide();
        }
    });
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
