/**
 * Created by Luigi Marotta on 15/06/15.
 */

/*Plugins agganciati ai layer
*/
var BaseProj='EPSG:3857';//'EPSG:3035';//3857

var MM,LP;
var __labelFormat=0;
var __pendingTiles=0;
var __maxPendigTiles=0;
var geolocation,accuracyFeature,trackPositionFeature,trackVector,lastTrack=null;

Ext.define('yearModelSeries',{
    extend: 'Ext.data.Model',
    fields:[
        {name:'id', type:'int'},
        {name:'year',type:'string'}
    ]
});

Ext.create('Ext.data.ArrayStore', {
    model: 'yearModelSeries',
    id: 'yearStoreSeries',
    sorters: 'id',
    autoLoad:false,
    data: [
       [1, 'none'],
       [10000, locale.allPeriod]
    ]
})

/**
 * Serializes filter data into the format used by the OpenLayers server.
 * @param {Object} config - Configuration for the filter.
 * @param {*} config.value - The value to be used in the filter.
 * @param {string} config.property - The property to be used in the filter.
 * @param {string} config.operator - The operator to be used in the filter.
 * @returns {Object} The serialized filter data.
 */
function serializeFilter(config) {
    return {
        value: config.value,
        property: config.property,
        operator: this.getOperator()
    };
}

/**
 * Serializes filter data into the format used by the OpenLayers server.
 * The date is serialized as 'YYYY-MM-DD'.
 * @param {Object} config - Configuration for the filter.
 * @param {Date} config.value - The value to be used in the filter.
 * @param {string} config.property - The property to be used in the filter.
 * @param {string} config.operator - The operator to be used in the filter.
 * @returns {Object} The serialized filter data.
 */
function serializeFilterData(config) {
    return {
        value: Ext.Date.dateFormat(config.value, 'Y-m-d'),
        property: config.property,
        operator: config.operator
    };
}

function MapManager()
{
    this.maxIdx=0; //numero di layer caricati
    this.layerZIndex=900000;
    this.HzIndex=this.layerZIndex + 100000;
    this.lpFlex=2;
    this.lgpFlex=1;
    /**Data models
     * @type Ext.data.Model
    */
    this.baseModel= Ext.define('SZStoreModel', {
        extend: 'Ext.data.Model',
        idProperty: 'internalID'
    });

    Ext.define('Layers', {
        extend: 'Ext.data.TreeModel',
        fields: [
            {name: 'name', type: 'string'},
            {name: 'text', type: 'string'},
            {name: 'idx', type: 'int'},
            {name: 'group', type: 'string'},
            {name: 'groupTitle', type: 'string'},
            {name: 'timeGroup', type:'string'},
            {name: 'type', type : 'string'},
            {name: 'leaf', type: 'boolean'},
            {name: 'layer'}
        ]
    });

    Ext.define('legends', {
        extend: 'Ext.data.Model',
        fields: [
            {name:'src', type:'string'},
            {name:'caption', type:'string'},
            {name: 'idx', type:'int'}
        ]
    });

    Ext.define('allLayers',{
        extend: 'Ext.data.Model',
        fields: [
            {name: 'title', type: 'string'},
            {name: 'name', type: 'string'},
            {name: 'group', type: 'string'},
            {name: 'onTree', type: 'boolean'},
            {name: 'opacity', type: 'number'},
            {name: 'config'}
        ]
    });

    Ext.define('timeGroupModel',{
        extend: 'Ext.data.Model',
        fields:[
            {name: 'timeGroup', type:'string'},
            {name: 'firstGroupDate', type:'date'},
            {name: 'lastGroupDate', type:'date'},
            {name: 'minGroupDate', type:'date'},
            {name: 'maxGroupDate', type:'date'}
        ]
    });

    Ext.define('extraStyelsModel', {
        extend: 'Ext.data.Model',
        fields: [
            {name: 'name',   type:'string'},
            {name: 'id',     type: 'auto'},
            {name:'legendaurl', tyep:'string'}
        ]
    });

    Ext.define('comboModel', {
        extend: 'Ext.data.Model',
        fields: [
            {name: 'name',   type:'string'},
            {name: 'id',     type: 'int'}
        ]
    });

    Ext.define('comboModel2', {
        extend: 'Ext.data.Model',
        fields: [
            {name: 'name',   type:'string'},
            {name: 'id',     type: 'string'}
        ]
    });

    Ext.define('filterWindowModel',{
        extend: 'Ext.data.Model',
        fields:[
            {name:'operator',type:'string'}
        ]
    });
    /** end data models */

    /**Internal stores
     * @type Ext.data.Store or Ext.data.TreeStore
    */
    this.layerStore= Ext.create('Ext.data.TreeStore', {
        model: 'Layers',
        root: {
            text: locale.layers,
            id:'root',
            children: [
                {   text: locale.baseLayers,
                    id:'baselayer',
                    group: 'baselayer',
                    iconCls: "fas fa-folders layerTreeBlue",
                    expanded:true,
                    children: [],
                    checked:null
                }
            ]
        },
        listeners:{
            /**
             * Handles the event when a node is moved to a new position in the
             * tree.
             *
             * @param  {Ext.data.Model} movedNode The node that is moved.
             * @param  {Ext.data.Model} oldParentNode The parent of the node before the move.
             * @param  {Ext.data.Model} newParentNode The parent of the node after the move.
             * @param  {Number} newIndex The index of the node in the new parent.
             * @param  {Object} eventOptions The options of the event.
             */
            nodemove(movedNode, oldParentNode, newParentNode, newIndex, eventOptions) {
                const layerMoveConfig = {
                    layerId: movedNode.id,
                    oldParentId: oldParentNode.id,
                    newParentId: newParentNode.id,
                    newIndex,
                    oldIndex: movedNode.previousValues.index,
                    action: 'moved'
                };

                if (registerLayerMove) {
                    LP.push(layerMoveConfig);
                }

                MM.setZIndexies();
            },
            /**
             * Handles the removal of a node from the tree structure.
             *
             * @param {Ext.data.Model} nodeA - The node being acted upon.
             * @param {Ext.data.Model} node - The node that is removed.
             * @param {Boolean} isMove - Indicates whether the node is being moved.
             * @param {Object} context - The context of the removal, including the parent node.
             *
             * This function checks if the node's layer has a 'removed' property in its MTConfig.
             * If not, it initializes it to false. If the 'removed' property is true and the
             * parent node is not 'user', it creates a configuration object to log the removal
             * action and updates the layer's 'removed' status to false. It also adjusts the
             * Z-indexes of the layers.
             */
            noderemove(nodeA,node,isMove,context){
                if(node.get('layer')!=undefined){
                    if(node.get('layer').getProperties().MTConfig.removed==undefined){
                        node.get('layer').getProperties().MTConfig.removed=false
                    }
                    if(node.get('layer').getProperties().MTConfig.removed){
                        if(context.parentNode.id!='user'){
                            var config={
                                node:node.id,
                                oldParent:context.parentNode.id,
                                index:node.data.index,
                                removedIndex:node.data.index,
                                action:'removed'
                            }
                            if(registerLayerMove){
                                LP.push(config);
                            }
                            MM.setZIndexies();
                            node.get('layer').getProperties().MTConfig.removed=false;
                        }
                    }
                }
            },
            /**
             * Handles the event when a node is appended to the tree structure.
             *
             * @param {Ext.data.Model} nodeA - The node being acted upon.
             * @param {Ext.data.Model} node - The node that is appended.
             * @param {Number} index - The index of the node in the parent.
             * @param {Object} eOpts - The options of the event.
             *
             * This function checks if the node's layer has a 'fromHiddenRecords'
             * property in its MTConfig. If not, it initializes it to false. If
             * the 'fromHiddenRecords' property is true, it creates a
             * configuration object to log the add action and updates the
             * layer's 'fromHiddenRecords' status to false. It also adjusts the
             * Z-indexes of the layers.
             */
            nodeappend(nodea,node,index,eOpts){
                if(node.get('layer')!=undefined){
                    if(node.get('layer').getProperties().MTConfig.fromHiddenRecords==undefined){
                        node.get('layer').getProperties().MTConfig.fromHiddenRecords=false;
                    }
                    if( node.get('layer').getProperties().MTConfig.fromHiddenRecords){
                        var config={
                            node:node.id,
                            oldParent:null,
                            index:node.data.index,
                            removedIndex:null,
                            action:'added'
                        }
                        if(registerLayerMove){
                            LP.push(config);
                        }
                        node.get('layer').getProperties().MTConfig.fromHiddenRecords=false;
                    }
                }

            }
        }
    });

    this.legendStore= Ext.create('Ext.data.Store', {
        id:'legendStore',
        model: 'legends',
        data: []
    });

    this.allLayersStore= Ext.create('Ext.data.Store', {
        id: 'allLayerStore',
        model: 'allLayers',
        data: {}
    });

    this.extraStylesStore=  Ext.create('Ext.data.Store', {
        model: 'extraStyelsModel',
        data : [{name:'default',id:'noname',legendaurl:null}]
    });

    /**End internal stores */

    this.Version = _MTEVersion_;
    /**
      For more detail see change.log file
    */

    this._graphServer='server/graph.php';

    /** ol.map object */
    this.extent= null;
    this.map= null;

    this.wgs84radius= 6378137;
    this.source= new ol.source.Vector({features:new ol.Collection()});

    this.draw;
    this.drawArea;
    this.modify;
    this.select;
    this.snap;
    this.drawGeometry="Polygon";

    /** Currently drawn feature.
    *   @type {ol.Feature}
    */
    this.sketch= null;

    /** Overlay to show the measurement.
    *   @type {ol.Overlay}
    */
    this.measureTooltip;

    /** The measure tooltip element.
    *   @type {Element}
    */
    this.measureTooltipElement= null;

    /** The help tooltip element.
    *   @type {Element}
    */
    this.helpTooltipElement= null;

    /** Overlay to show the help messages
    *   @type {ol.Overlay}
    */
    this.helpTooltip;

    /** grid and graph container (info grid container) */
    this.dataContainer= null;

    this.layerWidth= 350;
    this.legendWidth= 350;
    this.prefWidth= 450;

    /** Special layer: markers for info and time series */
    this.markerLayer= null;
    this.selectedLayer= null;

    this.clickOnMapMode=null;

    /*this.infoEnabled= 1;
    this.tSEnabled= 2;
    this.deleteLayerFeat=3;*/

    this.aTEnabled= false;
    this.timeSEnabled= false; //non usata altrove in questo file

    this.zonalStatistics= false;
    this.measureLayer= null;
    this.layerEditable=false;

    this.toolBarSpecialEl= ['info','tS','aT','timetools','downloadlayer','deleteUL'];//['info','tS','aT','timetools','DrawTools','downloadlayer','deleteUL'];
    this.bboxes= []; //boundigboxes container
    this.bboxesMissed=0;

    /**
     * Adds a bounding box to the container.
     * @param {Object} bbox
     * @param {string} bbox.name
     * @param {string} bbox.epsg
     * @param {Array<number>} bbox.bbox
     */
    this.setBboxes = function(bbox) {
        this.bboxes.push(bbox);
    };

    /**
     * Gets the index of a bounding box in the container based on a key/value pair.
     * @param {string} key
     * @param {string} value
     * @returns {number} the index of the bounding box in the container if found, -1 otherwise
     */
    this.getBboxes= function(key, value){
        var idx=this.bboxes.findIndex(function(bbox, index, arr){
            if(bbox[this.key]==this.value){
                return true;
            }
            else return false;

        }, {key:key,value:value});
        return idx;
    }

    this.selectedFeatures= [];

    this.measureType= 'LineString';

    this.measureActive= false;

    this.suspendingDraw= false;

    this.pointerMoveHandler;

    this.layersHooked = (getCookie('layersHooked')!=null) ? getCookie('layersHooked') : true;

    this.playing= false;
    
    this.playRef= null;

    this.firstDate= null;
    
    this.lastDate= null;

    /** */
    this.format= new ol.format.GeoJSON({
        defaultDataProjection: BaseProj
    });

    /**defaultMapIcons
     * Default icon in layer tree
     * @type object
    */
    this.defaultMapIcons={
        vector: "fas fa-vector-square layerTreeBlue", //"resources/icone/icone_attive/16x16_mappa.png",
        editablevector: "fa fa-pen-to-square layerTreeViolet", //layerTreeViolet,
        raster: "fad fa-map layerTreeBlue", //"resources/icone/icone_attive/16x16_mappa.png",
        tsraster: "fad fa-layer-group layerTreeBlue", //"resources/icone/icone_attive/16x16_serie_tempo.png",
        praster: "fas fa-file layerTreeBlue", //"resources/icone/icone_attive/16x16_serie_generica.png",
	    tsvector: "fas fa-bezier-curve layerTreeBlue", //"resources/icone/icone_attive/16x16_serie_tempo.png"
    }

    /**Set state of info group button in map toolbar
    * @param {integer} setting.
    *      possible value for are:
    *          0 neuter;
    *          1 info on geometry;
    *          2 info on time series;
    *          3 select geometry to delete.
    */
    this.setCOMM=function(setting)
    {
        this.clickOnMapMode=setting;
    }

    /**setDrawGeometry(geometry)
    * Set geometry type (Point, Line, Polygon, etc), to use in drawing tool
    * @param {string} geometry
    *      possible values for geometry are:
    *          'Point';
    *          'LineString';
    *          'LinearRing';
    *          'Polygon';
    *          'MultiPoint';
    *          'MultiLineString';
    *          'MultiPolygon';
    *          'GeometryCollection';
    *          'Circle'.
    *      Ref. ol.geom (OpeLayers v4.6.5).
    */
    this.setDrawGeometry=function(geometry)
    {
        this.drawGeometry=geometry;
        this._removedDrawInteraction();
        this._addDrawInteraction();
    }

    /**setLayersHooked
     * Set layersHook (if true or null: all time series layers chenge together)
     * @param {boolean} value
    */
    this.setLayersHooked = function(value)
    {
        setCookie('layersHooked',value);
        this.layersHooked = value;
    }

    this.setYearStore= function(fdate)
    {
        var year = fdate.getFullYear();
        var yid=Ext.StoreManager.lookup('yearStoreSeries').findExact('year',year);
        if(yid==-1){
            var record=Ext.create('yearModelSeries',{
                id: year,
                year: year
            });
            Ext.StoreManager.lookup('yearStoreSeries').addSorted(record);
        }
    }

    this.setFirstDate = function(fdate)
    {
        this.firstDate=fdate;
        if(Ext.getCmp('MTE_startDate')!=undefined){
            Ext.getCmp('MTE_startDate').setMinValue(fdate);
            Ext.getCmp('MTE_startDate').setValue(fdate);
            setCookie('from',fdate);
            this.chkDefaultPeriod('start',fdate);
        }
    }

    this.getFirstDate = function()
    {
        return this.firstDate;
    } 

    this.setLastDate = function(ldate)
    {
        this.lastDate=ldate;
        if(Ext.getCmp('MTE_endDate')!=undefined){
            Ext.getCmp('MTE_endDate').setMaxValue(ldate);
            Ext.getCmp('MTE_endDate').setValue(ldate);
            setCookie('to',ldate);
            this.chkDefaultPeriod('end',ldate);
        }
    }

    this.chkDefaultPeriod = function(type, value){
        //debugger;
        if(config.timeSeries != undefined && config.timeSeries.customPeriod == true){
            if(config.timeSeries.defaultPeriod != undefined && config.timeSeries.defaultPeriod != false){
                var period=config.timeSeries.defaultPeriod.split(' ');
                switch(type){
                    case 'start':
                        if(getCookie('to')!=null){
                            var s=Ext.Date.subtract(new Date(getCookie('to')),Ext.Date[period[1].toUpperCase()],period[0]);
                            if(s > value){
                                Ext.getCmp('MTE_startDate').setValue(s);
                                setCookie('from',s);
                            }
                        }
                        break;
                    case 'end':
                        var s=Ext.Date.subtract(value,Ext.Date[period[1].toUpperCase()],period[0]);
                        if(s > new Date(getCookie('from'))){
                            Ext.getCmp('MTE_startDate').setValue(s);
                            setCookie('from',s);
                        }
                        break;
                    case 'default':
                        var s = Ext.Date.subtract(MM.lastDate,Ext.Date[period[1].toUpperCase()],period[0]);
                        Ext.getCmp('MTE_endDate').setValue(MM.lastDate);
                        setCookie('to',MM.lastDate);
                        if(s > MM.firstDate){
                            Ext.getCmp('MTE_startDate').setValue(s);
                            setCookie('from',s);
                        } else {
                            Ext.getCmp('MTE_startDate').setValue(MM.firstDate);
                            setCookie('from',MM.firstDate);
                        }
                    break;
                    default:
                        console.error('*** INVALID VALUE FOR TYPE: '+type+' ***');
                        break;
                }
            }
        }
    }

    this.getLastDate = function()
    {
        return this.lastDate;
    }

    /**mapInit
    * Initialize ol.view object and main layers.
    */
    this.mapInit= function()
    {
        Ext.create('Ext.data.Store',{
            model:'comboModel2',
            storeId:'field2GeometryComboStore',
            proxy:{
                type:'ajax',
                url: config.userGeometrySave.url,
                extraParams:{
                    act:'combo',
                    sub:'layers',
                    geometrytype:MM.drawGeometry,
                    env:localStore.getItem('env')
                },
                reader: {
                    type: 'json',
                    rootProperty:'data'
                }
            },
            listeners:{
                load: function(store,records,successful,operation,eOpts){
                    if(successful){
                        if(Ext.getCmp('MTE-field2GeometryCombo')!=undefined){
                            Ext.getCmp('MTE-field2GeometryCombo').setValue(records[0].get('id'));
                        }
                    }
                }
            }
        });
        var bbox=config.bbextent;
        var extent = ol.proj.transformExtent([bbox.left, bbox.bottom, bbox.right, bbox.top], 'EPSG:900913', 'EPSG:3857');

        scaleLineControl = new ol.control.ScaleLine();

        var mousePositionControl = new ol.control.MousePosition({
            className: 'mouse_position',
            coordinateFormat: function(coord){ //ol.coordinate.createStringXY(4),
                var template='<span>&nbsp;&nbsp;Long.:{x}, Lat.:{y} (WGS84 EPSG:4326)&nbsp;&nbsp;</span>';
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
            ])
        });

        //first zoom on map extent;
        map.once('postcompose',function(evnt){
            MM.map.getView().fit(MM.extent, {size: MM.map.getSize()});
        });

        // MapManager
        //set map
        MM.setMap(map);
        //MM.setExtent(extent);
        if(localStore.getItem('bbextent')!=null){
            var b=localStore.getItem('bbextent');
            b=b.split(',');
            var bbextent=[Number(b[0]),Number(b[1]),Number(b[2]),Number(b[3])];
            MM.setExtent(bbextent);
            console.group('Custom Extent');
            console.info("Custom extent set as:");
            console.table(bbextent);
            console.groupEnd('Custom Extent');
        }
        else{
            MM.setExtent(extent);
            console.group('Default Extent');
            console.info("Default extent set as:");
            console.table(extent);
            console.groupEnd('Default Extent');
        }
        //set container panel for info grid
        MM.setDataContainer('south');

        //add base layers to map
        if(config.baseLayers==undefined){
            MM.addLayer(0, {
                visible: false,
                source: new ol.source.OSM(),
                MTConfig : {
                    group : 'baselayer',
                    name : 'OSM_basic',
                    title : 'Open Street Map',
                    icon: "fad fa-globe-stand layerTreeBlue",
                    tools : []
                }
            },'baselayer');
        }
        else{
            var canBeVisible=true;
            for(var i in config.baseLayers){
                if(!config.baseLayers[i].disabled){
                    switch(config.baseLayers[i].type){
                        case "Bing":
                            MM.addLayer(0, {
                                visible: canBeVisible&&config.baseLayers[i].visible,
                                preload: Infinity,
                                source: new ol.source.BingMaps({
                                    key: config.bingKey,
                                    imagerySet: config.baseLayers[i].imagerySet
                                }),
                                MTConfig : {
                                    group : 'baselayer',
                                    name : 'baselayer'+i,
                                    icon: "fad fa-globe-stand layerTreeBlue",
                                    title : config.baseLayers[i].title,
                                    tools : []
                                }
                            },'baselayer');
                        break;
                        case "OSM":
                            MM.addLayer(0, {
                                visible: canBeVisible&&config.baseLayers[i].visible,
                                className: config.baseLayers[i].className==undefined ? null : config.baseLayers[i].className,
                                source: new ol.source.OSM({
                                    url: 'https://{a-c}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                                }),
                                MTConfig : {
                                    group : 'baselayer',
                                    name : 'baselayer'+i,
                                    icon: "fad fa-globe-stand layerTreeBlue",
                                    title : config.baseLayers[i].title,
                                    tools : []
                                }
                            },'baselayer');
                        break;
                        case "MapTiler":
                            MM.addLayer(0,{
                                visible:canBeVisible&&config.baseLayers[i].visible,
                                className: config.baseLayers[i].className==undefined ? null : config.baseLayers[i].className,
                                source:  new ol.source.TileJSON({
                                    url: `${config.baseLayers[i].url}${config.baseLayers[i].key}`, // source URL
                                    tileSize: 512,
                                    crossOrigin: 'anonymous'
                                }),
                                MTConfig : {
                                    group : 'baselayer',
                                    name : 'baselayer'+i,
                                    icon: "fad fa-globe-stand layerTreeBlue",
                                    title : config.baseLayers[i].title,
                                    tools : []
                                }
                                },'baselayer');
                        break;
                        default:
                            console.warn("Base layer "+config.baseLayers[i].name+" not implemented!");
                        break;
                    }
                    canBeVisible=canBeVisible&&(!config.baseLayers[i].visible);
                }
            }

        }
        //add layers
        //layersInsert();
        //add marker for info
        MM.addMarkerLayer();
        //add measurement
        MM.addMeasuresLayer();

        //add layer panel to layout
        //add legend panel to layout
        if(localStore.getItem('tabLegend')=='true'){
            Ext.getCmp('west').add(MM.layerPanel({title:true}));
            if(localStore.getItem('legendInline') == 'false'){
                Ext.getCmp('west').add(MM.legendPanel());
            }
        } else {
            if(localStore.getItem('legendInline') == 'false'){
                var lp=MM.layerPanel({title:false});
                lp.setFlex(MM.lpFlex);
                lp.setIconCls(null);
                var lgp=MM.legendPanel();
                lgp.setFlex(MM.lgpFlex);
                var layerLegend=Ext.create('Ext.panel.Panel',{
                    title: locale.layers,
                    locales: ['layers'],
                    iconCls:'layerPanel',
                    layout:{
                        type: 'vbox',
                        pack: 'start',
                        align: 'stretch'
                    },
                    items:[lp,lgp]
                });
                Ext.getCmp('west').add(layerLegend);
            }
            else{
                Ext.getCmp('west').add(MM.layerPanel({title:true}));
            }
        }
        //add preferences panel to layout
        Ext.getCmp('west').add(MM.prefPanel());
        //add plugins panel to layer
        console.group('Plugins');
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
                    console.warn('tabpanel can be put only in east or west region: '+p[idx].region+' not implemented.');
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
                    console.warn('tabpanel can be put only in east or west region: '+p[idx].region+' not implemented.');
                }
                else{
                    plugins_data[p[idx].id].init()
                }
            }
        }
        console.groupEnd('Plugins');


        Ext.getCmp('west').setActiveTab(0);
        //add mapToolBar to layout;
        Ext.getCmp('mapPanel').addDocked(MM.mapToolBar());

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
                MM.map.getView().setCenter(coordinates);
                MM.map.getView().setZoom(18);
                lastTrack=coordinates;
            }
        });
    }

    /**setMap
    * Registers ol.map object and set some events
    * @param map (ol.map)
    *      Registered event (ol.Observable):
    *          'click';
    *          'select'.
    */
    this.setMap= function(map)
    {
        this.map= map;
        this.map.on('click', function (evt) {
            var ctrlKey= evt.originalEvent.ctrlKey;
            var pixel= evt.pixel;
            var coor= evt.coordinate;
            var srs= MM.map.getView().getProjection().getCode();
            var viewResolution= MM.map.getView().getResolution();
            var aTEnabled, zSTEnabled;

            var lay= MM.selectedLayer;
            
            if(MM.clickOnMapMode==null){

            }
            else if(MM.clickOnMapMode==0){
                if((lay==null)&&(!MM.drawing)){
                    Ext.Msg.alert(locale.info,locale.selectLayer);
                }
                else{
                    aTEnabled= Ext.getCmp('infoGrid'+lay.getProperties().MTConfig.idx);
                    zSTEnabled= Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx);
                    if((aTEnabled)){
                        if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                            var url= lay.getSource().getFeatureInfoUrl(evt.coordinate, viewResolution, srs, {'INFO_FORMAT': 'application/json'});
                            MM._requestParse('wfs-reverse', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.table, {coor:coor}, ctrlKey);
                        }
                        else{
                            var fid=lay.getProperties().MTConfig.references.idfield;
                            var gid=lay.getSource().getFeaturesAtCoordinate(coor)[0].values_[fid];
                            MM._requestParse('GeoJSONTReverse',null,lay, lay.getProperties().MTConfig.title + ' - ' + locale.table, {coor:coor,gid:gid}, ctrlKey);
                        }
                    }
                    else if((zSTEnabled)){
                        if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                            var url= lay.getSource().getFeatureInfoUrl(evt.coordinate, viewResolution, srs, {'INFO_FORMAT': 'application/json'});
                            MM._requestParse('wfs-reverse2zs', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.table, {coor:coor}, ctrlKey);
                        }
                        else{
                            var fid=lay.getProperties().MTConfig.references.idfield;
                            var gid=lay.getSource().getFeaturesAtCoordinate(coor)[0].values_[fid];
                            MM._requestParse('GeoJSONTReverse2zs',null,lay, lay.getProperties().MTConfig.title + ' - ' + locale.table, {coor:coor,gid:gid}, ctrlKey);
                        }
                    }
                }
            }
            else if(MM.clickOnMapMode==1){
                var infoMultiLayer=false;
                if(typeof config.infoInWindow!='undefined'){
                    if(config.infoInWindow){
                        if(typeof config.infoMultiLayer!='undefined'){
                            if(config.infoMultiLayer){
                                infoMultiLayer=true;
                            }
                        }
                    }
                }
                if((lay==null)&&(!MM.drawing)){
                    Ext.Msg.alert(locale.info,locale.selectLayer);
                }
                else if(infoMultiLayer){
                    if(MM.visibleLayers().length>0){
                        for(var i in MM.visibleLayers()){
                            var lay=MM.visibleLayers()[i];
                            if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                                if(lay.getProperties().MTConfig.references.type=='xyz'){
                                    var url=null;
                                    MM._requestParse('wms', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.info, {coor:coor},ctrlKey);
                                }
                                else{
                                    var url= lay.getSource().getFeatureInfoUrl(evt.coordinate, viewResolution, srs, {'INFO_FORMAT': 'application/json'});
                                    if (url) { //info su raster singolo o vettoriale
                                        MM._requestParse('wms', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.info, {coor:coor},ctrlKey);
                                    }
                                }
                            }
                            else{
                                MM._requestParse('GeoJSON',null,lay, lay.getProperties().MTConfig.title + ' - ' + locale.info, {coor:coor}, ctrlKey);
                            }
                        }
                    }
                }
                else{
                    if(MM.selectedLayer == null){
                        Ext.Msg.alert(locale.alert,locale.selectLayer);
                    }
                    else{
                        if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                            if(lay.getProperties().MTConfig.references.type=='xyz'){
                                var url=null;
                                MM._requestParse('wms', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.info, {coor:coor},ctrlKey);
                            }
                            else{
                                var url= lay.getSource().getFeatureInfoUrl(evt.coordinate, viewResolution, srs, {'INFO_FORMAT': 'application/json'});
                                if (url) { //info su raster singolo o vettoriale
                                    MM._requestParse('wms', url, lay, lay.getProperties().MTConfig.titlePrefix + ' - ' + locale.info, {coor:coor},ctrlKey);
                                }
                            }
                        }
                        else{
                            MM._requestParse('GeoJSON',null,lay, lay.getProperties().MTConfig.title + ' - ' + locale.info, {coor:coor}, ctrlKey);
                        }
                    }
                }
            }
            else if(MM.clickOnMapMode==2){
                if((lay==null)&&(!MM.drawing)){
                    Ext.Msg.alert(locale.info,locale.selectLayer);
                }
                else{
                    //aTEnabled= Ext.getCmp('infoGrid'+lay.getProperties().MTConfig.idx);
                    //zSTEnabled= Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx);
                    if(MM.selectedLayer == null){
                        Ext.Msg.alert(locale.alert,locale.selectLayer);
                    }
                    else{
                        if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                            if(lay.getProperties().MTConfig.type=='tsvector'){
                                MM._getTsFeatures(lay,coor,srs);
                            }
                            else{
                                var gconfig={
                                    url:MM._graphServer, 
                                    layer:lay, 
                                    coordinate:coor ,
                                    srs:srs, color:null,
                                    I:pixel[0],
                                    J:pixel[1],
                                    W:MM.map.getView().getViewportSize_()[0],
                                    H:MM.map.getView().getViewportSize_()[1],
                                    bbox: MM.map.getView().calculateExtent()
                                }
                                MM._graphRequestParse(gconfig);
                            }
                        }
                    }
                }
            }
            else if(MM.clickOnMapMode==3){
                MM.deleteLayerFeature(MM.selectedLayer,coor);
            }
            else{
                for(var i in plugins.plugins){
                    if(typeof plugins_data[plugins.plugins[i].id]=='undefined'){
                        console.warn('plugin: (id '+i+') '+plugins.plugins[i].id+' not in plugins_data!');
                    }
                    else if(typeof plugins_data[plugins.plugins[i].id].getident != 'undefined'){
                        if(MM.clickOnMapMode==plugins_data[plugins.plugins[i].id].getident()){
                            plugins_data[plugins.plugins[i].id].execute(evt);
                        }
                    }
                }
            }
        });

        this.visibleLayers=function (){
            var allLayers=this.map.getAllLayers();
            var visibleLayers=[];
            for(var i in allLayers){
                if(allLayers[i].getVisible()){
                    if(allLayers[i].getProperties().MTConfig!=undefined){
                        if(allLayers[i].getProperties().MTConfig.group!='special' && allLayers[i].getProperties().MTConfig.group!='baselayer'){
                            visibleLayers.push(allLayers[i]);
                        }
                    }
                }
            }
            return visibleLayers;
        }

        this.select= new ol.interaction.Select({
            condition: ol.events.condition.click
        });

        this.select.on('select', function(evt) {
            MM.selectedFeatures= evt.selected;
        });

        map.addInteraction(this.select);

        this._addDrawInteraction();

    };

    this.startTrack= function(boolean)
    {
        if(boolean){
            if(!geolocation.getTracking()){
                trackVector=new ol.layer.Vector({
                    map: MM.map,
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

    /**_addDrawInteraction
     * Build, and add ol.interaction.Drow interaction to
     * ol.map map.
     */
    this._addDrawInteraction=function()
    {
        this.drawArea= new ol.interaction.Draw({
            source: MM.source,
            type: /** @type {ol.geom.GeometryType} */ (MM.drawGeometry),
            snapTolerance: 12,
            style: new ol.style.Style({
                fill: new ol.style.Fill({
                    color: 'rgba(255, 255, 255, 0.2)'
                }),
                stroke: new ol.style.Stroke({
                    color: 'rgba(0, 0, 0, 0.5)',
                    lineDash: [10, 10],
                    width: 2
                }),
                image: new ol.style.Circle({
                    radius: 5,
                    stroke: new ol.style.Stroke({
                        color: 'rgba(0, 0, 0, 0.7)'
                    }),
                    fill: new ol.style.Fill({
                        color: 'rgba(255, 255, 255, 0.2)'
                    })
                })
            })
        });

        //disegno poligono con misura area
        this.drawArea.on('drawstart',
            function(evt) {
                MM._createMeasureTooltip(true);  //eliminare il tooltip con MM._createMeasureTooltip(false) all'eliminazione dell'area.
                MM._createHelpTooltip(true);
                // set sketch
                MM.sketch = evt.feature;

                /** @type {ol.Coordinate|undefined} */
                var tooltipCoord = evt.coordinate;

                listener = MM.sketch.getGeometry().on('change', function(evt) {
                    var geom = evt.target;
                    var output;
                    if (geom instanceof ol.geom.Polygon) {
                        output = MM._formatArea(/** @type {ol.geom.Polygon} */ (geom));
                        tooltipCoord = geom.getInteriorPoint().getCoordinates();
                    } else if (geom instanceof ol.geom.LineString) {
                        output = MM._formatLength( /** @type {ol.geom.LineString} */ (geom));
                        tooltipCoord = geom.getLastCoordinate();
                    }
                    MM.measureTooltipElement.innerHTML = output;
                    MM.measureTooltip.setPosition(tooltipCoord);
                });
            }, this
        );

        this.drawArea.on('drawend',
            function(evt) {
                if(drawOnUserLayer){
                    var firstField= {
                        fieldLabel: locale.attributeName,
                        locales:['attributeName'],
                        name: 'attrName',
                        value: locale.name,
                        readOnly:true,
                        validator:function (val) {
                            errMsg = "\"gid\" :" + locale.notValid;
                            return (val.toLowerCase() != 'gid') ? true : errMsg;
                        },
                        allowBlank: false
                    };

                    var gidField = {
                        type: 'numberfield',
                        name: 'gid',
                        value: 0,
                        hidden: true
                    }

                    if(MM.measureLayer.getSource().getFeatures().length > 0){
                        var ff = MM.measureLayer.getSource().getFeatures();
                        var firstFeat = ff[ff.length - 1].getProperties();
                        for(field in firstFeat.attributes){
                            if(field != 'geometry'){
                                if(field == 'gid'){
                                    gidField = {
                                        type: 'numberfield',
                                        name: 'gid',
                                        value: Number(firstFeat.attributes[field])+1,
                                        hidden: true
                                    }
                                }
                                else {
                                    firstField= {
                                        fieldLabel: locale.attributeName,
                                        locales:['attributeName'],
                                        name: 'attrName',
                                        value: field,
                                        readOnly: true,
                                        allowBlank: false
                                    }
                                }

                            }
                        }
                    }

                    var fields=[gidField,//firstField,
                        {
                            fieldLabel: locale.name,//locale.attributeValue,
                            locales:['name'],//['attributeValue'],
                            name: 'attrValue',
                            allowBlank: false
                        }
                    ];

                    // Reset and Submit buttons
                    var buttons = [{
                        text: locale.cancel,
                        locales:['cancel'],
                        handler: function() {
                            this.up('form').getForm().reset();
                            var vSource = MM.measureLayer.getSource();
                            var features = vSource.getFeatures();
                            vSource.removeFeature(features[features.length - 1]);
                            Ext.getCmp('AttrInfo').close();
                        }
                    }, {
                        text: locale.submit,
                        locales:['submit'],
                        formBind: true, //only enabled once the form is valid
                        disabled: true,
                        handler: function() {
                            var form = this.up('form').getForm();
                            if (form.isValid()) {
                                var properties = {};
                                properties.attributes= {};
                                properties.attributes['gid']= form.getValues().gid;
                                //properties.attributes[form.getValues().attrName]= form.getValues().attrValue;
                                properties.attributes['name']=form.getValues().attrValue;
                                form.owner.myAttr.feature.setProperties(properties);
                                Ext.Msg.alert(locale.warning,locale.drawWorning);
                            }
                            Ext.getCmp('AttrInfo').close();
                        }
                    }];

                    var form = formCreate("",fields,buttons,"",evt);
                }
                else {
                    var lay=MM.selectedLayer;
                    if(MM.measureLayer.getSource().getFeatures().length > 0){
                        var ff = MM.measureLayer.getSource().getFeatures();
                        var firstFeat = ff[ff.length - 1].getProperties();
                        var fields,button,form;
                        for(field in firstFeat.attributes){
                            if(field != 'geometry'){
                                if(field == 'gid'){
                                    gidField = {
                                        type: 'numberfield',
                                        name: 'gid',
                                        value: Number(firstFeat.attributes[field])+1,
                                        hidden: true
                                    }
                                }
                                else {
                                    firstField= {
                                        fieldLabel: locale.attributeName,
                                        locales:['attributeName'],
                                        name: 'attrName',
                                        value: field,
                                        readOnly: true,
                                        allowBlank: false
                                    }
                                }

                            }
                        }
                    }
                    if(lay!=null && lay.getProperties().MTConfig.edit!=null){
                        var tblFields;
                        var button = Ext.getCmp('DrawTools');
                        button.setDisabled(true);
                        Ext.Ajax.request({
                            async: false,
                            url: 'server/req.php',
                            timeout : timeout,
                            lay:lay,
                            idStore: 'propertiesStore_'+lay.getProperties().MTConfig.type+'_'+lay.getProperties().MTConfig.idx,
                            params: {
                                mode: 'geomfields',
                                env:localStore.getItem('env'),
                                params:Ext.JSON.encode({
                                    layer_name: lay.getProperties().MTConfig.name
                                })
                            },
                            success: function (response, opts) {
                                tblFields=Ext.JSON.decode(response.responseText).fields;
                            },
                            failure: function (response, opts) {
                                console.error('server-side failure with status code ' + response.status);
                            }
                        });
                        fields=[];
                        if(lay.getProperties().MTConfig.grid==undefined){
                            for(var i in tblFields){
                                fields.push({
                                    fieldLabel: tblFields[i].title,
                                    name: tblFields[i].name,
                                    xtype:MM._dbTypeToXtype(tblFields[i].type),
                                    allowBlank:false
                                })
                            }
                        }
                        else{
                            fields=MM._armonizeFields(tblFields,lay.getProperties().MTConfig.grid.fields);
                        }
                        buttons = [
                            {   text: locale.cancel,
                                locales:['cancel'],
                                handler: function() {
                                    var button = Ext.getCmp('DrawTools');
                                    if(config.button.text){
                                        button.setText(locale.draw + ' ('+MM.drawGeometry+')');
                                    }
                                    if(config.button.icon){
                                        button.setIconCls('drawTools');
                                    }
                                    button.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
                                    button.locales=['draw','draw'];
                                    Ext.getCmp('suspend').setDisabled(true);
                                    Ext.getCmp('deletefeature').setDisabled(true);
                                    Ext.getCmp('cancellayer').setDisabled(true);
                                    button.setDisabled(false);
                                    MM._clearDrawd();
                                    Ext.getCmp('AttrInfo').close();
                                }
                            }, 
                            {   text: locale.submit,
                                locales:['submit'],
                                formBind: true, //only enabled once the form is valid
                                disabled: true,
                                handler: function() {
                                    var form = this.up('form').getForm();
                                    if (form.isValid()) {
                                        var lay=MM.selectedLayer;
                                        var geoJson = MM._features2GeoJSON(MM.measureLayer.getSource().getFeatures());
                                        var record=form.getValues();
                                        var response=plugins_dispatcher(lay.getProperties().MTConfig.edit.add, lay.getProperties().MTConfig.name, record, geoJson);
                                        if(response.success){
                                            var button = Ext.getCmp('DrawTools');
                                            if(config.button.text){
                                                button.setText(locale.draw + ' ('+MM.drawGeometry+')');
                                            }
                                            if(config.button.icon){
                                                button.setIconCls('drawTools');
                                            }
                                            button.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
                                            button.locales=['draw','draw'];
                                            Ext.getCmp('suspend').setDisabled(true);
                                            Ext.getCmp('deletefeature').setDisabled(true);
                                            Ext.getCmp('cancellayer').setDisabled(true);
                                            button.setDisabled(false);
                                            MM._clearDrawd();

                                            //aggiungere l'auto aggiornamento dello store della tabella
                                            //Ext.getCmp('gridContainer2zs8').items.items[0].getStore().reload()
                                            var layProperties=lay.getProperties().MTConfig;
                                            var cc=Ext.getCmp('gridContainer2zs'+layProperties.idx);
                                            if(cc!=undefined){
                                                cc.items.items[0].getStore().reload();
                                            }


                                            var now=new Date;
                                            lay.getSource().updateParams({"time":now.toISOString()});
                                            Ext.getCmp('AttrInfo').close();
                                        }
                                        else{
                                            console.error(response);
                                        }
                                    }
                                    //Ext.getCmp('AttrInfo').close();
                                    }
                            }
                        ];

                        form = formCreate("",fields,buttons,"",null);
                        form.setScrollable(true);
                    }
                    else if(false){
                        var firstField= {
                            fieldLabel: locale.attributeName,
                            locales:['attributeName'],
                            name: 'attrName',
                            validator:function (val) {
                                errMsg = "\"gid\" :" + locale.notValid;
                                return (val.toLowerCase() != 'gid') ? true : errMsg;
                            },
                            allowBlank: false
                        };

                        var gidField = {
                            type: 'numberfield',
                            name: 'gid',
                            value: 0,
                            hidden: true
                        }

                        fields=[gidField,firstField,
                            {
                                fieldLabel: locale.attributeValue,
                                locales:['attributeValue'],
                                name: 'attrValue',
                                allowBlank: false
                            }
                        ];

                        // Reset and Submit buttons
                        buttons = [{
                            text: locale.cancel,
                            locales:['cancel'],
                            handler: function() {
                                this.up('form').getForm().reset();
                                var vSource = MM.measureLayer.getSource();
                                var features = vSource.getFeatures();
                                vSource.removeFeature(features[features.length - 1]);
                                Ext.getCmp('AttrInfo').close();
                            }
                        }, {
                            text: locale.submit,
                            locales:['submit'],
                            formBind: true, //only enabled once the form is valid
                            disabled: true,
                            handler: function() {
                                var form = this.up('form').getForm();
                                if (form.isValid()) {
                                    var properties = {};
                                    properties.attributes= {};
                                    properties.attributes['gid']= form.getValues().gid;
                                    properties.attributes[form.getValues().attrName]= form.getValues().attrValue;
                                    form.owner.myAttr.feature.setProperties(properties);
                                }
                                Ext.getCmp('AttrInfo').close();
                            }
                        }];

                        form = formCreate("",fields,buttons,"",evt);
                    }
                    else {
                        var firstField= {
                            fieldLabel: locale.attributeName,
                            locales:['attributeName'],
                            name: 'attrName',
                            value: locale.name,
                            readOnly:true,
                            validator:function (val) {
                                errMsg = "\"gid\" :" + locale.notValid;
                                return (val.toLowerCase() != 'gid') ? true : errMsg;
                            },
                            allowBlank: false
                        };
    
                        var gidField = {
                            type: 'numberfield',
                            name: 'gid',
                            value: 0,
                            hidden: true
                        }
    
                        if(MM.measureLayer.getSource().getFeatures().length > 0){
                            var ff = MM.measureLayer.getSource().getFeatures();
                            var firstFeat = ff[ff.length - 1].getProperties();
                            for(field in firstFeat.attributes){
                                if(field != 'geometry'){
                                    if(field == 'gid'){
                                        gidField = {
                                            type: 'numberfield',
                                            name: 'gid',
                                            value: Number(firstFeat.attributes[field])+1,
                                            hidden: true
                                        }
                                    }
                                    else {
                                        firstField= {
                                            fieldLabel: locale.attributeName,
                                            locales:['attributeName'],
                                            name: 'attrName',
                                            value: field,
                                            readOnly: true,
                                            allowBlank: false
                                        }
                                    }
    
                                }
                            }
                        }
    
                        var fields=[gidField,//firstField,
                            {
                                fieldLabel: locale.name,//locale.attributeValue,
                                locales:['name'],//['attributeValue'],
                                name: 'attrValue',
                                allowBlank: false
                            }
                        ];
    
                        // Reset and Submit buttons
                        var buttons = [{
                            text: locale.cancel,
                            locales:['cancel'],
                            handler: function() {
                                this.up('form').getForm().reset();
                                var vSource = MM.measureLayer.getSource();
                                var features = vSource.getFeatures();
                                vSource.removeFeature(features[features.length - 1]);
                                Ext.getCmp('AttrInfo').close();
                            }
                        }, {
                            text: locale.submit,
                            locales:['submit'],
                            formBind: true, //only enabled once the form is valid
                            disabled: true,
                            handler: function() {
                                var form = this.up('form').getForm();
                                if (form.isValid()) {
                                    var properties = {};
                                    properties.attributes= {};
                                    properties.attributes['gid']= form.getValues().gid;
                                    //properties.attributes[form.getValues().attrName]= form.getValues().attrValue;
                                    properties.attributes['name']=form.getValues().attrValue;
                                    form.owner.myAttr.feature.setProperties(properties);
                                    Ext.Msg.alert(locale.warning,locale.drawWorning);
                                }
                                Ext.getCmp('AttrInfo').close();
                            }
                        }];
    
                        var form = formCreate("",fields,buttons,"",evt);
                    }
                }
                var height=43*fields.length;
                Ext.create('Ext.window.Window', {
                    title: locale.attribute,
                    locales:['attribute'],
                    id: 'AttrInfo',
                    height: height,
                    width: 400,
                    height:250,
                    layout: 'fit',
                    closable: false,
                    items: form
                }).show();

            }, this
        );

        map.addInteraction(this.drawArea);
        this.drawArea.setActive(false);
    }

    this._armonizeFields=function(wfsFields,gridFields)
    {
        var fields=[];
        for(var i in gridFields){
            if(!gridFields[i].hidden){
                if(gridFields[i].editMode=='combo'){
                    var fi={};
                    fi.store=new Ext.data.Store({
                        //storeId: idStore,
                        autoDestroy: true,
                        autoLoad: true,
                        model: "comboModel",
                        proxy: {
                            type: 'ajax',
                            url: 'server/req.php',
                            extraParams: {
                                mode:'vectorcombo',
                                dataindex: gridFields[i].dataIndex,
                                env:localStore.getItem('env')
                            },
                            reader: {
                                rootProperty: 'data',
                                totalProperty: 'totaldata'
                            }
                        }
                    });

                    fi.xtype=gridFields[i].editMode;
                    fi.queryMode= 'local';
                    fi.displayField= 'name';
                    fi.valueField= 'id';
                    fi.fieldLabel=gridFields[i].text;
                    fi.name=gridFields[i].dataIndex.substring(0,gridFields[i].dataIndex.lastIndexOf('_'))+'_id';

                    fields.push(fi);
                }
                for(var j in wfsFields){
                    if(gridFields[i].dataIndex==wfsFields[j].name){
                        //var xtype=MM._dbTypeToXtype(wfsFields[j].type);
                        var fi={
                            fieldLabel: gridFields[i].text,
                            name: wfsFields[j].name,
                            allowBlank:false
                        }
                        switch(wfsFields[j].type){
                            case "int":
                            case "integer":
                                fi.decimalPrecision=0;
                                fi.xtype='numberfield';
                                break;
                            case "real":
                            case "double precision":
                                fi.decimalSeparator='.';
                                fi.decimalPrecision=2;
                                fi.submitLocaleSeparator=false;
                                fi.xtype='numberfield';
                                break;
                            case 'boolean':
                                fi.inputValue=1;
                                fi.uncheckedValue=0;
                                fi.xtype='checkbox';
                                break;
                            case 'date':
                                fi.format='Y-m-d';
                                fi.xtype='datefield';
                                break;
                            default:
                                fi.xtype='textfield';
                                break;
                        }
                        fields.push(fi);
                    }
                }
            }
        }
        return fields;
    }

    /**_dbTypeToXtype
     * convert db field types in Ext.grid.column (xtype)     *
     * @param {string} type
     */
    this._dbTypeToXtype=function(type)
    {
        var returning;
        switch (type) {
            default:
            case "string":
            case "char":
                returning='textfield';
            break;
            case "int":
            case "integer":
            case "real":
            case "double precision":
                returning='numberfield';
            break;
            case "date":
                returning='datefield';
            case "boolean":
                returning='checkboxfield';
            break;
        }
        return returning;
    }

    this._dbTypeToColumnXtype=function(type)
    {
      var xtype,align, format=null;
      var nf='000.000';
      var df='Y-m-d';
      if((config.formatting!=undefined)&&(config.formatting.numberformat!=undefined)){
        nf=config.formatting.numberformat
      }
      if((config.formatting!=undefined)&&(config.formatting.dateformat!=undefined)){
        df=config.formatting.dateformat
      }
      switch(type){
          case 'number':
              format=nf;
              xtype='numbercolumn';
              align='end';
          break;
          case 'int':
          case 'integer':
              xtype='numbercolumn';
              align='end';
              format='0';
          break;
          case 'boolean':
              xtype='booleancolumn';
              align='start';
          break;
          case 'date':
              format=df;
              xtype='datecolumn';
              align='start';
          break;
          default:
              xtype='gridcolumn';
              align='start';
          break;
      }
      return {xtype:xtype,align:align,format:format};
    }

    /**_removedDrawInteraction
     * Remove drwa interaction
     */
    this._removedDrawInteraction=function()
    {
        MM.map.removeInteraction(this.drawArea);
    }

    /**_getTsFeatures
     * get time series features     *
     * @param {ol.layer} lay
     * @param {Array.<number>} coor
     * @param {string} srs
     */
    this._getTsFeatures=function(lay,coor,srs)
    {
      var type='tsvector0';
      var url='';
      var title=lay.getProperties().MTConfig.title+' - ' + 'Time Series Table';

      MM._requestParse(type,url,lay,title,{coor:coor})
    }

    /**setExtent
     * Registers map extention
     * @param {Array.<number>} extent.
     * */
    this.setExtent = function(extent)
    {
        this.extent = extent;
    }

    this.setDataContainer = function(panelID)
    {
        this.dataContainer = Ext.getCmp(panelID);
    };

    this._setAllLayersStore = function(name,field,value)
    {
        var position = this.allLayersStore.findExact('name',name);
        var record = this.allLayersStore.getAt(position);
        record.set(field,value);
    }

    this._timeGroupStore = Ext.create('Ext.data.ArrayStore', {
        storeId:'timeGroupStore',
        model:'timeGroupModel'
    });

    this._timeGroupDate=function(config)
    {
        var timeGroup=config.timeGroup;
        if(timeGroup!=null){
            var date=config.allDate;
            var fdate=new Date(dateFromString(config.allDate[0]));
            var ldate=new Date(dateFromString(config.allDate[config.allDate.length-1]));

            var store=Ext.StoreMgr.get('timeGroupStore');
            var position=store.findExact('timeGroup',timeGroup);

            if(position != -1){
                var record=store.getAt(position);
                if(record.get('firstDate')>fdate){
                    record.set('firstDate',fdate);
                }
                if(record.get('lastDate')<ldate){
                    record.set('lastDate',ldate);
                }
            }
            else{
                var record= Ext.create('timeGroupModel',{
                    timeGroup: timeGroup,
                    firstGroupDate: fdate,
                    lastGroupDate: ldate,
                    minGroupDate: fdate,
                    maxGroupDate: ldate,
                });
                store.add(record);
            }
        }

    }

    //load datasets.json via server and arrages layers
    this.layersArrange=function()
    {
        Ext.Ajax.request({
            async:false,
            timeout : timeout,
            url:"server/datasets.php",//"etc/datasets.json",
            method:'GET',
            params:{
                env:localStore.getItem('env')
            },
            success:function(response, opts) {
                datasets = Ext.decode(response.responseText);
                MTConfig.init(datasets);
                chkEditableLayers(datasets);
            },
            failure: function(response, opts) {
                Ext.getBody().unmask();
                console.error('server-side failure with status code ' + response.status);
            }
        });

        this.addElements(datasets,'root');

        this.getCapabilities();

    }

    /** add a layer from dtatasets.json to map and configure the layers tree
        config : object {
            visible: visible,
            source: new ol.source.TileWMS(/** @type {olx.source.TileWMSOptions}  ({
                url: geoserverurl,
                params: {'LAYERS': items[i].references.geoserver, 'TILED': true},
                serverType: 'geoserver',
            })),
            MTConfig : {
                group : 'Baselayer' or 'Overlay'
            }
        })
    */
    this.addLayer = function(int, items, datasetsName, datasetsTitle, datasetsExpanded)
    {
        if((items.phantom == undefined) || (items.phantom==false)){
            if(int==1){
                var myConfig, timeGroup, date, params, visible=false, def=true;
                if (typeof items.visibility != 'undefined') {
                    visible = items.visibility;
                } else {
                    visible = false;
                }
                def = (typeof items.default != 'undefined') ? items.default : true;
                var timeGroup=(typeof items.timegroup != 'undefined') ? items.timegroup : null;
                var geoserverurl=(typeof items.references.geoserverurl != 'undefined')?items.references.geoserverurl: config.geoserver.url;
                var geoserverurlsrv=(typeof items.references.geoserverurlsrv != 'undefined')?items.references.geoserverurlsrv: config.geoserver.urlsrv;
                geoserverurlsrv=(typeof geoserverurlsrv==undefined)?geoserverurl:geoserverurlsrv;
                var dynamicStyle=(items.references.dynamicStyle != undefined)? items.references.dynamicStyle: false;
                if(typeof items.references.projection=='undefined'){
                    items.references.projection=null;
                }

                if(typeof items.references.download=='undefined'){
                    items.references.download='service';
                }

                if(typeof items.references.userStyle=='undefined'){
                    items.references.userStyle=null;
                }

                switch (items.type) {
                    case 'raster':
                    case 'vector':
                        params={'LAYERS': items.references.geoserver, 'TILED': true};
                        if(items.references.userStyle!=null){
                            params['STYLES'] = items.references.userStyle;
                        }
                        if(typeof items.references.extraParams!= 'undefined'){
                            var xPar=items.references.extraParams;
                            for(var k in xPar){
                                params[k]=xPar[k];
                            }
                        }
                        var source={};
                        if((items.references.type!=undefined)&&(items.references.type=='xyz')){
                            source=new ol.source.XYZ(({
                                url: geoserverurl,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                serverType: 'xyz',
                                maxZoom: (items.references.maxZoom!=undefined)? items.references.maxZoom: 42,
                                minZoom: (items.references.minZoom!=undefined)? items.references.minZoom: 0
                            }));
                        }
                        else if(rasCheck(geoserverurl)){
                            source=new ol.source.TileWMS(({
                                url: geoserverurl,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                params: params,
                                //projection: 'EPSG:3035',
                                projection: items.references.projection,
                                serverType: 'geoserver'
                            }))
                        }
                        else{
                            source=new ol.source.TileWMS(({
                                url: geoserverurl,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                params: params,
                                serverType: 'geoserver',
                                projection: items.references.projection
                            }))
                        }
                        myConfig = {
                            visible: visible,
                            source: source,
                            MTConfig: {
                                group: datasetsName,
                                groupTitle: datasetsTitle,
                                groupExpanded: datasetsExpanded,
                                type:items.type,
                                name: items.name,
                                title: items.title,
                                titlePrefix: items.title,
                                tools: items.tools,
                                cors: (typeof items.references.cors == 'undefined') ? 'Anonymous' : items.references.cors,
                                actioncolumn: items.actioncolumn,
                                toolbar:items.toolbar,
                                idfield: items.references.idfield,
                                references: items.references,
                                grid:items.grid,
                                default: def,
                                timeGroup: timeGroup,
                                geoserverurlsrv:geoserverurlsrv,
                                decimalPrecision:items.decimalPrecision!=undefined?items.decimalPrecision:2
                            }
                        };
                    break;
                    case 'tsraster':
                        var xdatex;
                        date = items.date[items.date.length - 1];
                        if(items.references.type!=undefined) {
							if (items.references.type=='rasdaman'){
                            	xdatex = '"'+dateToRas(date)+'"';
                        	}
                        	else if(items.references.type=='postgis'){
                            	xdatex = date; // dateToRas(date);
                        	}
                        	else if(items.references.type=='imagemosaic'){
                                //debugger;
                            	xdatex = dateToRas(date);
							}
							else {
	                            xdatex = date;
							}
						}
                        else{
                            xdatex = date;
                        }
                        if((items.references.type!=undefined)&&(items.references.type=='imagemosaic')){
	                        params = {'LAYERS': items.references.geoserver, 'TIME': xdatex, 'TILED': true};
						}
						else if((items.references.type!=undefined)&&(items.references.type=='postgis')){
	                        params = {'LAYERS': items.references.geoserver, 'viewparams': "date:" + xdatex, 'TILED': true};
						}
						else {
    	                    params = {'LAYERS': items.references.geoserver + xdatex, 'TILED': true};
						}
                        if(items.references.userStyle!=null){
                            params['STYLES'] = items.references.userStyle;
                        }
                        var source={};
                        if((items.references.type!=undefined)&&(items.references.type=='xyz')){
                            var xyzdate=dateToRas(date);
                            var xyzurl=geoserverurl.replaceAll("{date}",xyzdate);
                            source=new ol.source.XYZ(({
                                url: xyzurl,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                //params: params,
                                //projection: 'EPSG:3035',
                                serverType: 'xyz',
                                maxZoom: (items.references.maxZoom!=undefined)? items.references.maxZoom: 42,
                                minZoom: (items.references.minZoom!=undefined)? items.references.minZoom: 0
                            }));
                        }
                        else if(rasCheck(geoserverurl)){
                            source=new ol.source.TileWMS(({
                                url: geoserverurl,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                params: params,
                                //projection: 'EPSG:3035',
                                serverType: 'geoserver',
                                projection: items.references.projection
                            }))
                        }
                        else{
                            source=new ol.source.TileWMS(({
                                url: geoserverurl,
                                params: params,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                serverType: 'geoserver',
                                projection: items.references.projection
                            }))
                        }
                        if(typeof items.references.extraParams!= 'undefined'){
                            var xPar=items.references.extraParams;
                            for(var k in xPar){
                                params[k]=xPar[k];
                            }
                        }
                        myConfig = {
                            visible: visible,
                            source: source,
                            MTConfig: {
                                group: datasetsName,
                                groupTitle: datasetsTitle,
                                groupExpanded: datasetsExpanded,
                                type:items.type,
                                name: items.name,
                                title: items.title + ' (' + date + ')',
                                titlePrefix: items.title,
                                date: date,
                                cors: (typeof items.references.cors == 'undefined') ? 'Anonymous' : items.references.cors,
                                tools: items.tools,
                                allDate: items.date,
                                references: items.references,
                                grid:items.grid,
                                default: def,
                                timeGroup:timeGroup,
                                geoserverurlsrv:geoserverurlsrv,
                                decimalPrecision:items.decimalPrecision!=undefined?items.decimalPrecision:2
                            }
                        };
                    break;
                    case 'tsvector':
                        params={'LAYERS': items.references.geoserver, 'TILED': true};
                        if(items.references.userStyle!=null){
                            params['STYLES'] = items.references.userStyle;
                        }
                        if(typeof items.references.extraParams!= 'undefined'){
                            var xPar=items.references.extraParams;
                            for(var k in xPar){
                                params[k]=xPar[k];
                            }
                        }
                        myConfig = {
                            visible: visible,
                            source: new ol.source.TileWMS(({
                                url: geoserverurl,
                                params: params,
                                crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                serverType: 'geoserver',
                                projection: items.references.projection
                            })),
                            MTConfig: {
                                group: datasetsName,
                                groupTitle: datasetsTitle,
                                groupExpanded: datasetsExpanded,
                                type:items.type,
                                name: items.name,
                                title: items.title,
                                titlePrefix: items.title,
                                tools: items.tools,
                                actioncolumn: items.actioncolumn,
                                tsactioncolumn: items.tsactioncolumn,
                                toolbar:items.toolbar,
                                cors: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                tstoolbar:items.tstoolbar,
                                idfield: items.references.idfield,
                                references: items.references,
                                grid:items.grid,
                                default: def,
                                timeGroup: timeGroup,
                                geoserverurlsrv:geoserverurlsrv,
                            }
                        };
                    break;
                }
                myConfig.MTConfig.qtip = (items.qtip === undefined) ? items.title : items.qtip;
                if(typeof items.toolActions != 'undefined'){
                    myConfig.MTConfig.toolActions=items.toolActions;
                }

                //MM.bboxes.push({name:items.references.geoserver});
                if(MM.getBboxes('name',items.references.geoserver)==-1){
                    MM.setBboxes({name:items.references.geoserver});
                    MM.bboxesMissed++;
                }
                if(typeof items.titleSuffix!='undefined'){
                    myConfig.MTConfig.titleSuffix=items.titleSuffix;
                }
                //tile load monitorig
                myConfig.source.on('tileloadstart', function(){
                    if(__pendingTiles==0){
                        p.updateProgress(0,'Layer starts loading...');
                    }
                    __pendingTiles++;
                    if(__pendingTiles>__maxPendigTiles){
                        __maxPendigTiles=__pendingTiles;
                    }
                });
                myConfig.source.on('tileloadend', function(){
                    if(__pendingTiles>0){
                        __pendingTiles--;
                        var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                        p.updateProgress(perc,Math.round(perc*100)+'% loading...',true)
                    }
                    if(__pendingTiles==0){
                        p.updateProgress(0,'Ready!');
                    }
                });
                myConfig.source.on('tileloaderror', function(){
                    if(__pendingTiles>0){
                        __pendingTiles--;
                        var perc=(__maxPendigTiles- __pendingTiles)/__maxPendigTiles;
                        p.updateProgress(perc,Math.round(perc*100)+'% loading...',true)
                    }
                    if(__pendingTiles==0){
                        p.updateProgress(0,'Ready!');
                    }
                });

                myConfig.MTConfig.MMHidden=(typeof items.hidden != 'undefined') ? items.hidden : false;
                if(typeof items.graphParams != 'undefined'){
                    myConfig.MTConfig.graphParams = items.graphParams;
                }
                else{
                    if (typeof items.bounds != 'undefined'){
                        if (items.bounds.length == 2){
                            if ((typeof items.bounds[0] == 'number') && (typeof items.bounds[1] == 'number')){
                                myConfig.MTConfig.bounds = items.bounds;
                            }
                        }
                    }
                    if (typeof items.um != 'undefined') {
                        myConfig.MTConfig.um = items.um;
                    }
                    if (typeof items.chart != 'undefined') {
                        myConfig.MTConfig.chart = items.chart;
                    }
                    if (typeof items.chartMode != 'undefined') {
                        myConfig.MTConfig.chartMode =items.chartMode;
                    }
                    if (typeof items.chartNavigator != 'undefined'){
                        myConfig.MTConfig.chartNavigator=items.chartNavigator;
                    }
                    if (typeof items.rangeSelected != 'undefined'){
                        myConfig.MTConfig.rangeSelected=items.rangeSelected;
                    }
                }
                if(items.icon != undefined){
                    myConfig.MTConfig.icon = items.icon;
                }
                if(items.edit != undefined){
                    myConfig.MTConfig.edit=items.edit;
                }
            }
            else {
                var myConfig=items;
            }
            myConfig.MTConfig.group = ((typeof myConfig.MTConfig.group != 'undefined') && (myConfig.MTConfig.group!=null)) ? myConfig.MTConfig.group : 'overlay';
            myConfig.MTConfig.groupTitle = ((typeof myConfig.MTConfig.groupTitle != 'undefined') && (myConfig.MTConfig.groupTitle!=null)) ? myConfig.MTConfig.groupTitle : myConfig.MTConfig.group;
            myConfig.MTConfig.groupExpanded = ((typeof myConfig.MTConfig.groupExpanded != 'undefined') && (myConfig.MTConfig.groupExpanded!=null)) ? myConfig.MTConfig.groupExpanded : true;
            MM.maxIdx++;
            myConfig.MTConfig.idx = MM.maxIdx; //this.map.getLayers().getArray().length;
            myConfig.MTConfig.name = ((typeof myConfig.MTConfig.name != 'undefined') && (myConfig.MTConfig.name!=null)) ? myConfig.MTConfig.name : myConfig.MTConfig.group + myConfig.MTConfig.id;
            myConfig.MTConfig.title = ((typeof myConfig.MTConfig.title != 'undefined') && (myConfig.MTConfig.title!=null)) ? myConfig.MTConfig.title : myConfig.MTConfig.group + myConfig.MTConfig.id;
            myConfig.MTConfig.date = (typeof myConfig.MTConfig.date != 'undefined') ? myConfig.MTConfig.date : null;
            myConfig.MTConfig.tools = (typeof myConfig.MTConfig.tools != 'undefined') ? myConfig.MTConfig.tools : [];
            myConfig.MTConfig.toolActions = (typeof myConfig.MTConfig.toolActions != 'undefined') ? myConfig.MTConfig.toolActions: {};
            myConfig.MTConfig.actioncolumn = (typeof myConfig.MTConfig.actioncolumn != 'undefined') ? myConfig.MTConfig.actioncolumn : [];
            myConfig.MTConfig.tsactioncolumn = (typeof myConfig.MTConfig.tsactioncolumn != 'undefined') ? myConfig.MTConfig.tsactioncolumn : [];
            myConfig.MTConfig.toolbar = (typeof myConfig.MTConfig.toolbar != 'undefined') ? myConfig.MTConfig.toolbar : [];
            myConfig.MTConfig.tstoolbar = (typeof myConfig.MTConfig.tstoolbar != 'undefined') ? myConfig.MTConfig.tstoolbar : [];
            myConfig.MTConfig.allDate = (typeof myConfig.MTConfig.allDate != 'undefined') ? myConfig.MTConfig.allDate : [];
            myConfig.MTConfig.titlePrefix = (typeof myConfig.MTConfig.titlePrefix != 'undefined') ? myConfig.MTConfig.titlePrefix : null;
            myConfig.MTConfig.titleSuffix= (typeof myConfig.MTConfig.titleSuffix != 'undefined') ? myConfig.MTConfig.titleSuffix: null;
            myConfig.MTConfig.default = (typeof myConfig.MTConfig.default != 'undefined') ? myConfig.MTConfig.default : true;
            myConfig.MTConfig.type = (typeof myConfig.MTConfig.type != 'undefined') ? myConfig.MTConfig.type : 'raster';
            myConfig.MTConfig.icon = (typeof myConfig.MTConfig.icon != 'undefined') ? myConfig.MTConfig.icon : null;
            myConfig.MTConfig.references = (typeof myConfig.MTConfig.references != 'undefined') ? myConfig.MTConfig.references : null;
            myConfig.MTConfig.timeGroup= (typeof myConfig.MTConfig.timeGroup != 'undefined') ? myConfig.MTConfig.timeGroup : null;
            myConfig.MTConfig.edit=(typeof myConfig.MTConfig.edit != 'undefined') ? myConfig.MTConfig.edit: null;
            myConfig.MTConfig.grid=(typeof myConfig.MTConfig.grid != 'undefined') ? myConfig.MTConfig.grid: null;
            myConfig.MTConfig.MMHidden=(typeof myConfig.MTConfig.MMHidden != 'undefined') ? myConfig.MTConfig.MMHidden: false;
            myConfig.MTConfig.geoserverurlsrv=myConfig.MTConfig.geoserverurlsrv;
            myConfig.MTConfig.dynamicStyle=dynamicStyle;

            if(myConfig.MTConfig.graphParams==undefined){
                myConfig.MTConfig.bounds = (typeof myConfig.MTConfig.bounds != 'undefined') ? myConfig.MTConfig.bounds : null;
                myConfig.MTConfig.um = (typeof myConfig.MTConfig.um != 'undefined') ? myConfig.MTConfig.um : null;
                myConfig.MTConfig.chart = (typeof myConfig.MTConfig.chart != 'undefined') ? myConfig.MTConfig.chart : null;
                myConfig.MTConfig.chartMode = (typeof myConfig.MTConfig.chartMode != 'undefined') ? myConfig.MTConfig.chartMode : null;
                myConfig.MTConfig.chartNavigator= (typeof myConfig.MTConfig.chartNavigator != 'undefined') ? myConfig.MTConfig.chartNavigator : false;
                myConfig.MTConfig.rangeSelected= (typeof myConfig.MTConfig.rangeSelected != 'undefined') ? myConfig.MTConfig.rangeSelected : 4;
            }else{
                myConfig.MTConfig.graphParams=myConfig.MTConfig.graphParams;
            }

            /***********************Attenzione quando verrà sostituito con l'oggetto MTConfig**************************************/
            if(myConfig.MTConfig.groupTitle !='baselayer'){
                var tg=(myConfig.MTConfig.timeGroup==null) ? locale.noTimeGroup : myConfig.MTConfig.timeGroup;
                this.allLayersStore.add({
                    title: myConfig.MTConfig.titlePrefix,
                    name: myConfig.MTConfig.name,
                    group: myConfig.MTConfig.groupTitle,
                    timeGroup: tg,
                    onTree: myConfig.MTConfig.default,
                    opacity: 1,
                    config: myConfig
                });
            }

            /***********************Attenzione quando verrà sostituito con l'oggetto MTConfig**************************************/
            if(myConfig.MTConfig.allDate.length>0){
                var a= new Date(dateFromString(myConfig.MTConfig.allDate[0]));
                var b= new Date(dateFromString(myConfig.MTConfig.allDate[myConfig.MTConfig.allDate.length-1]));
                if((this.getFirstDate()==null)||(a<this.getFirstDate())){
                    this.setFirstDate(a);
                }
                if((this.getLastDate()==null)||(b>this.getLastDate())){
                    this.setLastDate(b);
                }
                for(var i in myConfig.MTConfig.allDate){
                    var d= new Date(dateFromString(myConfig.MTConfig.allDate[i]));
                    this.setYearStore(d);
                }
            }

            /*******************************************Icone predefinite *******************************************/
            var icon= myConfig.MTConfig.icon;
            if(icon==null){
                switch(myConfig.MTConfig.type){
                    case "vector":
                    case "GeoJSON":
                        icon = this.defaultMapIcons.vector;
                        if(MM.isEditable(myConfig.MTConfig)){
                            icon =this.defaultMapIcons.editablevector;
                        }
                    break;
                    case "raster":
                    default:
                        icon = this.defaultMapIcons.raster;
                    break;
                    case "tsraster":
                        icon = this.defaultMapIcons.tsraster;
                    break;
                    case "praster":
                        icon = this.defaultMapIcons.praster;
                    break;
                    case "tsvector":
                        icon = this.defaultMapIcons.tsvector;
                    break;
                }
                if(myConfig.MTConfig.graphParams!=undefined){
                    icon= this.defaultMapIcons.tsraster.replace("layerTreeBlue", "layerTreeRed");
                }
            }

            /********************************Costruzione dei children dell'albero**********************************/
            if(myConfig.MTConfig.default){
                var layer;
                switch(myConfig.MTConfig.type){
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


                map.addLayer(layer);

                var node=this.layerStore.getNodeById(datasetsName);
                var allowDrop=true;//false;
                var allowDrag=true;//false;
                var ccConfig={
                    name : myConfig.MTConfig.name,
                    text : myConfig.MTConfig.title,
                    qtip: myConfig.MTConfig.qtip,
                    idx : Number(myConfig.MTConfig.idx),
                    id: myConfig.MTConfig.name,
                    group : myConfig.MTConfig.group,
                    groupTItle: myConfig.MTConfig.groupTitle,
                    type: myConfig.MTConfig.type,
                    iconCls: icon,
                    leaf : true,
                    layer : layer,
                    checked: layer.getVisible(),
                    allowDrop : allowDrop,
                    allowDrag : allowDrag,
                    visible:!myConfig.MTConfig.MMHidden,
                    hidden: !myConfig.MTConfig.default
                };

                if (config.dirictOrderLayer){
                    node.appendChild(ccConfig);
                }
                else{
                    node.insertChild(0,ccConfig);
                }

                //if some layer is visibile add its legend to legend sotre
                if((myConfig.MTConfig.group != 'baselayer') && (layer.getVisible())) {
                    if(myConfig.MTConfig.type != 'GeoJSON'){
                        this._legendAdd(layer);
                    }
                }
            }

            this._timeGroupDate(myConfig.MTConfig);

            MM.setZIndexies();
        }
    };

    this.isEditable=function(config)
    {
        if(config.edit!=null){
            return true;
        }
        else if (config.grid==null){
            return false;
        }
        else{
            for(var i in config.grid.fields){
                for(var j in config.grid.fields[i]){
                    if(config.grid.fields[i].editable){
                        return true;
                    }
                }
            }
        }
        return false;
    }

    this.setZIndexies=function()
    {
        var position=0;
        this.layerStore.each(function(record){
            if(record.get('layer')!=undefined){
                var lay=record.get('layer');
                if((lay.getProperties().MTConfig.group!='baselayer')&&(lay.getProperties().MTConfig.group!='user')){
                    /*var lpid=LP.findByIdx(lay.getProperties().MTConfig.idx);
                    if(lpid!=-1){
                    }*/
                    lay.setZIndex(MM.layerZIndex-position);
                    //LP.add(lay.getProperties().MTConfig.idx,'zIndex',MM.layerZIndex-position);
                }
            }
            position++;
        }, this, {filtered:true ,collapsed: true});
    }

    this.addLayerContainer= function(Config, parent)
    {
        if(this.layerStore.getNodeById(Config.name)==null){

            if(parent==undefined){
                var node=this.layerStore.getRoot();
            }
            else{
                var node=this.layerStore.getNodeById(parent);
            }

            node.appendChild({
                text: Config.title,
                qtip: Config.qtip === undefined ? Config.title : Config.qtip,
                iconCls: "fas fa-folders layerTreeBlue",
                //idx: count,
                id: Config.name,
                group: Config.name,
                expanded: Config.expanded,
                checked:false,
                children: []
            });

        }
    }

    this.addElements=function(elements, parent)
    {
        for(var i in elements){
            if(!(elements[i].disabled!=undefined && elements[i].disabled==true)){
                if(elements[i].items!=undefined){
                    this.addLayerContainer(elements[i], parent);
                    this.addElements(elements[i].items, elements[i].name);
                }
                else{
                    var node=this.layerStore.getNodeById(parent);
                    this.addLayer(1, elements[i], parent, node.data.text, node.data.expanded);
                }
            }
        }
    }

    this.removeLayer = function(MyConfig)
    {
        var layerName = MyConfig.name;
        var layer = this._findLayerByName(layerName);
        layer.getProperties().MTConfig.removed=true;
        layer.setVisible(false);
        this.map.removeLayer(layer);
        MM._legendRemove(layer);

        //remove leaf from layer tree;
        //var groupName = MyConfig.group;
        //var group = MM.layerStore.getRootNode().findChild('group',groupName);
        //var groupName=MM.layerStore.getAt(MM.layerStore.findExact('id',layerName)).get('parentId');
        var groupName=MM.layerStore.findNode('id',layerName).get('parentId')
        var group=MM.layerStore.findNode('group',groupName);
        var child = group.findChild('name',layerName);
        group.removeChild(child);
    }

    this.drawMenuReset=function(button)
    {
        var b=button;
        if(config.button.icon){
            b.setIconCls('drawTools');
        }
        if(config.button.text){
            b.setText(locale.draw + ' ('+MM.drawGeometry+')');
        }
        b.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
        b.locales=['draw','draw'];
        var items=b.getMenu().items.items;
        for(var i in items){
            if((items[i].id!='geometryPolygon')&&(items[i].id!='geometryPoint')){
                items[i].setDisabled(true);
            }
            else{
                items[i].setDisabled(false);
            }
        }
    }

    this.drawing=false;
    this._drawStart = function()
    {
        //var lay=this.selectedLayer;
        //var layerGeometry=[layerUserGeometry];
        /*if(lay!=null){
            var layerGeometry= drawOnUserLayer ? layerUserGeometry: lay.getProperties().MTConfig.edit.drawGeometry;
        }*/
        /*if(layerGeometry.length>1){
          console.warn('Caso non ancora implementato (multigeometria).');
        }
        else{
          this.setDrawGeometry(layerGeometry[0]);
        }*/
        if(MM.measureActive){
            MM._removeInteraction();
            Ext.getCmp('MeasureTools').setText(locale.measureActivate);
            Ext.getCmp('MeasureTools').setIconCls("measureNotActivate");
        }

        this.modify.setActive(true);

        this.snap = new ol.interaction.Snap({
          source: MM.source
        });

        this.drawArea.setActive(true);

        this.drawingActive = true;

        map.addInteraction(this.snap);
        this.drawing=true;
    }

    this._drawSuspend = function(b)
    {
        if((!this.suspendingDraw)&&(this.drawingActive)){
            this.drawArea.setActive(false);
            this.modify.setActive(true);
            this.suspendingDraw = true;
            this.drawingActive = false;
            b.setText(locale.stopModify);
        }
        else if ((this.suspendingDraw) && (!this.drawingActive)){
            this.drawArea.setActive(true);
            this.modify.setActive(false);
            this.suspendingDraw = false;
            this.drawingActive = true;
            b.setText(locale.modify);
        }
    }

    this._delete = function(layer)
    {
        /*var features=this.selectedFeatures;
        for (var i = 0; i < features.length; i++){
            layer.getSource().removeFeature(features[i])
        }
        this.select.getFeatures().clear();
        this.selectedFeatures=[];*/
        var features=layer.getSource().getFeatures();
        feature = features[features.length - 1];
        layer.getSource().removeFeature(feature);
    }

    this._drawStop = function(b)
    {
        if(this.suspendingDraw){
            this.drawArea.setActive(true);
            this.suspendingDraw = false;
            this.drawingActive = true;
            Ext.getCmp('suspend').setText(locale.modify);
        }
        var fields,buttons,form;
        var winTitle={title:locale.save,locales:['save']};
        if(drawOnUserLayer){
            var featT=MM._features2GeoJSON(MM.measureLayer.getSource().getFeatures());
            var textF=featT.features.length>1?locale.saveUserPolygonsMsg:locale.saveUserPolygonMsg
            if(config.userGeometrySave.remote){
                if(config.userGeometrySave.addToCustomLayers == undefined || config.userGeometrySave.addToCustomLayers == true){
                    fields=[this.field2GeometryCombo()];  
                } else{                    
                    fields=[
                        {
                            fieldLabel: locale.layerName,
                            locales:['layerName'],
                            name: 'layername',
                            id: 'layerName',
                            allowBlank: false
                        }
                    ];
                }
            }
            else {
                fields=[{
                    fieldLabel: locale.layerName,
                    locales:['layerName'],
                    name: 'layerName',
                    id: 'layerName',
                    allowBlank: false
                }];
            }

            // Reset and Submit buttons
            buttons = [
                {   text : locale.cancel,
                    locales:['cancel'],
                    handler: function(){
                        Ext.getCmp('userLayerName').close();
                    }
                },
                {   text: locale.submit,
                    locales:['submit'],
                    formBind: true, //only enabled once the form is valid
                    disabled: true,
                    b:b, //drawmenu to reset;
                    handler: MM.saveUserGeometry
                }
            ];

            form = formCreate("",fields,buttons,"",null);
        }
        else{
            var lay=this.selectedLayer;
            winTitle={title:locale.layerName,locales:['layername']};
            if(lay!=null && lay.getProperties().MTConfig.edit!=null){
                fields=null;
                buttons = [
                    {   text : locale.cancel,
                        locales:['cancel'],
                        handler: function(){
                            Ext.getCmp('userLayerName').close();
                        }
                    },
                    {   text: locale.submit,
                        locales:['submit'],
                        formBind: true, //only enabled once the form is valid
                        disabled: true,
                        b:b, //drawmenu to reset;
                        handler: function(btn) {
                            var form = this.up('form').getForm();
                            if (form.isValid()) {
                                MM.drawMenuReset(btn.b);
                                /*var uLName = Ext.getCmp('layerName').getValue();
                                MM._updateDrawed(uLName);
                                Ext.getCmp('userLayerName').close();*/
                            }
                        }
                    }
                ];
                form=null;
            }
            else {
                fields=[{
                    fieldLabel: locale.layerName,
                    locales:['layerName'],
                    name: 'layerName',
                    id: 'layerName',
                    allowBlank: false
                }];

                // Reset and Submit buttons
                buttons = [
                    {   text : locale.cancel,
                        locales:['cancel'],
                        handler: function(){
                            Ext.getCmp('userLayerName').close();
                        }
                    },
                    {   text: locale.submit,
                        locales:['submit'],
                        formBind: true, //only enabled once the form is valid
                        disabled: true,
                        b:b, //drawmenu to reset;
                        handler: MM.saveUserGeometry
                    }
                ];

                form = formCreate("",fields,buttons,"",null);
            }
        }

        Ext.create('Ext.window.Window', {
            title: winTitle.title,
            locales:winTitle.locales,
            id: 'userLayerName',
            height: 200,
            width: 400,
            layout: 'fit',
            closable: false,
            items: form
        }).show();

        this.drawing=false;
    }

    this.field2GeometryCombo=function()
    {
        var store=Ext.StoreManager.lookup('field2GeometryComboStore');
        store.getProxy().setExtraParam('geometrytype',MM.drawGeometry);
        store.reload();
        var fieldComboConfig= {
            labelAlign: 'top',
            id:'MTE-field2GeometryCombo',
            xtype:'combobox',
            fieldLabel: locale.layers,
            locales: ['layers'],
            store: Ext.StoreManager.lookup('field2GeometryComboStore'),
            queryMode: 'local',
            displayField: 'name',
            valueField: 'id',
            name:'layername'
        };
        return fieldComboConfig;
    }

    /**saveUserGeometry
     * save user geometry
     * @param {object} btn,
     * @param {object} eOpts
     */
    this.saveUserGeometry = function(btn,eOpts)
    {
        var form = this.up('form').getForm();
        if (form.isValid()) {
            if(!config.userGeometrySave.remote){
                var uLName = Ext.getCmp('layerName').getValue();
                MM._updateDrawed(uLName);
                Ext.getCmp('userLayerName').close();
            }
            else if(config.userGeometrySave.addToCustomLayers == undefined || config.userGeometrySave.addToCustomLayers == true){
                config.userGeometrySave.params.geojson=Ext.util.JSON.encode(MM._features2GeoJSON(MM.measureLayer.getSource().getFeatures()));
                var window=this.up('window');
                var params=config.userGeometrySave.params;
                params.env=localStore.getItem('env');
                form.submit({
                    clientValidation: true,
                    url: config.userGeometrySave.url,
                    params: params,
                    success: function(form, action) {
                        var result=action.result;
                        if(result.success){
                          window.close();
                          Ext.Msg.alert('Success', "Success");
                          MM.afterUserLayerSave(action.result);

                          /*var item=action.result.item;
                          if(action.result.new){
                              var params={'LAYERS': item.references.geoserver, 'TILED': true};
                              if(typeof item.references.extraParams!= 'undefined'){
                                  var xPar=item.references.extraParams;
                                  for(var k in xPar){
                                      params[k]=xPar[k];
                                  }
                              }
                              var geoserverurl=(typeof item.references.geoserverurl != 'undefined')?item.references.geoserverurl:config.geoserver.url;
                              var geoserverurlsrv=(typeof item.references.geoserverurlsrv != 'undefined')?item.references.geoserverurlsrv: config.geoserver.urlsrv;
                              var MConfig={
                                  source:new ol.source.TileWMS(({
                                      url: geoserverurl,
                                      params: params,
                                      crossOrigin: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                      zIndex:MM.HzIndex-1,
                                      serverType: 'geoserver'
                                  })),
                                  MTConfig: {
                                      zIndex:MM.HzIndex-1,
                                      group: action.result.group,
                                      groupTitle: action.result.grouptitle,
                                      groupExpanded: true,
                                      type: item.type,
                                      name: item.name,
                                      title: item.title,
                                      titlePrefix: item.title,
                                      tools: item.tools,
                                      cors: (typeof items.references.cors == 'undefined') ? null : items.references.cors,
                                      actioncolumn: item.actioncolumn,
                                      toolbar:item.toolbar,
                                      idfield: item.references.idfield,
                                      references: item.references,
                                      grid:item.grid,
                                      default: true,
                                      timeGroup: null,
                                      geoserverurlsrv:geoserverurlsrv
                                  }
                              }
                              MM.addLayerContainer({
                                  title: action.result.grouptitle,
                                  name: action.result.group,
                                  expanded: true
                              });
                              MM.addLayer(0,MConfig, action.result.group, action.result.grouptitle)
                          }
                          else{
                              var now=new Date;
                              var layerName=item.name;
                              var lay=MM._findLayerByName(layerName);
                              lay.getSource().updateParams({"time":now.toISOString()});
                          }*/
                          
                          MM._clearDrawd();
                          MM.drawMenuReset(btn.b)
                        }
                        else{
                            Ext.Mslg.alert(locale.warning,result.errors.reason);
                        }
                    },
                    failure: function(form, action) {
                        switch (action.failureType) {
                            case Ext.form.action.Action.CLIENT_INVALID:
                                Ext.Msg.alert('Failure', 'Form fields may not be submitted with invalid values');
                                break;
                            case Ext.form.action.Action.CONNECT_FAILURE:
                                Ext.Msg.alert('Failure', 'Ajax communication failed');
                                break;
                            case Ext.form.action.Action.SERVER_INVALID:
                               Ext.Msg.alert('Failure', action.result.errors.reason);
                       }
                    }
                });
            } else {
                config.userGeometrySave.params.geojson=Ext.util.JSON.encode(MM._features2GeoJSON(MM.measureLayer.getSource().getFeatures()));
                var params=config.userGeometrySave.params;
                params.env=localStore.getItem('env');
                var window=this.up('window');
                form.submit({
                    clientValidation: true,
                    url: config.userGeometrySave.url,
                    params: params,
                    success: function(form, action) {
                        var result=action.result;
                        if(result.success){
                          window.close();
                          Ext.Msg.alert('Success', "Success");
                          //MM.afterUserLayerSave(action.result);

                          var item=action.result.item;
                          if(action.result.new){
                              var params={'LAYERS': item.references.geoserver, 'TILED': true};
                              if(typeof item.references.extraParams!= 'undefined'){
                                  var xPar=item.references.extraParams;
                                  for(var k in xPar){
                                      params[k]=xPar[k];
                                  }
                              }
                              var geoserverurl=(typeof item.references.geoserverurl != 'undefined')?item.references.geoserverurl:config.geoserver.url;
                              var geoserverurlsrv=(typeof item.references.geoserverurlsrv != 'undefined')?item.references.geoserverurlsrv: config.geoserver.urlsrv;
                              var MConfig={
                                  source:new ol.source.TileWMS(({
                                      url: geoserverurl,
                                      params: params,
                                      crossOrigin: (typeof item.references.cors == 'undefined') ? null : item.references.cors,
                                      zIndex:MM.HzIndex-1,
                                      serverType: 'geoserver'
                                  })),
                                  MTConfig: {
                                      zIndex:MM.HzIndex-1,
                                      group: action.result.group,
                                      groupTitle: action.result.grouptitle,
                                      groupExpanded: true,
                                      type: item.type,
                                      name: item.name,
                                      title: item.title,
                                      titlePrefix: item.title,
                                      tools: item.tools,
                                      cors: (typeof item.references.cors == 'undefined') ? null : item.references.cors,
                                      actioncolumn: item.actioncolumn,
                                      toolbar:item.toolbar,
                                      idfield: item.references.idfield,
                                      references: item.references,
                                      grid:item.grid,
                                      default: true,
                                      timeGroup: null,
                                      geoserverurlsrv:geoserverurlsrv
                                  }
                              }
                              MM.addLayerContainer({
                                  title: action.result.grouptitle,
                                  name: action.result.group,
                                  expanded: true
                              });
                              MM.addLayer(0,MConfig, action.result.group, action.result.grouptitle)
                          }
                          else if(action.result.item != undefined){
                              var now=new Date;
                              var layerName=item.name;
                              var lay=MM._findLayerByName(layerName);
                              lay.getSource().updateParams({"time":now.toISOString()});
                          }
                          else{
                            localStore.setItem('layersPosition','[]'); //remove all userlayer
                            location.reload();
                          }
                          MM._clearDrawd();
                          MM.drawMenuReset(btn.b)
                        }
                        else{
                            Ext.Mslg.alert(locale.warning,result.errors.reason);
                        }
                    },
                    failure: function(form, action) {
                        switch (action.failureType) {
                            case Ext.form.action.Action.CLIENT_INVALID:
                                Ext.Msg.alert('Failure', 'Form fields may not be submitted with invalid values');
                                break;
                            case Ext.form.action.Action.CONNECT_FAILURE:
                                Ext.Msg.alert('Failure', 'Ajax communication failed');
                                break;
                            case Ext.form.action.Action.SERVER_INVALID:
                               Ext.Msg.alert('Failure', action.result.errors.reason);
                       }
                    }
                });
            }
        }
    }

    this.afterUserLayerSave=function(result)
    {
        var lay=MM._getLayerByName(result.layname);
        if(lay!=null){
            lay.getSource().updateParams('myUpdate',new Date());
            if(Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx)!=undefined){
                var store=Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx).getStore();
                store.reload();
            }
        }
        else{

        }
    }

    /**deleteUserGeometry
     * delete user geometry
     * @param {object} layer
     */
    this.deleteUserGeometry = function(layer)
    {
        var MTConfig=layer.getProperties().MTConfig;
        if(config.userGeometryDelete.remote){
            config.userGeometryDelete.params.layername=MTConfig.name;
            var params=config.userGeometryDelete.params;
            params.env=localStore.getItem('env');
            Ext.Ajax.request({
                async: true,
                url: config.userGeometryDelete.url,
                timeout : timeout,
                params: params,
                success: function (response, opts) {
                    var resp= Ext.JSON.decode(response.responseText);
                    if(resp.success){
                        Ext.Msg.alert(locale.info,locale.success);
                        MM.removeLayer(MTConfig);
                    }
                    else{
                        Ext.Msg.alert(locale.alert,resp.errors.reason);
                    }
                },
                failure: function (response, opts) {
                    console.error('server-side failure with status code ' + response.status);
                }
            });
        }
        else{
            MM.removeLayer(MTConfig);
            LP.removeUserLayers({name:MTConfig.name});
        }
    }

    this._updateDrawed = function(userLayName)
    {
        var geoJson = this._features2GeoJSON(this.measureLayer.getSource().getFeatures());

        var nUserLayers=(MM.layerStore.findNode('id','user')==undefined)? 0 : MM.layerStore.findNode('id','user').childNodes.length;
        var title=userLayName;
        var name=userLayName+'_'+nUserLayers;

        this._geoJSONAdd(name,geoJson,title);

        LP.addUserLayers({name:name,geoJson:geoJson,title:title});

        this._clearDrawd();
    }

    this._geoJSONAdd = function(name,geoJson,title)
    {

        var uSource = new ol.source.Vector({
            features: MM.format.readFeatures(geoJson)
        });

        var uStyle = new ol.style.Style({
            fill: new ol.style.Fill({
                color: 'rgba(255, 255, 255, 0.2)'
            }),
            stroke: new ol.style.Stroke({
                color: '#0000ff',
                width: 2
            }),
            image: new ol.style.Circle({
                radius: 7,
                fill: new ol.style.Fill({
                    color: '#0000ff'
                })
            })
        });

        var uConfig={
            source: uSource,
            style: uStyle,
            zIndex:MM.HzIndex-1,
            MTConfig:{
                zIndex:MM.HzIndex-1,
                group: "user",
                groupTitle: locale.userLayers,
                type: 'GeoJSON',
                name: name,
                title: title==undefined ? name: title,
                tools: ["info","attributesT","ZSVector","downloadlayer","deleteUL"],//"SBMaster","SBSlave"],//ATTENZIONE adottare
                references:{idfield: 'gid'}
            }
        };

        //var userLayer = new ol.layer.Vector(vectroConfig);
        this.setBboxes({
            name: uConfig.MTConfig.name,
            epsg: MM.map.getView().getProjection().getCode(),
            bbox: uSource.getExtent() //this.measureLayer.getSource().getExtent()
        });
        this.addLayerContainer({
            title: locale.userLayers,
            name: "user",
            expanded: true
        });
        this.addLayer(0,uConfig,"user");
    }

    this._clearDrawd = function()
    {
        if(this.suspendingDraw){
            this.modify.setActive(false)
            this.suspendingDraw = false;
            Ext.getCmp('suspend').setText(locale.modify);
        }
        this.drawingActive=false;
        this.drawArea.setActive(false);
        this.measureLayer.getSource().clear();
        MM._createMeasureTooltip(false);
    }

    this._features2GeoJSON = function(features)
    {
        var geometryType,coordinates,properties;
        var geoJson = {
            "type": "FeatureCollection",
            "crs": {
                'type': 'name',
                'properties': {
                    'name': MM.map.getView().getProjection().getCode()
                }
            },
            "features": []
        }

        for(var feat in features){
            var feature={
                "type":"Feature",
                "geometry": {
                    "type": features[feat].getGeometry().getType(),
                    "coordinates": features[feat].getGeometry().getCoordinates()
                },
                "properties": features[feat].getProperties().attributes
            }
            geoJson.features.push(feature);
        }

        return geoJson;
    }

    this.setMeasureType = function(type)
    {
        switch(type){
            case 'area':
            case 'Area':
                this.measureType = 'Polygon';
                break;
            default:
                this.measureType = 'LineString';
                break;
        }
        this.map.removeInteraction(MM.draw);
        this._addInteraction()
    }

    this.addMeasuresLayer = function()
    {
        this.maxIdx++;
        var idx = this.maxIdx; //this.map.getLayers().getArray().length;

        var mVector = new ol.layer.Vector({
            source: MM.source,
            zIndex:MM.HzIndex-1,
            style: new ol.style.Style({
                fill: new ol.style.Fill({
                    color: 'rgba(255, 255, 255, 0.2)'
                }),
                stroke: new ol.style.Stroke({
                    color: '#ffcc33',
                    width: 2
                }),
                image: new ol.style.Circle({
                    radius: 7,
                    fill: new ol.style.Fill({
                        color: '#ffcc33'
                    })
                })
            }),
            MTConfig: {
                group: "special",
                groupTitle: locale.special,
                idx: idx,
                name: "maasure",
                title: locale.measure,
                type:'measure',
                zIndex:MM.HzIndex-1
            }
        });


        this.map.addLayer(mVector);

        this.measureLayer = mVector;

        this.modify = new ol.interaction.Modify({
            features: MM.measureLayer.getSource().getFeaturesCollection(),
            // the SHIFT key must be pressed to delete vertices, so
            // that new vertices can be drawn at the same position
            // of existing vertices
            deleteCondition: function(event) {
                return ol.events.condition.shiftKeyOnly(event) &&
                    ol.events.condition.singleClick(event);
            }
        });

        this.map.addInteraction(this.modify);

        this.modify.setActive(false);
    }

    this._pointerMoveHandler = function(evt)
    {
        if (evt.dragging) {
            return;
        }
        /** @type {string} */
        var helpMsg = locale.startDrawing;

        if (this.sketch) {
            var geom = (this.sketch.getGeometry());
            if (geom instanceof ol.geom.Polygon) {
                helpMsg = locale.continuePolygonMsg;
            } else if (geom instanceof ol.geom.LineString) {
                helpMsg = locale.continueLineMsg;
            }
        }

        MM.helpTooltipElement.innerHTML = helpMsg;
        MM.helpTooltip.setPosition(evt.coordinate);

        $(MM.helpTooltipElement).removeClass('hidden');
    };

    this._addInteraction = function()
    {
        this.pointerMoveHandler=this.map.on('pointermove', this._pointerMoveHandler);

        $(this.map.getViewport()).on('mouseout', function() {
            $(MM.helpTooltipElement).addClass('hidden');
        });
        var type = this.measureType;//(typeSelect.value == 'area' ? 'Polygon' : 'LineString');
        this.draw = new ol.interaction.Draw({
            source: MM.source,
            type: /** @type {ol.geom.GeometryType} */ (type),
            style: new ol.style.Style({
                fill: new ol.style.Fill({
                    color: 'rgba(255, 255, 255, 0.2)'
                }),
                stroke: new ol.style.Stroke({
                    color: 'rgba(0, 0, 0, 0.5)',
                    lineDash: [10, 10],
                    width: 2
                }),
                image: new ol.style.Circle({
                    radius: 5,
                    stroke: new ol.style.Stroke({
                        color: 'rgba(0, 0, 0, 0.7)'
                    }),
                    fill: new ol.style.Fill({
                        color: 'rgba(255, 255, 255, 0.2)'
                    })
                })
            })
        });
        this.map.addInteraction(MM.draw);

        this._createMeasureTooltip(true);
        this._createHelpTooltip(true);

        var listener;

        MM.draw.on('drawstart',
            function(evt) {
                // set sketch
                MM.sketch = evt.feature;

                /** @type {ol.Coordinate|undefined} */
                var tooltipCoord = evt.coordinate;

                listener = MM.sketch.getGeometry().on('change', function(evt) {
                    var geom = evt.target;
                    var output;
                    if (geom instanceof ol.geom.Polygon) {
                        output = MM._formatArea(/** @type {ol.geom.Polygon} */ (geom));
                        tooltipCoord = geom.getInteriorPoint().getCoordinates();
                    } else if (geom instanceof ol.geom.LineString) {
                        output = MM._formatLength( /** @type {ol.geom.LineString} */ (geom));
                        tooltipCoord = geom.getLastCoordinate();
                    }
                    MM.measureTooltipElement.innerHTML = output;
                    MM.measureTooltip.setPosition(tooltipCoord);
                });
            }, this
        );

        MM.draw.on('drawend',
            function(evt) {
                MM.measureTooltipElement.className = 'ol-tooltip ol-tooltip-static';
                MM.measureTooltip.setOffset([0, -7]);
                // unset sketch
                MM.sketch = null;
                // unset tooltip so that a new one can be created
                MM.measureTooltipElement = null;
                MM._createMeasureTooltip(true);
                ol.Observable.unByKey(listener);
            }, this
        );

        this.measureActive = true;
    }

    this._removeInteraction = function()
    {
        this.map.removeInteraction(MM.draw);
        this.helpTooltipElement;
        this.measureTooltipElement = null;
        this.measureLayer.getSource().clear();
        ol.Observable.unByKey(this.pointerMoveHandler);
        //this.map.unByKey(this.pointerMoveHandler);
        this._createHelpTooltip(false)
        var openOverlays = this.map.getOverlays().clear();
        this.measureActive = false;
    }

    /** Creates a new help tooltip
     */
    this._createHelpTooltip = function(bool)
    {
        if(bool){
            if (this.helpTooltipElement) {
                this.helpTooltipElement.parentNode.removeChild(this.helpTooltipElement);
            }
            this.helpTooltipElement = document.createElement('div');
            this.helpTooltipElement.className = 'ol-tooltip hidden';
            MM.helpTooltip = new ol.Overlay({
                element: MM.helpTooltipElement,
                offset: [15, 0],
                positioning: 'center-left'
            });
            this.map.addOverlay(MM.helpTooltip);
        }
        else {
            this.map.removeOverlay(MM.helpTooltip);
        }
    }

    /** Creates a new measure tooltip
     */
    this._createMeasureTooltip = function(bool)
    {
        if(bool){
            if (this.measureTooltipElement) {
                this.measureTooltipElement.parentNode.removeChild(this.measureTooltipElement);
            }
            this.measureTooltipElement = document.createElement('div');
            this.measureTooltipElement.className = 'ol-tooltip ol-tooltip-measure';
            this.measureTooltip = new ol.Overlay({
                element: MM.measureTooltipElement,
                offset: [0, -15],
                positioning: 'bottom-center'
            });
            this.map.addOverlay(this.measureTooltip);
        }
        else{
            this.map.removeOverlay(this.measureTooltip);
        }
    }

    /** format length output
     *  @param {ol.geom.LineString} line
     *  @return {string}
     */
    this._formatLength = function(line)
    {
        var length;
        if (true /*geodesicCheckbox.checked*/) {
            var coordinates = line.getCoordinates();
            length = 0;
            var sourceProj = this.map.getView().getProjection();
            for (var i = 0, ii = coordinates.length - 1; i < ii; ++i) {
                var c1 = ol.proj.transform(coordinates[i], sourceProj, 'EPSG:4326');
                var c2 = ol.proj.transform(coordinates[i + 1], sourceProj, 'EPSG:4326');
                length += ol.sphere.getDistance(c1, c2, MM.wgs84radius); //this.wgs84Sphere.haversineDistance(c1, c2);
            }
        } else {
            length = Math.round(line.getLength() * 100) / 100;
        }
        var output;
        if (length > 1000) {
            output = (Math.round((length / 1000) * 1000) / 1000) + ' ' + 'km';
        } else {
            output = (Math.round(length * 10) / 10) + ' ' + 'm';
        }
        return output;
    };

    /** format area output
     *  @param {ol.geom.Polygon} polygon
     *  @return {string}
     */
    this._formatArea = function(polygon)
    {
        var area;
        if (true /*geodesicCheckbox.checked*/) {
            //var sourceProj = MM.map.getView().getProjection();
            //var geom = /** @type {ol.geom.Polygon} */(polygon.clone().transform(sourceProj, 'EPSG:4326'));
            //var coordinates = geom.getLinearRing(0).getCoordinates();
            //area = Math.abs(ol.sphere.getArea(geom));//this.wgs84Sphere.geodesicArea(coordinates));
            area= ol.sphere.getArea(polygon);
        } else {
            area = polygon.getArea();
        }
        var output;
        if ((area > 10000)&&(area < 1000000)) {
            output = (Math.round(area / 10000 * 100) / 100) + ' ' + 'hectares';
        } else if(area >= 1000000){
            output = (Math.round(area / 1000000 * 100) / 100) + ' ' + 'km<sup>2</sup>';
        } else {
            output = (Math.round(area * 10) / 10) + ' ' + 'm<sup>2</sup>';
        }
        return output;
    };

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

        this.maxIdx++;
        var idx = this.maxIdx; //this.map.getLayers().getArray().length;
        var vectorLayer = new ol.layer.Vector({
            source: vectorSource,
            zIndex: MM.HzIndex,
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

        map.addLayer(vectorLayer);

        this.markerLayer = vectorLayer;
    };

    this.setMarker = function(geometryType,coor,srs,id,colorH,layerID,infoType, title, featIdValue)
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

        var rgb = MM._hexToRgb(colorH);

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
        var color = 'rgba('+rgb.r+','+rgb.g+','+rgb.b+','+opacity+')';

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
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'LinearRing':
                geometry = new ol.geom.LinearRing(coor);
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'Polygon':
                geometry = new ol.geom.Polygon(coor);
                opacity = 0.2;
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'MultiPoint':
                geometry = new ol.geom.MultiPoint(coor);
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'MultiLineString':
                geometry = new ol.geom.MultiLineString(coor);
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'MultiPolygon':
                geometry = new ol.geom.MultiPolygon(coor);
                //opacity = 0.5;
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'GeometryCollection':
                geometry = new ol.geom.GeometryCollection(coor);
                if(typeof config.polyColor != 'undefined'){
                    var rgbx = MM._hexToRgb(config.polyColor);
                    colorH="rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",1)";                    
                    color= "rgba("+rgbx.r+","+rgbx.g+","+rgbx.b+",0)";
                }
                break;
            case 'Circle':
                geometry = new ol.geom.Circle(coor);
                break;
        }

        geometry.transform(srs,this.map.getView().getProjection().getCode());

        var feature = new ol.Feature({
            geometry: geometry,
            name: 'Selected pixel',
            layerId : layerID,
            featIdValue: featIdValue
        });

        //var color = 'rgba('+rgb.r+','+rgb.g+','+rgb.b+','+opacity+')';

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

    this.setLayerWidth = function(width)
    {
        if(typeof width == 'number'){
            this.layerWidth = width;
        }
    };

    this.comboPeriod = false;

    this.layerPanel = function(lconfig)
    {
        var store=this.layerStore;

        var search={
            disabled:false,
            xtype: 'textfield', //'triggerfield',
            locales:["search"],
            id:'search',
            emptyText: locale.search,
            triggerCls: 'x-form-clear-trigger',
            onTriggerClick: function() {
                // Will trigger the change listener
                this.reset();
                this.up('treepanel'),store.clearFilter();
            },
            flex:1,
            listeners: {
                change: function() {
                    var tree = this.up('treepanel'),
                        v,
                        matches = 0;
                    if(this.getValue().length==0){
                        tree.store.clearFilter();
                    }
                    else{
                        try {
                            v = new RegExp(this.getValue(), 'i');
                            Ext.suspendLayouts();
                            tree.store.filter({
                                filterFn: function(node) {
                                    var children = node.childNodes,
                                        len = children && children.length,

                                        // Visibility of leaf nodes is whether they pass the test.
                                        // Visibility of branch nodes depends on them having visible children.
                                        //visible = node.isLeaf() ? v.test(node.get('title')) : false,
                                        visible=v.test(node.get('text')),
                                        i;

                                    // We're visible if one of our child nodes is visible.
                                    // No loop body here. We are looping only while the visible flag remains false.
                                    // Child nodes are filtered before parents, so we can check them here.
                                    // As soon as we find a visible child, this branch node must be visible.
                                    for (i = 0; i < len && !(visible = children[i].get('visible')); i++);

                                    if (visible){//} && node.isLeaf()) {
                                        matches++;
                                    }
                                    return visible;
                                },
                                id: 'titleFilter'
                            });
                            //tree.down('#matches').setValue(matches);
                            Ext.resumeLayouts(true);
                        } catch (e) {
                            this.markInvalid('Invalid regular expression');
                        }
                    }
                },
                buffer: 250
            }
        };

        var fileupload={   //text:locale.upload,
            tooltip:locale.upload,
            locales:["upload","upload"],
            iconCls: 'fas fa-upload layerTreeBlue',
            disabled:false,
            handler:MM.uploadUserLayer
        }

        var startCalendar={
            xtype : 'datefield',
            id : 'MTE_startDate',
            fieldLabel: "Start", /*locale.start,
            locales:['start'],
            labelAlign: 'top',*/
            labelWidth: 30,
            width: 137,
            minValue: MM.getFirstDate(),
            value: MM.getFirstDate(),
            listeners:{
                change: function(field,newValue,oldValue,eOpts){
                    setCookie('from',newValue);
                    if(MM.comboPeriod){
                        MM.comboPeriod=false;
                    } else {
                        Ext.getCmp('MTE_yearComboSeries').setValue(Ext.getCmp('MTE_yearComboSeries').getStore().getAt(0));
                    }
                }               
            }
        }

        var endCalendar={
            xtype : 'datefield',
            id : 'MTE_endDate',
            fieldLabel: "End", /*locale.end,
            locales:['end'],
            labelAlign: 'top',*/
            labelWidth: 30,
            width: 137,
            maxValue: MM.getLastDate(),
            value: MM.getLastDate(),
            listeners:{
                change: function(field,newValue,oldValue,eOpts){
                    setCookie('to',newValue);
                    if(MM.comboPeriod){
                        MM.comboPeriod=false;
                    } else {
                        Ext.getCmp('MTE_yearComboSeries').setValue(Ext.getCmp('MTE_yearComboSeries').getStore().getAt(0));
                    }
                }
            }
        }

        var yearCombo={
            xtype: "combo",
            fieldLabel: "Year", /*locale.year,
            locales:["year"],
            labelAlign: 'top',*/
            labelWidth: 30,
            editable:false,
            id:'MTE_yearComboSeries',
            store: Ext.StoreManager.lookup('yearStoreSeries'),
            autoLoad: false,
            displayField:'year',
            width: 100,
            valueField: 'id',
            queryMode: 'local',
            listeners:{
                afterrender: function(combo, eOpts ){
                    combo.select(combo.getStore().getAt(0));
                },
                select: function(combo, record, eOpts){
                    if(record.get('id')==1){
                        Ext.getCmp('MTE_startDate').setValue(new Date(getCookie('from')));
                        Ext.getCmp('MTE_endDate').setValue(new Date(getCookie('to')));
                    } else if(record.get('id')==10000){
                        MM.comboPeriod=true;
                        Ext.getCmp('MTE_startDate').setValue(MM.firstDate);
                        MM.comboPeriod=true;
                        Ext.getCmp('MTE_endDate').setValue(MM.lastDate);
                        MM.comboPeriod=false;
                    } else {
                        var start=new Date(record.get('year')+'-01-01');
                        var end=new Date(record.get('year')+'-12-31');

                        if(start>=MM.firstDate){
                            MM.comboPeriod=true;
                            Ext.getCmp('MTE_startDate').setValue(start);
                        } else {
                            MM.comboPeriod=true;
                            Ext.getCmp('MTE_startDate').setValue(MM.firstDate);
                        }

                        if(end<=MM.lastDate){
                            MM.comboPeriod=true;
                            Ext.getCmp('MTE_endDate').setValue(end);
                        } else {
                            MM.comboPeriod=true;
                            Ext.getCmp('MTE_endDate').setValue(MM.lastDate);
                        }
                    }
                }
            }
        }

        var defaultPeriod={
            xtype: 'button',
            id:'MTE_defaultPeriod',
            tooltip: locale.default,
            /*text: locale.default,
            textAlign: 'top',
            iconAlign: 'bottom',*/
            locales:['default'],
            iconCls:'fas fa-calendar-range layerTreeBlue',
            handler: function(button, eOpts){
                MM.chkDefaultPeriod('default',null);
                Ext.getCmp('MTE_yearComboSeries').setValue(Ext.getCmp('MTE_yearComboSeries').getStore().getAt(0));
            }
        }

        var periodToolbar=null
        
        if(config.timeSeries != undefined && config.timeSeries.customPeriod == true){
            periodToolbar={   
                xtype: 'toolbar',
                dock: 'top',
                scrollable: true,
                items:[
                    defaultPeriod,
                    startCalendar,
                    endCalendar,
                    "->",
                    yearCombo
                ]
            }
        }

        //primo blocco della layersToolBar fisso
        var itemsStart=[
            search,
            {   tooltip:locale.addLayer,
                iconAlign:'bottom',
                locales:['addLayer'],
                iconCls:'fas fa-layer-plus layerTreeBlue',
                handler:function(btn,eOpts){
                    MM._layerSelector(true);
                }
            },
            {   tooltip:locale.removeLayer,
                iconAlign:'bottom',
                locales:['removeLayer'],
                iconCls:'fas fa-layer-minus layerTreeBlue',
                handler:function(btn,eOpts){
                    //MM._layerSelector(false);
                    if(MM.selectedLayer!=null){
                        var config=MM.selectedLayer.getProperties().MTConfig;
                        if((config.group!='baselayer')&&(config.group!='user')){
                            Ext.Msg.show({
                                title:locale.info,
                                locales:['info'],
                                message: locale.removeLayer+' '+config.title,
                                buttons: Ext.Msg.YESNO,
                                icon: Ext.Msg.QUESTION,
                                fn: function(btn) {
                                    if (btn === 'yes') {
                                        MM.selectedLayer.getProperties().MTConfig.default=false;
                                        MM.removeLayer(config);
                                    } else {

                                    }
                                }
                            });
                        } else {
                            Ext.Msg.alert(locale.info,locale.layersUnavailableFeature);
                        }
                    }
                    else{
                        Ext.Msg.alert(locale.info,locale.selectLayer);
                    }
                }
            },                        
            fileupload,
            "-"
        ];

        //ultimo blocco della layersToolBar fisso
        var itemsEnd=[   "->",
            {   tooltip: locale.expandAll,
                //locales: ["expandAll"],
                iconCls: 'fas fa-chevron-down layerTreeBlue',
                handler:function(btn,eOpts){
                    btn.up('treepanel').expandAll();
                }
            },
            {   tooltip: locale.collapseAll,
                //locales: ["collapseAll"],
                iconCls: 'fas fa-chevron-right layerTreeBlue',
                handler:function(btn,eOpts){
                    btn.up('treepanel').collapseAll();
                }
            },
            "-",
            {   tooltip: locale.uncheckAll,
                //locales: ["uncheckAll"],
                iconCls: 'fas fa-tasks layerTreeBlue',
                handler:function(btn, eOpts){
                    var checkedNode=btn.up('treepanel').getChecked();
                    var noneFound=true;
                    if(checkedNode.length>0){
                        for(var i in checkedNode){
                            var record=checkedNode[i];
                            if(record.isLeaf()){
                                var layer=record.get('layer');
                                if(record.get('group')!='baselayer'){
                                    checkedNode[i].set('checked',false);
                                    noneFound=false;
                                    layer.setVisible(false);
                                    if(layer.getProperties().MTConfig.type != 'GeoJSON'){
                                        MM._legendRemove(layer)
                                    }
                                } else {

                                }
                            } else {
                                checkedNode[i].set('checked',false);
                                noneFound=false;
                            }
                        }
                    }
                    if(noneFound){
                        Ext.Msg.alert(locale.alert,locale.noLayerSelected);
                    }
                }
            }
        ];

        var items=itemsStart.concat(itemsEnd);

        var layersToolbar={
            xtype:'toolbar',
            dock: 'top',
            scrollable:true,
            items:items,
            minPosAvailable:itemsStart.length,
            listeners:{
                afterrender: function(tbar,eOpts){
                    for(var i in plugins.plugins){
                        // Se esiste un plugin di tipo 'layertoolbar'
                        if(plugins.plugins[i].type=='layertoolbar'){
                            //inserisce il tasto del plugins, definito dal metodo getButton, nella posizione definita dal metodo position (relativo alla fine del primo blocco di tasti fissi)
                            tbar.items.items.splice(tbar.minPosAvailable , 0, plugins_data[plugins.plugins[i].id].getButton());
                        }
                    }
                }
            }
        }

        var layersConfig={
            layout:'fit',
            id: 'layerpanel',
            //icon: "resources/icone/icone_attive/16X16_layer.png",
            //collapsible: true,
            useArrows: true,
            rootVisible: false,
            scrollable: true,
            split:true,
            checkPropagation:'both',
            store: store,
            animate: true,
            dockedItems:[
                {   xtype: 'toolbar',
                    dock: 'top',
                    scrollable: true,
                    items:[
                        this._envCombo(),
                    ]
                },
                periodToolbar,
                layersToolbar,
                {   xtype:'toolbar',
                    dock: 'bottom',
                    scrollable:true,
                    items:[
                        {   fieldLabel:locale.opacity,
                            locales:['opacity'],
                            xtype: 'slider',
                            id:'MTEMainSliderOpacity',
                            labelWidth: 50,
                            minValue: 0,
                            maxValue: 1,
                            increment:0.01,
                            disabled:true,
                            animate:false,
                            decimalPrecision: 2,
                            //value: 1,
                            flex:10,
                            listeners: {
                                change: function(slider, value) {
                                    var lay=MM.selectedLayer;
                                    //if(lay.getProperties().MTConfig.group!='baselayer'){}
                                    if(lay != null){
                                        lay.setOpacity(value);
                                    }
                                }
                            }
                        },
                        "-",
                        "->",
                        {   tooltip: locale.metadata,
                            locales: ['metadata'],
                            iconCls: 'fas fa-memo-circle-info layerTreeBlue',
                            textAlign: config.button.textAlign,
                            tooltip: 'MetaData',
                            disabled: true,
                            id: 'MTEMetaDataButton',
                            hidden: (config.mapToolBar!=undefined&&config.mapToolBar.metadata!=undefined)? config.mapToolBar.metadata.hidden: false,
                            handler: function(b,e){
                                var lay=MM.selectedLayer;
                                MM._metaDataWindow(lay);
                            }
                        }
                    ]
                },
                {   xtype:'toolbar',
                    dock: 'bottom',
                    scrollable:true,
                    items:[
                        {   fieldLabel:locale.swipe,
                            locales:['swipe'],
                            xtype: 'slider',
                            id:'MTEMainSliderSwipe',
                            labelWidth: 50,
                            minValue: 0,
                            maxValue: 1,
                            increment:0.01,
                            disabled:true,
                            animate:false,
                            decimalPrecision: 2,
                            value: 0,
                            flex:10,
                            listeners: {
                                change: function(slider, value) {
                                    var lay=MM.selectedLayer;
                                    if(lay != null){
                                        MM.map.render();
                                    }
                                }
                            }
                        },
                        "-",
                        "->",
                        {   id: 'MTESwipeOnOffButton',
                            xtype:'segmentedbutton',
                            hidden: (config.mapToolBar!=undefined&&config.mapToolBar.metadata!=undefined)? config.mapToolBar.metadata.hidden: false,
                            items:[
                                {   text:'On',
                                    id:'MTESwipeOnButton',
                                    handler: function(b,e){
                                        var lay=MM.selectedLayer;
                                        MM.swipe(lay, true);
                                    }
                                },
                                {   text:'Off',
                                    id:'MTESwipeOffButton',
                                    pressed:true,
                                    handler: function(b,e){
                                        MM.swipe(null, false)
                                    }
                                }
                            ]
                        }
                    ]
                }
            ],
            bbar:[
                {   fieldLabel: locale.extraStyles,
                    locales:['extraStyles'],
                    store: MM.extraStylesStore,
                    //labelAlign:'right',
                    labelWidth:60,
                    //width:150,
                    listConfig:{
                        minWidth: 150,
                        resizable:true,
                        itemTpl:[
                            '<div><p>{name} &nbsp;&nbsp;&nbsp; <img src="{legendaurl}" alt="legend not found"/></p></div>'
                        ]
                    },
                    queryMode: 'local',
                    displayField: 'name',
                    valueField: 'id',
                    value:'noname',
                    xtype:'combo',
                    disabled:true,
                    flex:1,
                    id: 'extraStylesCombo',
                    listeners: {
                        change: function(combo, newValue, oldValue, eOpts){
                            if(!combo.isDisabled()){
                                var layer=MM.selectedLayer;
                                if(newValue=='noname'){
                                    MM._legendRemove(layer);
                                    layer.getSource().updateParams({'STYLES':''});
                                    MM._legendAdd(layer);
                                }
                                else{
                                    MM._legendRemove(layer);
                                    layer.getSource().updateParams({'STYLES':newValue});
                                    MM._legendAdd(layer);
                                }
                            }
                        }
                    }
                },
                {   //text:locale.dynamicStyle,
                    tooltip: locale.dynamicStyle,
                    locales: ["dynamicStyle"],
                    id:'dynamicStyle',
                    iconCls: 'fas fa-vest layerTreeBlue',
                    disabled:true,
                    handler:function(btn, eOpts){
                        var lay=MM.selectedLayer;
                        MM._dynamicStyle(lay);
                    }
                }
            ],
            viewConfig: {
                plugins: {
                    treeviewdragdrop: {
                        containerScroll: true
                    }
                }
            },

            /*/legend inline
            columns:[
                {   xtype: 'treecolumn', // This is so we know which column will show the tree
                    text: locale.layer,
                    dataIndex: 'text',
                    flex: 1    
                },
                {   //text: '',
                    xtype: 'actioncolumn',
                    width: 60,
                    items: [
                        {   iconCls: 'layer_info',
                            tooltip: locale.info,
                            locales: ['info'],
                            handler: function(grid, rowIndex, colIndex, actionItem, event, record, row) {
                                switch (record.isLeaf()){
                                    case true:
                                        html = "Layer: "+record.get('text')+"<br/>Type: "+ record.get('type');
                                        break;
                                    default:
                                        html = "Container: " + record.get('text');
                                        break;
                                }
                                Ext.Msg.show({
                                    title: locale.info,
                                    message: html,
                                    icon: Ext.Msg.INFO,
                                });
                            },
                            isActionDisabled: function(view, rowIndex, colIndex, item, record) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return true;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return false;
                                    } else {
                                        return true;
                                    }                                    
                                } else {
                                    return true;
                                }
                            },
                            getClass: function(value, metaData, record, rowIndex, colIndex, store) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return null;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return 'layer_info';
                                    } else {
                                        return null;
                                    }                                    
                                } else {
                                    return null;
                                }
                            }
                        },
                        {   iconCls: 'layer_legend',
                            tooltip: locale.legend,
                            locales: ['legend'],
                            handler: function(grid, rowIndex, colIndex, actionItem, event, record, row) {
                                var rowExpander = grid.up('panel').findPlugin('rowexpander');
                                rowExpander.toggleRow(rowIndex,record);
                            },
                            isActionDisabled: function(view, rowIndex, colIndex, item, record) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return true;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return false;
                                    } else {
                                        return true;
                                    }                                    
                                } else {
                                    return true;
                                }
                            },
                            getClass: function(value, metaData, record, rowIndex, colIndex, store) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return null;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return 'layer_legend';
                                    } else {
                                        return null;
                                    }                                    
                                } else {
                                    return null;
                                }
                            }
                        }
                    ]
                }
            ],
            plugins: [{
                ptype:'rowexpander',
                id:'layersRowExpander',
                headerWidth: 0,
                rowBodyTpl: new Ext.XTemplate(
                    //'<img src="{layer:this.getLegend}" alt="{text} legend">',
                    '{layer:this.getLegend}',
                    {
                        getLegend: function(v){
                            if(typeof(v)!='undefined'){
                                const url=MM._legendURL(v);
                                return '<img src="'+url+'">';
                            } else {
                                return null;
                            }
                        }
                    }
                )
            }],
            
            viewConfig: {
                getRowClass: function(record, rowIndex, rowParams, store){
                    if(true){//(!record.isLeaf()){
                        return 'x-grid-row-expander-hidden';
                    }
                }
            },
            */
            /*
            viewConfig: {
                plugins: {
                    ptype: 'treeviewdragdrop',
                    ddGroup: 'ddgroup'
                }
            },
            */
            listeners: {
                activate: function(panel, eOpts ){
                    if(panel.ownerCt.getWidth() < MM.layerWidth){
                        panel.ownerCt.setWidth(MM.layerWidth);
                    }
                },
                //itemclick:function(treePanel, record, item, index, e, eOpts){
                select:function(treePanel, record, index, eOpts){
                    var layer=null;
                    if(record.isLeaf()){
                        MM.swipe(null, false);
                        layer=record.get('layer');
                        MM.selectedLayer = layer;
                        Ext.getCmp('MTEMainSliderOpacity').setDisabled(false);
                        Ext.getCmp('MTEMainSliderOpacity').setValue(layer.getOpacity());
                        Ext.getCmp('MTEMetaDataButton').setDisabled(false);
                        Ext.getCmp('MTESwipeOnOffButton').setDisabled(false);
                        Ext.getCmp('MTESwipeOffButton').setPressed(true);
                        if(record.get('group')!='baselayer'){
                            var type = layer.getProperties().MTConfig.type;
                            var layerNAME;
                            if(layer.getProperties().MTConfig.type == 'GeoJSON'){
                                layerNAME = layer.getProperties().MTConfig.name;
                            } else {
                                layerNAME = layer.getProperties().MTConfig.references.geoserver;
                            }
                            if(MM.getBboxes('name',layerNAME) != -1){
                                Ext.getCmp('ZoomToLayerExtent').setDisabled(false);
                            }
                            else{
                                Ext.getCmp('ZoomToLayerExtent').setDisabled(true);
                            }
                            var tools = layer.getProperties().MTConfig.tools;
                            MM._resetToolBar();
                            for (var i = 0; i < tools.length; i++){
                                switch(tools[i]){
                                    case 'info':
                                        Ext.getCmp('info').setDisabled(false);
                                    break;
                                    case 'infoT':
                                        Ext.getCmp('tS').setDisabled(false);
                                    break;
                                    case 'attributesT':
                                        Ext.getCmp('aT').setDisabled(false);
                                    break;
                                    case 'timetools':
                                        if(!config.timeNavigator)
                                            Ext.getCmp('timetools').setDisabled(false);
                                    break;
                                    case 'downloadlayer':
                                        Ext.getCmp('downloadlayer').setDisabled(false);
                                    break;
                                    case 'deleteUL':
                                        Ext.getCmp('deleteUL').setDisabled(false);
                                    break;
                                }
                            }
                            if(!drawOnUserLayer){
                                if(layer.getProperties().MTConfig.edit!=null){
                                  var editable=layer.getProperties().MTConfig.edit.editable;
                                  Ext.getCmp('DrawTools').setDisabled(!editable);
                                }
                            }
                            else{
                                Ext.getCmp('DrawTools').setDisabled(false);
                            }
                            if(layer.getProperties().MTConfig.dynamicStyle!=undefined){
                                if(layer.getProperties().MTConfig.dynamicStyle){
                                    Ext.getCmp('dynamicStyle').setDisabled(false);
                                }
                                else{
                                    Ext.getCmp('dynamicStyle').setDisabled(true);
                                }
                            }
                            else{
                                Ext.getCmp('dynamicStyle').setDisabled(true);
                            }
                        }
                        else{
                            MM._resetToolBar();
                            Ext.getCmp('ZoomToLayerExtent').setDisabled(true);
                            Ext.getCmp('dynamicStyle').setDisabled(true);
                        }
                    }
                    else{
                        MM._resetToolBar();
                        MM.swipe(null, false);
                        Ext.getCmp('MTEMainSliderOpacity').setDisabled(true);
                        Ext.getCmp('MTEMetaDataButton').setDisabled(true);
                        Ext.getCmp('MTESwipeOffButton').setPressed(true);
                        Ext.getCmp('MTESwipeOnOffButton').setDisabled(true);
                        MM.selectedLayer = null;
                        Ext.getCmp('mapToolBar').getComponent('ZoomToLayerExtent').setDisabled(true);
                        Ext.getCmp('dynamicStyle').setDisabled(true);
                    }
                    if(config.timeNavigator){
                        MM.timeNavigator();
                    }
                    MM.manageExtraStyles(layer);
                },
                checkchange: function( record, checked, eOpts ){
                    if(record.isLeaf()){
                        var layer=record.get('layer');
                        var currentIdx = layer.getProperties().MTConfig.idx;
                        layer.setVisible(checked);
                        if(record.get('group')!='baselayer'){
                            if(layer.getProperties().MTConfig.type != 'GeoJSON'){
                                if(layer.getVisible()){
                                    MM._legendAdd(layer);
                                }
                                else{
                                    MM._legendRemove(layer)
                                }
                            }
                        } else {
                            if(checked){
                                var checked=Ext.getCmp('layerpanel').getChecked();
                                for (var i in checked){
                                    var group = checked[i].get('layer').getProperties().MTConfig.group;
                                    var idx = checked[i].get('layer').getProperties().MTConfig.idx;
                                    if((group == 'baselayer')&&(idx!=currentIdx)){
                                        checked[i].set('checked',false);
                                        checked[i].get('layer').setVisible(false);
                                    }
                                }
                            }
                        }
                    }
                    else{
                        console.table(record);
                    }
                },
                resize: function(panel, width, height, oldWidth, oldHeight, eOpts ){
                    MM.setLayerWidth(width);
                },
                beforedrop :function(node, data, overModel, dropPosition, dropHndlers, eOpts){

                },
                drop: function(node, data, overModel, dropPosition, eOpts) {
                   //MM.setZIndexies();
                }
            }
        }

        if(localStore.getItem('legendInline') == 'true'){
            layersConfig.columns=[
                {   xtype: 'treecolumn', // This is so we know which column will show the tree
                    text: locale.layer,
                    dataIndex: 'text',
                    flex: 1
                },
                {   xtype: 'actioncolumn',
                    width: 90,
                    align: 'center',
                    items: [
                        {   iconCls: 'layer_timeseries',
                            tooltip: locale.timeSeries,
                            locales: ['timeSeries'],
                            handler: function(grid, rowIndex, colIndex, actionItem, event, record, row) {
                                // Get the layer
                                var layer = record.get('layer');
                                if(layer){
                                    // Select the layer first
                                    grid.getSelectionModel().select(record);
                                    // Trigger the timeSeries button
                                    var tsBtn = Ext.getCmp('tS');
                                    if(tsBtn && !tsBtn.disabled){
                                        tsBtn.toggle();
                                    }
                                }
                            },
                            isActionDisabled: function(view, rowIndex, colIndex, item, record) {
                                if(record.isLeaf()){
                                    var layer = record.get('layer');
                                    if(layer && layer.getProperties().MTConfig){
                                        var tools = layer.getProperties().MTConfig.tools || [];
                                        return !tools.includes('infoT');
                                    }
                                }
                                return true;
                            },
                            getClass: function(value, metaData, record, rowIndex, colIndex, store) {
                                if(record.isLeaf()){
                                    var layer = record.get('layer');
                                    if(layer && layer.getProperties().MTConfig){
                                        var tools = layer.getProperties().MTConfig.tools || [];
                                        if(tools.includes('infoT')){
                                            return 'layer_timeseries';
                                        }
                                    }
                                }
                                return null;
                            }
                        },
                        {   iconCls: 'layer_info',
                            tooltip: locale.info,
                            locales: ['info'],
                            handler: function(grid, rowIndex, colIndex, actionItem, event, record, row) {
                                var html;
                                switch (record.isLeaf()){
                                    case true:
                                        html = "Layer: "+record.get('text')+"<br/>Type: "+ record.get('type');
                                        break;
                                    default:
                                        html = "Container: " + record.get('text');
                                        break;
                                }
                                Ext.Msg.show({
                                    title: locale.info,
                                    message: html,
                                    icon: Ext.Msg.INFO,
                                });
                            },
                            isActionDisabled: function(view, rowIndex, colIndex, item, record) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return true;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return false;
                                    } else {
                                        return true;
                                    }
                                } else {
                                    return true;
                                }
                            },
                            getClass: function(value, metaData, record, rowIndex, colIndex, store) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return null;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return 'layer_info';
                                    } else {
                                        return null;
                                    }
                                } else {
                                    return null;
                                }
                            }
                        },
                        {   iconCls: 'layer_legend',
                            tooltip: locale.legend,
                            locales: ['legend'],
                            handler: function(grid, rowIndex, colIndex, actionItem, event, record, row) {
                                var rowExpander = grid.up('panel').findPlugin('rowexpander');
                                rowExpander.toggleRow(rowIndex,record);
                            },
                            isActionDisabled: function(view, rowIndex, colIndex, item, record) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return true;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return false;
                                    } else {
                                        return true;
                                    }
                                } else {
                                    return true;
                                }
                            },
                            getClass: function(value, metaData, record, rowIndex, colIndex, store) {
                                if(record.isLeaf()){
                                    if(record.get('group') == 'user'){
                                        return null;
                                    }
                                    if(record.get('group')!='baselayer'){
                                        return 'layer_legend';
                                    } else {
                                        return null;
                                    }
                                } else {
                                    return null;
                                }
                            }
                        }
                    ]
                }
            ];
            
            layersConfig.plugins= [{
                ptype:'rowexpander',
                id:'layersRowExpander',
                headerWidth: 0,
                selectRowOnExpand:true, 
                rowBodyTpl: new Ext.XTemplate(
                    //'<img src="{layer:this.getLegend}" alt="{text} legend">',
                    '{layer:this.getLegend}',
                    {
                        getLegend: function(v){
                            if(typeof(v)!='undefined'){
                                const url=MM._legendURL(v);
                                return '<div><img style="margin: 10; float:left !important" src="'+url+'"></div>';
                            } else {
                                return null;
                            }
                        }
                    }
                )
            }];
            
            layersConfig.viewConfig= {
                getRowClass: function(record, rowIndex, rowParams, store){
                    if(true){//(!record.isLeaf()){
                        return 'x-grid-row-expander-hidden';
                    }
                },
                listeners:{
                    expandbody: function(rowNode, record, expandRow, eOpts){
                        let styleUrl=MM._legendURL(record.get('layer'));
                        expandRow.getElementsByTagName('img')[0].setAttribute('src',styleUrl);
                    }
                }
            };
        }

        if(lconfig==undefined || lconfig.title==true){
            layersConfig.title=locale.layers;
            layersConfig.locales=['layers'];
            layersConfig.iconCls='layerPanel'
        }

        var panel=Ext.create('Ext.tree.Panel', layersConfig);

        return panel;
    };

    this.swipedLayer=null;
    this.swipe=function(layer, active){
        //debugger;
        if(active){
            if(!layer.isVisible()){
                MM.checkLayerByName(layer.getProperties().MTConfig.name);
            }
            Ext.getCmp('MTEMainSliderSwipe').setDisabled(false);
            layer.on('prerender', MM.preswipe);
            layer.on('postrender', MM.postswipe);
            console.info("Swipe active on "+layer.getProperties().MTConfig.title)
        } else {
            Ext.getCmp('MTEMainSliderSwipe').setValue(0);
            Ext.getCmp('MTEMainSliderSwipe').setDisabled(true);
            if(MM.swipedLayer!=null){
                MM.swipedLayer.un('prerender', MM.preswipe);
                MM.swipedLayer.un('postrender', MM.postswipe);
                console.info('Swipe inactive on '+MM.swipedLayer.getProperties().MTConfig.title);
            }
        }
        MM.swipedLayer=layer;
    }

    //swipe
    this.preswipe=function (event) {
        var swipe=Ext.getCmp('MTEMainSliderSwipe');
        const ctx = event.context;
        const mapSize = map.getSize();
        const width = mapSize[0] * swipe.getValue();
        const tl = ol.render.getRenderPixel(event, [width, 0]);
        const tr = ol.render.getRenderPixel(event, [mapSize[0], 0]);
        const bl = ol.render.getRenderPixel(event, [width, mapSize[1]]);
        const br = ol.render.getRenderPixel(event, mapSize);
      
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tl[0], tl[1]);
        ctx.lineTo(bl[0], bl[1]);
        ctx.lineTo(br[0], br[1]);
        ctx.lineTo(tr[0], tr[1]);
        ctx.closePath();
        ctx.clip();
    }

    this.postswipe=function (event) {
        const ctx = event.context;
        ctx.restore();
    }

    this._metaDataWindow=function(lay)
    {
        if(typeof lay.getSource().getParams != 'undefined'){
            if(lay.getSource().getParams().LAYERS!=undefined){
                layerName = lay.getSource().getParams().LAYERS;
                var meta=MM._getMeta(layerName);
                var CRSBB=[];
                if(meta.BoundingBox.length<=1){
                    CRSBB.push(meta.BoundingBox[0])
                }
                else{
                    for(var i in meta.BoundingBox){
                        if(meta.BoundingBox[i].CRS!="CRS:84"){
                            CRSBB.push(meta.BoundingBox[i]);
                        }
                    }
                }
                var items=[
                    {   title: "Resource name",
                        html: "<div>"+meta.Name+"</div>",
                        xtype: "panel"
                    },
                    {   //title: "Abstract",
                        html: "<div>"+meta.Abstract+"</div>",
                        xtype: "panel"
                    },
                    {   title: "CRS",
                        html: "<div>"+JSON.stringify(CRSBB,undefined,4)+"</div>",
                        xtype: "panel"
                    }
                ];
                if (meta.Dimension!=undefined){
                    items.push({
                        title: "Date available",
                        html: "<div>"+meta.Dimension+"</div>"
                    })
                }
                var metaWin=new Ext.window.Window({
                    title: lay.getProperties().MTConfig.title+' Meta Data',
                    width:640,
                    height:480,
                    scrollable:true,
                    //bodyPadding:5,
                    constrain:true,
                    layout: {
                        type: 'table',
                        columns: 1,
                        tdAttrs: { style: 'padding: 10px; vertical-align: top;' }
                    },
                    defaults:{
                        bodyPadding: 10,
                        cls: Ext.baseCSSPrefix + 'shadow'
                    },
                    //html: '<div><p><pre>'+JSON.stringify(meta,undefined,4)+'</pre></p></div>'
                    items:items
                });
                metaWin.show();
            }
            else{
                Ext.Msg.alert(locale.warning, 'Metadata not available!');
            }
        }
        else{
            Ext.Msg.alert(locale.warning, 'Metadata not available!');
        }
    }

    this.uploadUserLayer=function(btn, eOpts)
    {
        var form=Ext.create('Ext.form.Panel', {
            bodyPadding: 10,
            frame: true,
            items: [{
                xtype: 'filefield',
                name: 'file',
                fieldLabel: locale.selectFile,
                locales:["selectFile"],
                labelWidth: 120,
                msgTarget: 'under',
                allowBlank: false,
                anchor: '100%',
                accept:".kml, .geoJson, .geojson, application/geo+json",
                buttonText: locale.selectFile+'...'
            }],
        
            buttons: [{
                text: locale.upload,
                locales: ["upload"],
                handler: function() {
                    var form = this.up('form').getForm();
                    if(form.isValid()) {
                        form.submit({
                            url: 'server/userlayer.php',
                            waitMsg: 'Uploading your data...',
                            success: function (form, response) {
                                var result=Ext.JSON.decode(response.response.responseText);
                                if(result.success){
                                    Ext.Msg.alert('Success', locale.success);
                                    Ext.getCmp('userLayerUploadWin').close();
                                    LP.addUserLoadedLayers({name:result.fname,url:result.url});
                                    MM._userKMLAdd(result.fname,result.url);
                                }
                                else{
                                    Ext.Msg.alert(locale.alert,result.errors.reason);
                                }
                            },
                            failure: function (form, response) {
                                var result=Ext.JSON.decode(response.response.responseText);
                                var result=Ext.JSON.decode(response.response.responseText);
                                if(result.message!=undefined){
                                    Ext.Msg.alert(locale.alert,result.message); 
                                } else if (result.errors!=undefined) {
                                    Ext.Msg.alert(locale.alert,result.errors.reason);
                                } else {
                                    Ext.Msg.alert(locale.alert,response.response.responseText);
                                }
                            }
                        });
                    }
                }
            }]
        });

        Ext.create('Ext.window.Window', {
            title: locale.upload,
            locales: ["upload"],
            id:"userLayerUploadWin",
            height: 150,
            width: 450,
            layout: 'fit',
            items: form
        }).show();
    }

    this._userKMLAdd=function(name,url)
    {
        var source=new ol.source.Vector({
            url: url,
            format: new ol.format.KML()
        });

        var zI= MM.HzIndex++

        kmlConfig={
            source: source,
            zIndex: zI,
            MTConfig:{
                zIndex:zI,
                group: "user",
                groupTitle: locale.userLayers,
                type: 'GeoJSON',
                subType: "kml",
                name: url,
                title: name,
                tools: ["info","attributesT","ZSVector","downloadlayer"],//"SBMaster","SBSlave"],
                references:{
                    idfield: 'id'
                }
            }
        }

        source.on('featuresloadend',function(event){
            var src=event.target;
            MM.setBboxes({
                name: kmlConfig.MTConfig.name,
                epsg: MM.map.getView().getProjection().getCode(),
                bbox: src.getExtent() //this.measureLayer.getSource().getExtent()
            });
        })


        this.addLayerContainer({
            title: locale.userLayers,
            name: "user",
            expanded: true
        });

        this.addLayer(0,kmlConfig,"user");
    }

    this._dynamicStyle=function(layer)
    {
        try{
            var pid=layer.getProperties().MTConfig.references.dynamicStyle;
            plugins_dispatcher(pid,layer,null,null);
        } catch(error) {
            console.error('Dynamic Style:');
            console.error(error);
        }
    }

    this.manageExtraStyles=function(layer)
    {
        //check if there are extraStyles
        var params, defaultStyle, usedStyle, allStyles=[],legendaurl;
        var details=(layer==null) ? null : layer.getProperties().MTConfig;

        var legendabaseurl=this._legendURL(layer);
        if(layer!=null){

            if(layer.getProperties().MTConfig.references != undefined){
                if(layer.getProperties().MTConfig.references.styleUrl != undefined){

                }
                else{
                    if(legendabaseurl.split('STYLE=')[1]!=""){
                        legendabaseurl=legendabaseurl.split('STYLE=')[0]+'STYLE=';
                    }
                }
            }
            if(details!=null && details.references!=null){
                if(details.references.extraStyles!=undefined){
                    //look for default style
                    params=layer.getSource().getParams();
                    if(layer.getProperties().MTConfig.references.defaultStyle == undefined){
                        defaultStyle=((params.STYLES==undefined)||(params.STYLES==""))?'noname':params.STYLES;
                        usedStyle=defaultStyle;
                        layer.getProperties().MTConfig.references.defaultStyle=defaultStyle;
                    }
                    else{
                        usedStyle=((params.STYLES==undefined)||(params.STYLES==""))?'noname':params.STYLES;
                        defaultStyle=layer.getProperties().MTConfig.references.defaultStyle;
                    }
                    //and create datastore
                    legendaurl=(defaultStyle=='noname') ? legendabaseurl : legendabaseurl+defaultStyle;

                    allStyles.push({"name":"default",'id':defaultStyle,'legendaurl':legendaurl});
                    for(var i in details.references.extraStyles){
                        if(typeof details.references.extraStyles[i] == "string"){

                            legendaurl=legendabaseurl+details.references.extraStyles[i];
                            
                            allStyles.push({"name":details.references.extraStyles[i],"id":details.references.extraStyles[i],'legendaurl':legendaurl})
                        }
                        else{
                            if(details.references.extraStyles[i].url != undefined){
                                legendaurl=details.references.extraStyles[i].url;
                            }
                            else{
                                legendaurl=legendabaseurl+details.references.extraStyles[i].style;
                            }
                            allStyles.push({"name":details.references.extraStyles[i].name,"id":details.references.extraStyles[i].style,'legendaurl':legendaurl});
                        }
                    }
                    //MM.extraStylesStore
                    MM.extraStylesStore.setData(allStyles);
                    Ext.getCmp('extraStylesCombo').setDisabled(false);
                    Ext.getCmp('extraStylesCombo').select(usedStyle);
                }
                else{
                    legendaurl=legendabaseurl;
                    MM.extraStylesStore.setData([{name:'default',id:'noname','legendaurl':legendaurl}]);
                    Ext.getCmp('extraStylesCombo').setValue('noname');
                    Ext.getCmp('extraStylesCombo').setDisabled(true);
                }
            }
            else{
                legendaurl=legendabaseurl;
                MM.extraStylesStore.setData([{name:'default',id:'noname','legendaurl':legendaurl}]);
                Ext.getCmp('extraStylesCombo').setValue('noname');
                Ext.getCmp('extraStylesCombo').setDisabled(true);
            }

        }
    }

    this.getCapabilities= function()
    {
        var wmsServers = new Array;
        this.layerStore.each(function(record){
            var tmp, nameSpace, uri=null, present;
            if(record.get('leaf') && (record.get('group') != 'baselayer')){
                var urlsrv=(record.get('layer').getProperties().MTConfig.geoserverurlsrv==undefined)?record.get('layer').getSource().getUrls()[0]: record.get('layer').getProperties().MTConfig.geoserverurlsrv;
                if(urlsrv.indexOf('?')==-1){
                    urlsrv+='?';
                }
                else{
                    urlsrv+='&';
                }
                var references=record.get('layer').getProperties().MTConfig.references;
                if((references.type==undefined)||(references.type=='geoserver')||(references.type=='postgis')){
                    _ln_=record.get('layer').getSource().getParams().LAYERS.split(':');
                    if(_ln_.length>1)
                        nameSpace = '&namespace='+_ln_[0];
                    else{
                        nameSpace = '';
                    }
                    uri =  urlsrv + 'service=WMS&version=1.3.0&request=GetCapabilities' + nameSpace;
                }
                else if(references.type!="xyz"){
                    uri =  urlsrv + 'service=WMS&version=1.3.0&request=GetCapabilities';//&namespace=' + nameSpace;
                }
                if(uri!=null){
                    present=false;

                    for(var i = 0;i < wmsServers.length; i++){

                        present ||= (wmsServers[i] == uri);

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
                        MM._setBbox(response.responseText);
                    },
                    failure: function (response, opts) {
                        console.error('server-side failure with status code ' + response.status);
                    }
                });
            }
        }
    }

    this.setLegendWidth= function(widht)
    {
        if(typeof width == 'number'){
            this.legendWidth = width;
        }
    }

    this.legendPanel = function()
    {
        var store=this.legendStore;
        var legendCaptionFontSize=(config.legend==undefined)?"":"font-size: "+config.legend.captionFontSize+";";
        var legendTpl = new Ext.XTemplate(
            '<tpl for=".">',
                '<div style="margin: 10px;'+legendCaptionFontSize+'" class="thumb-wrap">',
                    '<span>{caption}</span><br/>',
                    '<img src="{src}" alt="No legend available" />',
                '</div>',
            '</tpl>'
        );

        var lPV=Ext.create('Ext.view.View', {
            store: store,
            tpl: legendTpl,
            flex:1,
            itemSelector: 'div.thumb-wrap',
            emptyText: 'No layer selected',
            listeners: {
                activate: function(panel, eOpts ){
                    if(panel.ownerCt.getWidth() < MM.legendWidth){
                        panel.ownerCt.setWidth(MM.legendWidth);
                    }
                },
                resize: function(panel, width, height, oldWidth, oldHeight, eOpts ){
                    MM.setLegendWidth(width + 100);
                }
            }
        });

        var lP=Ext.create('Ext.panel.Panel',{
            id:'legendPanel',
            title: locale.legend,
            split:true,
            layout:'fit',
            locales:['legend'],
            iconCls: 'legendPanel',
            scrollable: true,
            items:[lPV]
        });

        return lP;
    };

    this.setPrefWidth= function(widht)
    {
        if(typeof width == 'number'){
            this.prefWidth = width;
        }
    }

    this.prefPanel = function()
    {
        var generalPanel = this._generalPreferences();
        var userProfile = this._userProfile();
        var infos=this._infoPanel();
        //var envPanel=this._envPanel();
        var layersGrid = this._layersManagerGrid(); //griglia gestione layer superata con i pulsanti aggiungi e rimuovi layer sulla toolbar dell'albero dei layer
        var timeGroupGrid= this._timeGroupManager();

        var items=[generalPanel];
        /*if (config.timeGroupGrid != null && config.timeGroupGrid === true) {
            items.push(timeGroupGrid);
        }*/
        if(config.timeSeries == undefined || config.timeSeries.customPeriod === false){
            items.push(timeGroupGrid);
        }

        items.push(userProfile);
        items.push(infos);

        var pP= Ext.create("Ext.form.Panel", {
            id: 'preferencesPanel',
            title: locale.preferences,
            locales: ['preferences'],
            iconCls:'preferencesPanel',
            layout: {
                type: 'vbox',
                pack: 'start',
                align: 'stretch'
            },
            bodyPadding: 10,
            items:  items, //[envPanel, generalPanel,timeGroupGrid,layersGrid],
            listeners: {
                activate: function(panel, eOpts ){
                    if(panel.ownerCt.getWidth() < MM.prefWidth){
                        panel.ownerCt.setWidth(MM.prefWidth);
                    }
                    if(MM.getFirstDate()!=null){
                        var from= Ext.getCmp('from');
                        var to= Ext.getCmp('to');
                        from.setMinValue(MM.getFirstDate());
                        from.setMaxValue(MM.getLastDate());
                        to.setMinValue(MM.getFirstDate());
                        to.setMaxValue(MM.getLastDate());
                        if(getCookie('from')==null){
                            from.setValue(MM.getFirstDate());
                        }
                        if(getCookie('to')==null){
                            to.setValue(MM.getLastDate());
                        }
                    }
                },
                resize: function(panel, width, height, oldWidth, oldHeight, eOpts ){
                    MM.setPrefWidth(width);
                }
            }
        })

        return pP;
    }

    this.pluginsPanel = function(CONF)
    {
        var pptitle;

		if (config.pluginTitle==undefined){
            pptitle = locale.plugins;
        }
		else{
            if(typeof config.pluginTitle=='string'){
                pptitle = config.pluginTitle;
            }
            else if(typeof config.pluginTitle=='object'){
                if(config.pluginTitle[CONF.region]==undefined){
                    pptitle = locale.plugins;
                }
                else{
                    pptitle = config.pluginTitle[CONF.region];
                }
            }
        }
        var configuration={
            id:'pluginspanel-'+CONF.region,
            title: pptitle,
            locales: ['preferences'],
            iconCls:'pluginPanel',
            layout: {
                type: 'vbox',
                pack: 'start',
                align: 'stretch'
            },
            listeners:{
                afterrender: function(component,eOpts){
                    for(var i=0; i<plugins.plugins.length; i++){
                        if(plugins.plugins[i].region==CONF.region){
                            if((plugins.plugins[i].type==undefined)||(plugins.plugins[i].type=='panel')){
                                component.add(Ext.getCmp(plugins.plugins[i].id));
                            }
                        }
                    }
                }
            }
        };
        var plP= Ext.create('Ext.panel.Panel', configuration);

        return plP
    }

    this._layersManagerGrid = function()
    {
        var store = this.allLayersStore;

        var columns = [
            {
                text: locale.layer,
                tooltip: locale.layer,
                locales:['layer'],
                dataIndex: 'title',
                sortable: true,
                filter: 'string',
                flex:1
            },
            {
                text: locale.group,
                tooltip: locale.group,
                locales:['group'],
                width: 75,
                dataIndex: 'group',
                sortable: true,
                filter: 'list'
            },
            {
                text: locale.timeGroup,
                tooltip: locale.timeGroup,
                locales:['timeGroup'],
                width: 75,
                dataIndex: 'timeGroup',
                sortable:true,
                filter: 'list',
                hidden:true,
                renderer: function(value, record){
                    if(value==''){
                        return '';
                    }
                    else{
                        return value;
                    }
                }

            },
            {
                text: locale.metadata,
                tooltip: locale.metadata,
                locales:['metadata'],
                width: 75,
                default:{
                    padding: 5,
                },
                xtype: 'actioncolumn',
                items: [
                    {   /*textAlign: 'left',
                        xtype: 'button',*/
                        tooltip: locale.metadata,
                        locales:['metadata'],
                        iconCls: 'metadata',
                        handler: function(view, rowIndex, colIndex, item, e, record, row){
                            var layerDate=record.get('config').MTConfig.date;
                            window.open('server/metadata.php?mode=download&layer='+record.get('name')+'&date='+layerDate+'&env='+localStore.getItem('env'), '_blank');
                        }
                    },
                    {   /*textAlign: 'left',
                        xtype: 'button',*/
                        tooltip: locale.abstract,
                        locales:['abstract'],
                        iconCls: 'abstract',
                        handler: function(view, rowIndex, colIndex, item, e, record, row){
                            var layerDate=record.get('config').MTConfig.date;
                            window.open('server/metadata.php?mode=download&sub=abstract&layer='+record.get('name')+'&date='+layerDate+"&env="+localStore.getItem('env'), '_blank');
                        }
                    }
                ]
            },
            {
                text: locale.inLayerTree,
                tooltip: locale.inLayerTree,
                locales:['inLayerTree'],
                width: 75,
                xtype: 'widgetcolumn',
                dataIndex: 'onTree',
                xtype: 'checkcolumn',
                listeners: {
                    checkchange: function(chkColumn, rowIndex, checked, eOpts ){
                        var store = chkColumn.ownerCt.ownerCt.getStore();
                        var record = store.getAt(rowIndex);
                        if(checked){
                            /*if(!record.get('config').MTConfig.default){
                                record.get('config').MTConfig.default=true;
                            }
                            MM.addLayerContainer({
                                name:record.get('config').MTConfig.group,
                                title:record.get('config').MTConfig.groupTitle,
                                expanded:true
                            });
                            MM.addLayer(0,record.get('config'),record.get('config').MTConfig.group);*/
                            MM._addHiddenLayer(record.get('name'));
                        }
                        else {
                            MM.removeLayer(record.get('config').MTConfig);
                        }
                        store.commitChanges();
                    }
                }
            }
        ]

        var grid = Ext.create('Ext.grid.Panel', {
            id : 'layersManagerGrid',
            title: locale.layersManager,
            locales:['layersManager'],
            plugins: 'gridfilters',
            autoDestroy : true,
            store : store,
            flex: 3,
            columns : columns,
            collapsible: true,
            forceFit : true,
            layout : 'fit',
            scrollable:true,
            listeners: {
                viewready: function (grid) {
                    var view = grid.view;

                    grid.mon(view, {
                        uievent: function (type, view, cell, recordIndex, cellIndex, e) {
                            grid.cellIndex = cellIndex;
                            grid.recordIndex = recordIndex;
                        }
                    });

                    grid.tip = Ext.create('Ext.tip.ToolTip', {
                        target: view.el,
                        delegate: '.x-grid-cell',
                        trackMouse: true,
                        renderTo: Ext.getBody(),
                        listeners: {
                            beforeshow: function updateTipBody(tip) {
                                if (!Ext.isEmpty(grid.cellIndex) && grid.cellIndex !== -1) {
                                    header = grid.headerCt.getGridColumns()[grid.cellIndex];
                                    tip.update(grid.getStore().getAt(grid.recordIndex).get(header.dataIndex));
                                }
                            }
                        }
                    });

                }
            }
        });

        return grid;
    }

    this._layerSelector=function(enable)
    {
        var store = this.allLayersStore;
        enable=(enable==undefined)?true:enable;
        var title,locales,iconCls,btnDo;
        var winWidth=400;
        var winHeight=200;

        if(enable){
            title=locale.addLayer;
            locales=["addLayer"];
            iconCls='fas fa-layer-plus';
            store.filterBy(function(record){
                if(!record.get('config').MTConfig.default){
                    return record;
                }
            });
            btnDo={
                text: title,
                disabled: true,
                iconCls:iconCls,
                formBind: true,
                handler:function(btn, eOpts){
                    var tag=Ext.getCmp('allLayerTag');
                    var records=tag.getValueRecords();
                    store.clearFilter();
                    for(var i in records){
                        MM._addHiddenLayer(records[i].get('name'));
                    }
                    btn.up('window').close();
                }
            }
        }
        else{
            title=locale.removeLayer;
            locales=["removeLayer"];
            iconCls='fas fa-layer-minus';
            store.filterBy(function(record){
                if(record.get('config').MTConfig.default){
                    return record;
                }
            });
            ;
            btnDo={
                text: title,
                iconCls:iconCls,
                disabled: true,
                formBind: true,
                handler:function(btn, eOpts){
                    var tag=Ext.getCmp('allLayerTag');
                    var records=tag.getValueRecords();
                    for(var i in records){
                        records[i].get('config').MTConfig.default=false;

                        MM.removeLayer(records[i].get('config').MTConfig);
                    }
                    btn.up('window').close();
                }
            }
        }

        var layForm={
            xtype: 'form',
            bodyPadding: "5 5 5 5",
            fieldDefaults: {
                labelAlign: 'top',
                msgTarget: 'bottom'
            },
            defaults:{
                border: false,
                xtype: 'panel',
                flex:1,
                layout:'anchor'
            },
            layout: 'anchor',
            //flex:1,
            minHeight:160,
            height:'100%',
            items:[
                {   fieldLabel: locale.selectLayer,
                    locales: ['selectLayer'],
                    xtype: 'tagfield',
                    id:'allLayerTag',
                    store: store,
                    width:'100%',
                    displayField: 'title',
                    //valueField: 'abbr',
                    listConfig: {
                        xtype: 'boundlist',
                        itemSelector: 'div',
                        itemTpl: [
                            '<span><i>{group}</i> - <b>{title}</b></span>'
                        ],
                        displayTpl: '{id}'
                    },
                    filterPickList: true,
                    queryMode: 'local',
                    allowBlank: false,
                    //publishes: 'value'
                }
            ],
            buttons:[btnDo]
        }

        var winConfig={
            title: title,
            localse:locales,
            iconCls:iconCls,
            height: winHeight,
            width: winWidth,
            layoout: 'fit',
            scrollable:true,
            constrain:true,
            items:[layForm],
            listeners:{
                beforeclose:function(win, eOpts){
                    MM.allLayersStore.clearFilter();
                }
            }
        }
        Ext.create('Ext.window.Window',winConfig).show()
    }

    this._addHiddenLayer=function(name)
    {
        var toAdd=this.allLayersStore.getAt(this.allLayersStore.findExact('name',name));
        var config=toAdd.get('config');
        if(!config.MTConfig.default){
            config.MTConfig.default=true;
            config.MTConfig.fromHiddenRecords=true;
        }
        this.addLayerContainer({
            name:config.MTConfig.group,
            title:config.MTConfig.groupTitle,
            expanded:true
        });
        this.addLayer(0,config,config.MTConfig.group);
    }

    this._timeGroupManager= function()
    {
        var store= this._timeGroupStore;

        var columns= [
            {   text: locale.timeGroup,
                tooltip: locale.timeGroup,
                locales:['timeGroup'],
                width: 75,
                dataIndex: 'timeGroup',
                sortable:true,
                filter: 'list',
                renderer: function(value, record){
                    if(value==''){
                        return '';
                    }
                    else{
                        return value;
                    }
                }
            },
            {   text: locale.from,
                tooltip: locale.from,
                locales:['from'],
                xtype: 'datecolumn',
                format: 'd-m-Y',
                dataIndex: 'firstGroupDate',
                editor: {
                    xtype: 'datefield',
                    format: 'd-m-Y'
                }
            },
            {   text: locale.to,
                tooltip: locale.to,
                locales:['to'],
                xtype: 'datecolumn',
                format: 'd-m-Y',
                dataIndex: 'lastGroupDate',
                editor: {
                    xtype: 'datefield',
                    format: 'd-m-Y'
                }
            }
        ];

        var grid = Ext.create('Ext.grid.Panel', {
            id : 'timeGroupManagerGrid',
            title: locale.timeGroups,
            locales:['timeGroups'],
            plugins: [
                'gridfilters',
                {   ptype: 'cellediting',
                    clicksToEdit: 1,
                    listeners: {
                        beforeedit: function(editor,context,eOpts){
                            var record=context.record;
                            context.column.getEditor().setMinValue(record.get('minGroupDate'));
                            context.column.getEditor().setMaxValue(record.get('maxGroupDate'));
                        },
                        edit: function(editor,context,eOpts){
                            context.record.commit();
                        }
                    }
                }
            ],
            autoDestroy : true,
            store : store,
            minHeight: 150,
            flex: 1,
            columns : columns,
            collapsible: true,
            forceFit : true,
            layout : 'fit',
            scrollable:true,
            listeners: {
                viewready: function (grid) {
                    var view = grid.view;

                    grid.mon(view, {
                        uievent: function (type, view, cell, recordIndex, cellIndex, e) {
                            grid.cellIndex = cellIndex;
                            grid.recordIndex = recordIndex;
                        }
                    });

                    grid.tip = Ext.create('Ext.tip.ToolTip', {
                        target: view.el,
                        delegate: '.x-grid-cell',
                        trackMouse: true,
                        renderTo: Ext.getBody(),
                        listeners: {
                            beforeshow: function updateTipBody(tip) {
                                if (!Ext.isEmpty(grid.cellIndex) && grid.cellIndex !== -1) {
                                    header = grid.headerCt.getGridColumns()[grid.cellIndex];
                                    tip.update(grid.getStore().getAt(grid.recordIndex).get(header.dataIndex));
                                }
                            }
                        }
                    });

                }
            }
        });

        return grid;
    }

    this._envPanel= function()
    {
        var labelWidth = 185;
        var labelAlign = 'left';

        var envStore= Ext.create('Ext.data.Store',{
            model:'comboModel',
            storeId:'envStore',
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

        var envCombo = Ext.create('Ext.form.ComboBox', {
            id:'envcombo',
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            fieldLabel: locale.envPanel,
            locales: ['envPanel'],
            store: envStore,
            queryMode: 'local',
            displayField: 'name',
            valueField: 'id',
            value: localStore.getItem('env'),
            listeners:{
                'select': function(combo, record, eOpts){
                    var newEnv = record.get('id');
                    localStore.setItem('env',newEnv);
                    //setTimeout("updateLayout()", 500);
                    location.reload();
                },
                render:function( combo, eOpts ){
                    /*var store=combo.getStore();
                    var valueIdx=(store.findExact('uri',getCookie('themes'))>-1)? store.findExact('uri',getCookie('themes')):0;
                    combo.setValue(store.getAt(valueIdx));*/
                }
            }
        });

        var panel= Ext.create('Ext.form.Panel',{
            id: 'envpanel',
            title: locale.envPanel,
            locales: ['envPanel'],
            autoDestroy : true,
            flex: 0,
            minHeight: 45,
            collapsible: true,
            forceFit: true,
            scrollable:true,
            items: envCombo
        })

        return panel;
    }

    this._envCombo= function()
    {
        var labelWidth = 75;
        var labelAlign = 'left';

        var envStore= Ext.create('Ext.data.Store',{
            model:'comboModel',
            storeId:'envStore',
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

        var envCombo = Ext.create('Ext.form.ComboBox', {
            id:'envcombo',
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            //maxWidth: 125,
            flex: 1,
            fieldLabel: locale.envPanel,
            locales: ['envPanel'],
            store: envStore,
            queryMode: 'local',
            displayField: 'name',
            valueField: 'id',
            value: localStore.getItem('env'),
            listeners:{
                'select': function(combo, record, eOpts){
                    var newEnv = record.get('id');
                    localStore.setItem('env',newEnv);
                    //setTimeout("updateLayout()", 500);
                    location.reload();
                },
                render:function( combo, eOpts ){
                    /*var store=combo.getStore();
                    var valueIdx=(store.findExact('uri',getCookie('themes'))>-1)? store.findExact('uri',getCookie('themes')):0;
                    combo.setValue(store.getAt(valueIdx));*/
                }
            }
        });

        return envCombo;
    }

    this._generalPreferences = function()
    {
        var labelWidth = 185;
        var labelAlign = 'left';

        //themes
        var themeStore = Ext.create('Ext.data.Store', {
            fields: ['uri', 'name'],
            data : themesData
        });

        // Create the combo box, attached to the states data store
        var themeCombo = Ext.create('Ext.form.ComboBox', {
            id:'themescombo',
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            fieldLabel: locale.themes,
            locales: ['themes'],
            store: themeStore,
            queryMode: 'local',
            displayField: 'name',
            valueField: 'uri',
            value: themeStore.getAt(0),
            listeners:{
                'select': function(combo, record, eOpts){
                    var href = record.get('uri');
                    Ext.util.CSS.swapStyleSheet('theme', href);
                    setTimeout("updateLayout()", 500);
                    setCookie('themes',href);
                    location.reload();
                },
                render:function( combo, eOpts ){
                    var store=combo.getStore();
                    var valueIdx=(store.findExact('uri',getCookie('themes'))>-1)? store.findExact('uri',getCookie('themes')):0;
                    combo.setValue(store.getAt(valueIdx));
                }
            }
        });

        var langCombo = Ext.create('Ext.form.ComboBox',{
            id: 'languagescombo',
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            fieldLabel: locale.language,
            locales: ['language'],
            store: langStore,
            queryMode: 'local',
            displayField: 'lang',
            valueField: 'id',
            value: getCookie('langId'),
            /*listConfig: {
                itemTpl: [
                    '<div><img src="resources/flags/{flag}" height="16" style="vertical-align: middle;"/> {lang}</div>'
                ]
            },*/
            listeners:{
                'select': function(combo,record,eOpts){
                    MM.changeLang(record.get('id'));
                }
            }
        });

        var legendTab=null;
        if(localStore.getItem('legendInline')==false){
            var legendTab = Ext.create('Ext.form.RadioGroup',{
                fieldLabel: locale.legendLocation,
                locales: ['legendLocation'],
                cls: 'x-check-group-alt',
                name: 'legendLocation',
                items: [
                    {   boxLabel: locale.legendTab,  
                        locales: ['legendTab'], inputValue: 2, checked: localStore.getItem('tabLegend') == 'true' ? true: false,
                        listeners:{
                            change: function( radio, newValue, oldValue, eOpts){
                                localStore.setItem('tabLegend', newValue ? 'true' : 'false');
                                window.location.reload();
                            }
                        }
                    },
                    {   boxLabel: locale.layersTab, 
                        locales: ['layersTab'], 
                        inputValue: 1, 
                        checked: localStore.getItem('tabLegend') == 'true' ? false: true,
                    }
                ]
            });
        }

        //pixels for raster samplig
        var defPixelValue;
        if(getCookie('pixelvalue')== null){
            defPixelValue=0;
            setCookie('pixelvalue',0);
        }
        else{
            defPixelValue= Number(getCookie('pixelvalue'));
        }
        // The data store containing the list of states
        var pixels = Ext.create('Ext.data.Store', {
            fields: ['id', 'descritpion'],
            data : [
                {"id":0, "description":"1"},
                {"id":1, "description":"3x3"},
                {"id":2, "description":"5x5"}
            ]
        });

        // Create the combo box, attached to the states data store
        var pixelsCombo=Ext.create('Ext.form.ComboBox', {
            fieldLabel: locale.pixelsInSampling,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            locales: ['pixelsInSampling'],
            name: 'pixels',
            id: 'pixels',
            store: pixels,
            queryMode: 'local',
            displayField: 'description',
            valueField: 'id',
            value: defPixelValue,
            listeners: {
                change: function( combo, newValue, oldValue, eOpts ){
                    setCookie('pixelvalue',newValue);
                }
            }
        });

        //dpi list must defined in mapFishPrinting config.
        var printDpiValue;
        if(getCookie('printDpi')==null){
            printDpiValue=config.print.dpi;
            setCookie('printDpi',printDpiValue);
        }
        else{
            printDpiValue=getCookie('printDpi');
        }
        var printDpiStore = Ext.create('Ext.data.Store', {
            fields: ['id', 'descritpion'],
            data : config.print.dpiList
        });
        var printDpiCombo=Ext.create('Ext.form.ComboBox', {
            fieldLabel: locale.printResolution,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            locales: ['printResolution'],
            name: 'printdpi',
            id: 'printdpi',
            store: printDpiStore,
            queryMode: 'local',
            displayField: 'description',
            valueField: 'value',
            value: printDpiValue,
            listeners: {
                change: function( combo, newValue, oldValue, eOpts ){
                    setCookie('printDpi',newValue);
                }
            }
        });

        //print list must defined in mapFishPrinting config.
        var printProfile;
        if(getCookie('printProfile')==null){
            printProfileName=config.print.printProfile;
            setCookie('printProfile',printProfileName);
        }
        else{
            printProfileName=getCookie('printProfile');
        }

        var printProfilesStore = Ext.create('Ext.data.Store', {
            fields: ['name', 'title'],
            data : config.print.printProfiles
        });
        var printProfilesCombo=Ext.create('Ext.form.ComboBox', {
            fieldLabel: locale.printLayout,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            locales: ['printLayout'],
            name: 'printprofile',
            id: 'printprofile',
            store: printProfilesStore,
            queryMode: 'local',
            displayField: 'title',
            valueField: 'name',
            value: printProfileName,
            listeners: {
                change: function( combo, newValue, oldValue, eOpts ){
                    setCookie('printProfile',newValue);
                }
            }
        });

        var LHCheck = Ext.create('Ext.form.field.Checkbox',{
            xtype: 'checkboxfield',
            fieldLabel: locale.hooksDate,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            locales:['hooksDate'],
            id: 'hooksDate',
            name: 'hooksDate',
            value: MM.layersHooked,
            listeners:{
                change: function(ckbox,newValue,oldValue,eOpts){
                    if(newValue!=oldValue){
                        MM.setLayersHooked(newValue);
                    }
                }
            }
        })

        var fromValue=(getCookie('from')=="null") ? null : new Date(getCookie('from'));

        var toValue= (getCookie('to')=="null") ? null : new Date(getCookie('to'));

        //time interval for charts
        var from= Ext.create("Ext.form.field.Date",{
            fieldLabel: locale.from,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            id: 'from',
            locales: ['from'],
            format: 'd-m-Y',
            value: fromValue,
            listeners:{
                change: function(thisField,newDate,oldDate,eOpts){
                    if((getCookie('to')!=null)&&(newDate >= new Date(getCookie('to')))) {
                        Ext.Msg.alert(locale.alert,locale.notValidPeriod);
                        thisField.setValue(oldDate);
                    }else{
                        setCookie('from',newDate);
                        Ext.getCmp('MTE_startDate').setValue(newDate);
                    }

                }
            }
        })

        var to= Ext.create("Ext.form.field.Date",{
            fieldLabel: locale.to,
            labelAlign: labelAlign,
            labelWidth: labelWidth,
            locales: ['to'],
            format: 'd-m-Y',
            id: 'to',
            value: toValue,
            listeners:{
                change: function(thisField,newDate,oldDate,eOpts){
                    if((getCookie('from')!=null)&&(newDate <= new Date(getCookie('from')))) {
                        Ext.Msg.alert(locale.alert,locale.notValidPeriod);
                        thisField.setValue(oldDate);
                    }else{
                        setCookie('to',newDate);
                        Ext.getCmp('MTE_endDate').setValue(newDate);
                    }
                }
            }
        })

        var panelItems=[themeCombo,langCombo,pixelsCombo,legendTab];
        if(MM.getFirstDate()!=null){
            panelItems.push(LHCheck);
            panelItems.push(from);
            panelItems.push(to);
        }

        if(!config.print.hidden){
            panelItems.push(printDpiCombo);
            panelItems.push(printProfilesCombo);
        }

        var panel= Ext.create('Ext.form.Panel',{
            id: 'generlpreferences',
            title: locale.generalPreferences,
            locales: ['generalPreferences'],
            autoDestroy : true,
            flex: 0,
            minHeight: 45,
            collapsible: true,
            forceFit: true,
            scrollable:true,
            items: panelItems
        })

        return panel;
    }

    this._userProfile= function()
    {
        var profileItems=[];

        var changPassword= Ext.create('Ext.Button',{
            text: locale.changPassword,
            tooltip: locale.changPassword,
            iconCls: 'fa-duotone fa-key fa-fade',
            locales:['changPassword','changPassword'],
            handler: function(){
                MM._chantePasswordWin();
            }
        })

        profileItems.push(changPassword);

        var panel= Ext.create("Ext.form.Panel", {
            id: 'userProfile',
            title: locale.userProfile,
            locales: ['userProfile'], 
            autoDestroy: true,
            flex: 0,
            minHeight: 45,
            collapsible: true,
            forceFit: true,
            scrillable: true,
            items: profileItems
        });

        return panel;
    }

    this._infoPanel= function()
    {
        var infoItems=[];
        var wmsUrl="<a href="+config.geoserver.url+" target='_blank'>"+config.geoserver.url+"</a>";
        var GCUrl="<a href="+config.geoserver.url+"&request=GetCapabilities target='_blank'>"+config.geoserver.url+"&request=GetCapabilities</a>";

        var wmsUrl= Ext.create('Ext.panel.Panel',{
            title: 'WMS',
            iconCls: 'fa-duotone fa-map',
            html:"<b>Service</b>: "+wmsUrl+"<br/><br/><b>GetCapabilities: </b>"+GCUrl
        })

        infoItems.push(wmsUrl);

        var panel= Ext.create("Ext.form.Panel", {
            id: 'infoPanel',
            title: locale.info,
            locales: ['info'], 
            autoDestroy: true,
            flex: 0,
            minHeight: 45,
            collapsible: true,
            forceFit: true,
            scrillable: true,
            items: infoItems
        });

        return panel;
    }

    this._chantePasswordWin = function()
    {
        var changePassowrdForm= Ext.create('Ext.form.Panel',{
            frame: true,
            bodyPadding: 10,
            scrollable:true,

            url:"server/loginupd.php",

            defaultType: 'textfield',

            defaults: {
                anchor: '100%',
                labelWidth: 120,
                msgTarget: 'under',
            },

            items: [
                {   fieldLabel: locale.currentPassword,
                    locales: ['locale.currentPassword'],
                    allowBlank: false,
                    name: 'oldpass',
                    emptyText: locale.currentPassword,
                    inputType: 'password'
                },
                {   fieldLabel: locale.newPassword,
                    locales: ['newPassword'],
                    allowBlank: false,
                    msgTarget: 'under',
                    name: 'newpass',
                    id:'changePass-newPass',
                    emptyText: locale.newPassword,
                    inputType: 'password',
                    listeners:{
                        change: function(txtField, newValue, oldValue, eOpts){
                            Ext.getCmp('changePass-chkPass').setDisabled(false);
                            if(newValue == ''){
                                Ext.getCmp('changePass-chkPass').reset();
                                Ext.getCmp('changePass-chkPass').setDisabled(true);
                            }
                            if(newValue != oldValue){
                                Ext.getCmp('changePass-chkPass').reset();
                            }
                        }
                    },
                    regex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                    regexText: locale.paswordRegex
                },
                {   fieldLabel: locale.confirmPassword,
                    locales: ['confirmPassword'],
                    allowBlank: false,
                    msgTarget: 'under',
                    disabled:true,
                    name: 'chknewpass',
                    id:'changePass-chkPass',
                    emptyText: locale.confirmPassword,
                    inputType: 'password',
                    validator: function(val){
                        var np=Ext.getCmp('changePass-newPass').getValue();
                        if(val == np){
                            return true;
                        }
                        else{
                            return locale.noMatchingPasswords;
                        }
                    }
                }
            ],

            buttons: [
                {   text: locale.confirm,
                    locales: ['confirm'],
                    formBind: true, //only enabled once the form is valid
                    disabled: true,
                    handler: function() {
                        var form = this.up('form').getForm();
                        if (form.isValid()) {
                            form.submit({
                                success: function (form, response) {
                                    var result=Ext.JSON.decode(response.response.responseText);
                                    if(result.success){
                                        Ext.Msg.alert('Success', locale.success);
                                        Ext.getCmp('changePasswordWin').close();
                                    }
                                    else{
                                        Ext.Msg.alert(locale.alert,result.errors.reason);
                                    }
                                },
                                failure: function (form, response) {
                                    var result=Ext.JSON.decode(response.response.responseText);
                                    Ext.Msg.alert(locale.alert,result.errors.reason);
                                }
                            });
                        }
                    },
                    style: "background-color: green"
                },
                {   text: locale.undo,
                    locales: ['undo'],
                    handler: function(){
                        this.up('window').close();
                    },
                    style: "background-color: #b30000"
                }
            ],

        });

        Ext.create('Ext.window.Window',{
            title: locale.changPassword,
            iconCls: 'fa-duotone fa-key fa-fade',
            id:'changePasswordWin',
            locales:['changPassword'],
            modal: true,
            scrollabel: true,
            width: 420,
            height: 300,
            layout: 'fit',
            items: changePassowrdForm
        }).show();
    }

    this._disabledDates= function(validDatesString)
    {
        var disabledDates= new Array();
        var index=0;
        var currentDate= new Date(dateFromString(validDatesString[index]));
        while (index<validDatesString.length){
            if(!Ext.Date.isEqual(currentDate, new Date(dateFromString(validDatesString[index])))){
                disabledDates.push(Ext.Date.format(currentDate,'d/m/Y'));
            }else{
                index+=1;
            }
            currentDate = Ext.Date.add(currentDate, Ext.Date.DAY, 1);
        }
        return disabledDates;
    }

    /** map toolbar */
    this.mapToolBar = function()
    {
        var pl= {
            text: '| >',
            id:'play',
            handler: function(){
                var layer= MM.selectedLayer;
                MM.play(layer,'play');
            }
        };
        var rew= {
            text: '<<',
            id: 'prev',
            enableToggle: false,
            handler: function(){
                var layer= MM.selectedLayer;
                MM.play(layer,'prev');
            }
        };
        var pause= {
            text: '|  |',
            pressed: true,
            id: 'pause',
            handler: function(){
                MM.pausePlay();
            }
        };
        var ff= {
            text: '>>',
            id: 'next',
            enableToggle: false,
            handler: function(){
                var layer= MM.selectedLayer;
                MM.play(layer,'next');
            }
        }
        var ctrls= {
            xtype: 'segmentedbutton',
            items:[pl,rew,pause,ff]
        }

        var dateFld={
            xtype: 'datefield',
            fieldLabel: locale.date,
            locales:['date'],
            id: 'datefield',
            editable: false,
            format: 'd/m/Y',
            listeners:{
                change: function(dfld,newValue,oldValue,eOpts){
                    var lay=MM.selectedLayer;
                    var allDate = lay.getProperties().MTConfig.allDate;
                    var idx= allDate.indexOf(Ext.Date.format(newValue,('Ymd')));
                    Ext.getCmp('slider').setValue(idx);
                }
            }
        }

        var geometryReturn={
            xtype: 'button',
            text: locale.geometryReturn,
            locales:['geometryReturn'],
            id: 'geometryReturn',
            hidden:true,
            handler: function(button,eVt){
                var lay=MM.selectedLayer;
                var newDate=null;
                MM._vectorCng(lay,null);
                Ext.getCmp('timetoolsMenu').hide();
            }
        }

        var infoDisabled=true;
        if(config.infoMultiLayer!=undefined){
            if(config.infoMultiLayer){
                infoDisabled=false;
            }
        }

        var mapToolBarItems=[
            {   text: (config.button.text) ? locale.zoomToExtent : '',
                iconCls:(config.button.icon) ? "zoomToExtentIcon" : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.zoomToExtent,
                id: 'ZoomToExtent',
                locales:['zoomToExtent','zoomToExtent'],
                hidden: config.mapToolBar!=undefined? config.mapToolBar.zoomToExtent.hidden: false,
                handler: function(){
                    if(MM.extent != null){
                        MM.map.getView().fit(MM.extent, {size: MM.map.getSize()});
                    }
                }
            },
            {   text: (config.button.text) ? locale.zoomToLayerExtent : '',
                iconCls:(config.button.icon) ? 'zoomToLayerExtent': '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.zoomToLayerExtent,
                id: 'ZoomToLayerExtent',
                locales:['zoomToLayerExtent','zoomToLayerExtent'],
                disabled: true,
                hidden: (config.skipGetCapabilities || (config.mapToolBar!=undefined? config.mapToolBar.zoomToLayerExtent.hidden: false)),
                handler: function(){
                    if(MM.selectedLayer != null){
                        var layerName,bbox,extention;
                        if(MM.selectedLayer.getProperties().MTConfig.type == 'GeoJSON'){
                            layerName = MM.selectedLayer.getProperties().MTConfig.name;
                            bbox = MM.bboxes[MM.getBboxes('name',layerName)];
                        }
                        else if((MM.selectedLayer.getProperties().MTConfig.references.extraParams!=undefined)&&(MM.selectedLayer.getProperties().MTConfig.references.extraParams.viewparams!=undefined)){
                            var name=MM.selectedLayer.getProperties().MTConfig.name;
                            Ext.Ajax.request({
                                async: false,
                                url: 'server/req.php',
                                timeout : timeout,
                                params: {
                                    mode: 'bbox',
                                    env:localStore.getItem('env'),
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
                        else if(MM.selectedLayer.getProperties().MTConfig.references.getBboxURI != undefined){
                            Ext.Ajax.request({
                                async: false,
                                url: MM.selectedLayer.getProperties().MTConfig.references.getBboxURI,
                                timeout : timeout,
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
                            layerName = MM.selectedLayer.getSource().getParams().LAYERS;
                            bbox = MM.bboxes[MM.getBboxes('name',layerName)];
                        }
                        if(bbox!=undefined){
                            extention = (bbox != null) ? ol.proj.transformExtent(bbox.bbox, bbox.epsg, MM.map.getView().getProjection().getCode()) : MM.extent;
                            MM.map.getView().fit(extention, {size: MM.map.getSize()});
                        }
                        else{
                            console.info('No bbox foud');
                        }
                        
                    }
                    else{
                        Ext.Msg.alert(locale.alert,locale.noLayerSelected);
                    }
                }
            },
            {   text: (config.button.text) ? locale.measureActivate : '',
                iconCls: (config.button.icon) ? "measureNotActivate" : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.measureActivate,
                xtype: 'splitbutton',
                locales:['measureActivate','measureActivate'],
                id: 'MeasureTools',
                hidden: config.mapToolBar!=undefined? config.mapToolBar.measureActivate.hidden: false,
                handler: function(b,e) {
                    if(MM.drawingActive){
                        Ext.Msg.alert(locale.alert,locale.drawingActive);
                    } else {
                        if(MM.measureActive){
                            MM._removeInteraction();
                            if(config.button.text){
                                b.setText(locale.measureActivate);
                                b.setTooltip(locale.measureActivate);
                                b.locales=['measureActivate','measureActivate'];
                            }
                            if(config.button.icon){
                                b.setIconCls("measureNotActivate");
                            }
                            var items=b.getMenu().items.items;
                            for(var i in items){
                                items[i].setDisabled(true);
                            }
                        }
                        else{
                            MM._addInteraction();
                            if(config.button.text){
                                b.setText(locale.measureDeactivate);
                                b.setTooltip(locale.measureDeactivate);
                                b.locales=['measureDeactivate','measureDeactivate'];
                            }
                            if(config.button.icon){
                                b.setIconCls("measureActivate");
                            }
                            var items=b.getMenu().items.items;
                            for(var i in items){
                                items[i].setDisabled(false);
                            }
                        };
                    }
                },
                menu: new Ext.menu.Menu({
                    items: [
                        {   text: (config.button.menu.text) ? locale.length : '',
                            iconCls: (config.button.menu.text) ? 'length' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.length,
                            locales:['length','length'],
                            disabled: true,
                            handler: function(){
                                MM.setMeasureType("lenght");
                                Ext.getCmp('MeasureTools').setText(locale.measureDeactivate);
                            }
                        },
                        {   text: (config.button.menu.text) ? locale.area : '',
                            iconCls: (config.button.menu.icon) ? 'area' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.area,
                            locales: ['area','area'],
                            disabled: true,
                            handler: function(){
                                MM.setMeasureType("area");
                                Ext.getCmp('MeasureTools').setText(locale.measureDeactivate);
                            }
                        }
                    ]
                })
            },
            {   text: (config.button.text) ? locale.pointLocator : '',
                iconCls: (config.button.icon) ? "" : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.pointLocator,
                locales:['pointLocator','pointLocator'],
                id: 'PointLocator',
                hidden: config.mapToolBar!=undefined? config.mapToolBar.pointLocate.hidden: false,
                handler: function(b,e){
                    MM.pointLocate();
                }
            },
            "-",
            {   text: (config.button.text) ? locale.draw + ' ('+MM.drawGeometry+')' : '',
                iconCls: (config.button.icon) ? 'drawTools' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip:locale.draw + ' ('+MM.drawGeometry+')',
                xtype: 'splitbutton',
                id: 'DrawTools',
                disabled: !drawOnUserLayer, //se è possibile il disegno su layer valatile il bottone non deve essere disabilitato
                toggleGroup : 'info',
                locales:['draw','draw'],
                hidden: config.mapToolBar!=undefined? config.mapToolBar.draw.hidden: false,
                handler: function(b,e) {
                    var lay=MM.selectedLayer;
                    if(MM.drawingActive){
                        if(drawOnUserLayer){
                            MM._drawStop(b);
                            /*if(config.button.icon){
                                b.setIconCls('drawTools');
                            }
                            if(config.button.text){
                                b.setText(locale.draw + ' ('+MM.drawGeometry+')');
                            }
                            b.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
                            b.locales=['draw','draw'];
                            var items=b.getMenu().items.items;
                            for(var i in items){
                                if((items[i].id!='geometryPolygon')&&(items[i].id!='geometryPoint')){
                                    items[i].setDisabled(true);
                                }
                                else{
                                    items[i].setDisabled(false);
                                }
                            }*/
                        }
                        else{
                            if(lay!=null && lay.getProperties().MTConfig.edit!=null){
                                MM._clearDrawd();
                                if(Ext.getCmp('AttrInfo')){
                                    Ext.getCmp('AttrInfo').close();
                                }
                                if(MM.clickOnMapMode==3){
                                    MM.setCOMM(0);
                                }
                                //MM.deleteLayerFeat=false;
                            }
                            else{
                                MM._drawStop();
                            }
                            if(config.button.icon){
                                b.setIconCls('drawTools');
                            }
                            if(config.button.text){
                                b.setText(locale.draw + ' ('+MM.drawGeometry+')');
                            }
                            b.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
                            b.locales=['draw','draw'];
                            var items=b.getMenu().items.items;
                            for(var i in items){
                                if((items[i].id!='geometryPolygon')&&(items[i].id!='geometryPoint')){
                                    items[i].setDisabled(true);
                                }
                                else{
                                    items[i].setDisabled(false);
                                }
                            }
                        }
                    }
                    else {
                        if(drawOnUserLayer){
                            if(config.button.icon){
                                b.setIconCls('save');
                            }
                            if(config.button.text){
                                b.setText(locale.save);
                            }
                            b.setTooltip(locale.save);
                            b.locales=['save','save'];
                            var items=b.getMenu().items.items;
                            for(var i in items){
                                if((items[i].id!='deletefeature')&&(items[i].id!='geometryPolygon')&&(items[i].id!='geometryPoint')){
                                    items[i].setDisabled(false);
                                }
                                else{
                                    items[i].setDisabled(true);
                                }
                            }
                            /*ext.getCmp('geometryPolygon').setDisabled(true);
                            ext.getCmp('geometryPoint').setDisabled(true);*/
                        }
                        else{
                            var items=b.getMenu().items.items;
                            if(lay!=null && lay.getProperties().MTConfig.edit!=null){
                                if(lay.getProperties().MTConfig.edit.drawGeometry!=undefined){
                                    MM.setDrawGeometry(lay.getProperties().MTConfig.edit.drawGeometry);
                                }
                                if(config.button.text){
                                    b.setText(locale.stopModify);
                                }
                                b.setTooltip(locale.stopModify);
                                b.locales=['stopModify','stopModify'];
                                for(var i in items){
                                    if((items[i].id!='suspend')&&(items[i].id!='cancellayer')&&(items[i].id!='geometryPolygon')&&(items[i].id!='geometryPoint')){
                                        items[i].setDisabled(false);
                                    }
                                    else{
                                        items[i].setDisabled(true);
                                    }
                                    /*ext.getCmp('geometryPolygon').setDisabled(true);
                                    ext.getCmp('geometryPoint').setDisabled(true);*/
                                }
                            }
                            else{
                                if(config.button.icon){
                                    b.setIconCls('save');
                                }
                                if(config.button.text){
                                    b.setText(locale.save);
                                }
                                b.setTooltip(locale.save);
                                b.locales=['save','save'];
                                for(var i in items){
                                    if(items[i].id!='deletefeature'){
                                        items[i].setDisabled(false);
                                    }
                                }
                            }
                        }
                        MM._drawStart();
                    }
                },
                menu: new Ext.menu.Menu({
                    items: [
                        {   text: (config.button.menu.text)?locale.usePolygon:'',
                            iconCls: (config.button.menu.icon) ? '' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.usePolygon,
                            locales:['usePolygon','usePolygon'],
                            id: "geometryPolygon",
                            handler: function(b,e){
                                MM.setDrawGeometry('Polygon');
                                if(config.button.text){
                                    Ext.getCmp('DrawTools').setText(locale.draw + ' ('+MM.drawGeometry+')')
                                    Ext.getCmp('DrawTools').setTooltip(locale.draw + ' ('+MM.drawGeometry+')')
                                }
                            }
                        },
                        {   text: (config.button.menu.text)?locale.usePoint:'',
                            iconCls: (config.button.menu.icon) ? '' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.usePoint,
                            locales:['usePoint','usePoint'],
                            id: "geometryPoint",
                            handler: function(b,e){
                                MM.setDrawGeometry('Point');
                                if(config.button.text){
                                    Ext.getCmp('DrawTools').setText(locale.draw + ' ('+MM.drawGeometry+')')
                                    Ext.getCmp('DrawTools').setTooltip(locale.draw + ' ('+MM.drawGeometry+')')
                                }
                            }
                        },
                        "-",
                        {   text: (config.button.menu.text) ? locale.modify : '',
                            iconCls: (config.button.menu.icon) ? 'modify' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.modify,
                            locales:['modify','modify'],
                            id:'suspend',
                            disabled: true,
                            handler: function(b,e) {
                                MM._drawSuspend(b);
                                var deleteButton = Ext.getCmp('deletefeature');
                                deleteButton.setDisabled(!deleteButton.isDisabled());
                            }
                        },
                        {   text:  (config.button.menu.text) ? locale.delete : '',
                            iconCls: (config.button.menu.icon) ? 'delete' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.delete,
                            locales:['delete','delete'],
                            id:'deletefeature',
                            disabled: true,
                            handler: function(b,e) {
                                var lay=MM.selectedLayer;
                                if(MM.selectedLayer.getProperties().MTConfig.edit){
                                    MM._clearDrawd();
                                    MM.setCOMM(3);
                                    //MM.deleteLayerFeat=true;
                                    MM.drawingActive=true;
                                }
                                else{
                                    if(MM.suspendingDraw){
                                        MM._delete(MM.measureLayer)
                                    }
                                }
                            }
                        },
                        {   text:  (config.button.menu.text) ? locale.cancel : '',
                            iconCls: (config.button.menu.icon) ? 'cancel' : '',
                            textAlign:config.button.menu.textAlign,
                            iconAlign:config.button.menu.iconAlign,
                            tooltip: locale.cancel,
                            locales:['cancel','cancel'],
                            id:'cancellayer',
                            disabled: true,
                            handler: function(b,e) {
                                MM._clearDrawd();
                                var button = Ext.getCmp('DrawTools');
                                if(config.button.text){
                                    button.setText(locale.draw + ' ('+MM.drawGeometry+')');
                                }
                                if(config.button.icon){
                                    button.setIconCls('drawTools');
                                }
                                button.setTooltip(locale.draw + ' ('+MM.drawGeometry+')');
                                button.locales=['draw','draw'];
                                Ext.getCmp('suspend').setDisabled(true);
                                Ext.getCmp('deletefeature').setDisabled(true);
                                Ext.getCmp('geometryPolygon').setDisabled(false);
                                Ext.getCmp('geometryPoint').setDisabled(false);
                                b.setDisabled(true);
                            }
                        }
                    ]
                })
            },
            {   text:(config.button.text) ? locale.deleteUL : '',
                iconCls: (config.button.menu.icon) ? 'delete' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.deleteUL,
                locales:['deleteUL','deleteUL'],
                id : 'deleteUL',
                disabled : true,
                hidden: config.mapToolBar!=undefined? config.mapToolBar.deleteUL.hidden: false,
                handler : function(button,event) {
                    if(MM.selectedLayer == null){
                        Ext.Msg.alert(locale.info,locale.noVectorSelected);
                    }
                    else {
                        Ext.MessageBox.show({
                            title:locale.alert,
                            message: locale.destroyConfirm,
                            buttons: Ext.Msg.YESNO,
                            icon: Ext.Msg.QUESTION,
                            fn: function(btn) {
                                if(btn==='yes'){
                                    MM.deleteUserGeometry(MM.selectedLayer);
                                }
                            }
                        });
                    }
                }
            },
            "-",
            {   text: (config.button.text) ? locale.info : '',
                iconCls: (config.button.icon) ? 'info' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.info,
                locales:['info','info'],
                id : 'info',
                enableToggle: true,
                toggleGroup : 'info',
                disabled : infoDisabled,
                hidden: config.mapToolBar!=undefined? config.mapToolBar.info.hidden: false,
                handler : function() {
                    //Ext.Msg.alert('Info','Info');
                },
                listeners: {
                    toggle: function(btn,pressed,eOpts){
                        if(pressed){
                            console.info('info enabled');
                            MM.setCOMM(1);
                            //MM.infoEnabled=true;
                        }
                        else if(MM.clickOnMapMode==1){
                            console.info('info disabled');
                            MM.setCOMM(null);
                            //MM.infoEnabled=false;
                        }
                    }
                }
            },
            {   text: (config.button.text) ? locale.attributeTable : '',
                iconCls: (config.button.icon) ? 'attributeTable' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.attributeTable,
                locales:['attributeTable','attributeTable'],
                id : 'aT',
                //enableToggle: true,
                toggleGroup : 'info',
                disabled : true,
                hidden: config.mapToolBar!=undefined? config.mapToolBar.attributeTable.hidden: false,
                handler : function(button,event) {
                    var tools = MM.selectedLayer.getProperties().MTConfig.tools;
                    var ZS = (tools.indexOf("ZSVector")>-1) ? true : false;
                    if(MM.selectedLayer == null){
                        Ext.Msg.alert(locale.info,locale.noVectorSelected);
                    }
                    else {
                        if(ZS){
                            var lay = MM.selectedLayer;
                            var title = lay.getProperties().MTConfig.title+ ' - ' + locale.table;
                            if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                                var baseUrl = lay.getSource().getUrls()[0].replace('ows','wms');
                                var typeName = lay.getSource().getParams().LAYERS;
                                var viewParams= (lay.getSource().getParams().viewparams!=undefined)? lay.getSource().getParams().viewparams: '';
                                if(baseUrl.indexOf('?')==-1){
                                    baseUrl+='?';
                                }
                                else{
                                    baseUrl+='&';
                                }
                                var url= baseUrl + 'service=WFS&version=1.1.0&request=GetFeature&typeName=' + typeName+'&viewParams='+viewParams+'&outputFormat=json';
                                MM._requestParse('wfs2zs',url,lay,title,null);
                            }
                            else{
                                MM._requestParse('GeoJSON2zs',null,lay,title,null,false);
                            }
                        }else{
                            if((MM.selectedLayer.getProperties().MTConfig.type == 'vector')||(MM.selectedLayer.getProperties().MTConfig.type == 'tsvector')){
                                var lay = MM.selectedLayer;
                                var baseUrl = lay.getSource().getUrls()[0].replace('ows','wms');
                                var typeName = lay.getSource().getParams().LAYERS;
                                var viewParams= (lay.getSource().getParams().viewparams!=undefined)? lay.getSource().getParams().viewparams: '';
                                var title = lay.getProperties().MTConfig.title+ ' - Table';
                                if(baseUrl.indexOf('?')==-1){
                                    baseUrl+='?';
                                }
                                else{
                                    baseUrl+='&';
                                }
                                var url= baseUrl + 'service=WFS&version=1.1.0&request=GetFeature&typeName=' + typeName + '&viewParams='+viewParams+'&outputFormat=json';
                                MM._requestParse('wfs',url,lay,title,null,false);
                            }
                            else if(MM.selectedLayer.getProperties().MTConfig.type == 'GeoJSON'){
                                var lay = MM.selectedLayer;
                                var title = lay.getProperties().MTConfig.title+ ' - '+ locale.table;
                                var url= null;
                                MM._requestParse('GeoJSONT',url,lay,title,null,false);
                            }
                            else {
                                Ext.Msg.alert(locale.info,locale.noVectorSelected);
                            }
                        }
                    }
                },
                listeners: {
                    toggle: function(btn,pressed,eOpts){
                        if(pressed){
                            btn.toggle(false);
                            MM.setCOMM(0)
                        }
                        else if(MM.clickOnMapMode==0){
                            MM.setCOMM(null);
                        }
                    }
                }
            },
            {   text: (config.button.text) ? locale.timeSeries : '',
                iconCls: (config.button.icon) ? 'timeSeries' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.timeSeries,
                locales:['timeSeries','timeSeries'],
                enableToggle: true,
                toggleGroup : 'info',
                id : 'tS',
                disabled : true,
                hidden: config.mapToolBar!=undefined? config.mapToolBar.timeSeries.hidden: false,
                handler : function() {
                    //Ext.Msg.alert('Info','Time series');
                },
                listeners: {
                    toggle: function(btn,pressed,eOpts){
                        if(pressed){
                            console.info('Time series enabled');
                            MM.setCOMM(2);
                            //MM.tSEnabled=true;
                        }
                        else if(MM.clickOnMapMode==2){
                            console.info('Time series disabled');
                            MM.setCOMM(0);
                            //MM.tSEnabled=false;
                        }
                    }
                }
            }
        ];

        if(!config.timeNavigator){
            mapToolBarItems.push({   text: (config.button.text) ? locale.timeTools : '',
                iconCls: (config.button.icon) ? 'timeTools' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.timeTools,
                disabled: true,
                xtype: 'splitbutton',
                id: 'timetools',
                //toggleGroup : 'info',
                //iconCls: 'drawTools',
                locales:['timeTools','timeTools'],
                hidden: config.mapToolBar!=undefined? config.mapToolBar.timeTools.hidden: false,
                menu: new Ext.menu.Menu({
                    id:'timetoolsMenu',
                    items: [
                        {   fieldLabel: locale.timeSlider,
                            xtype:'slider',
                            locales:['timeSlider'],
                            labelWidth: 75,
                            id: 'slider',
                            width: 200,
                            //disabled: true,
                            value: 0,
                            increment: 1,
                            minValue: 0,
                            maxValue: 10,
                            tipText: function (thumb) {
                                var allDate = MM.selectedLayer.getProperties().MTConfig.allDate;
                                return Ext.String.format('<b>' + name + ' {0}</b>', allDate[thumb.value]);
                            },
                            listeners: {
                                change: function (thisSlider, newValue, thumb, eOpts) {
                                    var lay=MM.selectedLayer;
                                    var allDate;
                                    allDate = lay.getProperties().MTConfig.allDate;
                                    var dd= new Date(dateFromString(allDate[newValue]));
                                    Ext.getCmp('datefield').setValue(dd);
                                    if(lay.getProperties().MTConfig.type=="tsvector"){
                                    MM._vectorPreCng(lay, allDate[newValue]);
                                    }
                                    else{
                                    MM._rasterPreCng(lay, allDate[newValue]);
                                    }
                                }
                            }
                        },dateFld,"-",ctrls,"-","-",geometryReturn
                    ],
                    listeners:{
                        hide: function(btn,eOpts){
                            Ext.getCmp('pause').setPressed();
                            MM.pausePlay();
                        },
                        show: function(btn,eOpts){
                            var lay= MM.selectedLayer;
                            var slider=Ext.getCmp('slider');
                            if(lay.getProperties().MTConfig.type=="tsvector"){
                            if(lay.getProperties().MTConfig.date==null){
                                allDate=MM._getAllDate(lay.getProperties().MTConfig.name);
                                lay.getProperties().MTConfig.allDate=allDate;
                                lay.getProperties().MTConfig.date=allDate[0];
                                MM._vectorPreCng(lay, allDate[0]);
                                Ext.getCmp("geometryReturn").setHidden(false);
                            }
                            //MM._rasterPreCng(lay, allDate[newValue]);
                            }
                            else{
                            allDate = lay.getProperties().MTConfig.allDate;
                            Ext.getCmp("geometryReturn").setHidden(true);
                            }
                            var date = lay.getProperties().MTConfig.date;
                            var actualDate = allDate.indexOf(date);
                            slider.setMaxValue(allDate.length - 1);
                            slider.setValue(actualDate,true);
                            var Mdd= new Date(dateFromString(allDate[allDate.length-1]));
                            var mdd= new Date(dateFromString(allDate[0]));
                            var dateFld= Ext.getCmp('datefield');
                            dateFld.setMaxValue(Mdd);
                            dateFld.setMinValue(mdd);
                            dateFld.setValue(new Date(dateFromString(allDate[actualDate])));
                            var disabledDD= MM._disabledDates(allDate);
                            if(disabledDD.length>0){
                                dateFld.setDisabledDates(disabledDD);
                            }
                        }
                    }
                })
            });
        }

        var manual=this._manualButtonConfig();

        mapToolBarItems=mapToolBarItems.concat([
            "-",
            {   text: (config.button.text) ? locale.download: '',
                iconCls: (config.button.icon) ? 'save': '',
                textAlign: config.button.textAlign,
                tooltip: locale.download,
                disabled: true,
                id: 'downloadlayer',
                locales:['download','download'],
                hidden: config.mapToolBar!=undefined? config.mapToolBar.download.hidden: false,
                handler: function(b,e){
                    var lay=MM.selectedLayer;
                    MM._downloadLayer(lay);
                }
            },
            "-",
            "->",
            {   text: (config.button.text) ? locale.tracking : '', //strumento per determinare la propria posizione
                iconCls: (config.button.icon) ? 'fas fa-crosshairs layerTreeBlue' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.tracking,
                locales: ['tracking','tracking'],
                enableToggle: true,
                toggleGroup : 'tracking',
                id: 'tracking',
                //disabled: config.tracking.disabled||(Ext.browser.is('Chrome')||Ext.browser.is('ChromeMobile')||Ext.browser.is('ChromeiOs')),
                disabled: config.tracking.disabled,
                hidden: (config.tracking.hidden || (config.mapToolBar!=undefined? config.mapToolBar.tracking.hidden: false)),
                handler: function(){
                },
                listeners: {
                    toggle: function(btn,pressed,eOpts){
                        MM.startTrack(pressed);
                    }
                }

            },
            {   text: (config.button.text) ? locale.print : '',
                iconCls: (config.button.icon) ? 'print' : '',
                textAlign:config.button.textAlign,
                iconAlign:config.button.iconAlign,
                tooltip: locale.print,
                locales: ['print','print'],
                id: 'print',
                hidden: config.mapToolBar!=undefined? config.mapToolBar.print.hidden: false,
                handler: MM.print
            },
            manual,
            "-",
            {   text: (config.button.text) ? locale.logout : '',
                iconCls: (config.button.icon) ? 'logout' : '',
                textAlign: (config.button.icon) ? config.button.textAlign : '',
                iconAlign:config.button.iconAlign,
                tooltip: locale.logout,
                locales: ['logout','logout'],
                id: 'logout',
                disabled: false,
                handler: function(){
                    MM.logout();
                }
            }
        ]);

        var tb=Ext.create('Ext.toolbar.Toolbar', {
            id:'mapToolBar',
            scrollable: true,
            dock: 'top',
            items:mapToolBarItems,
            height: (config.layout.mapToolBarHeight!=undefined)?config.layout.mapToolBarHeight:55,
            listeners:{
                afterrender(tbar,eOpts){
                    for(var i in plugins.plugins){
                        if(plugins.plugins[i].type=='maptoolbar'){
                            plugins_data[plugins.plugins[i].id].buildbuttons(tbar);
                        }
                    }
                }
            }
        });
        return tb;
    };

    this._manualButtonConfig=function(){
        var menu=[{   text: (config.button.text) ? locale.userManual : '',
            iconCls: (config.button.icon) ? 'fas fa-book-blank layerTreeBlue' : '',
            tooltip: locale.userManual,
            locales: ['userManual','userManual'],
            handler: function(btn,eOpts){
                MM.manualLocate();
            }
        }];
        var manual;
        if(config.manual==undefined || config.manual.length==0){
            manual={   
                text: (config.button.text) ? locale.manual : '',
                iconCls: (config.button.icon) ? 'fas fa-book-blank layerTreeBlue' : '',
                textAlign:config.button.textAlign,
                tooltip: locale.manual,
                locales: ['manual','manual'],
                id: 'manual',
                disabled: false,
                hidden: false,
                handler: function(btn,eOpts){
                    MM.manualLocate();
                }
            }
        }
        if(config.manual instanceof Object){
            if(config.manual.length>0){
                menu=[];
                for(var i in config.manual){
                    if(config.manual[i][getCookie('langId')] != undefined){
                        manualConfig=config.manual[i][getCookie('langId')];
                    } else if(config.manual[i]['default'] == undefined){
                        console.alert('default manual not defined')
                    } else {
                        manualConfig=config.manual[i]['default'];
                    }
                    menu.push(
                        {   text: (config.button.text) ? manualConfig.text : '',
                            iconCls: (config.button.icon) ? 'fas fa-book-blank layerTreeBlue' : '',
                            tooltip: manualConfig.text,
                            manualConfig:manualConfig,
                            handler: function(btn,eOpts){
                                MM.manualLocate(btn.manualConfig.url);
                            }
                        }
                    )
                }
            }
        }
        if(localStore.getItem('role') == '-1'){
            menu.push(
                {   text: (config.button.text) ? locale.configurationManual : '',
                    iconCls: (config.button.icon) ? 'fas fa-books layerTreeBlue' : '',
                    tooltip: locale.configurationManual,
                    locales: ['configurationManual','configurationManual'],
                    handler: function(btn,eOpts){
                        window.open('docs/MTEDoc/', '_blank');
                    }
                }
            );
            menu.push(
                {   text: (config.button.text) ? locale.changeLog : '',
                    iconCls: (config.button.icon) ? 'fas fa-list-timeline layerTreeBlue' : '',
                    tooltip: locale.changeLog,
                    locales: ['changeLog','changeLog'],
                    handler: function(btn,eOpts){
                        Ext.Ajax.request({
                            url: 'app/change.md',                   
                            success: function(response, opts) {
                                MM.changeLog(response.responseText);
                            },                   
                            failure: function(response, opts) {
                                console.log('server-side failure with status code ' + response.status);
                            }
                        });
                    }
                }
            );
        }
        manual={   
            text: (config.button.text) ? locale.manual : '',
            iconCls: (config.button.icon) ? 'fas fa-book-blank layerTreeBlue' : '',
            textAlign:config.button.textAlign,
            tooltip: locale.manual,
            locales: ['manual','manual'],
            disabled: false,
            hidden: false,
            menu:menu            
        }
        return manual;
    }

    this.manualLocate= function(url){
        if(url==undefined){
            if(getCookie('langId')=='it'){
                //window.open('docs/MTE_essential_guide_it.pdf','_blank');
                window.open('docs/docit/', '_blank');
            }
            else{
                //window.open('docs/MTE_essential_guide_en.pdf','_blank');
                window.open('docs/docen/', '_blank');
            }
        } else {
            window.open(url, '_blank');
        }
        
    }

    this.changeLog= function(logs)
    {
        //var logs=marked.parse('# Marked in browser\n\n * Rendered by\n* marked.');

        var changeLogPanel=Ext.create('Ext.panel.Panel', {
            scrollable:true,
            html: marked.parse(logs)
        });

        Ext.create('Ext.window.Window', {
            title: locale.changeLog,
            locales:['changeLog'],
            height: 600,
            width: 800,
            layout: 'fit',
            items: changeLogPanel
        }).show();
    }

    this.logout = function()
    {
        removeAllCookie();
        localStorage.clear();
        window.location.assign("index.html");
    }

    this.timeNavigator= function()
    {
        var calendar=false;
        if(typeof config.timeNavigator==='object'){
            calendar=config.timeNavigator.calendar;
        }
        var winWidth=400;
        var winHeight=110;
        var x=250 ,y=Ext.getBody().getHeight() - winHeight - 200;
        if(Ext.getCmp('timeNavigator')!=undefined){
            x=Ext.getCmp('timeNavigator').getX();
            y=Ext.getCmp('timeNavigator').getY();
            localStore.setItem('timeNavigatorX',x);
            localStore.setItem('timeNavigatorY',y)
            Ext.getCmp('timeNavigator').destroy();
        } else if(localStore.getItem('timeNavigatorX')!=null){
            x=Number(localStore.getItem('timeNavigatorX'));
            y=Number(localStore.getItem('timeNavigatorY'));
        }

        var lay= this.selectedLayer;

        if(lay!=null){
            if(lay.getProperties().MTConfig.tools.includes('timetools')){
                var layName=lay.getProperties().MTConfig.title;
                var dateField;

                if(calendar){
                    dateField={   
                        fieldLabel: locale.date,
                        locales:['date'],
                        hideTrigger:false,
                        labelWidth: 50,
                        xtype: 'datefield',
                        id: 'tnDatefield',
                        editable: true,
                        readOnly: false,
                        flex:2,
                        format: 'd/m/Y',
                        listeners:{
                            render:function(dateFld,eOpts){
                                var lay=MM.selectedLayer;
                                allDate = lay.getProperties().MTConfig.allDate;
                                var date = lay.getProperties().MTConfig.date;
                                var actualDate = allDate.indexOf(date);
                                var Mdd= new Date(dateFromString(allDate[allDate.length-1]));
                                var mdd= new Date(dateFromString(allDate[0]));
                                dateFld.setMaxValue(Mdd);
                                dateFld.setMinValue(mdd);
                                dateFld.setValue(new Date(dateFromString(allDate[actualDate])));
                                var disabledDD= MM._disabledDates(allDate);
                                if(disabledDD.length>0){
                                    dateFld.setDisabledDates(disabledDD);
                                };
                            },
                            change: function(dateFld,newValue,oldValue,eOpts){
                                var lay=MM.selectedLayer;
                                var allDate = lay.getProperties().MTConfig.allDate;
                                if(lay.getProperties().MTConfig.date!=dateToString(newValue)){
                                    MM._rasterPreCng(lay, dateToString(newValue));
                                    dateFld.up('window').setTitle('Time Navigator - '+MM.selectedLayer.getProperties().MTConfig.titlePrefix+' ('+dateToString(newValue)+')');
                                };
                                MM._tnMenage();
                            }
                        }
                    };
                }
                else {
                    dateField={   fieldLabel: locale.date,
                        locales:['date'],
                        hideTrigger:true,
                        labelWidth: 50,
                        xtype: 'datefield',
                        id: 'tnDatefield',
                        editable: false,
                        readOnly:true,
                        flex:2,
                        format: 'd/m/Y',
                        listeners:{
                            render:function(dateFld,eOpts){
                                var lay=MM.selectedLayer;
                                allDate = lay.getProperties().MTConfig.allDate;
                                var date = lay.getProperties().MTConfig.date;
                                var actualDate = allDate.indexOf(date);
                                /*
                                var Mdd= new Date(dateFromString(allDate[allDate.length-1]));
                                var mdd= new Date(dateFromString(allDate[0]));
                                dateFld.setMaxValue(Mdd);
                                dateFld.setMinValue(mdd);
                                */
                                dateFld.setValue(new Date(dateFromString(allDate[actualDate])));
                                /*
                                var disabledDD= MM._disabledDates(allDate);
                                if(disabledDD.length>0){
                                    dateFld.setDisabledDates(disabledDD);
                                };
                                */
                            },
                            change: function(dateFld,newValue,oldValue,eOpts){
                                var lay=MM.selectedLayer;
                                var allDate = lay.getProperties().MTConfig.allDate;
                                if(lay.getProperties().MTConfig.date!=dateToString(newValue)){
                                    MM._rasterPreCng(lay, dateToString(newValue));
                                    dateFld.up('window').setTitle('Time Navigator - '+MM.selectedLayer.getProperties().MTConfig.titlePrefix+' ('+dateToString(newValue)+')');
                                };
                                MM._tnMenage();
                            }
                        }
                    };
                }

                var tnForm={
                    xtype: 'form',
                    bodyPadding: "5 5 5 5",
                    fieldDefaults: {
                        labelAlign: 'top',
                        msgTarget: 'bottom'
                    },
                    defaults:{
                        border: false,
                        xtype: 'panel',
                        flex:1,
                        layout:'anchor'
                    },
                    layout: 'hbox',
                    items:[
                        {   text: '<<',
                            id: 'tnPrev',
                            xtype:'button',
                            enableToggle: false,
                            margin:'27 4 0 0',
                            handler: function(btn, eOpts){
                                var lay=MM.selectedLayer;
                                var allDate = lay.getProperties().MTConfig.allDate;
                                var date = lay.getProperties().MTConfig.date;
                                var idDate = allDate.indexOf(date);
                                if(idDate>0){
                                    Ext.getCmp('tnDatefield').setValue(dateFromString(allDate[idDate-1]));
                                }
                                MM._tnMenage();
                            },
                            listeners:{
                                render: function(btn,eOpts){
                                    MM._tnMenage();
                                }
                            }
                        },
                        dateField,
                        {  text: '>>',
                            id: 'tnNext',
                            xtype:'button',
                            margin:'27 0 0 4',
                            enableToggle: false,
                            handler: function(btn, eOpts){
                                var lay=MM.selectedLayer;
                                var allDate = lay.getProperties().MTConfig.allDate;
                                var date = lay.getProperties().MTConfig.date;
                                var idDate = allDate.indexOf(date);
                                if(idDate+1<allDate.length){
                                    Ext.getCmp('tnDatefield').setValue(dateFromString(allDate[idDate+1]));
                                }
                                MM._tnMenage();
                            },
                            listeners:{
                                render: function(btn,eOpts){
                                    MM._tnMenage();
                                }
                            }
                        }
                    ]
                };

                var winConfig={
                    title: 'Time Navigator - '+layName,
                    id:'timeNavigator',
                    height: winHeight,
                    width: winWidth,
                    layoout: 'fit',
                    scrollable:true,
                    constrain:true,
                    items:[tnForm],
                    listeners:{
                        beforeclose:function(win, eOpts){
                            x=win.getX();
                            y=win.getY();
                            localStore.setItem('timeNavigatorX',x);
                            localStore.setItem('timeNavigatorY',y)
                        }
                    }
                }
                if(x!=undefined){
                    winConfig.x=x;
                    winConfig.y=y;
                }

                Ext.create('Ext.window.Window',winConfig).show();
            }
            else{
                //Ext.Msg.alert(locale.warning, 'Sorry but "Time Navigation" is not available for this layer')
                console.info('Warning: "Time Navigation" is not available for this layer')
            }
        }
        else{
            //Ext.Msg.alert(locale.warning, locale.selectLayer);
            console.info('Warning: Select a layer')
        }
    }

    this._tnMenage=function(){
        var lay=MM.selectedLayer;
        var allDate = lay.getProperties().MTConfig.allDate;
        var date = lay.getProperties().MTConfig.date;
        var idDate = allDate.indexOf(date);
        if(idDate==allDate.length-1){
            Ext.getCmp('tnNext').setDisabled(true);
        }
        else{
            Ext.getCmp('tnNext').setDisabled(false);
        }
        if(idDate==0){
            Ext.getCmp('tnPrev').setDisabled(true);
        }
        else{
            Ext.getCmp('tnPrev').setDisabled(false);
        }
    }

    this.deleteLayerFeature=function(layer,coor)
    {
        var prjCode=map.getView().getProjection().getCode();
        var response=plugins_dispatcher('standard.vector.destroy',layer.getProperties().MTConfig.name,null,{coord:coor,srs:prjCode});
        if(response.success){
            var now=new Date;
            MM.selectedLayer.getSource().updateParams({"time":now.toISOString()});
        }
    }

    this._getAllDate=function (layerName)
    {
      var date=[];
      Ext.getBody().mask(locale.loading + '....');
      Ext.Ajax.request({
          url: 'server/req.php',
          timeout : timeout,
          async:false,
          params: {mode:'getalldate',layer_name:layerName,env:localStore.getItem('env')},
          callback: function(){
              Ext.getBody().unmask();
          },
          success: function (response, opts) {
              var resp= Ext.JSON.decode(response.responseText);
              if(resp.success){
                date=resp.date;
              }
              else{
                Ext.Msg.alert('Error',resp.errors.reason);
              }
          },
          failure: function (response, opts) {
              console.error('Server-side failure with status code ' + response.status);
              date:[];
          }
      });
      return date;
    };

    this.play = function(layer,speed)
    {
        var dates= layer.getProperties().MTConfig.allDate;
        var actualDate= layer.getProperties().MTConfig.date;
        var startIDX= dates.indexOf(actualDate);
        MM.playing= false;
        switch(speed){
            case 'play':
            default:
                MM.playing= true;
            break;
            case 'prev':
                startIDX= (startIDX==0) ? (dates.length - 2) : startIDX-2;
            break;
            case 'next':

            break;
        }
        MM.execPlay(layer,dates,startIDX)
    }

    this.pausePlay= function()
    {
        clearTimeout(MM.playRef);
        MM.playing= false;
    }

    this.execPlay= function(layer,dates,startIDX)
    {
        var actualDate= layer.getProperties().MTConfig.date;
        if(startIDX==dates.length-1){
            startIDX= -1;
        }
        var date= dates[++startIDX];
        Ext.getCmp('slider').setValue(startIDX);
        if(MM.playing){
            MM.playerRef= setTimeout(function(){MM.execPlay(layer,dates,startIDX)},5000)
        }
    }

    /** make legend url from a ol.layer. private */
    this._resetToolBar = function()
    {
        for(var i = 0; i < this.toolBarSpecialEl.length; i++){
            if( Ext.getCmp(this.toolBarSpecialEl[i])!=undefined){
                Ext.getCmp(this.toolBarSpecialEl[i]).setPressed(false);
                Ext.getCmp(this.toolBarSpecialEl[i]).setDisabled(true);
                if(this.toolBarSpecialEl[i]=='info'){
                    if(config.infoMultiLayer!=undefined){
                        if(config.infoMultiLayer){
                            Ext.getCmp(this.toolBarSpecialEl[i]).setDisabled(true);
                        }
                    } else {
                        Ext.getCmp(this.toolBarSpecialEl[i]).setDisabled(true)
                    }
                }
            }
        }
    };

    this._setBbox = function(response)
    {
        Ext.getBody().mask('Loading data ...');
        var s0,s1,s2, data = new Array(),attr;
        var xmlJSON=null;
        try{
            xmlJSON = $.xml2json(response); //REQUIRE jquery.xml2json.js
        }
        catch(err){
            console.info(err);
        }
        if(xmlJSON!=null){
            if(xmlJSON.Capability != undefined){
                var layers = xmlJSON.Capability.Layer.Layer;
                if(Array.isArray(layers)){
                    for (var i = 0; i < layers.length; i++) {
                        this._bboxFill(layers[i]);
                    }
                } else {
                    this._bboxFill(layers);
                }
                console.time(layers.length+' layers in ');
            }
        }
        console.groupCollapsed('Seting Bounding Boxes Set');
        //this.bboxes = this.bboxes.concat(data);
        console.groupEnd('Seting Bounding Boxes Set');
        Ext.getBody().unmask();
    };


    this._bboxFill=function(layer){
        //debugger;
        s0 = layer.Name; //WMS layer name
        attr = layer.BoundingBox;
        var bboxId=MM._bboxToSet(s0);
        if((bboxId!=null)&&(MM.bboxesMissed!=0)){
            if(Array.isArray(attr)){
                for (var j = 0; j < attr.length; j++) {
                    if(attr[j].CRS == 'CRS:84'){
                        s1 = 'EPSG:4326';
                        s2 = [
                            Number(attr[j].minx),
                            Number(attr[j].miny),
                            Number(attr[j].maxx),
                            Number(attr[j].maxy)
                        ];
                        console.groupCollapsed('layerName: '+s0+' set!');
                        console.table(s2);
                        console.info('CRS:84 '+s1);
                        console.groupEnd('layerName: '+s0+' set!');
                        break;
                    }
                    else if(attr[j].CRS.split(':')[0] == 'EPSG'){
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
                if(attr.CRS == 'CRS:84'){
                    s1 = 'EPSG:4326';
                    s2 = [
                        Number(attr.minx),
                        Number(attr.miny),
                        Number(attr.maxx),
                        Number(attr.maxy)
                    ];
                    console.groupCollapsed('layerName: '+s0+' set!');
                    console.table(s2);
                    console.info('CRS:84 '+s1);
                    console.groupEnd('layerName: '+s0+' set!');
                } else if (attr.CRS.split(':')[0] == 'EPSG'){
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
            MM.bboxes[bboxId].epsg=s1;
            MM.bboxes[bboxId].bbox=s2;
            MM.bboxes[bboxId].meta=layer; //it stores getCapabilities info in MM.bboxess
            MM.bboxesMissed--;
        }
    }

    this._getMeta = function(layerName)
    {
        var meta = null;
        for(var i = 0; i < this.bboxes.length; i++){
            if(this.bboxes[i].name != ''){
                if(this.bboxes[i].name == layerName){
                    meta = this.bboxes[i].meta;
                    return meta;
                }
                else if(this.bboxes[i].name==layerName.substring(0,this.bboxes[i].name.length)){
                    meta = this.bboxes[i].meta;
                    return meta;
                }
            }
        };

        return meta;
    };

    this._bboxToSet = function(name)
    {
        var idx=null;
        var bbname;
        for(var i=0;i<MM.bboxes.length; i++){
            if(name.indexOf(':')==-1){
                var myName=MM.bboxes[i].name.split(':');
                bbname=myName[myName.length-1];
            }
            else{
                bbname=MM.bboxes[i].name;
            }

            if(bbname==name && MM.bboxes[i].bbox==undefined){
                idx=i;
            }
            else if(bbname==name.substring(0,bbname.length)&& MM.bboxes[i].bbox==undefined){
                idx=i;
            }
        }
        return idx;
    }

    this.removeFromBbox=function(layerName)
    {
        for(var i = 0; i < MM.bboxes.length; i++){
            if(this.bboxes[i].name == layerName){
                MM.bboxes.splice(0,i);
            }
        }
    }

    this._legendURL = function(layer)
    {
        //getProperties().MTConfig
        var WIDTH=(config.legend==undefined)?10:config.legend.width;
        var HEIGHT=(config.legend==undefined)?10:config.legend.height;
        var LEGEND_OPTIONS=(config.legend==undefined)?"":"&LEGEND_OPTIONS="+config.legend.legend_options;
        var legendURL="";
        var layers,style;
        if(layer!=null){
            var MTConfig = layer.getProperties().MTConfig;
            if(MTConfig.type!='GeoJSON' && MTConfig!='GeoJSON'){
                var urls = layer.getSource().getUrls();
                if((MTConfig.group!='baselayer')&&(typeof urls[0]!='undefined')){
                    if(MTConfig.references.styleUrl==undefined){
                        if(MTConfig.references.type=='rasdaman'){
                            legendURL=config.geoserver.url;
                            layers=config.geoserver.defaultWorkspace+':fake';//&STYLE='+layer.getSource().getParams().LAYERS;
                            //style=layer.getSource().getParams().LAYERS;
                            style=layer.getSource().getParams().STYLES==undefined?'':layer.getSource().getParams().STYLES;
                        }
                        else if(MTConfig.references.type=="xyz"){
                            //TODO legend per xyz
                        }
                        else{
                            legendURL=urls[0];
                            layers=layer.getSource().getParams().LAYERS;
                            style=layer.getSource().getParams().STYLES==undefined?'':layer.getSource().getParams().STYLES;
                        }
                        if(legendURL.indexOf('?')==-1){
                            legendURL+='?';
                        }
                        else{
                            legendURL+='&';
                        }
                        legendURL+="REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png" +
                        "&WIDTH="+WIDTH+"&HEIGHT="+HEIGHT+LEGEND_OPTIONS+"&LAYER="+layers+"&STYLE="+style;
                        if(MTConfig.references.extraParams!=undefined){
                            for(var i in MTConfig.references.extraParams){
                                legendURL+="&"+i+"="+MTConfig.references.extraParams[i];
                            }
                        }
                    }
                    else{
                        legendURL=MTConfig.references.styleUrl;
                    }
                }
            }
        }
        var now=new Date();
        return legendURL+'&dc='+now.toISOString();
    };

    this._legendAdd = function(layer)
    {
        var MTConfig=layer.getProperties().MTConfig;
        var legendURL=MM._legendURL(layer);
        var caption = ((typeof MTConfig.titlePrefix == 'undefined') || (MTConfig.titlePrefix == '') || (MTConfig.titlePrefix == null)) ? MTConfig.title : MTConfig.titlePrefix;
        if((typeof MTConfig.titleSuffix != 'undefined') && (MTConfig.titleSuffix != '') && (MTConfig.titleSuffix != null)){
            caption+=' '+MTConfig.titleSuffix;
        }
        var legendRecord=Ext.create('legends',{
            src : legendURL,
            caption: caption, //MTConfig.title,
            idx:  Number(MTConfig.idx)
        });
        MM.legendStore.add(legendRecord);
    };

    this._legendRemove = function(layer)
    {
      var MTConfig=layer.getProperties().MTConfig;
      var toRemoveRecId=MM.legendStore.findExact('idx',MTConfig.idx);
      if(toRemoveRecId>-1) {
        MM.legendStore.remove(MM.legendStore.getAt(toRemoveRecId));
      }else{
        //Ext.Msg.alert('Error','No legend found');
      }
    };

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

    this._requestParse = function(type,url,lay,title,coorObj,ctrlKey)
    {
        var layerType = lay.getProperties().MTConfig.type;
        var layerName = lay.getProperties().MTConfig.name;
        var geoserverurlsrv=lay.getProperties().MTConfig.geoserverurlsrv;
        var coor=(coorObj!=null) ? coorObj.coor: null;
        var gid=(coorObj!=null) ? coorObj.gid: null;
        if(layerType != 'GeoJSON'){
            var requestParams;
            if((layerType=='tsvector')&&(MM.clickOnMapMode==2)){
              requestParams={
                service:'DIRECT',
                layer_name:layerName,
                extraParams:lay.getProperties().MTConfig.extraParams,
                gid:gid,
                coor:coor
              }
            }
            else if((layerType=='tsvector')&&(!(MM.clickOnMapMode==2))&&(type=='tsvector0')){
              requestParams={
                service:'DIRECT',
                layer_name:layerName,
                extraParams:lay.getProperties().MTConfig.extraParams,
                gid:gid,
                coor:coor
              }
            }
            else if(lay.getProperties().MTConfig.references.type=='xyz'){
                requestParams={
                    service:'DIRECT',
                    layer_name:layerName,
                    coor:coor,
                    date:MM.selectedLayer.getProperties().MTConfig.date,
                    srid:MM.map.getView().getProjection().getCode()
                }
            }
            else{
              requestParams = this._urlMapServicesParser(url,geoserverurlsrv);
              requestParams.layer_name=layerName;
            }
            if(lay.getProperties().MTConfig.references.pvconversion!=undefined){
                requestParams.pvconversion=lay.getProperties().MTConfig.references.pvconversion;
            }
            Ext.getBody().mask(locale.loading + '....');
            Ext.Ajax.request({
                url: 'server/req.php',
                timeout : timeout,
                params: {
                    mode:'fields', layer_type: layerType, params: JSON.stringify(requestParams),env:localStore.getItem('env')
                },
                callback: function(){
                    Ext.getBody().unmask();
                },
                success: function (response, opts) {
                    var res = Ext.decode(response.responseText);
                    for(var i=0; i<res.length; i++){
                        if(res[i].type=='number'){
                            res[i].allowNull=true;
                        }
                    }
                    var fields = res;
                    var geometryType = 'Point';
                    var srs = MM.map.getView().getProjection().getCode();
                    if(res.length > 0){
                        var idStore = 'propertiesStore_'+type+'_'+lay.getProperties().MTConfig.idx;
                        if(layerType=='tsvector'){
                            if(lay.getProperties().MTConfig.date==null){
                              idStore+="_0";
                            }
                            else{
                              idStore+="_1";
                            }
                        }
                        if(!Ext.ClassManager.isCreated(idStore)){
                            Ext.define(idStore, {
                                extend: 'Ext.data.Model',
                                idProperty: 'fidx',
                                fields: fields
                            });
                        }
                        var propertiesStore;
                        if(config.usepaging){
                            propertiesStore = new Ext.data.Store({
                                storeId: idStore,
                                autoDestroy: true,
                                autoLoad: true,
                                model: idStore,
                                remoteFilter:true,
                                pageSize: 25,
                                remoteSort:true,
                                proxy: {
                                    type: 'ajax',
                                    url: 'server/req.php',
                                    timeout:timeout,
                                    extraParams: {
                                        coor:JSON.stringify(coor),mode:'build_store', layer_type: layerType, params: JSON.stringify(requestParams),
                                        env:localStore.getItem('env')
                                    },
                                    reader: {
                                        rootProperty: 'data',
                                        totalProperty: 'totaldata'
                                    }
                                }
                            });
                        }
                        else{
                            propertiesStore = new Ext.data.BufferedStore({
                                storeId: idStore,
                                autoDestroy: true,
                                autoLoad: true,
                                model: idStore,
                                //leadingBufferZone: 0,
                                pageSize: 25,
                                //trailingBufferZone: 0,
                                //purgePageCount: 0,
                                remoteSort:true,
                                proxy: {
                                    type: 'ajax',
                                    url: 'server/req.php',
                                    timeout:timeout,
                                    extraParams: {
                                        mode:'build_store', layer_type: layerType, params: JSON.stringify(requestParams),env:localStore.getItem('env')
                                    },
                                    reader: {
                                        rootProperty: 'data',
                                        totalProperty: 'totaldata'
                                    }
                                }
                            });
                        }
                        switch(type){
                            case 'wms':
                                MM.markerRemoveFeaturesBy('layerId','gridPoint'+lay.getProperties().MTConfig.idx);
                                var featLength = MM.markerLayer.getSource().getFeatures().length;
                                var colorLength = config.graph.colors.length;
                                var color = config.graph.colors[featLength%colorLength];
                                MM._infoGrid(propertiesStore, title, lay, 'info', null, coor);
                            break;
                            case 'wfs':
                                MM._infoGrid(propertiesStore, title, lay, 'infoGrid', null, coor);
                            break;
                            case 'wfs2zs':
                                MM._infoGrid(propertiesStore, title, lay, 'infoGrid2zs', null, coor);
                            break;
                            case 'wfs-reverse':
                            case 'wfs-reverse2zs':
                                //propertiesStore.load();_requestParse
                                propertiesStore.on('load',function(){
                                    if(propertiesStore.getCount()>0){
                                        var fidx = propertiesStore.getAt(0).get('fidx');
                                        var grid;
                                        if(type=='wfs-reverse2zs'){
                                            grid = Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx);
                                        }
                                        else{
                                            grid = Ext.getCmp('infoGrid'+lay.getProperties().MTConfig.idx);
                                        }

                                        var pageSize = grid.getStore().getPageSize();
                                        var sorter = (grid.getStore().getSorters().items.length > 0) ? grid.getStore().getSorters().items[0] : null;
                                        var filter = [];
                                        var filters= grid.getStore().getFilters().items;
                                        for (var ffi in filters){
                                            var cc=filters[ffi];
                                            filter.push({
                                                property: cc._property,
                                                operator: cc._operator,
                                                value: cc._value
                                            })
                                        }
                                        var orderedValue= (sorter != null)? propertiesStore.getAt(0).get(sorter._property) : null;

                                        var totaldata = grid.getStore().totalCount;

                                        var page = MM._getPage(fidx, orderedValue, totaldata, pageSize, sorter, layerType, layerName, requestParams, filter);
                                        var store=grid.getStore();
                                        store.fidx=fidx;
                                        var listener=store.on({
                                            destroyable: true,
                                            'load':{
                                                fn:function(st, records, successful, operation, eOpts){
                                                    var position = st.findExact('fidx',fidx);
                                                    //MM.markerRemoveFeatures();
                                                    if(position>-1){
                                                        var keepExisting= ctrlKey;
                                                        grid.getSelectionModel().select(position,keepExisting);
                                                        grid.getView().focusRow(grid.getStore().getAt(position));
                                                        console.info("Record found in grid.store "+position+" - "+fidx+ " - " + grid.getStore().getCount());
                                                    }
                                                    else{
                                                        Ext.Msg.alert(locale.alert,"Record non trovato. Se alla tabella sono applicati filtri: rimuoverli e riprovare.");
                                                        console.info("No record found in grid.store "+position+" - "+fidx+ " - " + grid.getStore().getCount());
                                                    }
                                                    listener.destroy();
                                                },
                                                scope: this,
                                                single: false
                                            }
                                        });
                                        store.loadPage(page);
                                    }
                                    else{
                                        console.info('Properites Store Returned no Data!');
                                    }
                                });
                            break;
                            case 'tsvector0':
                              MM.markerRemoveFeaturesBy('layerId','gridPoint'+lay.getProperties().MTConfig.idx);
                              var featLength = MM.markerLayer.getSource().getFeatures().length;
                              var colorLength = config.graph.colors.length;
                              var color = config.graph.colors[featLength%colorLength];
                              MM._infoGrid(propertiesStore, title, lay, type, null, coor);
                            break;
                        }
                    }
                    else{
                        Ext.Msg.alert(locale.info,locale.noValueForPoint);
                    }
                },
                failure: function (response, opts) {
                    console.error('Server-side failure with status code ' + response.status);
                }
            });
        }
        else {
            var data = new Array();
            var fields = new Array();
            var geometryType, selFeatures;
            var first= true;
            if (type == 'GeoJSON'){
                selFeatures = lay.getSource().getFeaturesAtCoordinate(coor);
            }
            else{
                selFeatures = lay.getSource().getFeatures();
            }
            if(selFeatures.length > 0){
                for(idx in selFeatures){
                    feat = selFeatures[idx];
                    var properties = {};
                    for (var field in feat.getProperties()){
                        if(field != 'geometry'){
                            properties[field]=feat.getProperties()[field];
                            if(first){
                                var typeF = typeof feat.getProperties()[field];
                                if(typeF=='gid'){
                                    typeF = 'int';
                                }
                                fields.push({
                                    name: field,
                                    type: typeF
                                })
                            }
                        }
                    }
                    data.push(properties);
                    data[data.length-1]['geometry'] = {
                        type: feat.getGeometry().getType(),
                        coordinates: feat.getGeometry().getCoordinates()
                    };
                    data[data.length-1]['srs'] = MM.map.getView().getProjection().getCode();
                    data[data.length-1]['fidx'] = feat.getProperties().gid;
                    first=false;
                }

                var propertiesStore = new Ext.data.JsonStore({
                    storeId: 'propertiesStore',
                    //alternatively, a Ext.data.Model name can be given (see Ext.data.Store for an example)
                    fields: fields,
                    data: data
                });

                switch(type){
                    case 'GeoJSONTReverse':
                        var gid = propertiesStore.getAt(0).get('gid');
                        var grid = Ext.getCmp('infoGrid'+lay.getProperties().MTConfig.idx);
                        var position = grid.getStore().findExact('gid',gid);
                        grid.getSelectionModel().select(position);
                        grid.getView().focusRow(grid.getStore().getAt(position));
                    break;
                    case 'GeoJSONTReverse2zs':
                        var fid=lay.getProperties().MTConfig.references.idfield;
                        //var gid = propertiesStore.getAt(0).get(fid);
                        var grid = Ext.getCmp('infoGrid2zs'+lay.getProperties().MTConfig.idx);
                        var position = grid.getStore().findExact(fid,gid);
                        grid.getSelectionModel().select(position);
                        grid.getView().focusRow(grid.getStore().getAt(position));
                    break;
                    case 'GeoJSON2zs':
                        MM._infoGrid(propertiesStore, title, lay, 'infoGrid2zs');
                    break;
                    default:
                        MM._infoGrid(propertiesStore, title, lay, 'infoGrid');
                    break;
                }
            }
        }
    };

    this._getPage = function(fidx,orderedValue,totaldata,pageSize,sorter,layerType,layerName,requestParams, filter)
    {
        var params = (sorter != null) ?
            {
                mode:'page',
                fidx: fidx,
                orderedValue: orderedValue,
                pageSize: pageSize,
                layer_type: layerType,
                layer_name: layerName,
                params: JSON.stringify(requestParams),
                totaldata: totaldata,
                sort: JSON.stringify([
                    {property: sorter._property, direction: sorter._direction}
                ]),
                filter: JSON.stringify(filter)
            } :
            {
                mode:'page',
                fidx: fidx,
                orderedValue: orderedValue,
                pageSize: pageSize,
                layer_type: layerType,
                layer_name: layerName,
                params: JSON.stringify(requestParams),
                filter: JSON.stringify(filter),
                totaldata: totaldata
            };
        var page=-1;
        params["env"]=localStore.getItem('env');
        Ext.Ajax.request({
            async: false,
            url: 'server/req.php',
            timeout : timeout,
            params: params,
            callback: function(){
                Ext.getBody().unmask();
            },
            success: function (response, opts) {
                var res=Ext.decode(response.responseText);
                page = res.data.page;
            }
        });

        return page;
    }

    this.totalPoint=0;
    this._graphRequestParse = function(gconfig) //,lay,coor,srs)
    {
        //debugger;
        //if(typeof url=="object"){
            //{url:MM_graphServer,layer:lay,coordinate:coor,srs:srs,color:color}
            //var gconfig=url;
            var url=gconfig.url;
            var lay=gconfig.layer;
            var coor=gconfig.coordinate;
            var srs=gconfig.srs;
            var color=gconfig.color;
        /*}
        else{
            color=null;
        }*/

        var start=(getCookie('from') == null) ? '' : dateToString(new Date(getCookie('from')));
        var end=(getCookie('to') == null) ? '' : dateToString(new Date(getCookie('to')));
        //debugger;
        var store=this._timeGroupStore;

        /*
        if(lay.getProperties().MTConfig.timeGroup!==null){
            var timeGroup=lay.getProperties().MTConfig.timeGroup;
            var position=store.findExact('timeGroup',timeGroup);
            if(position!=-1){
                var record=store.getAt(position);
                start=dateToString(record.get('firstGroupDate'));
                end=dateToString(record.get('lastGroupDate'));
            }
            else{
                console.info('no time group found '+ timeGroup);
            }
        }
        */

        MM.totalPoint++;
        var idcontainer='graphContainer'+lay.getProperties().MTConfig.idx;
        var maskMessage=MM.totalPoint>1 ? locale.pointsLeft : locale.pointLeft;
        if(Ext.getCmp(idcontainer)!=null){
            Ext.getCmp(idcontainer).mask(locale.loading + '( '+MM.totalPoint+' '+maskMessage+')....');
        }
        else{
            Ext.getBody().mask(locale.loading + ' ('+MM.totalPoint+' '+maskMessage+')....');
        }

        Ext.Ajax.request({
            url : url,
            timeout : timeout,
            idContainer:idcontainer,
            params : {
                layer : lay.getProperties().MTConfig.name,
                x : coor[0],
                y : coor[1],
                srs : srs,
                pixels: getCookie('pixelvalue'),
                start: start,
                end: end,
                env:localStore.getItem('env'),
                i:gconfig.I,
                j:gconfig.J,
                w:gconfig.W,
                h:gconfig.H,
                bbox:"["+gconfig.bbox[0]+","+gconfig.bbox[1]+","+gconfig.bbox[2]+","+gconfig.bbox[3]+"]"
            },
            callback: function(option,success,faillure){
                var idC=option.idContainer;
                if( MM.totalPoint > 0){
                    MM.totalPoint--;
                    var maskMessage=MM.totalPoint>1 ? locale.pointsLeft : locale.pointLeft;
                    if(MM.totalPoint==0){
                        if(Ext.getCmp(idC)!=null){
                            Ext.getCmp(idC).unmask();
                        }
                        Ext.getBody().unmask();
                    }
                    else {
                        Ext.getBody().unmask();
                        if(Ext.getCmp(idC)!=null){
                            Ext.getCmp(idC).unmask();
                            Ext.getCmp(idC).mask(locale.loading + ' ('+MM.totalPoint+' '+maskMessage+')....');
                        }
                        else{
                            Ext.getBody().mask(locale.loading + ' ('+MM.totalPoint+' '+maskMessage+')....');
                        }
                    }
                }
            },
            success : function(response,opts){
                var res = Ext.decode(response.responseText);
                var geometryType = 'Point';
                var featLength= MM.markerLayer.getSource().getFeatures().length;
                var colorLength = config.graph.colors.length;
                color = (color==null)? config.graph.colors[featLength%colorLength] : color;
                var title = lay.getProperties().MTConfig.titlePrefix;
                if (lay.getProperties().MTConfig.graphParams!=undefined){
                    var layerID = lay.getProperties().MTConfig.idx;
                    MM.markerRemoveFeaturesBy('layerId', 'graphPoint' + layerID);
                    MM.setMarker(geometryType, coor, srs, featLength, color, 'graphPoint'+lay.getProperties().MTConfig.idx,'graph', title);
                }
                else{
                    MM.setMarker(geometryType, coor, srs, featLength, color, 'graphPoint'+lay.getProperties().MTConfig.idx,'graph', title);
                }
                var precision=lay.getProperties().MTConfig.decimalPrecision==undefined?2:lay.getProperties().MTConfig.decimalPrecision;
                MM._graph({data:res, title:title, precision:precision, index:featLength, layer:lay, color:color});
            },
            failure: function (response, opts) {
                console.error('Server-side failure with status code ' + response.status);
        }
      });
    };

    this._graph= function(gconfig)
    {
        var chartMode = (gconfig.layer.getProperties().MTConfig.chartMode == null) ? 'highchart' : gconfig.layer.getProperties().MTConfig.chartMode;
        if(chartMode=='highstock'){
            this._graph_hs(gconfig);
        }
        else {
            this._graph_hc(gconfig);
        }
    }

    this._graph_hs = function(gconfig)
    {
        var data=gconfig.data;
        var title=gconfig.title;
        var precision=gconfig.precision;
        var index=gconfig.index;
        var lay=gconfig.layer;
        var color=gconfig.color;

        if(data.length == 0){
            Ext.Msg.alert(locale.info,"Unable to retrieve data for the selected interval")
        } else {
            if (lay.getProperties().MTConfig.graphParams!=undefined){
                var graphParams=lay.getProperties().MTConfig.graphParams;
                var testo='';
                for (var i in graphParams){
                    testo+=graphParams[i].title+" - ";
                }
                this._multi_graph_hc(gconfig)
            }
            else
            {
                var chartType = (lay.getProperties().MTConfig.chart == null) ? 'line' : lay.getProperties().MTConfig.chart;
                var layerID = lay.getProperties().MTConfig.idx;
                var iconCls = 'graph';
                if (this.dataContainer != null) {

                    if (MM.dataContainer.up('panel').collapsed) {
                        MM.dataContainer.up('panel').expand();
                    }

                    var graphShow = (typeof Ext.getCmp('graphContainer'+layerID) == 'undefined')? false:true;

                    var fData = new Array();
                    for (var i = 0; i < data.length; i++) {
                        var v = data[i].value;
                        var vv = (v==null) ? v : Number(v.toFixed(precision));
                        fData[i] = {
                            time: this._strToDate(data[i].date),
                            value: vv,
                            lDate: data[i].date
                        };
                    }

                    hsStore = Ext.create('Ext.data.Store', {
                        // store configs
                        storeId: 'hsstore'+index,
                        // reader configs
                        fields: [
                            { name : 'time', type:'int'},
                            { name : 'value', type:'number', allowNull:true }
                        ],
                        data:fData
                    });
                    if(!graphShow) {
                        var um = '';
                        if (lay.getProperties().MTConfig.um != null){
                            um = " ["+lay.getProperties().MTConfig.um+"]";
                        }

                        var timeLen=fData[fData.length - 1].time-fData[0].time;
                        var tickInterval= (24 * 3600 * 1000) * 7;
                        var step=this._getChartStep(timeLen, tickInterval);
                        var xAxis = {
                            plotLines: [{ // mark the weekend
                                color: 'red',
                                width: 2,
                                value: MM._strToDate(lay.getProperties().MTConfig.date),
                                dashStyle: 'dot'
                            }],
                            type: 'datetime'
                        };
                        var yAxis = {
                            labels: {
                                format: '{value} '+um,
                                style: {
                                    color: Highcharts.getOptions().colors[0]
                                }
                            },
                            title: {
                                text: title+um,
                                style: {
                                    color: Highcharts.getOptions().colors[0]
                                }
                            }
                        };

                        if (lay.getProperties().MTConfig.bounds != null){
                            yAxis.min = lay.getProperties().MTConfig.bounds[0];
                            yAxis.max = lay.getProperties().MTConfig.bounds[1];
                        }

                        var tbar=[
                            //"->",
                            {   tooltip: locale.useSelectedPoint,
                                locales:['useSelectedPoint'],
                                iconCls: 'fas fa-map-marked-alt',
                                handler: MM.reusePoint
                            },
                            {   tooltip: locale.zoomToPoints,
                                locales: ['zoomToPoints'],
                                iconCls:'fas fa-search-location',
                                handler: MM.zoomToPoints
                            }
                        ];

                        var scrollbar={enabled:true};
                        if(lay.getProperties().MTConfig.chartNavigator){
                            scrollbar.enabled=false;
                        }
                        var rangeSelected=lay.getProperties().MTConfig.rangeSelected==undefined?4:lay.getProperties().MTConfig.rangeSelected;

                        var container = new Ext.create('Ext.panel.Panel', {
                            title: title + ' - ' + locale.graph,
                            id: 'graphContainer' + layerID,
                            layout: 'fit',
                            closable: true,
                            timeLen:timeLen,
                            tickInterval:tickInterval,
                            idChart:'graph' + layerID,
                            //tbar:tbar,
                            dockedItems:[{
                                xtype:'toolbar',
                                dock:'right',
                                items:tbar
                            }],
                            items: [{
                                xtype: 'highstock',
                                id:'graph' + layerID,
                                series: [{
                                    name: title + ' ' + index,
                                    dataIndex: 'value',
                                    yField: 'value',
                                    showInNavigator:true,
                                    marker:{
                                        enabled: true,
                                        radius: 4
                                    },
                                    plot: chartType,
                                    color: color, //config.graph.colors[index%config.graph.colors.length],
                                    getData: function(record) {
                                        return [ record.data.time, record.data.value];
                                    }
                                }],
                                store: hsStore,
                                //xField: 'time',
                                chartConfig: {
                                    legend: {
                                        enabled:true,
                                        align: 'left',
                                        verticalAlign: 'top',
                                        y: 25,
                                        layout: 'vertical'
                                    },
                                    navigator: {
                                        enabled: lay.getProperties().MTConfig.chartNavigator,
                                        margin: 2,
                                        height: 20
                                    },
                                    scrollbar:scrollbar,
                                    chart: {
                                        type: chartType,
                                        //zoomType: 'xy'
                                        marginLeft : 15,
                                        marginRight : 15
                                    },
                                    title: {
                                        text: ''
                                    },
                                    xAxis: xAxis,
                                    yAxis: yAxis,
                                    tooltip: {
                                        shared: true,
                                        useHTML: true,
                                        headerFormat: '<small>{point.key}</small><table>',
                                        pointFormat: '<tr><td style="color: {series.color}">{series.name}: </td>' +
                                            '<td style="text-align: right"><b>{point.y}'+um+'</b></td></tr>',
                                        footerFormat: '</table>'
                                    },
                                    rangeSelector : {
                                        selected : rangeSelected,
                                        inputDateFormat: "%d-%m-%Y"
                                        //inputEditDateFormat: "%d-%m-%Y"
                                    },
                                    plotOptions: {
                                        series: {
                                            turboThreshold: 0,
                                            point: {
                                                events: {
                                                    click: function(e) {
                                                        MM._hchart_click_hs(e,lay);
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }],
                            listeners: {
                                close: function (panel, eOpts) {
                                    MM.markerRemoveFeaturesBy('layerId', 'graphPointZS' + layerID);
                                    MM.markerRemoveFeaturesBy('layerId', 'graphPoint' + layerID);
                                },
                                resize: function(panel, eOpts){
                                    /*var h = Ext.getCmp(panel.idChart);
                                    if(typeof h.chart != 'undefined'){
                                        var step=MM._getChartStep(panel.timeLen, panel.tickInterval);
                                        h.chart.update({
                                            xAxis:{
                                                labels:{
                                                    step:step
                                                }
                                            }
                                        });
                                    }*/
                                }
                            }
                        });

                        container.setIconCls(iconCls);

                        MM.dataContainer.add(container);

                        MM.dataContainer.setActiveTab(container);
                    }
                    else {
                        var h = Ext.getCmp('graph' + layerID);
                        var rS=h.chart.rangeSelector.selected;
                        var extremes=h.chart.xAxis[0].getExtremes();
                        h.stores.push(hsStore);
                        h.addSeries([{
                            name: title + ' ' + index,
                            marker:{
                                enabled: true,
                                radius: 4
                            },
                            plot: chartType,
                            showInNavigator:true,
                            color: color, //config.graph.colors[index%config.graph.colors.length],
                            getData: function(record) {
                                return [ record.data.time, record.data.value];
                            }
                        }],true);
                        h.chart.update({rangeSelector:{selected:rS}});
                        h.chart.xAxis[0].setExtremes(extremes.min,extremes.max);
                        var container = h.ownerCt;
                        MM.dataContainer.setActiveTab(container);
                    }

                }
            }
        }
    };

    this._graph_hc = function(gconfig)
    {
        var data=gconfig.data;
        var title=gconfig.title;
        var precision=gconfig.precision;
        var index=gconfig.index;
        var lay=gconfig.layer;
        var color=gconfig.color;

        if(data.length == 0){
            Ext.Msg.alert(locale.info,"Unable to retrieve data for the selected interval")
        } else {
            if (lay.getProperties().MTConfig.graphParams!=undefined){
                var graphParams=lay.getProperties().MTConfig.graphParams;
                var testo='';
                for (var i in graphParams){
                    testo+=graphParams[i].title+" - ";
                }
                this._multi_graph_hc(gconfig)
            }
            else{
                var chartType = (lay.getProperties().MTConfig.chart == null) ? 'line' : lay.getProperties().MTConfig.chart;
                var layerID = lay.getProperties().MTConfig.idx;
                var iconCls = 'graph';
                if (this.dataContainer != null) {

                    if (MM.dataContainer.up('panel').collapsed) {
                        MM.dataContainer.up('panel').expand();
                    }

                    var graphShow = (typeof Ext.getCmp('graphContainer'+layerID) == 'undefined')? false:true;

                    var fData = new Array();
                    for (var i = 0; i < data.length; i++) {
                        var v = data[i].value;
                        var vv = (v==null) ? v : Number(v.toFixed(precision));
                        fData[i] = {
                            x: this._strToDate(data[i].date),
                            y: vv,
                            lDate: data[i].date
                        };
                    };

                    var timeLen=fData[fData.length - 1].x-fData[0].x;
                    var tickInterval=this._getChartTickInterval(timeLen);
                    var step=this._getChartStep(timeLen, tickInterval)


                    if(!graphShow) {
                        var um = '';
                        if (lay.getProperties().MTConfig.um != null){
                            um = " ["+lay.getProperties().MTConfig.um+"]";
                        }
                        var xAxis = {
                            plotLines: [{ // mark the weekend
                                color: 'red',
                                width: 2,
                                value: MM._strToDate(lay.getProperties().MTConfig.date),
                                dashStyle: 'dot'
                            }],
                            type: 'datetime'
                        };
                        var yAxis = {
                            labels: {
                                format: '{value} '+um,
                                style: {
                                    color: Highcharts.getOptions().colors[0]
                                }
                            },
                            title: {
                                text: title+um,
                                style: {
                                    color: Highcharts.getOptions().colors[0]
                                }
                            }
                        };

                        if (lay.getProperties().MTConfig.bounds != null){
                            yAxis.min = lay.getProperties().MTConfig.bounds[0];
                            yAxis.max = lay.getProperties().MTConfig.bounds[1];
                        }

                        var tbar=[
                            //"->",
                            {   tooltip: locale.useSelectedPoint,
                                locales:['useSelectedPoint'],
                                iconCls: 'fas fa-map-marked-alt',
                                handler: MM.reusePoint
                            },
                            {   tooltip: locale.zoomToPoints,
                                locales: ['zoomToPoints'],
                                iconCls:'fas fa-search-location',
                                handler: MM.zoomToPoints
                            }
                        ];

                        var container = new Ext.create('Ext.panel.Panel', {
                            title: title + ' - ' + locale.graph,
                            id: 'graphContainer' + layerID,
                            layout: 'fit',
                            closable: true,
                            timeLen:timeLen,
                            tickInterval:tickInterval,
                            idChart:'graph' + layerID,
                            //tbar:tbar,
                            dockedItems:[{
                                xtype:'toolbar',
                                dock:'right',
                                items:tbar
                            }],
                            items: [{
                                xtype: 'highchart',
                                id:'graph' + layerID,
                                initAnimAfterLoad: false,
                                series: [{
                                    name: title + ' ' + index,
                                    dataIndex: 'y',
                                    yField: 'y',
                                    type: chartType,
                                    color: color, //config.graph.colors[index%config.graph.colors.length],
                                    data: fData
                                }],
                                xField: 'x',
                                chartConfig: {
                                    legend: {
                                        align: 'left',
                                        verticalAlign: 'top',
                                        y: 25,
                                        layout: 'vertical'
                                    },
                                    chart: {
                                        type: chartType,
                                        zoomType: 'xy'
                                    },
                                    title: {
                                        text: ''
                                    },
                                    xAxis: xAxis,
                                    yAxis: yAxis,
                                    tooltip: {
                                        shared: true,
                                        useHTML: true,
                                        headerFormat: '<small>{point.key}</small><table>',
                                        pointFormat: '<tr><td style="color: {series.color}">{series.name}: </td>' +
                                            '<td style="text-align: right"><b>{point.y}'+um+'</b></td></tr>',
                                        footerFormat: '</table>'
                                    },
                                    plotOptions: {
                                        series: {
                                            turboThreshold: 0,
                                            point: {
                                                events: {
                                                    click: function(e) {
                                                        MM._hchart_click_hc(e,lay);
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }],
                            listeners: {
                                close: function (panel, eOpts) {
                                    MM.markerRemoveFeaturesBy('layerId', 'graphPointZS' + layerID);
                                    MM.markerRemoveFeaturesBy('layerId', 'graphPoint' + layerID);
                                },
                                resize: function(panel, eOpts){
                                    var h = Ext.getCmp(panel.idChart);
                                    if(typeof h.chart.xAxis != 'undefined'){
                                        var step=MM._getChartStep(panel.timeLen, panel.tickInterval);
                                        h.chart.update({
                                            xAxis:{
                                                labels:{
                                                    step:step
                                                }
                                            }
                                        });
                                    }
                                }
                            }
                        });

                        container.setIconCls(iconCls);

                        MM.dataContainer.add(container);

                        MM.dataContainer.setActiveTab(container);
                    }
                    else {
                        var h = Ext.getCmp('graph' + layerID);

                        if(index == 1){
                            h.addSeries([{
                                name: ' ',
                                type:chartType,
                                visible: false,
                                updateNoRecord: true,
                                data: null,
                                color: color,//config.graph.colors[index%config.graph.colors.length]
                            }], true);
                        }

                        h.addSeries([{
                            name: title + ' ' + index,
                            dataIndex: 'y',
                            yField: 'y',
                            type:chartType,
                            data: fData,
                            color: color, //config.graph.colors[index%config.graph.colors.length]
                        }], true);

                        var container = h.ownerCt;
                        MM.dataContainer.setActiveTab(container);
                    }

                }
            }
        }
    };

    this._multi_graph_hc=function(gconfig)
    {
        var data=gconfig.data;
        var title=gconfig.title;
        var precision=gconfig.precision;
        var index=gconfig.index;
        var lay=gconfig.layer;
        var color=gconfig.color;

        var chartType = (lay.getProperties().MTConfig.chart == null) ? 'line' : lay.getProperties().MTConfig.chart;
        var layerID = lay.getProperties().MTConfig.idx;
        var iconCls = 'graph';
        if (this.dataContainer != null) {

            if (MM.dataContainer.up('panel').collapsed) {
                MM.dataContainer.up('panel').expand();
            }

            var graphShow = (typeof Ext.getCmp('graphContainer'+layerID) == 'undefined')? false:true;

            var multiseries=[];
            var fields=[];
            var first,last;
            var cYaxys=[];
            for(var i in lay.getProperties().MTConfig.graphParams.yaxis){
                var yaxiss=lay.getProperties().MTConfig.graphParams.yaxis[i];
                var opposite=false;
                if(yaxiss.position!=undefined){
                    opposite=yaxiss.position.toLowerCase()=='right';
                }
                cYaxys.push({
                    id: yaxiss.name,
                    opposite:opposite,
                    labels: {
                        format: '{value} '+ yaxiss.um,
                        style: {
                            color: yaxiss.color
                        }
                    },
                    title: {
                        text: yaxiss.title+" "+ yaxiss.um,
                        style: {
                            color: yaxiss.color
                        }
                    },
                    min:(yaxiss.bounds!=undefined)?yaxiss.bounds[0]:null,
                    max:(yaxiss.bounds!=undefined)?yaxiss.bounds[1]:null
                });
            }
            for(var k in lay.getProperties().MTConfig.graphParams.charts){
                var i=lay.getProperties().MTConfig.graphParams.charts[k].layer;
                var name=(lay.getProperties().MTConfig.graphParams.charts[k].title != undefined)?lay.getProperties().MTConfig.graphParams.charts[k].title:i
                fields.push[{name:name}];
                var colorCh=(lay.getProperties().MTConfig.graphParams.charts[k].color!=undefined)?lay.getProperties().MTConfig.graphParams.charts[k].color:color;
                if(lay.getProperties().MTConfig.graphParams.charts[k].layer==lay.getProperties().MTConfig.name){
                    colorCh=color
                }
                multiseries.push(
                    {   name:name,
                        dataIndex:i,
                        type:lay.getProperties().MTConfig.graphParams.charts[k].chart,
                        yAxis:lay.getProperties().MTConfig.graphParams.charts[k].yaxis,
                        color: colorCh,//color, //lay.getProperties().MTConfig.graphParams.charts[k].color
                        dashStyle: (lay.getProperties().MTConfig.graphParams.charts[k].dashStyle==undefined)?"Solid":lay.getProperties().MTConfig.graphParams.charts[k].dashStyle
                        //'Dash' | 'DashDot' | 'Dot' | 'LongDash' | 'LongDashDot' | 'LongDashDotDot' | 'ShortDash' | 'ShortDashDot' | 'ShortDashDotDot' | 'ShortDot' | 'Solid'
                    }
                );

                for(var j in data[i]){
                    data[i][j][0]=this._strToDate(data[i][j][0]);
                    data[i][j][1]= (data[i][j][1]==null) ? data[i][j][1] : Number(data[i][j][1].toFixed(precision));
                }
                if(first==null){
                    first=data[i][0][0];
                    last=data[i][data[i].length-1][0];
                }
                else{
                    if(data[i][0][0]<first){
                        first=data[i][0][0];
                    }
                    if(data[i][data[i].length-1][0]>last){
                        last=data[i][data[i].length-1][0];
                    }
                }
            }

            var hcMultiStore = Ext.create('Ext.data.Store', {
                // store configs
                storeId: 'hcmultistore'+index,
                // reader configs
                fields: fields,
                data:[data]
            });


            var timeLen=last-first;
            var tickInterval=this._getChartTickInterval(timeLen);
            var step=this._getChartStep(timeLen, tickInterval)


            var um = '';
            if (lay.getProperties().MTConfig.um != null){
                um = " ["+lay.getProperties().MTConfig.um+"]";
            }
            var xAxis = {
                plotLines: [{ // mark the weekend
                    color: 'red',
                    width: 2,
                    value: MM._strToDate(lay.getProperties().MTConfig.date),
                    dashStyle: 'dot'
                }],
                /*dateTimeLabelFormats: { // don't display the dummy year
                    month: '%e. %b',
                    year: '%b'
                },*/
                type: 'datetime'
            };

            if(Ext.getCmp('graphContainer' + layerID)!=undefined){
                Ext.getCmp('graphContainer' + layerID).destroy();
            }

            var tbar=[
                "->",
                {   text: locale.useSelectedPoint,
                    locales:['useSelectedPoint'],
                    handler: MM.reusePoint
                },
                {   text: locale.zoomToPoints,
                    locales: ['zoomToPoints'],
                    handler: MM.zoomToPoints
                }
            ];

            var container = new Ext.create('Ext.panel.Panel', {
                title: title + ' - ' + locale.graph,
                id: 'graphContainer' + layerID,
                layout: 'fit',
                closable: true,
                timeLen:timeLen,
                tickInterval:tickInterval,
                idChart:'graph' + layerID,
                tbar:tbar,
                items: [{
                    xtype: 'highchart',
                    id:'graph' + layerID,
                    initAnimAfterLoad: false,
                    store:hcMultiStore,
                    series: multiseries,
                    chartConfig: {
                        legend: {
                            align: 'left',
                            verticalAlign: 'top',
                            y: 25,
                            layout: 'vertical'
                        },
                        chart: {
                            type: chartType,
                            zoomType: 'xy'
                        },
                        title: {
                            text: ''
                        },
                        xAxis: xAxis,
                        yAxis: cYaxys,
                        tooltip: {
                            shared: true,
                            useHTML: true,
                            headerFormat: '<small>{point.key}</small><table>',
                            pointFormat: '<tr><td style="color: {series.color}">{series.name}: </td>' +
                                '<td style="text-align: right"><b>{point.y}'+um+'</b></td></tr>',
                            footerFormat: '</table>'
                        },
                        plotOptions: {
                            series: {
                                turboThreshold: 0,
                                point: {
                                    events: {
                                        click: function(e) {
                                            MM._hchart_click_hc(e,lay);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }],
                listeners: {
                    close: function (panel, eOpts) {
                        MM.markerRemoveFeaturesBy('layerId', 'graphPointZS' + layerID);
                        MM.markerRemoveFeaturesBy('layerId', 'graphPoint' + layerID);
                    },
                    resize: function(panel, eOpts){
                        var h = Ext.getCmp(panel.idChart);
                        if(typeof h.chart.xAxis != 'undefined'){
                            var step=MM._getChartStep(panel.timeLen, panel.tickInterval);
                            h.chart.update({
                                xAxis:{
                                    labels:{
                                        step:step
                                    }
                                }
                            });
                        }
                    }
                }
            });

            container.setIconCls(iconCls);

            MM.dataContainer.add(container);

            MM.dataContainer.setActiveTab(container);

        }
    }

    this.reusePoint=function(btn, eopts)
    {
        var panelId=btn.up('panel').getId();
        var btns=MM.markerGetFeatureById(panelId.replace('Container','Point'));
        var layerIdx=panelId.replace('graphContainer','');

        var lay=MM.selectedLayer;
        if(btns.length>0){
            if(lay!=null){
                if(lay.getProperties().MTConfig.idx==layerIdx){
                    Ext.Msg.alert(locale.alert,locale.selectLayer);
                    console.info("Bisogna selezionare un layer diverso da quello di origini.");
                }
                else if(lay.getProperties().MTConfig.type=='tsraster'){
                    if (lay.getProperties().MTConfig.graphParams!=undefined){
                        var l=btns.length-1;
                        coor=btns[l].getGeometry().getCoordinates();

                        var pixel=MM.map.getPixelFromCoordinate(coor);

                        srs=MM.map.getView().getProjection().getCode();
                        color=btns[l].getStyle().getStroke().getColor();
                        var gconfig={url:MM._graphServer,layer:lay,coordinate:coor,srs:srs,color:color,
                            I:pixel[0],
                            J:pixel[1],
                            W:MM.map.getView().getViewportSize_()[0],
                            H:MM.map.getView().getViewportSize_()[1],
                            bbox: MM.map.getView().calculateExtent()
                        };
                        MM._graphRequestParse(gconfig);
                    }
                    else{
                        for(var i in btns){
                            coor=btns[i].getGeometry().getCoordinates();

                            var pixel=MM.map.getPixelFromCoordinate(coor);

                            srs=MM.map.getView().getProjection().getCode();
                            color=btns[i].getStyle().getStroke().getColor();
                            var gconfig={url:MM._graphServer,layer:lay,coordinate:coor,srs:srs,color:color,
                                I:pixel[0],
                                J:pixel[1],
                                W:MM.map.getView().getViewportSize_()[0],
                                H:MM.map.getView().getViewportSize_()[1],
                                bbox: MM.map.getView().calculateExtent()
                            };
                            MM._graphRequestParse(gconfig);
                        }
                    }
                }
                else {
                    Ext.Msg.alert(locale.alert,locale.noTimeSeriesSelected);
                }
            }
            else{
                Ext.Msg.alert(locale.alert, locale.selectLayer);
            }
        }
        else{
            console.error('Nessun punto, metodo "reusePoint"');
        }
    }

    this.zoomToPoints=function(btn,eOpts)
    {
        var panelId=btn.up('panel').getId();
        var btns=MM.markerGetFeatureById(panelId.replace('Container','Point'));
        if(btns.length>0){
            var coors=[];
            var newGeom=new ol.source.Vector({
                features:btns
            });
            var buffer=1000;
            MM.map.getView().fit(ol.extent.buffer(newGeom.getExtent(),buffer),{size:MM.map.getSize()});
        }
    }

    this._graph2 = function(store)
    {
        this._graph2_hc(store); //used in zonala statistic mode
    }

    this._graph2_hc = function(store)
    {
        var datum, mySeries = {}, series = new Array();
        var layer = store.config.layer;
        var idfield = store.config.idfield;
        var lay = this._findLayerByName(layer);
        var layerID = lay.getProperties().MTConfig.idx;
        var chartType = (lay.getProperties().MTConfig.chart == null) ? 'line' : lay.getProperties().MTConfig.chart;
        var iconCls = 'graph';
        var title = lay.getProperties().MTConfig.titlePrefix;

        if (MM.dataContainer.up('panel').collapsed) {
            MM.dataContainer.up('panel').expand();
        }

        var graphShow = (typeof Ext.getCmp('graphContainer'+layerID) == 'undefined')? false:true;

        var data = store.config.data;
        for(var idx in data){
            datum = data[idx];
            if(typeof mySeries['id_'+datum[idfield]] == 'undefined'){
                mySeries['id_'+datum[idfield]] = {};
                mySeries['id_'+datum[idfield]].data = new Array();
                mySeries['id_'+datum[idfield]].geometry = datum.geometry;
                mySeries['id_'+datum[idfield]].srs = datum.srs;
            }
            var yDatum = (Number(datum.avg) != NaN) ? Number(datum.avg) : null;
            mySeries['id_'+datum[idfield]].data.push({x: this._strToDate(datum.date), y: yDatum, lDate: datum.date});
        }

        var idMarker = 0;
        for(var idSeries in mySeries){
            var featLength = MM.markerLayer.getSource().getFeatures().length;
            var colorLength = config.graph.colors.length;
            var color = config.graph.colors[idMarker % colorLength];

            series.push({
                name: idfield + ': ' + idSeries,
                dataIndex: 'y',
                yField: 'y',
                color: color,
                type: chartType,
                data: mySeries[idSeries].data
            });

            this.setMarker(mySeries[idSeries].geometry.type, mySeries[idSeries].geometry.coordinates, mySeries[idSeries].srs, featLength, color, 'graphPointZS' + layerID,'graph',undefined);

            idMarker++;
        }
        if (this.dataContainer != null) {
            if(!graphShow) {
                var um = '';
                if (lay.getProperties().MTConfig.um != null){
                    um = " ["+lay.getProperties().MTConfig.um+"]";
                }

                var fData=mySeries[idSeries].data
                var timeLen=fData[fData.length - 1].x-fData[0].x;
                var tickInterval=this._getChartTickInterval(timeLen);
                var step=this._getChartStep(timeLen, tickInterval);

                var xAxis = {
                    plotLines: [{
                        color: 'red',
                        width: 2,
                        value: MM._strToDate(lay.getProperties().MTConfig.date),
                        dashStyle: 'dot'
                    }],
                    type: 'datetime',
                    //tickInterval: tickInterval,
                    /*dateTimeLabelFormats: {
                        day: '%d.%m',
                        week: '%d.%m',
                        month: '%m.%y',
                        year: '%y'
                    },
                    labels:{
                        step:step
                    }*/
                };
                var yAxis = {
                    labels: {
                        format: '{value} '+um,
                        style: {
                            color: Highcharts.getOptions().colors[0]
                        }
                    },
                    title: {
                        text: title+um,
                        style: {
                            color: Highcharts.getOptions().colors[0]
                        }
                    }
                };

                if (lay.getProperties().MTConfig.bounds != null){
                    yAxis.min = lay.getProperties().MTConfig.bounds[0];
                    yAxis.max = lay.getProperties().MTConfig.bounds[1];
                }

                var tbar=[
                    "->",
                    {   text: locale.useSelectedPoint,
                        locales:['useSelectedPoint'],
                        handler: MM.reusePoint
                    },
                    {   text: locale.zoomToLayerExtent,
                        locales: ['zoomToLayerExtent'],
                        handler: MM.zoomToPoints
                    }
                ];

                var container = new Ext.create('Ext.panel.Panel', {
                    title: title + ' - ' + locale.graph,
                    id: 'graphContainer' + layerID,
                    layout: 'fit',
                    closable: true,
                    timeLen:timeLen,
                    tickInterval:tickInterval,
                    idChart:'graph' + layerID,
                    tbar:tbar,
                    items: [{
                        xtype: 'highchart',
                        id:'graph' + layerID,
                        initAnimAfterLoad: false,
                        series: series,
                        xField: 'x',
                        chartConfig: {
                            legend: {
                                align: 'left',
                                verticalAlign: 'top',
                                y: 25,
                                layout: 'vertical'
                            },
                            chart: {
                                type: chartType,
                                zoomType: 'xy'
                            },
                            title: {
                                text: ''
                            },
                            xAxis: xAxis,
                            yAxis: yAxis,
                            tooltip: {
                                shared: true,
                                useHTML: true,
                                headerFormat: '<small>{point.key}</small><table>',
                                pointFormat: '<tr><td style="color: {series.color}">{series.name}: </td>' +
                                    '<td style="text-align: right"><b>{point.y}'+um+'</b></td></tr>',
                                footerFormat: '</table>'
                            },
                            plotOptions: {
                                series: {
                                    turboThreshold: 0,
                                    point: {
                                        events: {
                                            click: function(e) {
                                                MM._hchart_click_hc(e,lay);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }],
                    listeners: {
                        close: function (panel, eOpts) {
                            MM.markerRemoveFeaturesBy('layerId', 'graphPointZS' + layerID);
                            MM.markerRemoveFeaturesBy('layerId', 'graphPoint' + layerID);
                        }
                    },
                    resize: function(panel, eOpts){
                        var h = Ext.getCmp(panel.idChart);
                        if(typeof h.chart.xAxis != 'undefined'){
                            var step=MM._getChartStep(panel.timeLen, panel.tickInterval);
                            h.chart.update({
                                xAxis:{
                                    labels:{
                                        step:step
                                    }
                                }
                            });
                        }
                    }
                });

                container.setIconCls(iconCls);
                MM.dataContainer.add(container);
                MM.dataContainer.setActiveTab(container);
            }
            else{
                var h = Ext.getCmp('graph' + layerID);
                h.addSeries(series,true);
                var container = h.ownerCt;
                MM.dataContainer.setActiveTab(container);
            }


        }
    }

    this._getChartStep = function(timeLen, tickInterval)
    {
        var effectiveWidth=document.documentElement.offsetWidth*(4/5);
        var textDim=7*10;
        var tickNumber=Math.floor(timeLen/tickInterval)==0 ? 1 : Math.floor(timeLen/tickInterval);
        var tickAvailable=Math.floor(effectiveWidth/textDim)==0 ? 1: Math.floor(effectiveWidth/textDim);
        var step=Math.floor(tickNumber/tickAvailable)==0 ? 1 : Math.floor(tickNumber/tickAvailable);
        return step;
    }

    this._getChartTickInterval=function(timeLen)
    {
        var tickInterval=(24 * 3600 * 1000);
        var numbOfDay=timeLen/(24 * 3600 * 1000);
        if(numbOfDay<=60){
            tickInterval=tickInterval * 1;
        }
        else if((numbOfDay>60)&&(numbOfDay<=365)){
            tickInterval=tickInterval * 7;
        }
        else{
            tickInterval=tickInterval * 30
        }
        return tickInterval;
    }

    this._findLayerByName = function(name)
    {
        var layer,myLayer = null;
        var layers = this.map.getLayers().getArray();
        for(var i in layers){
            layer = layers[i];
            if(typeof layer.getProperties().MTConfig != 'undefined'){
                if (layer.getProperties().MTConfig.name == name){
                    myLayer = layer;
                }
            }
        }
        return myLayer;
    };

    this._SZRequestParser = function(parameters,selectedGeometries,lay,idToClose,url)
    {
        Ext.getBody().mask(locale.loading + '....');
        if(url==undefined){
            url="server/za.php";
        }
        parameters["env"]=localStore.getItem('env');
        Ext.Ajax.request({
            url: url,
            timeout : timeout,
            params: parameters,
            callback: function(){
                Ext.getBody().unmask();
            },
            success: function (response, opts) {
                var res = Ext.decode(response.responseText);
                var newData = new Array();
                var fields = new Array({name:'internalID',type:'number',hideable:true});
                var original;
                var srs = MM.map.getView().getProjection().getCode();
                for (var i = 0; i < res.data.length; i++) {
                    var newDatum = {};
                    newDatum['internalID'] = i;
                    var data=res.data[i];
                    for (datum in data){
                        if(datum == 'idx'){
                            original = MM._getDataFromSelectedFeat(selectedGeometries, parameters.idfield, data[datum]);
                            for(var field in original){
                                if(i == 0) {
                                    if (typeof original[field] != 'object') {
                                        fields.push({
                                            name: field,
                                            type: typeof original[field],
                                            hideable:true
                                        });
                                    }
                                    else {
                                        fields.push({
                                            name: field,
                                            hideable:true
                                        });
                                    }
                                }
                                newDatum[field] = original[field];
                            }
                        }
                        else{
                            newDatum[datum] = data[datum];
                            if(i == 0){
                                fields.push({
                                    name: datum,
                                    type: typeof data[datum],
                                    hideable:false
                                });
                            }
                        }
                    }
                    newData.push(newDatum);
                }

                MM.baseModel.fields = fields;

                var store = new Ext.data.JsonStore({
                    storeId: 'SZStore',
                    layer: parameters.layer,
                    layerParams:parameters,
                    idfield: parameters.idfield,
                    model: MM.baseModel,
                    data: newData
                 });

                var rasterDate=(parameters.date!=null) ? " (" + parameters.date +") ": '';

                var title = locale.raster + ": " + parameters.titlePrefix +
                            rasterDate + locale.on + " " +
                            parameters.shpTitle + ' - ' + locale.zonalStatistics;

                MM._infoGrid(store, title, lay, 'zSResult',parameters.idfield);
                if(idToClose != null){
                    Ext.getCmp(idToClose).close();
                }
            },
            failure: function (response, opts) {
                console.error('Server-side failure with status code ' + response.status);
            }
        })
    };

    this._getDataFromSelectedFeat = function(selectedFeat,field,value)
    {
        toReturn = null;
        for(var i = 0; i < selectedFeat.length; i++){
            if(selectedFeat[i].get(field) == value){
                toReturn = selectedFeat[i].data;
            }
        }
        return toReturn;
    };

    this._infoGrid = function(store,title,lay,type,idfield,pixelCoor)
    {
        var toShowGraph=false;
        var layerID = lay.getProperties().MTConfig.idx;
        var baseIdContainer;
        var tBar=[];
        var iconCls='info';
        var removeMarker=true;

        var vectors = MM._getLayersByTool("SBSlave");

        var vectorsStore = Ext.create('Ext.data.Store',{
            fields: ['name','title'],
            data: vectors
        });
        if(Ext.ClassManager.isCreated('comboVector'+layerID) || (typeof Ext.getCmp('comboVector'+layerID)!='undefined')){
            Ext.getCmp('comboVector'+layerID).destroy();
        }

        var comboVector = Ext.create('Ext.form.ComboBox',{
            fieldLabel: locale.vectorForSubLayer,
            locales:['vectorForSubLayer'],
            id: 'comboVector'+layerID,
            editable: false,
            store: vectorsStore,
            queryMode: 'local',
            displayField: 'title',
            valueField: 'name',
            width: 350,
            value: vectorsStore.getAt(0)
        })

        var goIntersection = Ext.create('Ext.Button',{
            text: (config.button.text) ? locale.vectorsToIntersects : '',
            //iconCls: (config.button.icon) ? 'zonalStatistics' : '',
            textAlign: config.button.textAlign,
            iconAlign: config.button.iconAlign,
            tooltip: locale.vectorsToIntersects,
            locales: ['vectorsToIntersects','vectorsToIntersects'],
            handler: function(button) {
                //Ext.Msg.alert(locale.alert,'Work in Progress!');
                var selectedGeometries = Ext.getCmp(type+layerID).getSelection();
                if(selectedGeometries.length>0){
                    var idF= lay.getProperties().MTConfig.references.idfield;
                    var ids='';
                    for (var i in selectedGeometries){
                        ids += (i==0)? selectedGeometries[i].get(idF) : ','+selectedGeometries[i].get(idF);
                    }
                    var master=lay.getProperties().MTConfig.name;
                    var slaveName=Ext.getCmp('comboVector'+layerID).getSelection().get('name');


                    var params={
                        act: 'data',
                        idx: ids,
                        mastergeom: '',
                        master: master,
                        slavegeom: '',
                        slave: slaveName
                    }

                    if(lay.getProperties().MTConfig.type == 'GeoJSON'){
                        params.mastergeom= Ext.JSON.encode(MM._propertiesStoreData2GeoJSON(selectedGeometries,idF));
                    }

                    var slave= MM._getLayerByName(slaveName);

                    if(slave.getProperties().MTConfig.type == 'GeoJSON'){
                        var features=slave.getSource().getFeatures();
                        var featPrj=MM.format.defaultDataProjection;
                        var gj=MM.format.writeFeaturesObject(features);
                        gj.crs={
                            type: 'name',
                            properties: {
                                name: featPrj.getCode()
                            }
                        }
                        params.slavegeom=JSON.stringify(gj);
                    }

                    MM._intersectionParse(params);
                }else{
                    Ext.Msg.alert(locale.alert,locale.selectPolygons);
                }
            }
        })

        var xlsExport;

        if(lay.getProperties().MTConfig.type!="GeoJSON"){
            xlsExport={   text: (config.button.text) ? locale.exportTable : '',
                iconCls: (config.button.icon) ? 'save' : '',
                textAlign: config.button.textAlign,
                iconAlign: config.button.iconAlign,
                tooltip: locale.exportTable2,
                locales: ['exportTable','exportTable2'],
                xtype: "button",
                handler:MM.exportXls/*function(b,e){
                    var store = b.ownerCt.ownerCt.getStore();
                    var xlsUrl= store.getProxy().url;
                    var xlsParams= store.getProxy().extraParams;
                    xlsParams.mode='build_xls';
                    var link=xlsUrl+"?"+Ext.urlEncode(xlsParams);
                    window.open(link,'_blank');
                }*/
            }
        }
        else{
            xlsExport={   text: (config.button.text) ? locale.exportData : '',
                iconCls: (config.button.icon) ? 'save' : '',
                textAlign: config.button.textAlign,
                iconAlign: config.button.iconAlign,
                tooltip: locale.exportData,
                locales: ['exportData','exportData'],
                xtype: "button",
                handler:function(b,e){
                    var store = b.ownerCt.ownerCt.getStore();
                    MM._getDataForExport(store,lay.getProperties().MTConfig.title);
                }
            }
        }

        var filterWindowButton={
            text: (config.button.text) ? "filtri" : '',
            //iconCls: (config.button.icon) ? 'save' : '',
            textAlign: config.button.textAlign,
            iconAlign: config.button.iconAlign,
            tooltip: locale.exportData,
            //locales: ['exportData','exportData'],
            xtype: "button",
            handler:MM._filterWindow
        }

        tBar=[
            {   text: (config.button.text) ? locale.selectAll : '',
                iconCls: (config.button.icon) ? 'select' : '',
                textAlign: config.button.textAlign,
                iconAlign: config.button.iconAlign,
                tooltip: locale.selectAll,
                locales: ['selectAll','selectAll'],
                xtype: "button",
                handler: function(b,e){
                    var sm = b.ownerCt.ownerCt.getSelectionModel();
                    var count = b.ownerCt.ownerCt.getStore().getData().getCount();
                    if (count > 10){
                        Ext.Msg.alert(locale.alert,locale.toManyRecords);
                    }
                    else {
                        sm.selectRange(0,count-1);
                    }
                }
            },
            {   text: (config.button.text) ? locale.deselect : '',
                iconCls: (config.button.icon) ? 'deselect' : '',
                textAlign: config.button.textAlign,
                iconAlign: config.button.iconAlign,
                tooltip: locale.deselect,
                locales:['deselect','deselect'],
                xtype: "button",
                handler: function(b,e){
                    var lID = b.ownerCt.ownerCt.layerID;
                    var sm = b.ownerCt.ownerCt.getSelectionModel();
                    sm.deselectAll();
                    MM.markerRemoveFeaturesBy('layerId','gridPoint'+lID);
                }
            },
            "-",
            {   text: (config.button.text) ? locale.zoomToSelection : '',
                iconCls: (config.button.icon) ? 'zoomToExtentIcon' : '',
                textAlign: config.button.textAlign,
                iconAlign: config.button.iconAlign,
                tooltip: locale.zoomToSelection,
                locales:['zoomToSelection','zoomToSelection'],
                xtype: "button",
                handler: function(b,e){
                    var records = b.ownerCt.ownerCt.getSelection();
                    if(records.length>0){
                        MM._zoomToSelectedRow(records);
                    }
                }
            }            
        ];

        try{
            if(lay.getProperties().MTConfig.edit.editableGeometry){
                tBar.push("-");
                tBar.push({
                    text: (config.button.text) ? locale.editGeometry : '',
                    iconCls: (config.button.icon) ? 'drawTools' : '',
                    textAlign: config.button.textAlign,
                    iconAlign: config.button.iconAlign,
                    tooltip: locale.editGeometry,
                    locales: ['editGeometry','editGeometry'],
                    xtype: "button",
                    handler: function(b,e){
                        var grid=b.up('grid');
                        var layerID=grid.layerID;
                        if(grid.getSelection().length>0){
                            MM.editableGeometries(layerID, grid.getId());
                        }
                        else{
                            Ext.Msg.alert(locale.warning,locale.selectPolygons);
                        }
                    }
                });
            }
        } catch (error){
            console.info("Not ediable layer!");
        }

        tBar.push("-");
        tBar.push(xlsExport);
        tBar.push("->");

        var tools=lay.getProperties().MTConfig.tools;
        switch(type){
            case 'tsvector0':
              baseIdContainer = 'infoContainer';
              iconCls='info';
              removeMarker=true;
            break;
            case 'info':
                baseIdContainer = 'infoContainer';
                iconCls='info';
                removeMarker=true;
            break;
            case 'infoGrid':
                baseIdContainer = 'gridContainer';
                iconCls='attributeTable';

                if(tools.indexOf('SBMaster')>1){
                    tBar.push("->",comboVector,goIntersection);
                }
                removeMarker=true;
            break;
            case 'zSResult':
                if((this._getLayerByName(store.layer).getProperties().MTConfig.type=='tsraster')&&(store.layerParams.date=="")){
                    toShowGraph=true;
                }
                baseIdContainer = 'zSREsultContainer';
                var disabled = store.getCount()>1 ? false : true;
                tBar=[
                    "->",
                    {   text: (config.button.text) ? locale.exportData : '',
                        iconCls: (config.button.icon) ? 'save' : '',
                        textAlign: config.button.textAlign,
                        iconAlign: config.button.iconAlign,
                        tooltip: locale.exportData,
                        locales: ['exportData','exportData'],
                        xtype: "button",
                        handler:function(b,e){
                            var store = b.ownerCt.ownerCt.getStore();
                            MM._getDataForExport(store,title);
                        }
                    }
                ];
                var showGraph = Ext.create('Ext.Button',{
                    text: locale.showGraph,
                    locales: ['showGraph'],
                    height: 40,
                    handler: function(button){
                        MM._graph2(store);
                    }
                });
                removeMarker=false;
            break;
            case 'infoGrid2zs':
                baseIdContainer = 'gridContainer2zs';
                iconCls='attributeTable';

                //store ZSRaster
                var data = MM._getLayersByTool("ZSRaster");
                var rasters = Ext.create('Ext.data.Store', {
                    fields: ['date', 'name', 'title'],
                    data : data
                });

                //store INTData
                var vecData= MM._getLayersByTool("INTData");
                var vectorsData = Ext.create('Ext.data.Store',{
                    fields: ['date', 'name', 'title'],
                    data:vecData
                });

                if(Ext.ClassManager.isCreated('comboINTData'+layerID) || (typeof Ext.getCmp('comboINTData'+layerID)!='undefined')){
                    Ext.getCmp('comboINTData'+layerID).destroy();
                }

                //comboINTData
                var comboINTData = Ext.create('Ext.form.ComboBox', {
                    fieldLabel: locale.vectorForIntersection,
                    locales: ['vectorForIntersection'],
                    id: 'comboINTData'+layerID,
                    editable: false,
                    store: vectorsData,
                    queryMode: 'local',
                    displayField: 'title',
                    valueField: 'name',
                    labelWidth: 100,
                    width: 350,
                    value: rasters.getAt(0)
                });

                var goINTData = Ext.create('Ext.Button', {
                    text: (config.button.text) ? locale.vectorsToIntersects : '',
                    //iconCls: (config.button.icon) ? 'zonalStatistics' : '',
                    textAlign:config.button.textAlign,
                    iconAlign: config.button.iconAlign,
                    tooltip: locale.vectorsToIntersects,
                    locales: ['vectorsToIntersects','vectorsToIntersects'],
                    handler: function(button) {
                        var selectedGeometries = Ext.getCmp(type+lay.getProperties().MTConfig.idx).getSelection();
                        var selectedVector = Ext.getCmp('comboINTData'+layerID).getSelection();
                        if(selectedGeometries.length == 0){
                            Ext.Msg.alert(locale.alert,locale.selectPolygons);
                        }
                        else if(selectedVector == null){
                            Ext.Msg.alert(locale.alert,locale.selectVector);
                        }
                        else{
                            var idfield = lay.getProperties().MTConfig.references.idfield;
                            var layer = selectedVector.get('name');
                            var date = selectedVector.get('date');
                            var titlePrefix = selectedVector.get('title');
                            var feat = "";
                            var coma;
                            for(var i = 0; i < selectedGeometries.length; i++){
                                coma = (i == selectedGeometries.length - 1) ? "" : ",";
                                feat += selectedGeometries[i].get(idfield) + coma;
                            }
                            if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                                var shp = lay.getProperties().MTConfig.name;
                                var shpTitle = lay.getProperties().MTConfig.title;
                                var parameters = {
                                    layer: layer,
                                    titlePrefix: titlePrefix,
                                    date: date,
                                    shp: shp,
                                    shpTitle: shpTitle,
                                    feat: feat,
                                    idfield: idfield,
                                    srs:store.getAt(0).get('srs'),
                                    start: (getCookie('from') == null) ? '' : dateToString(new Date(getCookie('from'))),
                                    end: (getCookie('to') == null) ? '' : dateToString(new Date(getCookie('to')))
                                };

                                var idToClose = null;//button.ownerCt.id;

                                MM._SZRequestParser(parameters,selectedGeometries,lay, idToClose,"server/za_vector.php");
                            }
                            else{
                                var parameters = {
                                    layer: layer,
                                    titlePrefix: titlePrefix,
                                    date: date,
                                    shp: '',
                                    feat: feat,
                                    geom: Ext.JSON.encode(MM._propertiesStoreData2GeoJSON(selectedGeometries,idfield)),
                                    idfield: idfield,
                                    srs:store.getAt(0).get('srs'),
                                    start: (getCookie('from') == null) ? '' : dateToString(new Date(getCookie('from'))),
                                    end: (getCookie('to') == null) ? '' : dateToString(new Date(getCookie('to')))
                                };

                                var idToClose = null;

                                MM._SZRequestParser(parameters,selectedGeometries,lay, idToClose,"server/za_vector.php");
                            }
                        }
                    }
                });

                // Create the combo box, attached to the states data store
                if(Ext.ClassManager.isCreated('comboRaster'+layerID) || (typeof Ext.getCmp('comboRaster'+layerID)!='undefined')){
                    Ext.getCmp('comboRaster'+layerID).destroy();
                }

                //comboZSRaster
                var comboRaster = Ext.create('Ext.form.ComboBox', {
                    fieldLabel: locale.rasterForZonalStatistics,
                    locales: ['rasterForZonalStatistics'],
                    id: 'comboRaster'+layerID,
                    editable: false,
                    store: rasters,
                    queryMode: 'local',
                    displayField: 'title',
                    valueField: 'name',
                    width: 350,
                    value: rasters.getAt(0)
                });

                var go = Ext.create('Ext.Button', {
                    text: (config.button.text) ? locale.zonalStatistics : '',
                    iconCls: (config.button.icon) ? 'zonalStatistics' : '',
                    textAlign:config.button.textAlign,
                    iconAlign: config.button.iconAlign,
                    tooltip: locale.zonalStatistics,
                    idfield:idfield,
                    locales: ['zonalStatistics','zonalStatistics'],
                    handler: function(button) {
                        var selectedGeometries = Ext.getCmp(type+lay.getProperties().MTConfig.idx).getSelection();
                        var selectedRaster = Ext.getCmp('comboRaster'+layerID).getSelection();
                        idfield=button.idfield;
                        if(selectedGeometries.length == 0){
                            Ext.Msg.alert(locale.alert,locale.selectPolygons);
                        }
                        else if(selectedRaster == null){
                            Ext.Msg.alert(locale.alert,locale.selectRaster);
                        }
                        else{
                            if(idfield==undefined) 
                                idfield = lay.getProperties().MTConfig.references.idfield;
                            var layer = selectedRaster.get('name');
                            var date = selectedRaster.get('date');
                            var titlePrefix = selectedRaster.get('title');
                            var feat = "";
                            var coma;
                            for(var i = 0; i < selectedGeometries.length; i++){
                                coma = (i == selectedGeometries.length - 1) ? "" : ",";
                                feat += selectedGeometries[i].get(idfield) + coma;
                            }
                            if(lay.getProperties().MTConfig.type != 'GeoJSON'){
                                var shp = lay.getProperties().MTConfig.name;
                                var shpTitle = lay.getProperties().MTConfig.title;
                                var parameters = {
                                    layer: layer,
                                    titlePrefix: titlePrefix,
                                    date: date,
                                    shp: shp,
                                    shpTitle: shpTitle,
                                    feat: feat,
                                    idfield: idfield,
                                    srs:store.getAt(0).get('srs'),
                                    start: (getCookie('from') == null) ? '' : dateToString(new Date(getCookie('from'))),
                                    end: (getCookie('to') == null) ? '' : dateToString(new Date(getCookie('to')))
                                };

                                var idToClose = null;//button.ownerCt.id;

                                MM._SZRequestParser(parameters,selectedGeometries,lay, idToClose);
                            }
                            else{
                                var parameters = {
                                    layer: layer,
                                    titlePrefix: titlePrefix,
                                    date: date,
                                    shp: '',
                                    feat: feat,
                                    geom: Ext.JSON.encode(MM._propertiesStoreData2GeoJSON(selectedGeometries,idfield)),
                                    idfield: idfield,
                                    srs:store.getAt(0).get('srs'),
                                    start: (getCookie('from') == null) ? '' : dateToString(new Date(getCookie('from'))),
                                    end: (getCookie('to') == null) ? '' : dateToString(new Date(getCookie('to')))
                                };

                                var idToClose = null;

                                MM._SZRequestParser(parameters,selectedGeometries,lay, idToClose);
                            }
                        }
                    }
                });

                tBar.push("->");

                if(tools.indexOf('SBMaster')>1){
                    tBar.push(comboVector,goIntersection,'-');
                }

                if(data.length>0){
                    tBar.push(comboRaster,go);
                }

                if(vecData.length>0){
                    tBar.push("-");
                    tBar.push(comboINTData,goINTData);
                }

                removeMarker=true;
            break;
        }

        if(type=='info' && config.infoInWindow){
            var infoConfig={
                store:store,
                title:title,
                lay:lay,
                layerID:layerID,
                pixelCoor:pixelCoor
            }
            if(lay.getProperties().MTConfig.toolActions != undefined && lay.getProperties().MTConfig.toolActions.info!=undefined){
                store.on('load',function(thisStore, records, successful, operation, eOpts ){
                    if(successful){
                        plugins_dispatcher(lay.getProperties().MTConfig.toolActions.info, lay.getProperties().MTConfig.name, records[0], infoConfig);
                    }else{
                        if(Ext.getCmp('infoWindow'+infoConfig.layerID)!=undefined){
                            Ext.getCmp('infoWindow'+infoConfig.layerID).destroy();
                        }
                        Ext.Msg.alert(locale.info,locale.noValueForPoint);
                    }
                });
            }
            else{
                store.on('load',function(thisStore, records, successful, operation, eOpts ){
                    if(successful){
                        MM._infoWindow(infoConfig)
                    }else{
                        if(Ext.getCmp('infoWindow'+infoConfig.layerID)!=undefined){
                            Ext.getCmp('infoWindow'+infoConfig.layerID).destroy();
                        }
                        Ext.Msg.alert(locale.info,locale.noValueForPoint);
                    }
                });
            }
        } 
        else {
            if(this.dataContainer!=null) {
                if(typeof Ext.getCmp(baseIdContainer+layerID) == 'undefined'){
                    this._createGridContainer(baseIdContainer, layerID, title, removeMarker);
                }
                var container = Ext.getCmp(baseIdContainer+layerID);

                (container.items.items.length > 0) ? container.removeAll() : null;

                //var columns = new Array();
                var fields = store.model.fields;
                var gridOptions=lay.getProperties().MTConfig.grid;
                var columns=this._columnParse(gridOptions,fields,type);
                var editor=this._checkColumnEditable(gridOptions,fields,type,lay);
                var deleteField=this._checkColumnDelete(gridOptions,fields,type,lay);
                if((type=='infoGrid')||(type=='infoGrid2zs')){
                    if(lay.getProperties().MTConfig.actioncolumn!=undefined || editor.length>0){
                        var actioncolumn=lay.getProperties().MTConfig.actioncolumn;
                        var items=[];
                        if(editor.length>0){
                            items.push({
                                iconCls: 'drawTools',
                                tooltip: locale.modify,
                                handler: function(grid, rowIndex, colIndex, item, eVnt, record) {
                                        MM._columnEditableForm(editor,record,lay,grid);
                                }
                            });
                        }
                        if(deleteField.length>0){
                            items.push({
                                iconCls: 'delete',
                                tooltip: locale.delete,
                                handler: function(grid, rowIndex, colIndex, item, eVnt, record) {
                                    Ext.Msg.show({
                                        title:locale.info,
                                        locales:['info'],
                                        message: locale.removeRecord,
                                        buttons: Ext.Msg.YESNO,
                                        icon: Ext.Msg.QUESTION,
                                        fn: function(btn) {
                                            if (btn === 'yes') {
                                                var params={
                                                    mode:'update',
                                                    layer_name:lay.getProperties().MTConfig.name,
                                                    fidfield:record.get(lay.getProperties().MTConfig.references.fidfield)
                                                };
                                                params[deleteField[0]["dataIndex"]]=true;
                                                params['env']=localStore.getItem('env');
                                                Ext.Ajax.request({
                                                    url: "server/reqx.php",
                                                    timeout : timeout,
                                                    params: params,
                                                    callback: function(){
                                                        Ext.getBody().unmask();
                                                    },
                                                    success: function (res, opts) {
                                                        var response=Ext.JSON.decode(res.responseText);
                                                        if(response.success){
                                                            grid.getStore().reload();
                                                            var now=new Date;
                                                            lay.getSource().updateParams({"time":now.toISOString()});
                                                            MM.markerRemoveFeaturesBy('layerId','gridPoint'+lay.getProperties().MTConfig.idx);
                                                            //Ext.getCmp('MTEModifyWin').close();
                                                            Ext.Msg.alert('Info','Eliminazione Avvenuta con successo');
                                                        }
                                                    },
                                                    failure: function (response, opts) {
                                                        console.error('Server-side failure with status code ' + response.status);
                                                    }
                                                });
                                            } else {

                                            }
                                        }
                                    });
                                }
                            });
                        }
                        if(lay.getProperties().MTConfig.actioncolumn!=undefined){
                            for(var k=0;k<actioncolumn.length;k++){
                                items.push({
                                    iconCls: (actioncolumn[k].icon=='') ? 'default_icon' : actioncolumn[k].icon+'_icon',
                                    tooltip: locale._TR([actioncolumn[k].title]),
                                    actionInfo:actioncolumn[k].action,
                                    layerName:lay.getProperties().MTConfig.name,
                                    handler: function(grid, rowIndex, colIndex, item, eVnt, record) {
                                        //var rec = grid.getStore().getAt(rowIndex);
                                        var custom={refreshStore:grid.store};
                                        plugins_dispatcher(item.actionInfo,item.layerName,record.data,custom);
                                    }
                                });
                            }
                        }
                        if(items.length>0){
                            var ac={
                                text:locale.actions,
                                locales:['actions'],
                                xtype:'actioncolumn',
                                width:50,
                                items: items,
                            };
                            columns.push(ac);
                        }
                    }
                    if(lay.getProperties().MTConfig.toolbar!=undefined){
                      var layTb=lay.getProperties().MTConfig.toolbar;
                      for (var k=0;k<layTb.length;k++){
                        var layTbButton=
                          {   text: layTb[k].title,
                              iconCls: (layTb[k].icon=='') ? 'default_icon' : layTb[k].icon+'_icon',
                              textAlign: config.button.textAlign,
                              iconAlign: config.button.iconAlign,
                              tooltip: layTb[k].title,
                              xtype: "button",
                              actionInfo: layTb[k].action,
                              layerName:lay.getProperties().MTConfig.name,
                              handler: function(b,e){
                                var store=b.up('grid').getStore();
                                var meta=store.getProxy().getReader().metaData;
                                var custom={refreshStore:store};
                                plugins_dispatcher(b.actionInfo,b.layerName,meta,custom);
                              }
                          }
                       tBar.push(layTbButton);
                      }
                    }
                }
                else if(type=='tsvector0'){
                  if(lay.getProperties().MTConfig.tsactioncolumn!=undefined){
                    var actioncolumn=lay.getProperties().MTConfig.tsactioncolumn;
                    var items=[];
                    for(var k=0;k<actioncolumn.length;k++){
                      items.push({
                          iconCls: (actioncolumn[k].icon=='') ? 'default_icon' : actioncolumn[k].icon+'_icon',
                          tooltip: locale._TR(actioncolumn[k].title),
                          actionInfo:actioncolumn[k].action,
                          layerName:lay.getProperties().MTConfig.name,
                          handler: function(grid, rowIndex, colIndex, item, eVnt, record) {
                              //var rec = grid.getStore().getAt(rowIndex);
                              var custom={refreshStore:grid.store};
                              plugins_dispatcher(item.actionInfo,item.layerName,record.data,custom);
                          }
                      });
                    }
                    var ac={
                        text:'Azioni',
                        xtype:'actioncolumn',
                        width:50,
                        items: items,
                    };
                    columns.push(ac);
                  }
                  if(lay.getProperties().MTConfig.tstoolbar!=undefined){
                    var layTb=lay.getProperties().MTConfig.tstoolbar;
                    for (var k=0;k<layTb.length;k++){
                      var layTbButton=
                        {   text: layTb[k].title,
                            iconCls: (layTb[k].icon=='') ? 'default_icon' : layTb[k].icon+'_icon',
                            textAlign: config.button.textAlign,
                            iconAlign: config.button.iconAlign,
                            tooltip: layTb[k].title,
                            xtype: "button",
                            actionInfo: layTb[k].action,
                            layerName:lay.getProperties().MTConfig.name,
                            handler: function(b,e){
                              var store=b.up('grid').getStore();
                              var meta=store.getProxy().getReader().metaData;
                              var custom={refreshStore:store};
                              plugins_dispatcher(b.actionInfo,b.layerName,meta,custom);
                            }
                        }
                     tBar.push(layTbButton);
                    }
                  }
                }

                var bbar={};

                if(config.usepaging){
                    bbar={
                        xtype: 'pagingtoolbar',
                        store:store,
                        displayInfo: true,
                        displayMsg: 'Displaying topics {0} - {1} of {2}',
                        emptyMsg: "No topics to display"
                    }
                }

                var grid = Ext.create('Ext.grid.Panel', {
                    id : type+lay.getProperties().MTConfig.idx,
                    layerID : layerID,
                    pixelCoor: pixelCoor,  //TODO colore fisso selezionabile
                    //plugins: 'gridfilters',
                    autoDestroy : true,
                    //store : store,
                    columns : columns,
                    forceFit : true,
                    flex: 1,
                    layout : 'fit',
                    scrollable:true,
                    plugins: {
                        gridfilterbar:true
                    },
                    selModel:{
                        mode: "MULTI",
                        pruneRemoved: false
                    },
                    tbar:tBar,

                    bbar: bbar,

                    listeners:{
                        select: function(rowModel, record, index, eOpts ){
                            MM._gridInfoShowMarker(rowModel.getCount(), record, lay, pixelCoor);
                        },
                        rowdblclick: function( table, record, tr, rowIndex, e, eOpts ){
                            var records=[record];
                            MM._zoomToSelectedRow(records);
                        }
                    }
                });

                if(type == 'info'){
                    store.on('load',function(thisStore, records, successful, operation, eOpts ){
                        if(successful){
                            grid.getSelectionModel().select(0);
                            grid.getView().focusRow(grid.getStore().getAt(0));
                        }else{
                            Ext.Msg.alert(locale.info,locale.noValueForPoint);
                        }
                    })
                }

                grid.on('beforerender',function(grid){
                    grid.setStore(store);
                })

                container.setTitle(title);
                container.add(grid);
                if((type == 'zSResult')&&((lay.getProperties().MTConfig.type=='tsraster')||(toShowGraph))) {
                    container.add(showGraph);
                }

                container.setTitle(title);
                container.setIconCls(iconCls);
                MM.dataContainer.up('panel').collapsed ? MM.dataContainer.up('panel').expand() : null;
                MM.dataContainer.setActiveTab(container);
            }
            else{
                console.info('Define grid container');
            }
        }
    };

    this.editableGeometries=function(layerID,gridID)
    {
        var editableFeatures=[];
        if(MM.markerLayer.getSource().getFeatures().length>0){
            for(var i in MM.markerLayer.getSource().getFeatures()){
                if(MM.markerLayer.getSource().getFeatures()[i].getProperties().layerId=='gridPoint'+layerID){
                    editableFeatures.push(MM.markerLayer.getSource().getFeatures()[i]);
                }
            }
        }

        var editableVector = new ol.layer.Vector({
            source: new ol.source.Vector({features:new ol.Collection(editableFeatures)}),
            zIndex: MM.HzIndex-1,
            style: new ol.style.Style({
                fill: new ol.style.Fill({
                    color: 'rgba(37, 150, 190, 0.7)'
                }),
                stroke: new ol.style.Stroke({
                    color: '#2596be',
                    width: 2
                }),
                image: new ol.style.Circle({
                    radius: 7,
                    fill: new ol.style.Fill({
                        color: '#2596be'
                    })
                })
            }),
            MTConfig: {
                group: "special",
                groupTitle: locale.special,
                idx: 'editable'+layerID,
                name: "editableLayer",
                title: locale.measure,
                type: 'tmpLayer',
                zIndex:MM.HzIndex-1
            }
        });

        var select = new ol.interaction.Select({
            layers:[editableVector]
        });

        var modify =new ol.interaction.Modify({
            features:select.getFeatures()
        });

        var snap = new ol.interaction.Snap({
            source:editableVector.getSource()
        });

        MM.map.addLayer(editableVector);

        MM.map.addInteraction(select);

        MM.map.addInteraction(modify);

        MM.map.addInteraction(snap);

        MM.lockForEditing(true,gridID);

        Ext.create('Ext.window.Window', {
            title:'Modifying',
            layerID:layerID,
            width: 110,
            height: 75,
            closable: false,
            maximizable: false,
            collapsible: false,
            constrain: true,
            layout: 'fit',
            scrollable: true,
            gridID:gridID,
            x:100,
            y:200,
            //alwaysOnTop:true,
            tbar:[{
                text:locale.stopModify,
                tooltip:locale.stopModify,
                layerID:layerID,
                locales:['stopModify','stopModify'],
                handler:function(btn,eOpts){
                    try{
                        var features=editableVector.getSource().getFeatures();
                        var writer = new ol.format.GeoJSON();
                        var geoJsonStr = writer.writeFeatures(features);
                        var layerName=MM._getLayerByIdx(btn.layerID).getProperties().MTConfig.name;
                        
                        var params={
                            mode:'vectorupdatemulti',
                            env:localStore.getItem('env'),
                            features:geoJsonStr,
                            layer_name:layerName
                        };

                        Ext.Msg.show({
                            title:locale.info,
                            message: locale.saveChanges,
                            buttons: Ext.Msg.YESNOCANCEL,
                            icon: Ext.Msg.QUESTION,
                            fn: function(wbtn) {
                                if (wbtn === 'yes') {
                                    var success=false;
                                    var error;

                                    Ext.Ajax.request({
                                        async: false,
                                        timeout: timeout,
                                        params: params,
                                        url: "server/req.php",
                                        success: function (response, opts) {
                                            var res = Ext.decode(response.responseText);
                                            if(res.success){
                                                success=true;
                                            }
                                            else{
                                                success=false;
                                                error=res.errors.reason;
                                            }
                                        },
                                        failure: function (response, opts) {
                                            success=true;
                                            error='server-side failure with status code ' + response.status;
                                        }
                                    });

                                    if(success){
                                        //dopo la risposta del server
                                        MM.map.removeInteraction(select);
                                        MM.map.removeInteraction(modify);
                                        MM.map.removeInteraction(snap);
                                        editableVector.setVisible(false);
                                        MM.map.removeLayer(editableVector);
                                        MM.lockForEditing(false,gridID);
                                        btn.up('window').close();
                                    }
                                    else{
                                        Ext.Msg.alert(locale.warning,error);
                                    }

                                } else if (wbtn === 'no') {
                                    MM.map.removeInteraction(select);
                                    MM.map.removeInteraction(modify);
                                    MM.map.removeInteraction(snap);
                                    editableVector.setVisible(false);
                                    MM.map.removeLayer(editableVector);
                                    MM.lockForEditing(false,gridID);
                                    btn.up('window').close()
                                } else {
                                    
                                }
                            }
                        });
                    }
                    catch(error){
                        console.info(error);
                    }
                    
                }
            }],
            items: []
        }).show();
    }

    this.lockForEditing=function(lock,gridID)
    {
        try{
            if(gridID!=undefined){
                var grid=Ext.getCmp(gridID);
                var lid=grid.layerID;
                var lay=MM._getLayerByIdx(lid);
                lay.setVisible(!lock);
            }
            if(config.layout.infosInSouth){
                var regionIds=['north','outerwest',outersouthIds[0],'outereast','mapToolBar'];
                if(!Ext.getCmp(outersouthIds[2]).detach){
                    Ext.getCmp(outersouthIds[2]).handler();
                }
            }
            else{
                var regionIds=['north','outerwest',outersouthIds_[0],'outereast','mapToolBar'];
                if(!Ext.getCmp(outersouthIds_[2]).detach){
                    Ext.getCmp(outersouthIds_[2]).handler();
                }
            }
            /*if(!Ext.getCmp('outereast').getCollapsed()){
                Ext.getCmp('outereast').collapse();
            }*/
            for(var i in regionIds){
                if((regionIds[i]!='mapToolBar')&&(regionIds[i]!='west')&&(!Ext.getCmp(regionIds[i]).getCollapsed())){
                    if(!Ext.getCmp(regionIds[i]).isHidden()){
                        Ext.getCmp(regionIds[i]).collapse();
                    }
                }
                Ext.getCmp(regionIds[i]).setDisabled(lock);
            }
            if(!lock){
                if(config.layout.infosInSouth){
                    Ext.getCmp(outersouthIds[0]).setCollapsed(false);
                }
                else{
                    Ext.getCmp(outersouthIds_[0]).setCollapsed(false);
                }
                Ext.getCmp('outerwest').setCollapsed(false);
                var now=new Date();
                lay.getSource().updateParams({"time":now.toISOString()});
                grid.getStore().reload()
            }            
        }
        catch(error){
            console.error(error);
        }
    }

    this.exportXls=function(b,e)
    {
        var ff=[],ss=[];
        var store=b.ownerCt.ownerCt.getStore();
        var proxy=store.getProxy();
        var url= proxy.getUrl();
        var sorterers= store.getSorters().items;
        var filters=store.getFilters().items;
        var params=Object.assign({},proxy.getExtraParams());

        params.mode='build_xls';

        if (filters.length>0){
            for(var i in filters){
                ff.push({
                    value:filters[i].getValue(),
                    property:filters[i].getProperty(),
                    operator:filters[i].getOperator(),
                });
            }
            params.filter=Ext.JSON.encode(ff);
        }

        if(sorterers.length>0){
            for(var i in sorterers){
                ss.push({
                    property:sorterers[i].getProperty(),
                    direction: sorterers[i].getDirection()
                })
            }
            params.sort=Ext.JSON.encode(ss);
        }

        url+='?';
        for (var i in params){
            url+=i+'='+params[i]+'&';
        }
        window.open(url,'_blank');
    }

    this._filterWindow=function(b,e){
        var ff=[];
        var grid = b.up('panel');
        var columns = grid.getColumns();
        var items=[];
        for(var i in columns){
            if(columns[i].text!=locale.actions){
                if(!columns[i].isHidden()){
                    var filter=columns[i].getFilterType();
                    if(filter){
                        ff.push({
                            columnIdx:i,
                            text:columns[i].text,
                            dataIndex:filter.dataIndex,
                            isFirstInstance:filter.isFirstInstance,
                            operator:filter.operator,
                            operators:filter.operators,
                            type:filter.type,
                            value:filter.value
                        });
                    }

                    var opts=[];
                    for(var j in filter.operators){
                        opts.push({
                            operator: filter.operators[j]
                        })
                    }

                    var valueType='textfield'
                    valueItem={
                        xtype: valueType,
                        id: 'filterValue_'+filter.dataIndex,
                        name: filter.dataIndex,
                        value:filter.value,
                        disabled:true,
                    }
                    switch(filter.type){
                        case 'boolean':
                            valueItem={
                                xtype: 'combobox',
                                fieldLabel: null,
                                name: filter.dataIndex,
                                id: 'filterValue_'+filter.dataIndex,
                                enforceMaxLength: true,
                                typeAhead: true,
                                queryMode: 'local',
                                valueField:'boolValue',
                                displayField:'boolName',
                                store:new Ext.data.Store({
                                    field:[
                                        {   name:'boolName',
                                            type:'string'
                                        },
                                        {   name:'boolValue',
                                            type: 'integer'
                                        }
                                    ],
                                    data: [
                                        {boolName:'Yes', boolValue:1},
                                        {boolName:'No', boolValue:1}
                                    ]
                                }),
                                disabled:true,
                            }
                            break;
                        case 'date':
                            valueType='datefield',
                            valueItem={
                                xtype: valueType,
                                id: 'filterValue_'+filter.dataIndex,
                                name: filter.dataIndex,
                                value:filter.value,
                                disabled:true,
                            }
                            break;
                        case 'list':
                            break;
                        case 'number':
                            valueType='numberfield';
                            valueItem={
                                xtype: valueType,
                                id: 'filterValue_'+filter.dataIndex,
                                name: filter.dataIndex,
                                value:filter.value,
                                disabled:true,
                            }
                            break;
                        default:
                            break;
                    }

                    items.push({
                        xtype: 'container',
                        layout: 'hbox',
                        margin: '5',
                        items:[
                            {   xtype: 'combobox',
                                fieldLabel:columns[i].text,
                                name: 'MTEFilterOperator_'+filter.dataIndex,
                                id:'operator_combo_'+i,
                                idCon:'filterValue_'+filter.dataIndex,
                                enforceMaxLength: true,
                                typeAhead: true,
                                queryMode: 'local',
                                valueField:'operator',
                                displayField:'operator',
                                store:new Ext.data.Store({
                                    model: 'filterWindowModel',
                                    data: opts
                                }),
                                listeners:{
                                    select:function(combo, record, eOpts){
                                        Ext.getCmp(combo.idCon).setDisabled(false);
                                    }
                                }
                            },
                            valueItem
                        ]
                    });
                }
            }
        }

        var form=new Ext.form.Panel({
            frame: true,
            items: items,
            scrollable:true,
            ff:ff,
            fColumns:columns,
            buttons:[
                {   text:locale.close,
                    localse:['close'],
                    handler:function(btn,eopts){
                        btn.up('window').close();
                    }
                },
                {   text:locale.cancel,
                    localse:['cancel'],
                    handler:function(btn,eopts){
                        var form=btn.up('form');
                        var values=form.getValues();
                        var filters=form.ff;
                        var fColumns=form.fColumns;
                        for(var i in fColumns){
                            if(typeof fColumns[i].getFilterType().getField().setValue =='function'){
                                fColumns[i].getFilterType().getField().setValue(null);
                            }
                        }
                        form.reset();
                        for(var i in filter){
                            if(filters[i]!=undefined){
                                if(filters[i].dataIndex!=undefined){
                                    Ext.getCmp('filterValue_'+filters[i].dataIndex).setDisabled(true);
                                }
                            }
                        }
                    }
                },
                {   text: locale.apply,
                    locales:['apply'],
                    handler:function(btn,eopts){
                        var form=btn.up('form');
                        var values=form.getValues();
                        var filters=form.ff;
                        var fColumns=form.fColumns;
                        for(var i in values){
                            if(i.split('_')[0]!='MTEFilterOperator'){
                                if(values[i]!=''){
                                    for(var j in filters){
                                        if(filters[j].dataIndex==i){
                                            fColumns[filters[j].columnIdx].getFilterType().setOperator(values["MTEFilterOperator_"+i]);
                                            fColumns[filters[j].columnIdx].getFilterType().getField().setValue(values[i]);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            ]
        });

        Ext.create('Ext.window.Window',{
            title: locale.filters+' '+b.up('form').getTitle(),
            height: (120+(50*items.length))<=500?(120+(60*items.length)):500,
            width: 480,
            layout: 'fit',
            items: form,
            scrollable:true
        }).show();
    }

    this._checkColumnEditable=function(gridOptions,fields,type,lay){
        var data=[];
        if(gridOptions!=null){
            for(var i in gridOptions.fields){
                if(gridOptions.fields[i].editable!=undefined){
                    if(gridOptions.fields[i].editable){
                        for(var j in fields){
                            if(gridOptions.fields[i].dataIndex!=lay.getProperties().MTConfig.fidfield && gridOptions.fields[i].dataIndex!=lay.getProperties().MTConfig.references.idfield){
                                if(gridOptions.fields[i].dataIndex==fields[j].name){
                                    var editMode = (gridOptions.fields[i].editMode!=undefined)? editMode=gridOptions.fields[i].editMode : null;
                                    var extras= (gridOptions.fields[i].extras!=undefined)? extras=gridOptions.fields[i].extras : null;
                                    data.push({
                                        text:gridOptions.fields[i].text,
                                        dataIndex:gridOptions.fields[i].dataIndex,
                                        type:fields[j].type,
                                        editMode:editMode,
                                        extras:extras
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }

        return data;
    }

    this._checkColumnDelete=function(gridOptions,fields,type,lay){
        var data=[];
        if(gridOptions!=null){
            for(var i in gridOptions.fields){
                if(gridOptions.fields[i].delfield!=undefined){
                    if(gridOptions.fields[i].delfield){
                        for(var j in fields){
                            if(gridOptions.fields[i].dataIndex!=lay.getProperties().MTConfig.fidfield && gridOptions.fields[i].dataIndex!=lay.getProperties().MTConfig.references.idfield){
                                if(gridOptions.fields[i].dataIndex==fields[j].name){
                                    data.push({text:gridOptions.fields[i].text,dataIndex:gridOptions.fields[i].dataIndex,type:fields[j].type});
                                }
                            }
                        }
                    }
                }
            }
        }

        return data;
    }

    this._columnEditableForm=function(config,record,lay,grid){
        if(Ext.getCmp('MTEModifyWin')!=undefined){
            Ext.getCmp('MTEModifyWin').close();
        }
        var formItems=[];
        for (var i in config){
            var fi={
                //allowBlank:false,  TODO aggiungere tutti i parametri extjs possibili
                fieldLabel:config[i].text,
                name:config[i].dataIndex,
                value:record.get(config[i].dataIndex)
            }
            if(config[i].editMode==null){
                switch(config[i].type){
                    case 'number':
                        //fi.format='000.00';
                        fi.decimalSeparator='.';
                        fi.decimalPrecision=2;
                        fi.submitLocaleSeparator=false,
                        fi.xtype='numberfield';
                    break;
                    case 'int':
                    case 'integer':
                        fi.xtype='numberfield';
                        //fi.format='0';
                        fi.decimalPrecision=0;
                    break;
                    case 'boolean':
                        fi.xtype='checkbox';
                        fi.inputValue=1;
                        fi.uncheckedValue=0;
                    break;
                    case 'date':
                        fi.format='Y-m-d';
                        fi.xtype='datefield';
                    break;
                    default:
                        fi.xtype='textfield';
                    break;
                }
            }
            else if(config[i].editMode=='readOnly'){
                switch(config[i].type){
                    case 'number':
                        //fi.format='000.00';
                        fi.decimalSeparator='.';
                        fi.decimalPrecision=2;
                        fi.submitLocaleSeparator=false,
                        fi.xtype='numberfield';
                    break;
                    case 'int':
                    case 'integer':
                        fi.xtype='numberfield';
                        //fi.format='0';
                        fi.decimalPrecision=0;
                    break;
                    case 'boolean':
                        fi.xtype='checkbox';
                        fi.inputValue=1;
                        fi.uncheckedValue=0;
                    break;
                    case 'date':
                        fi.format='Y-m-d';
                        fi.xtype='datefield';
                    break;
                    default:
                        fi.xtype='textfield';
                    break;
                }
                fi.readOnly=true;
                fi.submitValue=false;
            }
            else{

                fi.store=new Ext.data.Store({
                    //storeId: idStore,
                    autoDestroy: true,
                    autoLoad: true,
                    model: "comboModel",
                    proxy: {
                        type: 'ajax',
                        url: 'server/req.php',
                        extraParams: {
                            mode:'vectorcombo',
                            dataindex: config[i].dataIndex,
                            env:localStore.getItem('env')
                        },
                        reader: {
                            rootProperty: 'data',
                            totalProperty: 'totaldata'
                        }
                    }
                });

                fi.xtype=config[i].editMode;
                fi.displayField= 'name';
                fi.valueField= 'id';
                fi.queryMode= 'local';
                //fi.value=record.get(config[i].dataIndex.split("_")[0]+"_id");
                fi.name=config[i].dataIndex.substring(0,config[i].dataIndex.lastIndexOf('_'))+'_id';
                fi.value=record.get(fi.name);
                //fi.name=config[i].dataIndex.split("_")[0]+"_id",
            }

            if(config[i].extras!=null){
                var extras=config[i].extras;
                for(var j in extras){
                    fi[j]=extras[j];
                }
            }

            formItems.push(fi);
        }

        var form={
            xtype:'form',
            bodyPaddig:10,
            url:"server/reqx.php",
            baseParams:{
                mode:'update',
                layer_name:lay.getProperties().MTConfig.name,
                fidfield:record.get(lay.getProperties().MTConfig.references.fidfield),
                env:localStore.getItem('env')
            },
            scrollable:true,
            frame:true,
            defaults: {
                anchor: '100%',
                labelWidth: 120
            },
            items:formItems,
            buttons: [
                {   text: 'Salva',
                    handler:function(btn,eOpt){
                        var form=btn.up('form');
                        if(form.isValid()){
                            form.submit({
                                success: function(form, action) {
                                    var resp=action.result;
                                    if(resp.success){
                                        grid.getStore().reload();
                                        var now=new Date;
                                        lay.getSource().updateParams({"time":now.toISOString()});
                                        MM.markerRemoveFeaturesBy('layerId','gridPoint'+lay.getProperties().MTConfig.idx);
                                        Ext.getCmp('MTEModifyWin').close();
                                        Ext.Msg.alert('Info','Modifica Avvenuta con successo');
                                    }
                                },
                                failure: function(form, action) {
                                    switch (action.failureType) {
                                        case Ext.form.action.Action.CLIENT_INVALID:
                                            Ext.Msg.alert('Failure', 'Form fields may not be submitted with invalid values');
                                            break;
                                        case Ext.form.action.Action.CONNECT_FAILURE:
                                            Ext.Msg.alert('Failure', 'Ajax communication failed');
                                            break;
                                        case Ext.form.action.Action.SERVER_INVALID:
                                           Ext.Msg.alert('Failure', action.result.msg);
                                   }
                                }
                            });
                        }
                    }
                },
                { text: 'Cancella',handler:function(btn,eOpt){btn.up('window').close();} }
            ]
        }

        Ext.create('Ext.window.Window',{
            id:'MTEModifyWin',
            title: locale.modify+' '+locale.attributeTable+' ('+lay.getProperties().MTConfig.title+')',
            width:400,
            height:50*(config.length+1),
            layout:'fit',
            items:form
        }).show();
    }

    this._serializer= function(config){
        return {value:config.value,property:config.property,operator:this.getOperator()}
    }

    this._gridInfoShowMarker=function(rowModel, record, lay, pixelCoor)
    {
        var geometryExist=true;
        var srs = MM.map.getView().getProjection().getCode();
        if(record!=null){
            if (typeof record.get('geometry') != 'undefined') {
                var coor = record.get('geometry').coordinates;
                var geometryType = record.get('geometry').type;
                var srs = record.get('srs');
            }
            else {
                if(pixelCoor!=null){
                    var coor = pixelCoor;
                    var geometryType = 'Point';
                    var srs = MM.map.getView().getProjection().getCode();
                }
                else{
                    geometryExist=false;
                } //possibili record senza geometrie
            }
        }
        else {
            if(pixelCoor!=null){
                var coor = pixelCoor;
                var geometryType = 'Point';
                var srs = MM.map.getView().getProjection().getCode();
            }
            else{
                geometryExist=false;
            } //possibili record senza geometrie
        }
        if(/*rowModel.getCount()*/ rowModel == 1){
            MM.markerRemoveFeaturesBy('layerId', 'gridPoint'+lay.getProperties().MTConfig.idx);
        }

        var featLength = MM.markerLayer.getSource().getFeatures().length;
        var colorLength = config.graph.colors.length;
        var color;

        if((config.selectedFeatureColor!=undefined) || (config.selectedFeatureColor!=null)){
            color=config.selectedFeatureColor;
        }
        else{
            color = config.graph.colors[featLength % colorLength];
        }

        if(geometryExist & record !=null){
            var featIdValue;
            try{
                var layerIdfld=lay.getProperties().MTConfig.references.idfield;
                featIdValue=record.get(layerIdfld);
            }
            catch(error){
                console.info('No vector layer or idfield not setted!');
                console.info(error);
            }
            MM.setMarker(geometryType, coor, srs, featLength, color, 'gridPoint' + lay.getProperties().MTConfig.idx,'infoGrid',undefined,featIdValue);
        }
        else{
            //Ext.Msg.alert(locale.alert, locale.noGeometry);
        }

        return {color:color,number:featLength, coor, srs, geometryType};
    }

    this._infoWindow=function(mconfig)
    {
        var winMode='single';
        if(typeof config.infoInWindow!='undefined'){
            if(config.infoInWindow){
                if(typeof config.infoMultiLayer!='undefined'){
                    if(config.infoMultiLayer){
                        winMode='multi';
                    }
                }
            }
        }
        var id='infoWindow'+mconfig.layerID;
        var store=mconfig.store;
        if(Ext.getCmp(id)!=undefined){
            Ext.getCmp(id).destroy();
        }

        var fields = store.model.fields;
        var gridOptions=mconfig.lay.getProperties().MTConfig.grid;
        var columns=this._columnParse(gridOptions,fields,'info');
        var infoMarker=this._gridInfoShowMarker(1, store.getAt(0), mconfig.lay, mconfig.pixelCoor);
        var infoWinHeight=125;
        var html='<table class="info-table">';
        var nRow=0;
        for(var i=0; i<store.getCount(); i++){
            var record=store.getAt(i).data;
            var newTitle=mconfig.lay.getProperties().MTConfig.title;
            if(mconfig.lay.getProperties().MTConfig.type=='tsraster'){
                newTitle=mconfig.lay.getProperties().MTConfig.titlePrefix+' ('+mconfig.lay.getProperties().MTConfig.date+')';
            }
            html+="<thead><tr style='background-color:"+infoMarker.color+" !important;'><th colspan='2'>"+infoMarker.number+" - "+newTitle+"</th></tr></thead>";
            html+="<tbody>";
            for(var j in record){
                for (var k in columns){
                    if(j==columns[k].dataIndex){
                        var value=record[j];
                        if(columns[k].hidden){}
						else{
							switch(columns[k].xtype){
								case 'numbercolumn':
									value=Ext.util.Format.number(value,columns[k].format);
								break;
								case 'datecolumn':
									value=Ext.util.Format.date(value,columns[k].format)
								break;
								default:
									value=value;
								break;
							}
							var txt=(columns[k].text=='GRAY_INDEX')?'PIXEL VALUE':columns[k].text;
							html+=((k+1)%2)==0?'<tr class="active-row>':"<tr>";
							html+='<td>'+txt+'</td><td>'+value+'</td></tr>';
							nRow++;
						}
                    }
                }
            }
        }
        infoWinHeight=infoWinHeight+(42*nRow);
        html+='</tbody></table>';

        var infoWinConfig={
            bbar:[
                "->",
                {   text:locale.zoomToSelection,
                    locales:['zoomToSelection'],
                    iconCls:'fas fa-search-location',
                    records:[store.getAt(0)],
                    infoMarker:infoMarker,
                    handler:function(btn,eOpts){
                        if(btn.infoMarker.geometryType=='Point'){
                            MM.map.getView().setCenter(btn.infoMarker.coor);
                            MM.map.getView().setZoom(16);
                        }
                        else{
                            MM._zoomToSelectedRow(btn.records);
                        }
                    }
                }
            ],

            iconCls:'info',
            id:id,
            height: (infoWinHeight>335)?335:infoWinHeight,
            //width: 400,
            layout: 'fit',
            items: {  // Let's put an empty grid in just to illustrate fit layout
                xtype: 'panel',
                scrollable:true,
                border: false,
                html:html
            },
            listeners:{
                close: function(panel,eOpts){
                    MM.markerRemoveFeaturesBy('layerId','gridPoint'+mconfig.layerID);
                },
                destroy:function(){
                    MM.markerRemoveFeaturesBy('layerId','gridPoint'+mconfig.layerID)
                }
            }
        }

        if(Ext.WindowManager.getActive()!=undefined){
            var activeWin=Ext.WindowManager.getActive();
            if(activeWin.getId()!="timeNavigator"){
                infoWinConfig.x=activeWin.getX()+20;
                infoWinConfig.y=activeWin.getY()+20;
            }
        }

        if(typeof winMode=='undefined' || winMode=='single'){
            infoWinConfig.width=400;
            infoWinConfig.title=locale.info;
            this._infoSingleWindowContainer(infoWinConfig);
        }
        else{
            infoWinConfig.title=locale.info+' - '+mconfig.lay.getProperties().MTConfig.title;
            this._infoMultiWindowContainer(infoWinConfig);
        }
    }

    this._infoSingleWindowContainer=function(config){
        Ext.create('Ext.window.Window', config).show();
    }

    this._infoMultiWindowContainer=function(config){
        var win;
        if(Ext.getCmp('infoMultiWindowContainer')){
            win=Ext.getCmp('infoMultiWindowContainer');
            win.add(config);
            //Ext.getCmp(config.id).expand(true);
        }else{
            win=Ext.create('Ext.window.Window',{
                id:'infoMultiWindowContainer',
                items:[config],
                width: 420,
                height: config.height+80,
                layout: 'accordion',
                cls: Ext.baseCSSPrefix + 'shadow',
                defaults: {
                    bodyPadding: 10
                },
                listeners:{
                    /*add:function(win,component,index,eOpts){
                        component.expand(true);
                    }*/
                }
            });
            win.show();
        }
    }

    this._filter=function(fieldType)
    {
        var filter;
        switch(fieldType){
            case 'int':
            case 'float':
            case 'number':
                filter = {
                    type: 'number',
                    serializer: serializer,
                    operators:["<","<=","=",">=",">"]
                };
            break;
            case 'date':
                filter={
                    type:'date',
                    dateFormat:'Ymd',
                    serializer: serializerData,
                    operators:["<","<=","=",">=",">"]
                };
            break;
            case 'boolean':
                filter={
                    type:'boolean',
                    serializer: serializer,
                    yesText:'vero',
                    noText:'falso',
                    operators:["="]
                };
            break;
            case 'object':
            default:
                filter={
                    type: 'string',
                    serializer: serializer,
                    operators:["=",'like']
                };
            break;
            /*default:
                filter = fieldType
            break;*/
        }
        return filter;
    }

    this._columnParse=function(gridOptions,fields,type)
    {
        var columns= new Array();
        var hidden=false;
        if(type=='zSResult' || gridOptions==null){
            for (var i = 0; i < fields.length; i++){
                if((fields[i].name != 'geometry') && (fields[i].name!='_new_geom') && (fields[i].name != 'srs') && (fields[i].name != 'fidx') && (typeof fields[i].name != 'undifined')) {
                    if(type == 'zSResult') {
                        //hidden = ((fields[i].name.toLowerCase() == idfield) || (fields[i].name.toLowerCase() == 'date') || (fields[i].name.toLowerCase() == 'min') || (fields[i].name.toLowerCase() == 'max') || (fields[i].name.toLowerCase() == 'avg') || (fields[i].name.toLowerCase() == 'stddev') ) ? false :true;
                        hidden=false;
                    }

                    var filter=this._filter(fields[i].type);

                    var columnCfg=this._dbTypeToColumnXtype(fields[i].type);

                    var column= {
                        xtype:columnCfg.xtype,
                        align:columnCfg.align,
                        text: fields[i].name.toUpperCase(),
                        dataIndex: fields[i].name,
                        sortable: true,
                        hidden: hidden
                    };
                    if(columnCfg.format!=null){
                        column.format=columnCfg.format;
                    }

                    if(filter != 'auto'){
                        column.filter=filter;
                    }
                    /*if(fields[i].type=='date'){
                        column.xtype='datecolumn';
                        column.format='Y-m-d';
                    }*/
                    columns.push(column)
                }
            }
        }
        else{
            for(var j in gridOptions.fields){
                for (var i = 0; i < fields.length; i++){
                    if(gridOptions.fields[j].dataIndex==fields[i].name){
                        if(gridOptions.fields[j].hidden!=undefined){
                            hidden=gridOptions.fields[j].hidden;
                        }
                        else{
                            hidden=false;
                        }
                        var filter=this._filter(fields[i].type);

                        var columnCfg=this._dbTypeToColumnXtype(fields[i].type);

                        var column= {
                            xtype:columnCfg.xtype,
                            align:columnCfg.align,
                            text: gridOptions.fields[j].text,
                            dataIndex: fields[i].name,
                            sortable: true,
                            hidden: hidden
                        };
                        if(columnCfg.format!=null){
                            column.format=columnCfg.format;
                        }

                        if(filter != 'auto'){
                            column.filter=filter;
                        }
                        /*if(fields[i].type=='date'){
                            column.xtype='datecolumn';
                            column.format='Y-m-d';
                        }*/
                        columns.push(column)
                    }
                }
            }
        }
        return columns;
    }

    this._intersectionParse = function(params)
    {
        var url='server/intersect.php'
        var name=this._myNameBuilder(params.master+' on '+params.slave);
        params['env']=localStore.getItem('env');
        Ext.Ajax.request({
            url: url,
            timeout : timeout,
            params: params,
            callback: function(){
                Ext.getBody().unmask();
            },
            success: function (response, opts) {
                var geoJson= JSON.parse(response.responseText);
                MM._geoJSONAdd(name,geoJson);
            },
            failure: function (response, opts) {
                console.error('Server-side failure with status code ' + response.status);
            }
        });
    }

    this._myNameBuilder=function(baseName)
    {
        var result=baseName;
        var i=0;
        while (MM._getLayerByName(result)!=null){
            result = baseName+' '+i;
            i++;
        }
        return result;
    }

    this._zoomToSelectedRow = function(records)
    {
        var coor,geometry,geometryType,srs;
        var record;
        var geometries= new Array();

        for(var i=0; i<records.length;i++){
            record=records[i];

            if (typeof record.get('geometry') != 'undefined') {
                var x=record.get('geometry');
                if(typeof x == 'string'){
                    x=Ext.util.JSON.decode(x);
                }
                coor = x.coordinates;
                geometryType = x.type;
                srs = record.get('srs');
            }
            else {
                coor = pixelCoor;
                geometryType = 'Point';
                srs = MM.map.getView().getProjection().getCode();;
            }

            switch(geometryType) {
                case 'Point':
                default:
                    geometry = new ol.geom.Point(coor);
                break;
                case 'LineString':
                    geometry = new ol.geom.LineString(coor);
                break;
                case 'LinearRing':
                    geometry = new ol.geom.LinearRing(coor);
                break;
                case 'Polygon':
                    geometry = new ol.geom.Polygon(coor);
                    opacity = 0.5;
                break;
                case 'MultiPoint':
                    geometry = new ol.geom.MultiPoint(coor);
                break;
                case 'MultiLineString':
                    geometry = new ol.geom.MultiLineString(coor);
                break;
                case 'MultiPolygon':
                    geometry = new ol.geom.MultiPolygon(coor);
                    opacity = 0.5;
                break;
                case 'GeometryCollection':
                    geometry = new ol.geom.GeometryCollection(coor);
                break;
                case 'Circle':
                    geometry = new ol.geom.Circle(coor);
                break;
            }

            geometries.push(geometry);
        }

        geometry = new ol.geom.GeometryCollection(geometries);

        geometry.transform(
            srs,
            MM.map.getView().getProjection().getCode()
        );
        var extent = geometry.getExtent();
        MM.map.getView().fit(extent, {size: MM.map.getSize()});
        if((geometryType=='Point')||(geometryType=='MultiPoint')){
            MM.map.getView().setZoom(16);
        }
    }

    this._getDataForExport = function(store,title)
    {
        var Data = {
            title: title,
            rows:[]
        };
        var first = true;
        store.each(function(record){
            var row = new Array();
            var data = record.data;
            if(first){
                var header = new Array();
                for(var i in data){
                    if((typeof data[i] != "object")&&(i!='fidx')&&(i!='srs')){
                        header.push({type:"string",value:i});
                    }
                }
                Data.rows.push(header);
                first = false;
            }
            for (var i in data){
                if((typeof data[i] != "object")&&(i!='fidx')&&(i!='srs')){
                    row.push({type: typeof data[i], value: data[i]});
                }
            }
            Data.rows.push(row);
        });
        Ext.Ajax.request({
            async:true,
            timeout : timeout,
            url:"server/export.php",
            method: "POST",
            params: {
                data: Ext.util.JSON.encode({data:Data})
            },
            success:function(response, opts) {
                MM._onExportSuccess(response);
            },
            failure: function(response, opts) {
                console.error('Server-side failure with status code ' + response.status);
            }
        });
    }

    this._onExportSuccess = function(response)
    {
        var disposition = response.getResponseHeader('Content-Disposition');
        var filename = disposition.slice(disposition.indexOf("=")+1,disposition.length);
        var type = response.getResponseHeader('Content-Type');
        var blob = new Blob([response.responseText], { type: type });
        if (typeof window.navigator.msSaveBlob !== 'undefined') {
            // IE workaround for "HTML7007: One or more blob URLs were revoked by closing the blob for which they were created These URLs will no longer resolve as the data backing the URL has been freed."
            window.navigator.msSaveBlob(blob, filename);
        }
        else {
            var URL = window.URL || window.webkitURL;
            var downloadUrl = URL.createObjectURL(blob);
            if (filename) {
                // use HTML5 a[download] attribute to specify filename
                var a = document.createElement("a");
                // safari doesn't support this yet
                a.href = downloadUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
            }
            setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 100); // cleanup
        }
    }

    this._propertiesStoreData2GeoJSON = function(data,idfield)
    {
        var features= new Array();
        var srs;

        for(var idx in data){
            srs= data[idx].data.srs;
            var properties={};
            properties[idfield]=data[idx].data[idfield];
            var feature={
                "type":"Feature",
                "geometry": data[idx].data.geometry,
                "properties":properties
                /*"properties": {
                    "gid": data[idx].data.gid,
                }*/
            }
            features.push(feature)
        }

        var geoJson = {
            "type": "FeatureCollection",
            "crs": {
                'type': 'name',
                'properties': {
                    'name': srs
                }
            },
            "features": features
        }

        return geoJson;
    }

    this._getLayersByTool = function(toolName)
    {
        var result = new Array();
        this.layerStore.each(function(record){
            var tools,layer,MTConfig;
            if(record.get('leaf')){
                layer = record.get('layer');
                MTConfig = layer.getProperties().MTConfig;
                tools = MTConfig.tools;
                if(tools.length > 0){
                    for(var i = 0; i < tools.length; i++){
                        if(tools[i] == toolName){
                            switch(tools[i]){
                                case "ZSRaster":
                                    actDate=(MTConfig.date!=null)? ' (' + MTConfig.date + ')': '';
                                    result.push({
                                        name: MTConfig.name,
                                        date: MTConfig.date,
                                        title: MTConfig.titlePrefix + actDate
                                    });
                                    if(MTConfig.type == 'tsraster'){
                                        result.push({
                                            name: MTConfig.name,
                                            date: '',
                                            title: MTConfig.titlePrefix + ' (' + locale.allTimeSeries + ')'
                                        });
                                    }
                                break;
                                case "SBSlave":
                                default:
                                    result.push({
                                        name: MTConfig.name,
                                        title: MTConfig.title
                                    })
                                break;
                            }

                        }
                    }
                }
            }
        },this,{collapsed:true});
        return result;
    };

    this._getLayersByType = function(typeName)
    {
        var result = new Array();
        this.layerStore.each(function(record){
            var layer,type;
            if(record.get('leaf')){
                layer= record.get('layer');
                type= layer.getProperties().MTConfig.type;
                if(type == typeName){
                    result.push(layer);
                }
            }
        });
        return result;
    }

    this._getLayerByName = function(name)
    {
        var result=null;
        this.layerStore.each(function(record){
            var layer,lName;
            if(record.get('leaf')){
                layer = record.get('layer');
                lName = layer.getProperties().MTConfig.name;
                if(lName==name){
                    result=layer;
                }
            }
        },this, {filtered: true, collapsed:true});
        return result;
    }

    this._getLayerByIdx = function(idx)
    {
        var result=null;
        this.layerStore.each(function(record){
            if(record.get('leaf')){
                layer = record.get('layer');
                id=layer.getProperties().MTConfig.idx;
                if(id==idx){
                    result=layer;
                }
            }
        },this, {filtered: true, collapsed:true});
        return result;
    }

    this._getLayerStoreRecordByName = function(name)
    {
        var result=null;
        this.layerStore.each(function(record){
            var layer,lName;
            if(record.get('leaf')){
                layer = record.get('layer');
                lName = layer.getProperties().MTConfig.name;
                if(lName==name){
                    result=record;
                }
            }
        },this, {filtered: true, collapsed:true});
        return result;
    }

    this._createGridContainer = function(baseIdContainer,id,title,removeMarker)
    {
        if(this._createGridContainer.arguments.length<4){
            console.warn(this._createGridContainer.arguments.length+" arguments on 4");
            console.warn(this._createGridContainer.arguments);
        }
        removeMarker=(removeMarker == 'undefined') ? true: removeMarker;
        var height = (typeof this.dataContainer.height != 'undefined') ? (this.dataContainer.height - 75) : 200;
        var specialLayout= {
            type: 'vbox',
            pack: 'end',
            align: 'stretch'
        };
        var layout = ((baseIdContainer == 'gridContainer2zs') || (baseIdContainer == 'zSREsultContainer')) ? specialLayout : 'fit';
        var scrollable = true;
        if(typeof Ext.getCmp(baseIdContainer+id) == "undefined"){
            var gridContainer = {
                bodyPadding: 5,
                xtype: 'form',
                title: 'Info '+title,
                id: baseIdContainer+id,
                scrollable: scrollable,
                closable: true,
                layout : layout,
                removeMarker: removeMarker,
                listeners:{
                    close: function(panel,eOpts){
                        if(panel.removeMarker)
                            MM.markerRemoveFeaturesBy('layerId','gridPoint'+id);
                    }
                }
            };
            this.dataContainer.add(gridContainer);
        }
    };

    this._createGraphContainer = function(id,title)
    {
        var height = (typeof this.dataContainer.height != 'undefined') ? (this.dataContainer.height - 75) : 200;
        if(typeof Ext.getCmp('graphContainer'+id) == "undefined"){
            var graphContainer = {
                title : title + ' - ' + locale.graph,
                height: height,
                id : 'graphContainer'+id,
                scrollable: true,
                layout: 'fit',
                closable: true,
                idx:id,
                html: '<div id="graph'+id+'"></div>',
                listeners:{
                    close: function(panel,eOpts){
                        MM.markerRemoveFeaturesBy('layerId', 'graphPointZS' + id);
                        MM.markerRemoveFeaturesBy('layerId','graphPoint'+id);
                    },
                    afterlayout: function(thisComponent, layout, eOpts){
                        var h = $('#graph'+thisComponent.idx).highcharts();

                        if(typeof h != "undefined") {
                            h.setSize(x = thisComponent.getWidth(), y = thisComponent.getHeight());
                        }
                    }
                }
            };
            console.info("Graph container id: "+id+", created!");
            this.dataContainer.add(graphContainer);
        }
    };

    this._createSliderContainer = function(id,title)
    {
        var height = (typeof this.dataContainer.height != 'undefined') ? (this.dataContainer.height - 75) : 200;
        if(typeof Ext.getCmp('sliderContainer'+id) == "undefined"){
            var gridContainer = {
                title: title + ' - ' + locale.timeSlider,
                height: height,
                id: 'sliderContainer'+id,
                scrollable: true,
                layout : 'fit',
                closable: true,
                listeners:{
                    close: function(panel,eOpts){
                        //MM.markerRemoveFeaturesBy('layerId','gridPoint'+id);
                    }
                }
          };
          this.dataContainer.add(gridContainer);
        }
    };

    this._strToDate = function(v)
    {
        var Y = v.substr(0,4);
        var m = v.substr(4,2)-1;
        var d = v.substr(6,2);
        return Date.UTC(Y,m,d);
    };

    this._dateToStr = function(date)
    {
        var month=date.getMonth()+1;
        var day=date.getDate();
        if(month<10){
            month="0"+month;
        }
        if(day<10){
            day="0"+day;
        }
        return ""+date.getFullYear()+month+day;
    };

    this._hchart_click_hc = function(e,lay)
    {
        var date = dateToString(new Date(e.point.x));
        if(Ext.getCmp('tnDatefield')!=undefined){
            Ext.getCmp('tnDatefield').setValue(new Date(e.point.x));
        } else {
            var chart = e.point.series.chart;
            this._rasterPreCng(lay,date);
        }
    };

    this._hchart_click_hs = function(e,lay)
    {
        var date = Ext.Date.format(new Date(e.point.x),'Ymd');
        if(Ext.getCmp('tnDatefield')!=undefined){
            Ext.getCmp('tnDatefield').setValue(new Date(e.point.x));
        } else {
            var chart = e.point.series.chart;
            this._rasterPreCng(lay,date);
        }
    };

    this._rasterPreCng = function(layer,newDate)
    {
        this._rasterCng(layer,newDate);
        if(this.layersHooked){
            this.layersHook(newDate,layer);
        }
    }

    this._vectorPreCng = function(layer,newDate)
    {
        this._vectorCng(layer,newDate);
        if(this.layersHooked){
            this.layersHook(newDate,layer);
        }
    }

    this._rasterCng = function(layer,newDate)
    {
        var serverMapType=(layer.getProperties().MTConfig.references.type==undefined)?'normal':layer.getProperties().MTConfig.references.type;
        var name = layer.getProperties().MTConfig.name;
        var lay = name + newDate;
        var newLAYERS = workspace + ":" + lay;
        var layTitle = layer.getProperties().MTConfig.titlePrefix;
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

        var lId=layer.getProperties().MTConfig.idx;
        var test=Ext.getCmp('graph'+lId);
        if((typeof test != "undefined") && (test != null)){
            var plotLine={ // mark the weekend
                color: 'red',
                width: 2,
                value: MM._strToDate(newDate),
                dashStyle: 'dot'
            };

            var h=Ext.getCmp('graph'+lId).chart;

            h.xAxis[0].removePlotLine();
            h.xAxis[0].addPlotLine(plotLine);
        }
        if(this.layerStore.findExact('name',name) > 0){
            var treeElement = this.layerStore.getAt(this.layerStore.findExact('name',name));
            treeElement.set('text',layTitle+" ("+newDate+")");
            treeElement.commit();
        }
        else {
            console.info("No tree node found!");
        }

        layer.getProperties().MTConfig.date = newDate;
        //layer.getSource().updateParams({LAYERS: newRef});

        var idx=layer.getProperties().MTConfig.idx;
        if(this.legendStore.findExact('idx',idx) > -1){
            this.legendStore.getAt(this.legendStore.findExact('idx',idx)).set('src',this._legendURL(layer));
        }
    };

    this._vectorCng = function(layer,newDate)
    {
        var workspace = layer.getSource().getParams().LAYERS.split(':')[0];
        var name = layer.getProperties().MTConfig.name;
        var layTitle = layer.getProperties().MTConfig.titlePrefix;
        var lay = name + newDate;
        var newLAYERS = workspace + ":" + lay;
        var newRef = (newDate==null)? layer.getProperties().MTConfig.references.geoserver: layer.getProperties().MTConfig.references.geoserver + "_full";

        /*var lId=layer.getProperties().MTConfig.idx;
        var test=Ext.getCmp('graph'+lId);
        if((typeof test != "undefined") && (test != null)){
            var plotLine={ // mark the weekend
                color: 'red',
                width: 2,
                value: MM._strToDate(newDate),
                dashStyle: 'dot'
            };

            var h=Ext.getCmp('graph'+lId).chart;

            h.xAxis[0].removePlotLine();
            h.xAxis[0].addPlotLine(plotLine);
        }*/
        if(this.layerStore.findExact('name',name) > 0){
            var treeElement = this.layerStore.getAt(this.layerStore.findExact('name',name));
            var newTitle=layTitle+" ("+newDate+")"
            if(newDate==null){
              newTitle=layTitle;
            }
            treeElement.set('text',newTitle);
            treeElement.commit();
        }
        else {
            console.info("No tree node found!");
        }

        layer.getProperties().MTConfig.date = newDate;
        layer.getSource().updateParams({LAYERS: newRef,viewParams: "date:"+newDate});

        var idx=layer.getProperties().MTConfig.idx;
        if(this.legendStore.findExact('idx',idx) > -1){
            this.legendStore.getAt(this.legendStore.findExact('idx',idx)).set('src',this._legendURL(layer));
        }
    };

    this._hexToRgb = function(hex)
    {
        var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    };

    this._progressWindow = function(action)
    {
        switch(action){
            case 'show':
                Ext.getBody().mask('<div id="progresbar"></div>');
            break;
            case 'hide':
                Ext.getBody().unmask();
            break;
        }
    }

    this.changeLang = function(langId)
    {
        setCookie('langId',langId);
        langLoad();
        Ext.ComponentManager.each(function(k,v,l){
            if(typeof v.locales != 'undefined'){
                switch (v.xtype){
                    case 'button':
                    case 'splitbutton':
                        if(config.button.text){
                            v.setText(locale[v.locales[0]]);
                        }
                        if(typeof v.locales[1] != 'undefined'){
                            v.setTooltip(locale[v.locales[1]]);
                        }
                    break;
                    case 'menuitem':
                        if(config.button.menu.text){
                            v.setText(locale[v.locales[0]]);
                        }
                        if(typeof v.locales[1] != 'undefined'){
                            v.setTooltip(locale[v.locales[1]]);
                        }
                    break;
                    case 'gridcolumn':
                    case 'widgetcolumn':
                    case 'checkcolumn':
                        v.setText(locale[v.locales[0]]);
                        if(typeof v.locales[1] != 'undefined'){
                            v.setTooltip(locale[v.locales[1]]);
                        }
                    break;
                    case 'textfield':
                    case 'numberfield':
                    case 'combo':
                    case 'combobox':
                    case 'radio':
                    case 'checkbox':
                    case 'slider':
                    case 'sliderfield':
                    case 'checkboxfield':
                    case 'datefield':
                        v.setFieldLabel(locale[v.locales[0]]);
                    break;
                    case 'window':
                    case 'treepanel':
                    case 'panel':
                    case 'form':
                    case 'gridpanel':
                    case 'grid':
                        v.setTitle(locale[v.locales[0]]);
                    break;
                    case 'radiogroup':
                        v.setFieldLabel(locale[v.locales[0]]);
                    break;
                    case 'radiofield':
                        v.setBoxLabel(locale[v.locales[0]]);
                    break;
                    default:
                        console.info('xtype not in list: '+v.xtype);
                        console.info(v);
                    break;
                }
            }
        });
        Ext.getCmp('layersManagerGrid').update();
    }

    this.print = function()
    {
		var printdirect = true;
		if (printdirect) {
            var parameters={};
        	parameters.epsg = MM.map.getView().getProjection().getCode();
        	parameters.mapcenter = MM.map.getView().getCenter();
			parameters.mapextent = MM.map.getView().calculateExtent(MM.map.getSize());
        	var printurl = config.geoserver.printUrl;
			var urlx = printurl;
			urlx += '';
	        var layers = MM.map.getLayers().getArray();
            var lays=[];
    	    for (var i = 0; i < layers.length; i++) {
                if (layers[i].getVisible()) {
                    var laymtc = layers[i].getProperties().MTConfig;
                    if ((typeof laymtc != "undefined") && (laymtc.group != 'baselayer')
                        && (laymtc.group != 'special')) {
                        if (typeof layers[i].getSource() != "undefined") {
                            lays.push({name:laymtc.name,date:laymtc.date,style:layers[i].getSource().getParams().STYLES,zindex:layers[i].getZIndex()});
                        }
                    }
                }
			}
            parameters.layers=lays;
            //window.open('server/print.php?env='+localStore.getItem('env')+'&params='+Ext.JSON.encode(parameters),'_blank');

            var printForm=Ext.create('Ext.form.Panel', {
                frame: true,
                bodyPadding: 10,
                scrollable: true,

                fieldDefaults: {
                    labelAlign: "left",
                    labelWidth: 115,
                    msgTarget: 'side'
                },

                layout: 'hbox',

                items:[
                    {   title: locale.printLayout,
                        locales: ['printLayout'],
                        xtyep: 'fieldset',
                        flex:1,
                        scrollable: true,
                        layout: 'anchor',
                        defaults: {
                            anchor: '100%',
                            componentCls: ""
                        },
                        items: [{
                            xtype: 'radiogroup',
                
                            layout: {
                                autoFlex: false
                            },
                
                            defaults: {
                                name: 'layout',
                                margin: '0 15 0 0'
                            },
                
                            items: [{
                                boxLabel: 'Portrait',
                                inputValue: 'P'
                            }, {
                                boxLabel: 'Landscape',
                                inputValue: 'L',
                                checked: true
                            }]
                        }]
                    },
                    {   title: locale.format,
                        locales: ['format'],
                        xtyep: 'fieldset',
                        flex:1,
                        scrollable: true,
                        layout: 'anchor',
                        defaults: {
                            anchor: '100%',
                            componentCls: ""
                        },
                        items: [{
                            xtype: 'radiogroup',
                
                            layout: {
                                autoFlex: false
                            },
                
                            defaults: {
                                name: 'format',
                                margin: '0 15 0 0'
                            },
                
                            items: [{
                                boxLabel: 'A4',
                                inputValue: 'A4',
                                checked: true
                            }, {
                                boxLabel: 'A3',
                                inputValue: 'A3'
                            }]
                        }]
                    }
                ],
                buttons:[{
                    text:locale.print,
                    locales:['print'],
                    handler:function(btn,eOpt){
                        form=btn.up('form');
                        var url='server/print.php?env='+localStore.getItem('env')+'&params='+Ext.JSON.encode(parameters);
                        var values=form.getValues();
                        for (var i in values){
                            url+='&'+i+'='+values[i];
                        }
                        window.open(url,'_blank');
                        btn.up('window').close();
                    }
                }]

            });

            Ext.create('Ext.window.Window', {
                title: locale.print,
                modal:true,
                locales: ['print'],
                height: 200,
                width: 400,
                layout: 'fit',
                items: printForm
            }).show();

		}
		else {
	        if(getCookie('printDpi')==null){
    	        setCookie('printDpi',config.print.dpi);
        	}
        	if(getCookie('printProfile')==null){
            	setCookie('printProfile',config.print.printProfile);
        	}
        	var baseExtent = [-20037508.34,-20037508.34,20037508.34,20037508.34];
        	var epsg = MM.map.getView().getProjection().getCode();
        	var layout = getCookie('printProfile'); //config.geoserver.printProfile;
        	var printurl = config.geoserver.printUrl;
        	var mapscale = 2000000;
        	var mapcenter = MM.map.getView().getCenter();
        	var mapextent = MM.map.getView().calculateExtent(MM.map.getSize());
        	var maptitle = config.layout.title;
        	var showfooter = false;
        	var notes = 'Queste sono le note stampate in prima pagina';

        	var postdata = {
	            layout: layout,
    	        outputFilename: 'bag1-print',
        	    dpi: getCookie('printDpi'),
            	units: 'm',
	            srs: epsg,
    	        note: notes,
        	    showFooter: showfooter,
            	layers: [
	                {
    	                type: 'OSM',
        	            singleTile: false,
            	        baseURL: 'http://a.tile.openstreetmap.org',
                	    maxExtent: baseExtent,
                    	tileSize: [256,256],
	                    extension: 'png',
    	                resolutions: [156543.0339, 78271.51695, 39135.758475, 19567.8792375, 9783.93961875, 4891.969809375, 2445.9849046875, 1222.99245234375, 611.496226171875, 305.7481130859375, 152.87405654296876, 76.43702827148438, 38.21851413574219, 19.109257067871095, 9.554628533935547, 4.777314266967774, 2.388657133483887, 1.1943285667419434, 0.5971642833709717]
        	        }
            	],
            	pages: [
                	{
	                    maptitle: maptitle,
    	                //center: mapcenter,
        	            //scale: mapscale,
            	        rotation: 0,
                	    bbox: mapextent,
                	}
            	],
            	legends: [ ]
        	};

	        var layers = MM.map.getLayers().getArray();
    	    for (var i = 0; i < layers.length; i++) {
        	    if (layers[i].getVisible()) {
            	    if ((typeof layers[i].getProperties().MTConfig != "undefined") && (layers[i].getProperties().MTConfig.group != 'baselayer')
                	    && (layers[i].getProperties().MTConfig.group != 'special')) {
                    	if (typeof layers[i].getSource() != "undefined") {
	                        var zz = layers[i].getSource();
    	                    var geoserverUrl=zz.getUrls()[0]
        	                var xx = zz.getParams();
            	            var yy =  {
                	            type: 'WMS',
                    	        singleTile: true,
                        	    layers: [xx.LAYERS],
                            	baseURL: geoserverUrl,
	                            format: 'image/png'
    	                    };
        	                var uu = {
            	                name:  layers[i].getProperties().MTConfig.title,
                	            classes: [{
                    	            icon: geoserverUrl+'?REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&LAYER=' + xx.LAYERS,
                        	        name: '',
                            	}]
                        	};
                        	postdata.layers.push(yy);
                        	postdata.legends.push(uu);
                    	}
                	}
            	}
        	}

	        var aaa = JSON.stringify(postdata);
    	    var xurl = "server/proxypost.php?url=" + printurl;
        	Ext.Ajax.request({
            	url: xurl,
            	params: JSON.stringify(postdata),
	            success: function(response, opts) {
    	            var obj = Ext.decode(response.responseText);
        	        //console.dir(obj);
            	    window.open(obj.getURL,"_blank");
            	},
            	failure: function(response, opts) {
	                console.error('Server-side failure with status code ' + response.status);
    	        }
        	});
    	}
	}

    this.layersHook = function(dateString,layer)
    {
        var tslayers= this._getLayersByType('tsraster');
        for(var li in tslayers){
            if(tslayers[li]!=layer){
                var dateList = tslayers[li].getProperties().MTConfig.allDate;
                var nearDate = this._dateFind(dateString, dateList);
                this._rasterCng(tslayers[li],nearDate);
            }
        }
    }

    this._dateFind = function(dateString,dateList)
    {
        var dateToReturn,start,end,middle,found;
        var i=0;
        //transforming date string in number
        var dateToHook = this._strToDate(dateString);
        //transforming date string array in a array of numbers
        var dates = new Array();
        for(var i in dateList){
            dates.push(this._strToDate(dateList[i]));
        }
        //ordering new array
        dates.sort();
        //searching date in dates array
        //initialising
        start=0;
        end=dates.length-1;
        found=false;
        i=1;
        while(!found){
            if(end-start<=1){
                found=true;
                dateToReturn = (Math.abs(dateToHook-dates[start])<=Math.abs(dates[end]-dateToHook)) ? dates[start] : dates[end];
            }else{
                middle = Number(((start+end)/2).toFixed(0));
                if(dates[middle] > dateToHook){
                    end=middle;
                }else if(dates[middle] < dateToHook){
                    start=middle
                }else{
                    found=true;
                    dateToReturn = dates[middle];
                }
            };

            if(i++==100){
                found=true;
            }
        }

        return this._dateToStr(new Date(dateToReturn))
    }

    this.controlPanel = function()
    {
        var datasetsPanel=Ext.create('Ext.panel.Panel', {
            title: locale.datasets,
            locales:['datasets'],
            html: '<div id="jsoneditor"></div>',
            layout:'fit',
            scrollable:true,
            minHeight:480,
            listeners:{
                afterrender: function(container, eOpts ){
                    var container = document.getElementById('jsoneditor');
                    var options = {
                        mode: 'view',
                        //modes: ['code', 'form', 'text', 'tree', 'view'], // allowed modes
                        onError: function (err) {
                            alert(err.toString());
                        },
                        onModeChange: function (newMode, oldMode) {
                          console.info('Mode switched from', oldMode, 'to', newMode);
                        }
                    };
                    var editor = new JSONEditor(container, options, datasets);
                }
            }
        });

        var publicationPanel=Ext.create('Ext.form.Panel',{
            url:'server/publishfiles.php',
            title: locale.publicationPanel,
            locales:['publicationPanel'],
            layout:'fit',
            scrollable:true,
            fieldDefaults: {
                labelAlign: 'right',
                labelWidth: 115,
                msgTarget: 'side'
            },

            items: [{
                xtype: 'fieldset',
                title: locale.publish,
                locales: ['publish'],
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },

                items: [
                    {fieldLabel: 'File Pattern',                              name: 'pattern',    emptyText: '*.tif',         allowBlank:false},
                    {fieldLabel: locale.path,     locales: ['path'],     name: 'path',       emptyText: locale.path,     allowBlank:false},
                    {fieldLabel: locale.prefix,   locales: ['prefix'],   name: 'prefix',     emptyText: locale.prefix,   allowBlank:false},
                    {fieldLabel: locale.workspace,locales: ['workspace'],name: 'workspace',  emptyText: locale.workspace,allowBlank:false},
                    {fieldLabel: locale.style,    locales: ['style'],    name: 'style',      emptyText: locale.style,    allowBlank:false}
                ]
            }],

            buttons: [{
                text: locale.reset,
                locales:['reset'],
                handler: function() {
                    this.up('form').getForm().reset();
                }
            },{
                text: locale.publish,
                locales:['publish'],
                disabled: true,
                formBind: true,
                handler:function(){
                    this.up('form').getForm().submit();
                }
            }]
        })

        var tabPanel= Ext.create('Ext.tab.Panel', {
            layout:'fit',
            scrollable:true,
            items: [datasetsPanel,publicationPanel]
        });

        Ext.create('Ext.window.Window', {
            title: locale.controlPanel,
            locales:['controlPanel'],
            height: 600,
            width: 900,
            layout: 'fit',
            scrollable:true,
            maximizable:true,
            maximized:false,
            collapsible:true,
            items: [tabPanel]
        }).show();

    }

    this.pointLocateWindows=null;

    this.pointLocate = function()
    {
        if(this.pointLocateWindows){
            this.pointLocateWindows.close();
        }

        var store=Ext.StoreMgr.get('projstore');

        var projcombo=Ext.create('Ext.form.ComboBox', {
            fieldLabel: locale.projection,
            locales: ['projection'],
            store: store,
            id: 'coordprj',
            name:'prj',
            forceSelection: true,
            allowBlank: false,
            queryMode: 'local',
            displayField: 'name',
            valueField: 'srs',
            msgTarget:'under'
        });

        var form=Ext.create('Ext.form.Panel', {
            bodyPadding: 5,
            layout: 'anchor',
            defaults: {
                anchor: '100%'/*,
                labelAlign: 'top'*/
            },
            defaultType: 'textfield',
            items: [{
                fieldLabel: 'X',
                name: 'x',
                regex: /^(-|\+)?\d+\.?\d*$/,
                msgTarget:'under',
                id: 'coordx',
                allowBlank: false
            },{
                fieldLabel: 'Y',
                name: 'y',
                id: 'coordy',
                regex: /^(-|\+)?\d+\.?\d*$/,
                msgTarget:'under',
                allowBlank: false
            },projcombo],

            buttons: [
                {
                    text: locale.reset,
                    locales:['reset'],
                    handler: function() {
                        this.up('form').getForm().reset();
                    }
                },
                {
                    text: locale.locate,
                    locales:['locate'],
                    formBind: true, //only enabled once the form is valid
                    disabled: true,
                    handler: function() {
                        var form = this.up('form').getForm();
                        if (form.isValid()) {
                            var chk=MM._chkPointCoor(form.getValues());
                            if(chk.success){
                                var params=form.getValues();
                                var geometryType='Point';
                                var coor=[Number(params.x),Number(params.y)];
                                var srs=params.prj;
                                var colorH='#2110b7';
                                var id=0;
                                var layerID='pointlocatorlayer';
                                var infoType='info';

                                var geometry=MM.setMarker(geometryType,coor,srs,id,colorH,layerID,infoType,undefined);

                                var center=geometry.getCoordinates();
                                MM.map.getView().setCenter(center);
                            }
                            else{
                                Ext.Msg.alert(locale.alert , chk.ProjectedBounds.toString());
                            }
                        }
                    }
                }
            ]
        });

        this.pointLocateWindows=Ext.create('Ext.window.Window', {
            title: locale.pointLocator,
            locales:['pointLocator','pointLocator'],
            height: 250,
            width: 400,
            layout: 'fit',
            collapsible: 'true',
            items: form,
            listeners:{
                close: function(win,eOpts){
                    MM.markerRemoveFeatures();
                }
            }
        })
        this.pointLocateWindows.show();
    }

    this._chkPointCoor=function(pointCoor)
    {
        var store=Ext.StoreMgr.get('projstore');
        var record=store.getAt(store.findExact('srs',pointCoor.prj));
        var check=false;
        if(pointCoor.x>=record.get('xmin')){
            if(pointCoor.x<=record.get('xmax')){
                if(pointCoor.y>=record.get('ymin')){
                    if(pointCoor.y<=record.get('ymax')){
                        check=true;
                    }
                }
            }
        }
        return {success:check,ProjectedBounds:[record.get('xmin'), record.get('ymin'), record.get('xmax'), record.get('ymax')]};
    }

    //admin methods
    this.JEditor=null;

    this._initJSONEditor=function(container, options)
    {
        if(MM.JEditor!=null){
            MM.JEditor.clear();
        }
        MM.JEditor= new JSONEditor(container, options);
    }

    this._buildAdmin=function(config)
    {
        var region=config.region;
        var panel;
        switch (region){
            case 'west':
                if((config.editor==undefined)||(config.editor==null)){
                    console.info('Error','Parameter editor is undefined!');
                }
                else if(config.editor.container==undefined){
                    console.info("Error", "editor.container is undefined");
                }
                else if(config.editor.options==undefined){
                    console.info("Error", "editor.options is undefined!")
                }
                else{
                    panel=Ext.create('Ext.panel.Panel',{
                        title:'Main Configuration Panel',
                        layout:'fit',
                        scrollable:true,
                        iconCls:'x-fa fa-cogs',
                        tbar:{
                            items:[
                                {   text: 'Datasets config',
                                    inconCls: 'x-fa fa-layer-group',
                                    handler: function(b,eOpts){
                                        MM._initJSONEditor(config.editor.container, config.editor.options);
                                        MM.JEditor.set(datasets);
                                    }
                                }
                            ]
                        }
                    });
                }
            break;
            case 'east':
            case 'north':
            case 'south':
            default:
                console.info(region+ " not implemented!");
            break;
        }
        return panel;
    }

    this._downloadLayer=function(lay)
    {
        var url;
        switch (lay.getProperties().MTConfig.type){
            case "vector":
                url=this._downloadLayerUrl('wfs',lay);
                //window.open(url,"_blank");

                var item={
                    xtype:'form',
                    items:[
                        {   xtype:'fieldcontainer',
                            fieldLabel: locale.format,
                            locales: ['format'],
                            layout: 'vbox',
                            items:[
                                {   xtype:'radiofield',
                                    boxLabel: 'Shapefile',
                                    id:'mte-downlod-shape',
                                    name:'outformat',
                                    inputValue:'shape-zip',
                                    checked:true
                                },
                                {   xtype:'radiofield',
                                    boxLabel: 'GeoJson',
                                    id:'mte-downlod-json',
                                    name:'outformat',
                                    inputValue:'application/json'
                                },
                                {   xtype:'radiofield',
                                    boxLabel: 'Kml',
                                    id:'mte-downlod-kml',
                                    name:'outformat',
                                    inputValue:'kml'
                                }
                            ]
                        }
                    ],
                    buttons:[
                        ,
                        {   text: locale.cancel,
                            locales: ['cancel'],
                            iconCls: 'fas fa-window-close',
                            style: {
                                backgroundColor: 'red'
                            },
                            handler: function(btn,eOpts){
                                var window=btn.up('window');
                                window.close();
                            }
                        },
                        {   text: locale.download,
                            locales: ['download'],
                            iconCls: 'fas fa-download',
                            lay:lay,
                            handler:function(btn,eOpts){
                                var form=btn.up('form');
                                var lay=btn.lay;
                                var layName=lay.getProperties().MTConfig.name;

                                if(form.getValues().outformat=='kml'){
                                    url='server/req.php?mode=download&layer_name='+layName+'&env='+localStore.getItem('env');
                                }
                                else{
                                    url=MM._downloadLayerUrl(form.getValues().outformat,btn.lay);
                                }

                                window.open(url,"_blank)");
                                btn.up('window').close();
                            }
                        }
                    ]
                };

                Ext.create('Ext.window.Window',{
                    title: locale.download,
                    locales: ['download'],
                    iconCls: 'fas fa-download',
                    modal:true,
                    height: 200,
                    width: 300,
                    layout: 'fit',
                    scrollabel:true,
                    items:item
                }).show();

                break;
            case "tsraster":
                var subtype=lay.getProperties().MTConfig.references.type;
                var dltype=lay.getProperties().MTConfig.references.download;
                if(subtype=='postgis'){
                    url=this._downloadLayerUrl('wfs',lay);
                }
                else if(subtype=='xyz'){
                    Ext.Msg.alert(locale.info,"Not implemented yet!");
                    return;
                } else if(subtype=='imagemosaic'){
                    url=this._downloadLayerUrl('wcs',lay);
                    if(dltype=='local'){
                        url+='&date='+lay.getProperties().MTConfig.date;
                    }else
                        url+='&SUBSET=time("'+dateToRas(lay.getProperties().MTConfig.date)+'T00:00:00.000Z")';
                }
                else {
                    url=this._downloadLayerUrl('wcs',lay);
                }

                //window.open(url,"_blank,width=200,height=100");
                this.downloadRasterWindow(lay,url);
                /*Ext.Msg.alert(locale.alert,locale.waitDownloadFile);
                location.href=url;*/
                break;
            case "raster":
                url=this._downloadLayerUrl('wcs',lay);
                //window.open(url,"_blank,width=200,height=100");
                this.downloadRasterWindow(lay,url);
                /*Ext.Msg.alert(locale.alert,locale.waitDownloadFile);
                location.href=url;*/
                break;
            case "GeoJSON":
                var geom=[];
                var vectorSource=lay.getSource();
                vectorSource.forEachFeature( function(feature) { geom.push(new ol.Feature(feature.getGeometry().clone().transform('EPSG:3857', 'EPSG:4326'))); } );
                var writer = new ol.format.GeoJSON();
                var geoJsonStr = writer.writeFeatures(geom);

                var blob= new Blob([geoJsonStr],{type:"text/plain:charset=utif-8"});
                saveAs(blob, 'user.geoJson');

                break;
            default:
                Ext.Msg.alert(locale.info,"Not implemented yet!");
            break;
        }
    }

    this.downloadRasterWindow=function(lay,url)
    {
        var MapExt=MM.map.getView().calculateExtent(MM.map.getSize());
        var newbox=MapExt;
        var layerName = MM.selectedLayer.getSource().getParams().LAYERS;
        var bbidx= MM.getBboxes('name',layerName);
        if(bbidx==-1){
            tbbox=null;
        } else {
            tbbox=MM.bboxes[bbidx];
        }
        var disabled=false;
        var fullChecked=false;
        var displayChecked=true;

        if(tbbox!=null && tbbox.epsg!=null){
            var lbbox=ol.proj.transformExtent(tbbox.bbox, tbbox.epsg, MM.map.getView().getProjection().getCode())

            newbox=[
                Math.max(MapExt[0],lbbox[0]),
                Math.max(MapExt[1],lbbox[1]),
                Math.min(MapExt[2],lbbox[2]),
                Math.min(MapExt[3],lbbox[3]),
            ];

            if(newbox[0]>newbox[2] || newbox[1] > newbox[3]){
                newbox=null;
                disabled=true;
                displayChecked=false;
                fullChecked=true;
            }
        }

        var item={
            xtype:'form',
            items:[
                {   xtype:'fieldcontainer',
                    fieldLabel: locale.format,
                    locales: ['format'],
                    layout: 'vbox',
                    items:[
                        {   xtype:'radiofield',
                            boxLabel: locale.fullDatum,
                            locales:['fullDatum'],
                            id:'mte-downlod-fullraster',
                            name:'outformat',
                            inputValue:'full',
                            checked:fullChecked
                        },
                        {   xtype:'radiofield',
                            boxLabel: locale.displayedArea,
                            locales:['displayedArea'],
                            id:'mte-downlod-displayedArea',
                            name:'outformat',
                            inputValue:'application/json',
                            checked:displayChecked,
                            disabled:disabled
                        }
                    ]
                }
            ],
            buttons:[
                ,
                {   text: locale.cancel,
                    locales: ['cancel'],
                    iconCls: 'fas fa-window-close',
                    style: {
                        backgroundColor: 'red'
                    },
                    handler: function(btn,eOpts){
                        var window=btn.up('window');
                        window.close();
                    }
                },
                {   text: locale.download,
                    locales: ['download'],
                    iconCls: 'fas fa-download',
                    lay:lay,
                    rUrl:url,
                    newbox:newbox,
                    handler:function(btn,eOpts){
                        var form=btn.up('form');
                        var lay=btn.lay;
                        var url=btn.rUrl;
                        var dltype=lay.getProperties().MTConfig.references.download;
                        var newbox=btn.newbox;

                        if(form.getValues().outformat=='full'){
                            Ext.Msg.alert(locale.alert,locale.waitDownloadFile);
                            console.info(url);
                            location.href=url;
                        }
                        else{
                            var prj=MM.map.getView().getProjection().getCode().split(':')[1];
                            if(newbox != null){
                                if(dltype=='local'){
                                        url+='&bb='+newbox+'&bbprj='+prj;
                                }else{
                                    var x='('+newbox[0]+','+newbox[2]+')';
                                    var y='('+newbox[1]+','+newbox[3]+')';
                                    url=url+'&SUBSET=X'+x+'&SUBSET=Y'+y+'&SUBSETTINGCRS=http://www.opengis.net/def/crs/EPSG/0/'+prj;
                                }
                            }
                            Ext.Msg.alert(locale.alert,locale.waitDownloadFile);
                            location.href=url;
                        }
                        btn.up('window').close();
                    }
                }
            ]
        };

        Ext.create('Ext.window.Window',{
            title: locale.download,
            locales: ['download'],
            iconCls: 'fas fa-download',
            modal:true,
            height: 200,
            width: 300,
            layout: 'fit',
            scrollabel:true,
            modal:true,
            items:item
        }).show();
    }

    this._downloadLayerUrl=function(type,lay)
    {
        var url=null;
        var baseUrl = lay.getSource().getUrls()[0].replace('ows','wms');
        if(baseUrl.indexOf('?')==-1){
            baseUrl+='?';
        }
        else{
            baseUrl+='&';
        }
        switch(type){
            case 'shape-zip':
            case 'application/json':
                var typeName = lay.getSource().getParams().LAYERS;
                url= baseUrl + 'service=WFS&version=1.0.0&request=GetFeature&typeName=' + typeName;
                if(lay.getSource().getParams().viewparams!=null){
                    url+= '&viewParams='+encodeURIComponent(lay.getSource().getParams().viewparams);
                }
                url+='&outputFormat='+type;
            break;
            case 'wfs':
                var typeName = lay.getSource().getParams().LAYERS;
                url= baseUrl + 'service=WFS&version=1.0.0&request=GetFeature&typeName=' + typeName;
                if(lay.getSource().getParams().viewparams!=null){
                    url+= '&viewParams='+encodeURIComponent(lay.getSource().getParams().viewparams);
                }
                url+='&outputFormat=shape-zip';
            break;
            case 'wcs':
                var downloadType= lay.getProperties().MTConfig.references.download;
                var layerName= lay.getProperties().MTConfig.name
                var typeName = lay.getSource().getParams().LAYERS;
                
                var names=typeName.split(':');
                var name=names[names.length-1];
                var time='';
                if(lay.getSource().getParams().TIME != undefined)
                        time='_'+lay.getSource().getParams().TIME;
                if(downloadType=='local'){
                    url='server/download.php?layer='+layerName+ '&filename=' + name+time+'.tif&datum='+lay.getProperties().MTConfig.references.datum;
                }
                else{
                    url= baseUrl + 'service=WCS&version=2.0.0&request=GetCoverage&coverageId=' + typeName + '&filename=' + name+time+'.tif';
                }
                if(lay.getSource().getParams().elevation != undefined){
                    var elv=lay.getSource().getParams().elevation;
                    url=url+'&subset=elevation('+elv+')';
                }
            break;
        }
        console.log(url);
        return url;
    }

    this._showFeatureFromLayerId=function(layerName, featureId, groupFeatureId)
    {
        lay=this._getLayerByName(layerName);
        var baseUrl = lay.getSource().getUrls()[0].replace('ows','wms');
        var typeName = lay.getSource().getParams().LAYERS;

        Ext.Ajax.request({
            async: false,
            url: 'server/req.php',
            timeout : timeout,
            params: {
                mode: 'build_store',
                layer_type: 'vector',
                params:Ext.JSON.encode({
                    url:baseUrl,
                    service:"WFS",
                    version:"1.1.0",
                    request:'GetFeature',
                    typeName:typeName,
                    viewparams:'',
                    outputFormat:'json',
                    featureID:featureId,
                    env:localStore.getItem('env')
                }),
                start:0,
                limit:1
            },
            success: function (response, opts) {
                var resp=Ext.JSON.decode(response.responseText).data[0];
                if(resp.geometry!=undefined){
                    var geometryType=resp.geometry.type;
                    var coor=resp.geometry.coordinates;
                    var srs=resp.srs;
                    var featLength = MM.markerLayer.getSource().getFeatures().length;
                    var colorLength = config.graph.colors.length;

                    var color = config.graph.colors[featLength % colorLength];

                    MM.setMarker(geometryType, coor, srs, featLength, color, groupFeatureId, groupFeatureId,undefined);
                }
                else{
                    Ext.Msg.alert(locale.alert,locale.noGeometry);
                }
            },
            failure: function (response, opts) {
                console.error('server-side failure with status code ' + response.status);
            }
       });
    }

    //select a layer in layerTree and activate a button
    this.selectLayerByName=function(layerName)
    {
        var layerTreeRecord=MM._getLayerStoreRecordByName(layerName);
        if(layerTreeRecord!=null){
            Ext.getCmp('layerpanel').setSelection(layerTreeRecord);
        }
        else{
            //Ext.Msg.alert('Warning','No layer named '+layerName+' found!');
        }
    }

    this.checkLayerByName=function(layerName)
    {
        var layerTreeRecord=MM._getLayerStoreRecordByName(layerName);
        if(layerTreeRecord!=null){
            Ext.getCmp('layerpanel').setSelection(layerTreeRecord);
            var rec=Ext.getCmp('layerpanel').getSelection()[0]
            rec.set('checked',true);
            rec.get('layer').setVisible(true);
        }
        else{
            //Ext.Msg.alert('Warning','No layer named '+layerName+' found!');
        }
    }

    this.layerTreeReload=function()
    {
        /*Ext.getBody().mask('Reloading LayersTree ....');
        MM.layerStore.removeAll();
        //MM.layerStore.reload();
        Ext.Ajax.request({
            async:false,
            timeout : timeout,
            url:"server/datasets.php?extrasdataset="+localStore.getItem('extrasdataset'),
            params:{
                env:localStore.getItem('env')
            },
            success:function(response, opts) {
                datasets = Ext.decode(response.responseText, true);
                if(datasets==null){
                    var error=isJson(response.responseText, opts);
                }
                else{
                    MTConfig.init(datasets);
                    chkEditableLayers(datasets);
                    layersInsert(); //equivalente
                }
            },
            failure: function(response, opts) {
                Ext.getBody().unmask();
                console.error('server-side failure with status code ' + response.status);
            }
        });*/
    }
}

function layersPosition()
{
    this.position=Ext.JSON.decode(localStore.getItem('layersPosition'));
    this.userLayers=Ext.JSON.decode(localStore.getItem('userLayers'));
    this.userLoadedLayers=Ext.JSON.decode(localStore.getItem('userLoadedLayers'));
    this.save=function(){
        localStore.setItem('layersPosition',Ext.JSON.encode(this.position));
        localStore.setItem('userLayers',Ext.JSON.encode(this.userLayers));
        localStore.setItem('userLoadedLayers',Ext.JSON.encode(this.userLoadedLayers));
    }
    this.push=function(config){
        this.position.push(config);
        this.save();
    }
    this.addUserLayers=function(config){
        this.userLayers.push(config);
        this.save();
    }
    this.addUserLoadedLayers=function(config){
        this.userLoadedLayers.push(config);
        this.save();
    }
    this.removeUserLayers=function(config){
        for(var i in this.userLayers){
            if(this.userLayers[i].name==config.name){
                this.userLayers.splice(i,1);
                this.save();
            }
        }
    }
    this.rearrangeLayers=function(){
        registerLayerMove=false;
        var datasetChanged=false;
        for(var i in this.position){
            if(this.position[i].action=='moved'){
                var node;
                if(this.position[i].newParent=='root'){
                    node=MM.layerStore.getRoot();
                }
                else{
                    node=MM.layerStore.findNode('id',this.position[i].newParent)
                    //node=MM.layerStore.getAt(MM.layerStore.findExact('id',this.position[i].newParent));
                }
                if(node!=null){
                    //if(MM.layerStore.findExact('id',this.position[i].node)!=-1){
                    if(MM.layerStore.findNode('id',this.position[i].node)!=undefined){
                        //var layer=MM.layerStore.getAt(MM.layerStore.findExact('id',this.position[i].node));
                        var layer=MM.layerStore.findNode('id',this.position[i].node);
                        var position=this.position[i].index;
                        if(this.position[i].oldParent == this.position[i].newParent){
                            if(this.position[i].index>=this.position[i].removedIndex){
                                position=position+1;
                            }
                        }

                        node.insertChild(position,layer);

                        if(MM.layerStore.getNodeById(this.position[i].oldParent)!=null){
                            console.info('layer "'+layer.data.text+'" moved in node "'+node.data.text+'" in position '+position+', from "'+MM.layerStore.getNodeById(this.position[i].oldParent).get('text')+'" - position: '+this.position[i].removedIndex);
                        }
                        else{
                            console.info('Node: '+this.position[i].oldParent+' (an old parent) not found!');
                            datasetChanged=true;
                        }
                    }
                    else {
                        console.info('Node id: '+this.position[i].node+' not found!');
                        datasetChanged=true;
                    }
                }
                else{
                    console.info('Node: '+this.position[i].newParent+' (new parent) not found!');
                    datasetChanged=true;
                }
            }
            else if(this.position[i].action=='removed'){
                if(MM.layerStore.findNode('id',this.position[i].node)!=undefined){
                    var layer=MM.layerStore.findNode('id',this.position[i].node);
                    layer.data.layer.getProperties().MTConfig.default=false;
                    MM.removeLayer(layer.data.layer.getProperties().MTConfig);
                    console.info('layer "'+layer.data.text+'" removed');
                }
                else {
                    console.info('Node id: '+this.position[i].node+' not found!');
                    datasetChanged=true;
                }
            }
            else if(this.position[i].action=='added'){
                if(MM.allLayersStore.findExact('name',this.position[i].node)!=-1){
                    MM._addHiddenLayer(this.position[i].node);
                    console.info('layer "'+MM.allLayersStore.getAt(MM.allLayersStore.findExact('name',this.position[i].node)).get('title')+'" added');
                }
                else {
                    console.info('Node id: '+this.position[i].node+' not found!');
                    datasetChanged=true;
                }
            }

        }
        this.reloadUserLayers();
        this.reloadUserLoadedLayers();
        registerLayerMove=true;
        if(datasetChanged){
            if(config.datasetChange != undefined && config.datasetChange.alert === false){

            } else {
                Ext.Msg.alert(locale.alert,locale.someChangeInDataset);
            }
        }
    }
    this.reloadUserLayers=function(){
        for(var i in this.userLayers){
            MM._geoJSONAdd(this.userLayers[i].name,this.userLayers[i].geoJson,this.userLayers[i].title);
        }
    }
    this.reloadUserLoadedLayers=function(){
        for(var i in this.userLoadedLayers){
            MM._userKMLAdd(this.userLoadedLayers[i].name, this.userLoadedLayers[i].url);
        }
    }
}

function formCreate(title,fields,buttons,url,attr)
{
    var form = Ext.create('Ext.form.Panel', {
        title: title,
        bodyPadding: 5,
        width: 350,
        url: url,
        layout: 'anchor',
        defaults: {
            anchor: '100%'
        },
        defaultType: 'textfield',
        items: fields,
        myAttr: attr,
        buttons: buttons
    });
    return form;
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

function exportPDF()
{
    var HTML_Width = $("#map").width();
    var HTML_Height = $("#map").height();
    var top_left_margin = 15;
    var PDF_Width = HTML_Width + (top_left_margin * 2);
    var PDF_Height = (PDF_Width * 1.5) + (top_left_margin * 2);
    var canvas_image_width = HTML_Width;
    var canvas_image_height = HTML_Height;

    var totalPDFPages = Math.ceil(HTML_Height / PDF_Height) - 1;

    html2canvas($("#map")[0]).then(function (canvas) {
        var imgDatajpg = canvas.toDataURL("image/jpeg", 1.0);
        var pdf = new jsPDF('p', 'pt', [PDF_Width, PDF_Height]);
        pdf.addImage(imgDatajpg, 'JPG', top_left_margin, top_left_margin, canvas_image_width, canvas_image_height);
        for (var i = 1; i <= totalPDFPages; i++) {
            pdf.addPage(PDF_Width, PDF_Height);
            pdf.addImage(imgData, 'JPG', top_left_margin, -(PDF_Height*i)+(top_left_margin*4),canvas_image_width,canvas_image_height);
        }
        pdf.save("Your_PDF_Name.pdf");
        //$("#container").hide();
    });
}

function map2Pdf()
{
    var exportOptions = {
        filter: function (element) {
          var className = element.className || '';
          return (
            className.indexOf('ol-control') === -1 ||
            className.indexOf('ol-scale') > -1 ||
            (className.indexOf('ol-attribution') > -1 &&
              className.indexOf('ol-uncollapsible'))
          );
        },
      };

    var dims = {
        A0: [1189, 841],
        A1: [841, 594],
        A2: [594, 420],
        A3: [420, 297],
        A4: [297, 210],
        A5: [210, 148],
    };

    var scaleLine = scaleLineControl;

    var format = "A4";
    var resolution = 300 //dpi;
    var dim = dims[format];
    var width = Math.round((dim[0] * resolution) / 25.4);
    var height = Math.round((dim[1] * resolution) / 25.4);
    var viewResolution = MM.map.getView().getResolution();
    var scale = 500;
    var scaleResolution =
      scale /
      ol.proj.getPointResolution(
        MM.map.getView().getProjection(),
        resolution / 25.4,
        MM.map.getView().getCenter()
      );

    map.once('rendercomplete', function () {
        exportOptions.width = width;
        exportOptions.height = height;
        domtoimage
          .toJpeg(map.getViewport(), exportOptions)
          .then(function (dataUrl) {
            var pdf = new jsPDF('landscape', undefined, format);
            pdf.addImage(dataUrl, 'JPEG', 0, 0, dim[0], dim[1]);
            pdf.save('map.pdf');
            // Reset original map size
            scaleLine.setDpi();
            MM.map.getTargetElement().style.width = '';
            MM.map.getTargetElement().style.height = '';
            MM.map.updateSize();
            MM.map.getView().setResolution(viewResolution);
          });
      });

      // Set print size
      scaleLine.setDpi(resolution);
      MM.map.getTargetElement().style.width = width + 'px';
      MM.map.getTargetElement().style.height = height + 'px';
      MM.map.updateSize();
      MM.map.getView().setResolution(scaleResolution);

}

/** styleWindows */
// stores & models

Ext.define('SWRasterStylesColorsStoreModel', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'integer' },
        { name: 'color', type: 'string' },
        { name: 'quantity', type: 'number' },
        { name: 'opacity', type: 'number' },
        { name: 'label', type: 'string' }
    ]
});

Ext.create('Ext.data.ArrayStore',{
    storeId: 'SWRasterStylesColorsStore',
    model: 'SWRasterStylesColorsStoreModel',
    data:[]
});

Ext.create('Ext.data.Store',{
    storeId: 'SWPointSymbols',
    fields: ['id','name'],
    autoLoad: true,
    data: [
        { id:'circle', name: 'circle' },
        { id:'square', name: 'square' },
        { id:'triangle', name: 'triangle' }
    ]
})


Ext.create('Ext.data.Store', {
    storeId: 'SWRasterStylesTypeStore',
    fields: ['id', 'name'],
    autoLoad: true,
    data: [
        { id: 'gradient', name: 'Gradient' },
        { id: 'intervals', name: 'Intervals' }
    ]
});

// UI
/**
 * styleWindows class to create windows to set style of a layer.
 */
var styleWindows={
    /**
     * Show a window to set style of a layer
     * @param {Ext.data.Model} record - Model of the layer
     * @param {string} servUrl - URL of the server
     */
    setStyle: function(record,servUrl){

        var id=record.get('id');
        var resourcename=record.get('resourcename');
        var type=record.get('type');
        var height=300;
        var width=450;

        if(Ext.getCmp('SWsetStyleWindow')){
            Ext.getCmp('SWsetStyleWindow').close();
        }
        switch(type){
            case 'raster':
                var form = this.rasterStyleForm({record:record,servUrl:servUrl});
                height=400;
                width=550;
                break;
            case 'vector':
                var form= this.vectorStyleForm({record:record,servUrl:servUrl});
                height=400;
                width=320;
                break;
        }

        Ext.create('Ext.window.Window', {
            id:'SWsetStyleWindow',
            title: 'Set style',
            height: height,
            width: width,
            scrollable:true,
            layout: 'fit',
            collapsible:true,
            items: form
        }).show();
    },
    /**
     * Function to create a window to set style of a raster layer
     * @param {object} config - object with the following properties:
     *   - record: model of the layer
     *   - servUrl: URL of the server
     * @return {Ext.form.Panel} - form with the elements to set style
     */
    rasterStyleForm: function(config){
        var record=config.record;
        var store=Ext.StoreManager.lookup('SWRasterStylesColorsStore');
        store.removeAll();
        var form = Ext.create('Ext.form.Panel', {
            frame: true,
            title:config.record.get('title'),
            bodyPadding: '10 10 0',
            scrollable: true,
            url: config.servUrl,
            id:'SWayerForm',
            lay:config.record.get('sourcename'),
            baseParams:{
                act:'updatestyle',
                env:localStore.getItem('env'),
                resourcename:record.get('resourcename')
            },
            defaults: {
                msgTarget: 'side',
                labelAlign: 'top'
            },
            
            items: [
                //seletore del tipo di stile,
                {   fieldLabel: 'Style type',
                    xtype: 'combobox',
                    id: 'rasterFieldFormStyleType',
                    name: 'styletype',
                    allowBlank: false,
                    displayField: 'name',
                    valueField: 'id',
                    store: Ext.StoreManager.lookup('SWRasterStylesTypeStore'),
                    queryMode: 'local',
                    emptyText: 'Select a style type',
                    valueField: 'id',
                    displayField: 'name',
                    value:'gradient',
                    allowBlank: false
                },
                //grid con le scelte valori, colore, opacità
                {   title: 'Style',
                    xtype: 'gridpanel',
                    scrollable: true,
                    minHeight: 250,
                    //bodyBorder:false,
                    border:false,
                    store: store,
                    plugins: {
                        rowediting: {
                            clicksToMoveEditor: 1,
                            autoUpdate: false
                        }
                    },
                    flex: 1,
                    tbar:[
                        {   xtype:'numberfield',
                            id:'rasterFieldFormLevels',
                            allowDecima:false,
                            minValue:0,
                            emptyText: 'Number of colours / classes',
                            listeners: {
                                change: function(field, newValue, oldValue, eOpts){
                                    console.log(newValue);
                                    if(newValue==0 || newValue == null){   
                                        Ext.getCmp('rasterFieldFormCalculate').setDisabled(true);
                                    } else {
                                        Ext.getCmp('rasterFieldFormCalculate').setDisabled(false);
                                    }
                                    
                                }
                            }
                        },
                        {   text: 'calculate',
                            id: 'rasterFieldFormCalculate',
                            disabled: true,
                            record:record,
                            handler: function(btn, eOpts){
                                var grid=btn.up('gridpanel');
                                var store=grid.getStore();
                                store.removeAll();

                                var record=btn.record;
                                console.log(record);
                                var min=quantity=record.get('minv');
                                var max=record.get('maxv');
                                var interval=Ext.getCmp('rasterFieldFormLevels').getValue();
                                var delta=(max-min)/interval;
                                for (var i=0; i<interval; i++){
                                    quantity+=delta;
                                    var rec= Ext.create('SWRasterStylesColorsStoreModel', {
                                        id: i,
                                        label: quantity,
                                        quantity: quantity,
                                        color: 'ff0000',
                                        opacity:1
                                    });
                                    store.add(rec);
                                }
                            }
                        },
                        "-",
                        {   text: 'Unique values',
                            disabled: record.get('subtype')=='integer' ? false : true,
                            record:record,
                            handler: function(btn, eOpts){
                                var layer=record.get('resourcename');
                                Ext.getCmp('rasterFieldFormStyleType').setValue('intervals');
                                var grid=btn.up('gridpanel');
                                var store=grid.getStore();
                                store.removeAll();

                                var resp= styleWindows.rangeClassCalculator('tif_values',layer,config.servUrl);
                                var records = resp.data;
                                for (var i in records) {
                                    var rec= Ext.create('SWRasterStylesColorsStoreModel', {
                                        id: i,
                                        label: records[i],
                                        quantity: records[i],
                                        color: 'ff0000',
                                        opacity:1
                                    });
                                    store.add(rec);
                                }
                            }
                        },
                        "->",
                        {   text: 'add',
                            handler: function(btn, eOpts){
                                var grid=btn.up('gridpanel');
                                var store=grid.getStore();
                                var id=store.getCount();
                                var rec= Ext.create('SWRasterStylesColorsStoreModel', {
                                    id: id,
                                    label: null,
                                    quantity: null,
                                    color: null,
                                    opacity:1
                                });
                                store.add(rec);
                                grid.findPlugin('rowediting').startEdit(rec,0);
                            }
                        },
                        {   text: 'Remove',
                            handler: function(btn, eOpts){
                                var grid=btn.up('gridpanel');
                                var store=grid.getStore();
                                store.removeAll();
                            }
                        }
                    ],
                    columns: [
                        {   header: 'Label',
                            dataIndex: 'label',
                            decimalSeparator: '.',
                            flex:1,
                            submitLocaleSeparator:false,
                            xtype: 'numbercolumn',
                            editor: {
                                xtype: 'numberfield',
                                allowBlank: false
                            }
                        },
                        {   header: 'Value',
                            dataIndex: 'quantity',
                            decimalSeparator: '.',
                            flex:2,
                            submitLocaleSeparator:false,
                            xtype: 'numbercolumn',
                            editor: {
                                xtype: 'numberfield',
                                allowBlank: false
                            }
                        },
                        {   header: 'Color',
                            dataIndex: 'color',
                            editor: {
                                xtype: 'colorfield',
                                allowBlank: false
                            }
                        },
                        {   header: 'Opacity',
                            dataIndex: 'opacity',
                            decimalSeparator: '.',
                            submitLocaleSeparator:false,
                            xtype: 'numbercolumn',
                            editor: {
                                xtype: 'numberfield',
                                allowBlank: false,
                                minValue: 0,
                                maxValue: 1
                            }
                        },
                        {   text: 'Actions',
                            tooltip: 'Actions',
                            xtype: 'actioncolumn',
                            width: 80,
                            menuDisabled:true,
                            sortable:false,
                            items:[
                                {   tooltip: 'Remove',
                                    iconCls: 'pl_delete',
                                    handler: function(grid, rowIndex, colIndex, item, e, record){
                                        grid.getStore().remove(record);
                                    }
                                }
                            ]
                        }
                    ]
                }
            ],
            buttons: [
                {   text: 'Register',
                    handler: function(btn, eOpts){
                        var form = btn.up('form').getForm();
                        var store=Ext.StoreManager.lookup('SWRasterStylesColorsStore');
                        var data=[];
                        if (store.getCount()>0){
                            store.each(function(rec){
                                data.push(rec.data);
                            });
                            form.baseParams.data= Ext.JSON.encode(data);
                            if (form.isValid()) {   
                                Ext.getCmp('SWayerForm').mask('registering....');
                                form.submit({
                                    success: function(form, action) {     
                                        Ext.getCmp('SWayerForm').unmask();        
                                        Ext.Msg.alert('Success', "Style in publishing ...");
                                        //Ext.data.StoreManager.lookup('enea-jobsStore').reload();
                                        //var res=Ext.JSON.decode(response.responseText);
                                        var res=action.result;
                                        var layName=action.getParams().resourcename;
                                        if(res.userStyle != undefined){
                                            var layer=MM._getLayerByName(layName);
                                            if(layer != null){
                                                layer.getSource().updateParams({'STYLES':res.userStyle});
                                                layer.getProperties().MTConfig.references.userStyle=res.userStyle;
                                            }
                                        }
                                        styleWindows.legendUpdate(layName);
                                    },
                                    failure: function(form, action) {
                                        Ext.getCmp('SWayerForm').unmask();
                                        Ext.Msg.alert('Failure', "An error occoured!");
                                    }
                                });
                            }
                        } else {
                            Ext.Msg.alert('Info', "No coulors selected");
                        }
                    }
                }
            ]
        });
        return form;
    },

    /**
     * Creates a form for setting vector styles based on the geometry type.
     * The form includes fields for configuring fill, stroke, and symbol properties.
     * 
     * @param {Object} config - Configuration object containing layer details.
     * @param {Ext.data.Model} config.record - Model of the layer with subtype and title.
     * @param {string} config.servUrl - Server URL for form submission.
     * 
     * @returns {Ext.form.Panel} An ExtJS form panel for vector style configuration.
     */
    vectorStyleForm: function(config){
        var geometype=config.record.get('subtype');
        switch (geometype) {
            case 'polygon':
            default:
                items=[
                    {   xtype: 'fieldset',
                        title: 'Fill',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'colorfield',
                                fieldLabel: 'Color',
                                name: 'fill',
                                allowBlank: false,
                                listeners:{
                                    change: function(picker) {
                                        console.log('#'+picker.getValue());
                                    }
                                }
                            },
                            {   xtype: 'numberfield',
                                allowBlank: false,
                                decimalSeparator: '.',
                                decimalPrecision: 1,
                                minValue: 0,
                                maxValue: 1,
                                fieldLabel: 'Opacity',
                                name: 'fill-opacity',
                                value: 1
                            }
                        ]
                    },
                    {   xtype: 'fieldset',
                        title: 'Stroke',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'colorfield',
                                fieldLabel: 'Color',
                                name: 'stroke',
                                allowBlank: false
                            },
                            {   xtype: 'numberfield',
                                allowBlank: false,
                                allowDecimal: false,
                                minValue: 0,
                                fieldLabel: 'Width',
                                name: 'stroke-width',
                                value: 1
                            }
                        ]
                    }
                ]
                break;
            case 'line':
                items=[
                    {   xtype: 'fieldset',
                        title: 'Stroke',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'colorfield',
                                fieldLabel: 'Color',
                                name: 'stroke',
                                allowBlank: false
                            },
                            {   xtype: 'numberfield',
                                allowBlank: false,
                                allowDecimal: false,
                                minValue: 0,
                                fieldLabel: 'Width',
                                name: 'stroke-width',
                                value: 1
                            }
                        ]
                    }
                ]
                break;
            case 'point':
                items=[
                    {   xtype: 'fieldset',
                        title: 'Symbol',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'combobox',
                                fieldLabel: 'Symbol type',
                                name: 'mark',
                                store:Ext.StoreManager.lookup('SWPointSymbols'),
                                queryMode: 'local',
                                value:'circle',
                                displayField: 'name',
                                valueField: 'id',
                                allowBlank: false
                            },
                            {   xtype: 'numberfield',
                                allowBlank: false,
                                allowDecimal: false,
                                minValue: 0,
                                fieldLabel: 'Width',
                                name: 'size',
                                value: 1
                            }
                        ]
                    },
                    {   xtype: 'fieldset',
                        title: 'Fill',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'colorfield',
                                fieldLabel: 'Color',
                                name: 'fill',
                                allowBlank: false
                            }
                        ]
                    },
                    {   xtype: 'fieldset',
                        title: 'Stroke',
                        defaults: {
                            anchor: '100%'
                        },
                        items: [
                            {   xtype: 'colorfield',
                                fieldLabel: 'Color',
                                name: 'stroke',
                                allowBlank: false
                            },
                            {   xtype: 'numberfield',
                                allowBlank: false,
                                allowDecimal: false,
                                minValue: 0,
                                fieldLabel: 'Width',
                                name: 'stroke-width',
                                value: 1
                            }
                        ]
                    }
                ]
                break;
        }
        
        var form = Ext.create('Ext.form.Panel', {
            frame: true,
            title:config.record.get('title'),
            bodyPadding: 10,
            scrollable: true,
            id: 'SWayerVSForm',
            url: config.servUrl,
            baseParams: {
                act: 'updatestyle',
                env:localStore.getItem('env'),
                styletype:config.record.get('subtype'),
                resourcename:config.record.get('resourcename')
            },
            defaults: {
                msgTarget: 'side',
                labelAlign: 'top'
            },
            items: items,

            buttons: [{
                text: 'Register',
                handler: function(btn, eOpts){
                    var form= btn.up('form').getForm();
                    if(form.isValid()){
                        Ext.getCmp('SWayerVSForm').mask('registering....')
                        form.submit({
                            success: function(form, action) {
                                Ext.getCmp('SWayerVSForm').unmask()
                                Ext.Msg.alert('Success', "Style in publishing ...");
                                //Ext.data.StoreManager.lookup('enea-jobsStore').reload();
                                //var res=Ext.JSON.decode(response.responseText);
                                var res=action.result;
                                var layName=action.getParams().resourcename;
                                //MTConfig.references.styleUrl
                                if(res.userStyle != undefined){
                                    var layer=MM._getLayerByName(layName);
                                    if(layer != null){
                                        layer.getSource().updateParams({'STYLES':res.userStyle});
                                        layer.getProperties().MTConfig.references.userStyle=res.userStyle;
                                    }
                                }
                                styleWindows.legendUpdate(layName);
                            },
                            failure: function(form, action) {
                                Ext.getCmp('SWayerForm').unmask()
                                Ext.Msg.alert('Failure', "Style in publishing ...");
                            }
                        });
                    }
                }
            }]
        });
        return form;
    },
    
    /**
     * Given an action (e.g. 'getClassRange'), a layer name, and a service URL,
     * this function makes an AJAX request to the server to calculate the range
     * of values for the given action and layer. 
     * 
     * The request is synchronous, so the function waits for the response
     * before returning.
     * 
     * If the request is successful, the response is JSON-decoded and returned.
     * If the request fails, an error is logged to the console, and null is
     * returned.
     * 
     * @param {String} act The action to perform on the server.
     * @param {String} layer The name of the layer for which to calculate the range.
     * @param {String} sevUrl The URL of the server to make the request to.
     * @return {Object|null} The response from the server, or null if the request failed.
     */
    rangeClassCalculator:function(act,layer,sevUrl){
        var resp;
        Ext.Ajax.request({
            async: false,
            url:sevUrl,
            params:{
                act: act,
                layer:layer,
                env:localStore.getItem('env')
            },
            success: function(response, opts) {
                resp = Ext.JSON.decode(response.responseText);
            },
            failure: function(response, opts) {
                console.error('server-side failure with status code ' + response.status);
            }
        });
        return resp;
    },
    /**
     * Given a layer name, this function updates the legend for the layer by first
     * removing the legend, then updating the layer's time parameter to the current
     * date and time, and finally adding the legend back.
     * 
     * @param {String} layerName The name of the layer to update the legend for.
     */
    legendUpdate(layerName){
        var now=new Date();
        var layer=MM._getLayerByName(layerName);
        var visible=false;
        if(layer.isVisible()){
            MM._legendRemove(layer);
            visible=true;
        }
        layer.getSource().updateParams({"time":now.toISOString()});
        if(visible){
            MM._legendAdd(layer);
        }
    },
    dataset: function(config){
        /*
            config={
                act: 'new',
                url: 'url',
                baseParams:{
                    act:'createenv'
                }
            }
         */
        if(config.act==undefined){
            Ext.Msg.alert('warning','Undefined action');
        } else {
            switch(config.act){
                case 'new':
                default:
                    var form=Ext.create('Ext.form.Panel', {
                        bodyPadding: 5,

                        url: config.url,
                        baseParams:config.baseParams,

                        layout: 'anchor',
                        defaults: {
                            anchor: '100%'
                        },
                    
                        // The fields
                        defaultType: 'textfield',
                        items: [{
                            fieldLabel: 'Dataset name',
                            name: 'name',
                            allowBlank: false
                        }],
                    
                        // Reset and Submit buttons
                        buttons: [{
                            text: 'Reset',
                            handler: function() {
                                this.up('form').getForm().reset();
                            }
                        }, {
                            text: 'Submit',
                            formBind: true, //only enabled once the form is valid
                            disabled: true,
                            handler: function() {
                                var form = this.up('form').getForm();
                                if (form.isValid()) {
                                    form.submit({
                                        success: function(form, action) {
                                            localStore.setItem('env',action.result.envno);
                                            Ext.Msg.alert('Success', "New dataset created");
                                            location.reload();
                                        },
                                        failure: function(form, action) {
                                            Ext.Msg.alert('Failed', action.result.msg);
                                        }
                                    });
                                }
                            }
                        }]
                    });
                    styleWindows.datasetWindow(form,'New Dataset');
                    break
            }
        }
    },
    datasetWindow: function(form, title){
        if(Ext.getCmp('SWDatasetWin') != undefined){
            Ext.getCmp('SWDatasetWin').close();
        }

        Ext.create('Ext.window.Window', {
            id:'SWDatasetWin',
            title: title,
            height: 200,
            width: 300,
            scrollable:true,
            layout: 'fit',
            collapsible:true,
            items: form
        }).show();
    }
}
