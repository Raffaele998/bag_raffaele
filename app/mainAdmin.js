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

var timeout = 10*60*1000; //timeout in milliseconds for request
var themesData=[
    {"uri":"lib/ext/build/classic/theme-crisp/resources/theme-crisp-all.css", "name":"Crisp"},
    {"uri":"lib/ext/build/classic/theme-crisp-touch/resources/theme-crisp-touch-all.css", "name":"Crisp Touch"}/*,
    {"uri":"lib/ext/build/classic/theme-neptune/resources/theme-neptune-all.css", "name":"Neptune"},
    {"uri":"lib/ext/build/classic/theme-neptune-touch/resources/theme-neptune-touch-all.css", "name":"Neptune Touch"}*/
];

var languagesPath="etc/i18n/";

var language;
var langId;
var locale;

var config;
var datasets;
var drawOnUserLayer=true;
var layerUserGeometry='Polygon';

var logged = getCookie('logged') ? getCookie('logged') : false;

Ext.create('Ext.data.Store', {
    autoLoad: true,
    storeId: 'projstore',
    fields:[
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
    name   : 'BAG v2.0 - Admin',

    launch : function() {

        if(logged){
            appInit();
            var keepAlive = setInterval(sessionKeepAlive, 1000*60*5);
        }
        else {
            window.location.assign('index.html');
        }


    }
});

function langLoad()
{
    Ext.ariaWarn = Ext.emptyFn; //compatibility with aria warn (ExtJs 6);
    Ext.Ajax.request({
        async:false,
        timeout: timeout,
        url: "server/language.php",
        success:function(response,opts){
            var res = Ext.decode(response.responseText);
            dataLang = res.languages;
            if(getCookie('langId')==null){
                setCookie('langId',res.default);
            }
        },
        faillure: function(response,opts){
            console.warn('etc/i18n/'+localfile+' no found');
        }
    });

    langStore = Ext.create('Ext.data.Store' ,{
        fields:['id','file','lang'],
        id:'langstore',
        data:dataLang
    });

    language = langStore.getAt(langStore.findExact('id',getCookie('langId'))).get('file');
    langId=getCookie('langId');

    Ext.Ajax.request({
        async:false,
        timeout: timeout,
        url:languagesPath + language,
        success:function(response,opts){
            locale = Ext.decode(response.responseText);

            locale._TR= function(s){
                if(this[s]!=undefined){
                    return this[s];
                }
                else{
                    return s;
                }
            }
        },
        faillure: function(response,opts){
            console.warn('etc/i18n/'+localfile+' no found');
        }
    });
}

function appInit()
{
    langLoad();

    Ext.Ajax.request({
        async:false,
        timeout : timeout,
        url:"etc/plugins.json",
        success:function(response, opts) {
            plugins = Ext.decode(response.responseText);

            for(var i=0; i<plugins.plugins.length; i++){
                var a=new Date();
                Ext.Loader.loadScript({
                    url: "plugins/"+plugins.plugins[i].url+'?'+a.getTime()
                });
            }
            Ext.Loader.loadScript({
                url: "app/layout.js"
            });
            Ext.Loader.loadScript({
                url: "app/map.js"
            });
            Ext.Loader.loadScript({
                url: "app/maptools.js",
                onLoad: function(){
                    MM = new MapManager();

                    Ext.Ajax.request({
                        async:false,
                        timeout : timeout,
                        url:"server/custom.php",//"etc/custom.json",
                        success:function(response, opts) {
                            config = Ext.decode(response.responseText);
                            if(config.skipGetCapabilities===undefined){
                                config.skipGetCapabilities=false;
                            }
                            if(config.usepaging===undefined){
                                config.usepaging=false;
                            }
                            document.title=config.layout.title;
                            if(isMobile()){
                                config.button.text=false;
                            }
                            if(config.drawGeometry!=undefined){
                              MM.drawGeometry=config.drawGeometry;
                            }
                        },
                        failure: function(response, opts) {
                            console.error('server-side failure with status code ' + response.status);
                        }
                    });

                    Ext.Ajax.request({
                        async:false,
                        timeout : timeout,
                        url:"server/datasets.php",//"etc/datasets.json",
                        success:function(response, opts) {
                            datasets = Ext.decode(response.responseText);
                            chkEditableLayers(datasets);
                        },
                        failure: function(response, opts) {
                            console.error('server-side failure with status code ' + response.status);
                        }
                    });

                    userSRS();
                    LayoutAdminInit();
                }
            });

        },
        failure: function(response, opts) {
            console.error('server-side failure with status code ' + response.status);
        }
    });

}

function chkEditableLayers(datasets)
{
    for(var i=0;i<datasets.length;i++){
        for(var j=0;j<datasets[i].items.length;j++){
            if((datasets[i].items[j].type=='tsvector')||(datasets[i].items[j].type=='vector')){
                if(datasets[i].items[j].edit!=undefined){
                    if(datasets[i].items[j].edit.editable==true){
                        drawOnUserLayer=false;
                    }
                }
            }
        }
    }
}

function userSRS()
{
    var store=Ext.StoreMgr.get('projstore');
    for (var i=0; i<config.userprj.length;i++){
        var datum={};
        proj4.defs(config.userprj[i].srs,config.userprj[i].def);
        datum.srs=config.userprj[i].srs;
        datum.name=(config.userprj[i].name!=undefined) ? config.userprj[i].name : config.userprj[i].srs;
        datum.xmin= datum.ymin= datum.xmax= datum.ymax= null
        if(config.userprj[i].projectedBounds!=undefined){
            if(config.userprj[i].projectedBounds.length=4){
                datum.xmin=config.userprj[i].projectedBounds[0];
                datum.ymin=config.userprj[i].projectedBounds[1];
                datum.xmax=config.userprj[i].projectedBounds[2];
                datum.ymax=config.userprj[i].projectedBounds[3];
            }
        }
        if(config.userprj[i].enabled){
            store.add(datum);
        }
        console.info(config.userprj[i].srs+' added');
    }
}

function isMobile()
{
    var mobile = ['iphone','ipad','android','blackberry','nokia','opera mini','windows mobile','windows phone','iemobile'];
    for (var i in mobile) if (navigator.userAgent.toLowerCase().indexOf(mobile[i].toLowerCase()) > 0) return true;

    // nothing found.. assume desktop
    return false;
}

function sessionKeepAlive()
{
    Ext.Ajax.request({
        url: 'server/util.php',
        params:{
            act: 'check'
        },
        method: 'POST',
        success: function(response, opts) {
            var text = response.responseText;
            var resp= Ext.JSON.decode(text,true);
            if(resp.success){
                setCookie('logged',true,10000);
            }
            else{
                removeAllCookie();
                window.location.assign("index.html");
            }

        },
        failure: function(response, opts) {
            console.error('server-side failure with status code ' + response.status);
        }
    });
}
