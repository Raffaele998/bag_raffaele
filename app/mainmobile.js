localStore = new Ext.util.LocalStorage({ id: 'MTEmobile' });
if(localStore.getItem('layersPosition')===null){
    localStore.setItem('layersPosition','[]');
}

if(localStore.getItem('userLayers')===null){
    localStore.setItem('userLayers','[]');
}

if(localStore.getItem('env')===null){
    localStore.setItem('env','0');
}

var firstLayout=true;
var timeout = 10 * 60 * 1000; //timeout in milliseconds for request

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

Ext.application({
    name: 'BAG v2.0',

    /**
     * Launch function to initialize the application.
     *
     * This function makes an AJAX request to retrieve the version information from the "app/version.json" file.
     * If the request is successful, the version information is stored in the global variable "_MTEVersion_".
     * If the request fails, an error message is logged to the console.
     *
     * If the user is logged in, the function calls the "sessionKeepAlive" function to keep the session alive,
     * and then calls the "appInit" function to initialize the application.
     * It also sets up an interval to periodically call the "sessionKeepAlive" function.
     *
     * If the user is not logged in, the function removes all cookies and redirects the user to the "index.html" page.
     *
     * @return {void}
     */
    launch: function () {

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

/**
 * Sends an asynchronous request to the server to check if the user session is still active.
 * If the session is active, sets a cookie named 'logged' to true with an expiration time of 10,000 seconds.
 * If the session is not active, removes all cookies and redirects the user to the 'index.html' page.
 *
 * @param {boolean} [async=true] - Whether the request should be sent asynchronously.
 * @return {void}
 */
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

timeLabel = 'loading time';
/**
 * Loads the language data from the server and sets the language store and locale.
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
        /**
         * Success callback function for an AJAX request. Decodes the response text and sets the locale object.
         *
         * @param {Object} response - The response object containing the decoded response text.
         * @param {Object} opts - The options object for the AJAX request.
         * @return {void} This function does not return anything.
         */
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
        /**
         * Handles the failure case for retrieving language data.
         *
         * @param {Object} response - The response object from the request
         * @param {Object} opts - The options object for the request
         * @return {void}
         */
        failure: function (response, opts) {
            console.timeEnd(timeLabel);
            console.warn('etc/i18n/' + localfile + ' no found');
        }
    });
}

/**
 * Initialize the application by loading necessary resources and making Ajax requests.
 *
 * @return {void} No return value
 */
function appInit()
{
    console.info('loading start');
    console.time(timeLabel);

    langLoad();

    Ext.Loader.loadScript({
        url: "app/maptoolsmobile.js",
        /**
         * Function called when something is loaded.
         *
         * @return {void} 
         */
        onLoad: function () {

            MMM = new MapManagerMobile();

            Ext.Ajax.request({
                async: false,
                timeout: timeout,
                url: "server/custom.php",//"etc/custom.json",
                params: {
                    env: localStore.getItem('env')
                },
                /**
                 * Handles the success callback of an AJAX request.
                 *
                 * @param {Object} response - The response object.
                 * @param {Object} opts - The options object.
                 * @return {void}
                 */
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
                    if(config.tabLegend==undefined){
                        config.tabLegend=true;
                    }
                    config.dirictOrderLayer = true;
                    layoutInit();
                    userSRS();
                },
                /**
                 * Handles the failure callback of an AJAX request.
                 *
                 * @param {Object} response - The response object.
                 * @param {Object} opts - The options object.
                 * @return {void}
                 */
                failure: function (response, opts) {
                    console.timeEnd(timeLabel);
                    console.error('server-side failure with status code ' + response.status);
                }
            });
            console.timeEnd(timeLabel);
        }
    });
}

/**
 * Registers user-defined projections and adds them to the 'projstore' store.
 *
 * @return {void}
 */
function userSRS() {
    //var store = Ext.StoreMgr.get('projstore');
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
        /*if (config.userprj[i].enabled) {
            store.add(datum);
        }*/
        console.info(config.userprj[i].srs + ' added');
    }
    console.groupEnd('User Projections');
}