/*
 * Created by Luigi Marotta & Marco Colandrea @ariespace s.r.l <luigi.marotta@ariespace.com> on 11/03/15.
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

/*parse a date from a string 'yyyymmdd' to string 'yyyy-mm-dd'
*input string date
*output string */

/** cookie management functions */
var prefix="MTE";
function setCookie(cname, cvalue, exdays)
{
    cname = prefix+"_"+cname;
    if ((typeof exdays=='undefined')||(exdays==null)){
        exdays=10000;
    }
    var d = new Date();
    d.setTime(d.getTime() + (exdays*24*60*60*1000));
    var expires = "expires="+d.toUTCString();
    document.cookie = cname + "=" + cvalue + "; " + expires+ "; path=/";
}

function getCookie(cname)
{
    cname = prefix+"_"+cname;
    var name = cname + "=";
    var value=null;
    var ca = document.cookie.split(';');
    for(var i=0; i<ca.length; i++) {
        var c = ca[i];
        while (c.charAt(0)==' ') {
            c = c.substring(1);
        }
        if (c.indexOf(name) == 0) {
            value=c.substring(name.length,c.length);
            switch(value){
                case "true":
                    value=true;
                break;
                case "false":
                    value=false;
                break;
            }
            return value;
        }
    }
    return value;
}

function removeCookie(cname)
{
    var cvalue = '';
    var d = new Date();
    d.setTime(0);
    var expires = "expires="+d.toUTCString();
    document.cookie = cname + "=" + cvalue + "; " + expires+ "; path=/";
}

function removeAllCookie()
{
    var ca = document.cookie.split(';');
    for(var i=0; i<ca.length; i++) {
        var c = ca[i];
        /*while (c.charAt(0)==' ') {
            c = c.substring(1);
        }*/
        var xc= c.split('=');
        removeCookie(xc[0]);
    }
}
/******************************/

/** Dynamic javascript and stylesheet loader */
function loadjscssfile(filename, filetype){
    if (filetype=="js"){ //if filename is a external JavaScript file
        var fileref=document.createElement('script')
        fileref.setAttribute("type","text/javascript")
        fileref.setAttribute("src", filename)
    }
    else if (filetype=="css"){ //if filename is an external CSS file
        var fileref=document.createElement("link")
        fileref.setAttribute("rel", "stylesheet")
        fileref.setAttribute("type", "text/css")
        fileref.setAttribute("href", filename)
    }
    if (typeof fileref!="undefined")
        document.getElementsByTagName("head")[0].appendChild(fileref)
}
/******************************/

/** date parsering functions */
function dateParse(date)
{
    //date a string "yyyymmdd";
    var m=locale.months;//new Array('0','jen','feb','mar','apr','may','jun','jul','sep','oct','nov','dec');
    var year=date.slice(0,4);
    var month=date.slice(4,6);
    var day=date.slice(6,8);
    var parsedDate=day+' '+m[month*1];//year+'-'+month+'-'+day;
    return parsedDate;
}

function dateFromString(dateString)
{
    //dateString in "yyyymmdd";
    var year=dateString.slice(0,4);
    var month=dateString.slice(4,6);
    var day=dateString.slice(6,8);
    var parseDate=new Date(year,month-1,day);
    return parseDate;
}

function dateToString(date)
{
    var month=date.getMonth()+1;
    var day=date.getDate();
    if(month<10){month="0"+month;}
    if(day<10){day="0"+day;}
    return ""+date.getFullYear()+month+day;
}

function dateToISOString(date)
{
    var month=date.getMonth()+1;
    var day=date.getDate();
    if(month<10){month="0"+month;}
    if(day<10){day="0"+day;}
    return ""+date.getFullYear()+"-"+month+"-"+day;
}

function dateToRas(datestring)
{
    if(typeof datestring!='undefined'){
        var year=datestring.slice(0,4);
        var month=datestring.slice(4,6);
        var day=datestring.slice(6,8);
        return year+'-'+month+'-'+day;
    }
    else{
        console.log('undefined date');
    }
}
/*****************************/

function get(data,type,field)
{
    var toReturn=data[0][field];
    switch (type){
        case 'max':
            for(var i=1;i<data.length;i++){
                if(data[i][field]>toReturn){
                    toReturn=data[i][field];
                }
            }
            break;
        case 'min':
            for(var i=1;i<data.length;i++){
                if(data[i][field]<toReturn){
                    toReturn=data[i][field];
                }
            }
            break;
        default:
            toReturn=-999
            break;
    }
    return toReturn;
}

function readSyncAjaxXML(url)
{
    //read XML
    if (window.XMLHttpRequest)
        var xmlhttp=new XMLHttpRequest(); // code for IE7+, Firefox, Chrome, Opera, Safari
    else
        var xmlhttp=new ActiveXObject("Microsoft.XMLHTTP"); // code for IE6 IE5
    xmlhttp.open("GET",url,false);
    xmlhttp.send();
    return xmlhttp.responseXML;
}

// Clean JSON response by removing PHP warnings/errors before the actual JSON
function cleanJSONResponse(responseText) {
    if (!responseText) return responseText;

    // Find the start of JSON (either { or [)
    var jsonStart = responseText.indexOf('{');
    if (jsonStart === -1) {
        jsonStart = responseText.indexOf('[');
    }

    // If JSON doesn't start at position 0, remove everything before it
    if (jsonStart > 0) {
        return responseText.substring(jsonStart);
    }

    return responseText;
}

// esegue una chiamata Ajax
function readSyncAjax(url)
{
    //read XML
    if (window.XMLHttpRequest)
        var xmlhttp=new XMLHttpRequest(); // code for IE7+, Firefox, Chrome, Opera, Safari
    else
        var xmlhttp=new ActiveXObject("Microsoft.XMLHTTP"); // code for IE6, IE5
    xmlhttp.open("GET",url,false);
    xmlhttp.send();
    var s = xmlhttp.responseText;
    return s;
}

function decodeSyncAjax(url)
{
    var s = readSyncAjax(url);
    s = cleanJSONResponse(s);
    return JSON.parse(s);
}

function getDatasetByName(name)
{
    var dSet;
    for (var i=0;i<datasets[0].items.length;i++){
        if(datasets[0].items[i].name==name){
            dSet=datasets[0].items[i];
        }
    }
    return dSet;
}

function getDateIdx(name,date)
{
    var idx=-1;
    var data=getDatasetByName(name);
    for (var i=0; i<data.date.length;i++){
        if(data.date[i]==date){
            idx=i;
        }
    }
    return idx;
}

// ritorna dati identificativi dell'utente come fornmiti dal SERVER!!!!
function whoami() {
	var resp = readSyncAjax('server/req.php?mode=whoami');
	resp = cleanJSONResponse(resp);
	var rr = Ext.JSON.decode(resp);
	return rr;
}

//verifica se può essere applicato il JSON.
function isJson(string,opts){
    var toReturn;
    try{
        string = cleanJSONResponse(string);
        toReturn=JSON.parse(string);
    }catch(error){
        toReturn=error+"<br>Response: "+string;
        //Ext.Msg.alert('Error Loading Data','<b>'+error+'</b><br/>Tipe <i>F12</i> for more details');
        Ext.Msg.show({
            title:'Error Loading Data',
            message: '<b>'+error+'</b><br/>Tipe <i>F12</i> for more details',
            buttons: Ext.Msg.OK,
            icon: Ext.Msg.ERROR,
            fn:function(btn){
                var jerror='Error detail.\n';
                if(Ext.getBody().isMasked()){
                    Ext.getBody().unmask();
                }
                if(typeof opts != 'undefined'){
                    jerror+="Request url is "+opts.url+" and\n";
                }
                jerror+='Response is: \n';
                console.error(jerror+string);
            }
        });
    }
    return toReturn;
}


/*function test(){
    var mapwin = Ext.create('Ext.Window', {
        layout: 'fit',
        title: 'GMap Window',
        width: 450,
        height: 250,
        items: {
            xtype: 'gmappanel',
            gmapType: 'map',
            center: {
                geoCodeAddr: "221B Baker Street",
                marker: {
                    title: 'Holmes Home'
                }
            },
            mapOptions : {
                mapTypeId: google.maps.MapTypeId.ROADMAP
            }
        }
    }).show();
}*/
