localStore = new Ext.util.LocalStorage({ id: 'MTE' });
if(localStore.getItem('layersPosition')===null){
    localStore.setItem('layersPosition','[]');
}

if(localStore.getItem('userLayers')===null){
    localStore.setItem('userLayers','[]');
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
            window.location.assign('mobile.html');
        }
        
    }
});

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
                window.location.assign("mobile.html");
            }

        },
        failure: function (response, opts) {
            console.error('server-side failure with status code ' + response.status);
        }
    });
}

timeLabel = 'loading time';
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

function appInit()
{
    console.info('loading start');
    console.time(timeLabel);
    Ext.getBody().mask('Initializing ....');

    langLoad();

    Ext.Loader.loadScript({
        url: "app/maptoolsmobile.js",
        onLoad: function () {
            Ext.getBody().unmask();
            Ext.getBody().mask('Loading configuration ....')

            MMM = new MapManagerMobile();

            Ext.Ajax.request({
                async: false,
                timeout: timeout,
                url: "server/custom.php",//"etc/custom.json",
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
                    config.dirictOrderLayer = true
                    layoutInit();
                    userSRS();
                },
                failure: function (response, opts) {
                    Ext.getBody().unmask();
                    console.timeEnd(timeLabel);
                    console.error('server-side failure with status code ' + response.status);
                }
            });
            
            Ext.getBody().unmask();

            Ext.getBody().unmask();
            console.timeEnd(timeLabel);
        }
    });
}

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