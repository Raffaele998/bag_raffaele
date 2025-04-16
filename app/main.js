/**
 * Created by Luigi Marotta and Marco Colandrea @ariespace s.r.l 
 * <luigi.marotta@ariespace.com,  marco.colandrea@ariespace.com>.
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

function serializer(config){
    /*console.log(config.property);
    console.log(this.getOperator());
    console.log(config.value);
    console.log(config.operator);*/
    return {value:config.value,property:config.property,operator:this.getOperator()}
}

localStore = new Ext.util.LocalStorage({ id: 'MTE' });
if(localStore.getItem('layersPosition')===null){
    localStore.setItem('layersPosition','[]');
}

if(localStore.getItem('userLayers')===null){
    localStore.setItem('userLayers','[]');
}

if(localStore.getItem('userLoadedLayers')===null){
    localStore.setItem('userLoadedLayers','[]');
}

var timeout = 10 * 60 * 1000; //timeout in milliseconds for request
var themesData = [
    { "uri": "lib/ext/build/classic/theme-crisp/resources/theme-crisp-all.css", "name": "Crisp" },
    { "uri": "lib/ext/build/classic/theme-crisp-touch/resources/theme-crisp-touch-all.css", "name": "Crisp Touch" },
    { "uri": "lib/ext/build/classic/theme-triton/resources/theme-triton-all.css", "name": "Triton" },
    { "uri": "lib/ext/build/classic/theme-triton-touch/resources/theme-triton-touch-all.css", "name": "Triton Touch" },
    { "uri": "lib/ext/build/classic/theme-neptune/resources/theme-neptune-all.css", "name": "Neptune" },
    { "uri": "lib/ext/build/classic/theme-neptune-touch/resources/theme-neptune-touch-all.css", "name": "Neptune Touch" },
    { "uri": "lib/ext/build/classic/theme-material/resources/theme-material-all.css", "name": "Material" },
    { "uri": "lib/ext/build/classic/theme-aria/resources/theme-aria-all.css", "name": "Aria"}
];
var registerLayerMove=true;

var languagesPath = "etc/i18n/";

var language;
var langId;
var locale;

var config;
var datasets;
var drawOnUserLayer = true;
var layerUserGeometry = 'Point';
var _MTEVersion_

var logged = getCookie('logged') ? getCookie('logged') : false;

localStore.setItem('isMobile',getCookie('isMobile'));

if(localStore.getItem('env')===null){
    console.info('main environment');
    localStore.setItem('env','0');
}

Ext.create('Ext.data.Store', {
    autoLoad: true,
    storeId: 'projstore',
    fields: [
        {
            name: "srs",
            type: "string"
        },
        {
            name: "name",
            type: "string"
        },
        {
            name: "xmin",
            type: "number"
        },
        {
            name: "ymin",
            type: "number"
        },
        {
            name: "xmax",
            type: "number"
        },
        {
            name: "ymax",
            type: "number"
        }
    ]
});


Ext.application({
    name: 'BAG v2.0',

    /**
     * Launch function to initialize the application.
     *
     * @return {void} 
     */
    launch: function () {
        Ext.Ajax.setTimeout(timeout);
        Ext.Ajax.request({
            async: false,
            timeout: timeout,
            url: "app/version.json",
            success: function (response, opts) {
                var res=Ext.JSON.decode(response.responseText);
                _MTEVersion_=res.version;
            },
            failure: function (response, opts) {
                console.error('server-side failure with status code ' + response.status);
            }
        });

        if (logged) {
            sessionKeepAlive();
            appInit();
            var keepAlive = setInterval(sessionKeepAlive, 1000 * 60 * 5);
        }
        else {
            removeAllCookie();
            window.location.assign('index.html');
        }
        
    }
});

MTConfig = {
    dataset: null,
    leaves: [],
    configDefaults: {
        date: null, tools: [], Actioncolumn: [], tsactioncolumn: [], toolbar: [], tstoolbar: [], allDate: [],
        titlePrefix: null, default: false, type: 'raster', icon: null, references: null, timeGroup: null, edit: null,
        grid: null, MMHidden: false, geoserverurlsrv: null, timeGroupGrid: null
    },
    isConfigured: function () {
        return (this.dataset === null) ? false : true;
    },
    init: function (dataset) {
        this.dataset = dataset;
        this.findLeaves(this.dataset, 'root', "Root", true)
    },
    collectLeaf: function (branch, name, title, expanded) {
        if (branch.items == undefined) {
            var newLeaf = {
                group: name,
                groupTitle: title,
                groupExpanded: (expanded != undefined) ? expanded : true
            };
            for (var i in this.configDefaults) {
                if (branch[i] == undefined) {
                    newLeaf[i] = this.configDefaults[i];
                }
            }
            for (var j in branch) {
                newLeaf[j] = branch[j];
            }
            newLeaf.idfield = newLeaf.references.idfield;
            if (newLeaf.references.geoserverurlsrv == undefined) {
                if (config.geoserver.urlsrv == undefined) {
                    newLeaf.geoserverurlsrv = config.geoserver.url
                }
                else {
                    newLeaf.geoserverurlsrv = config.geoserver.urlsrv;
                }
            };

            this.leaves.push(newLeaf);
            return true;
        }
        else {
            return false;
        }
    },
    findLeaves: function (branchItems, branchName, branchTitle, branchExapnded) {
        for (var i in branchItems) {
            var branch = branchItems[i];
            if (!this.collectLeaf(branch, branchName, branchTitle, branchExapnded)) {
                this.findLeaves(branchItems[i].items, branchItems[i].name, branchItems[i].title, branchItems[i].expanded);
            }
        }
    },
    getConfig: function (name) {
        if (this.isConfigured()) {
            if (this.leaves.length > 0) {
                for (var i in this.leaves) {
                    if (this.leaves[i].name == name) {
                        return this.leaves[i];
                    }
                }
                console.warn('no layer found named ' + name);
                return -1;
            }
            else {
                console.warn('no lahers found');
                return -1;
            }
        }
        else {
            console.warn('MTConfig not initialized');
            return -1;
        }
    }
}

timeLabel = 'loading time';
/**
 * Function to load language data from the server and handle success and failure cases.
 *
 * @return {void} 
 */
function langLoad() {
    Ext.ariaWarn = Ext.emptyFn; //compatibility with aria warn (ExtJs 6);
    Ext.Ajax.request({
        async: false,
        timeout: timeout,
        url: "server/language.php",
        success: function (response, opts) {
            var res = Ext.decode(response.responseText);
            dataLang = res.languages;
            if (getCookie('langId') == null) {
                setCookie('langId', res.default);
                Ext.Loader.loadScript({
                    url: "lib/ext/build/classic/locale/locale-" + getCookie('langId') + ".js"
                });
            }
        },
        failure: function (response, opts) {
            Ext.getBody().unmask();
            console.timeEnd(timeLabel);
            console.warn('etc/i18n/' + localfile + ' no found');
        }
    });

    langStore = Ext.create('Ext.data.Store', {
        fields: ['id', 'file', 'lang'],
        id: 'langstore',
        data: dataLang
    });

    language = langStore.getAt(langStore.findExact('id', getCookie('langId'))).get('file');
    langId = getCookie('langId');
    Ext.Loader.loadScript({
        url: "lib/ext/build/classic/locale/locale-" + langId + ".js"
    });

    Ext.Ajax.request({
        async: false,
        timeout: timeout,
        url: languagesPath + language,
        success: function (response, opts) {
            locale = Ext.decode(response.responseText);

            locale._TR = function (s) {
                if (this[s] != undefined) {
                    return this[s];
                }
                else {
                    return s;
                }
            }
        },
        failure: function (response, opts) {
            Ext.getBody().unmask();
            console.timeEnd(timeLabel);
            console.warn('etc/i18n/' + localfile + ' no found');
        }
    });
}

var plugins;
/**
 * Initializes the application by loading necessary plugins, layout, map tools, and configurations.
 *
 * @return {void} 
 */
function appInit() {
    console.info('loading start');
    console.time(timeLabel);
    Ext.getBody().mask('Initializing ....');

    langLoad();

    Ext.Ajax.request({
        async: false,
        timeout: timeout,
        url: "server/plugins.php",
        method:'GET',
        params:{
            env:localStore.getItem('env')
        },
        success: function (response, opts) {
            plugins = Ext.decode(response.responseText);

            for (var i = 0; i < plugins.plugins.length; i++) {
                var a = new Date();
                var pUrl = plugins.plugins[i].url;
                if (pUrl instanceof Array) {
                    for (var j in pUrl) {
                        Ext.Loader.loadScript({
                            url: "plugins/" + pUrl[j] + '?' + a.getTime()
                        });
                    }
                }
                else {
                    Ext.Loader.loadScript({
                        url: "plugins/" + pUrl + '?' + a.getTime()
                    });
                }
            }

            Ext.Loader.loadScript({
                url: "app/layout.js"
            });
            Ext.Loader.loadScript({
                url: "app/maptools.js",
                onLoad: function () {
                    Ext.getBody().unmask();
                    Ext.getBody().mask('Loading configuration ....');
                    MM = new MapManager();
                    LP= new layersPosition();
                    sessionKeepAlive(false);

                    Ext.Ajax.request({
                        async: false,
                        timeout: timeout,
                        url: "server/custom.php",//"etc/custom.json",
                        method:'GET',
                        params:{
                            env:localStore.getItem('env')
                        },
                        success: function (response, opts) {
                            config = Ext.decode(response.responseText);
                            //var lsId=config.MTEId==undefined ? config.layout.title : config.MTEId;
                            //localStore.setConfig('id',lsId);
                            if (config.skipGetCapabilities === undefined) {
                                config.skipGetCapabilities = false;
                            }
                            if (config.usepaging === undefined) {
                                config.usepaging = false;
                            }
                            document.title = config.layout.title + ' (bag-' + MM.Version + ')';
                            if (isMobile()) {
                                config.button.text = false;
                            }
                            if (config.drawGeometry != undefined) {
                                layerUserGeometry=config.drawGeometry;
                                MM.drawGeometry = config.drawGeometry;
                            }
                            if (config.userGeometrySave == undefined) {
                                config.userGeometrySave = {
                                    remote: false
                                };
                            }
                            if (config.infoInWindow==undefined){
                                config.infoInWindow=false;
                            }
                            if(config.timeNavigator==undefined){
                                config.timeNavigator=false;
                            }
                            //tablegend in coockies
                            if(localStore.getItem('tabLegend') == null){
                                if(config.tabLegend==undefined){
                                    config.tabLegend = true;
                                }
                                localStore.setItem('tabLegend',config.tabLegend);
                            }
                            if(localStore.getItem('legendInline')==null){
                                if(config.legendInline==undefined){
                                    config.legendInline = false;
                                }
                                localStore.setItem('legendInline',config.legendInline);
                            }
                            //if(config.dirictOrderLayer==undefined){
                            config.dirictOrderLayer = true
                            //}
                            if(getCookie('themes')==null){
                                if(config.layout.mainTheme!=undefined){
                                    var href=getThemeUri(config.layout.mainTheme);
                                    if(href!=null){
                                        setCookie('themes',href);
                                    }
                                }
                            }
                        },
                        failure: function (response, opts) {
                            Ext.getBody().unmask();
                            console.timeEnd(timeLabel);
                            console.error('server-side failure with status code ' + response.status);
                        }
                    });
                    Ext.getBody().unmask();
                    Ext.getBody().mask('Loading datasets ....');

                    userSRS();
                    layoutInit();

                    var popup = new ol.Overlay({
                        element: document.getElementById('popup')
                    });

                    var provider = myProvider({ url: 'plugins/geocoding/geoprov.php' });
                    //Instantiate with some options and add the Control
                    var geocoder = new Geocoder('nominatim', {
                        provider: 'osm',
                        lang: language,
                        placeholder: locale.search,
                        limit: 5,
                        debug: false,
                        autoComplete: true,
                        keepOpen: true,
                        preventPanning:true,
                        debug:true
                    });
                    MM.map.addControl(geocoder);

                    //Listen when an address is chosen
                    geocoder.on('addresschosen', function (evt) {
                        console.info(evt);
                        MM.map.getView().fit(evt.bbox, { size: MM.map.getSize(), maxZoom:17 });
                    });

                    Ext.getBody().unmask();
                    console.timeEnd(timeLabel);
                    LP.rearrangeLayers();
                }
            });

        },
        failure: function (response, opts) {
            Ext.getBody().unmask();
            console.timeEnd(timeLabel);
            console.error('server-side failure with status code ' + response.status);
        }
    });
}

/**
 * Retrieves the URI of a theme based on its name.
 *
 * @param {string} themeName - The name of the theme.
 * @return {string|null} The URI of the theme, or null if not found.
 */
function getThemeUri(themeName){
    themeUri=null;
    for(var i in themesData){
        if(themesData[i].name==themeName){
            themeUri=themesData[i].uri;
        }
    }
    return themeUri;
}

/**
 * A provider function that includes methods to get parameters for a search request
 * and handle the response by mapping the features.
 *
 * @param {object} options Options object with query, key, lang, countrycodes, and limit properties
 * @return {object} An object containing methods for search request parameters and handling the response
 */
function myProvider(options) {
    var url = options.url;
    return {
        /**
         * Get the url, query string parameters and optional JSONP callback
         * name to be used to perform a search.
         * @param {object} options Options object with query, key, lang,
         * countrycodes and limit properties.
         * @return {object} Parameters for search request
         */
        getParameters: function (opt) {
            return {
                url: url,
                //callbackName: 'callback',
                params: {
                    query: opt.query,
                },
            };
        },
        /**
         * Given the results of performing a search return an array of results
         * @param {object} data returned following a search request
         * @return {Array} Array of search results
         */
        handleResponse: function (results) {
            // The API returns a GeoJSON FeatureCollection
            if (results && results.features && results.features.length) {
                return results.features.map(function (feature) {
                    console.log(feature);
                    var coor = feature.geometry.coordinates;//ol.proj.transform(feature.geometry.coordinates , 'EPSG:4326', 'EPSG:3857');
                    console.log(coor);
                    var bbox = feature.bbox;//ol.proj.transformExtent(feature.bbox, 'EPSG:4326', 'EPSG:3857');
                    console.log(bbox);
                    return {
                        lon: coor[0],//feature.geometry.coordinates[0],
                        lat: coor[1],//feature.geometry.coordinates[1],
                        address: {
                            // Simply return a name in this case, could also return road,
                            // building, house_number, city, town, village, state,
                            // country
                            name: feature.properties.search_full,
                        },
                        bbox: bbox //feature.bbox,
                    };
                });
            } else {
                return;
            }
        },
    };
}

/**
 * Checks if any of the layers in the given datasets are editable.
 *
 * @param {Array} datasets - An array of datasets containing layers.
 * @return {void} This function does not return anything.
 */
function chkEditableLayers(datasets) {
    try{
        for (var i = 0; i < datasets.length; i++) {
            for (var j = 0; j < datasets[i].items.length; j++) {
                if ((datasets[i].items[j].type == 'tsvector') || (datasets[i].items[j].type == 'vector')) {
                    if (datasets[i].items[j].edit != undefined) {
                        if (datasets[i].items[j].edit.editable == true) {
                            drawOnUserLayer = false;
                        }
                    }
                }
            }
        }
    }
    catch(e){
        console.error(e);
    }
}

/**
 * Adds user-defined projections to the 'projstore' store.
 *
 * @return {void}
 */
function userSRS() {
    var store = Ext.StoreMgr.get('projstore');
    console.group('User Projections');
    for (var i = 0; i < config.userprj.length; i++) {
        var datum = {};
        proj4.defs(config.userprj[i].srs, config.userprj[i].def);
        ol.proj.proj4.register(proj4);
        datum.srs = config.userprj[i].srs;
        datum.name = (config.userprj[i].name != undefined) ? config.userprj[i].name : config.userprj[i].srs;
        datum.xmin = datum.ymin = datum.xmax = datum.ymax = null
        if (config.userprj[i].projectedBounds != undefined) {
            if (config.userprj[i].projectedBounds.length = 4) {
                datum.xmin = config.userprj[i].projectedBounds[0];
                datum.ymin = config.userprj[i].projectedBounds[1];
                datum.xmax = config.userprj[i].projectedBounds[2];
                datum.ymax = config.userprj[i].projectedBounds[3];
            }
        }
        if (config.userprj[i].enabled) {
            store.add(datum);
        }
        console.info(config.userprj[i].srs + ' added');
    }
    console.groupEnd('User Projections');
}

/**
 * Determines if the current device is a mobile device.
 *
 * @return {boolean} Returns true if the device is a mobile device, false otherwise.
 */
function isMobile() {
    if(localStore.getItem('isMobile')=='true'){
        return true;
    }
    else{
        var mobile = ['iphone', 'ipad', 'android', 'blackberry', 'nokia', 'opera mini', 'windows mobile', 'windows phone', 'iemobile'];
        for (var i in mobile) if (navigator.userAgent.toLowerCase().indexOf(mobile[i].toLowerCase()) > 0) return true;

        // nothing found.. assume desktop
        return false;
    }
}

function sessionKeepAlive(async) {
    async = (async == undefined) ? true : async;
    Ext.Ajax.request({
        async: async,
        url: 'server/util.php',
        params: {
            act: 'check'
        },
        method: 'POST',
        success: function (response, opts) {
            var text = response.responseText;
            var resp = Ext.JSON.decode(text, true);
            if (resp.success) {
                setCookie('logged', true, 10000);
            }
            else {
                removeAllCookie();
                window.location.assign("index.html");
            }

        },
        failure: function (response, opts) {
            console.error('server-side failure with status code ' + response.status);
        }
    });
}
