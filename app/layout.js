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

function updateLayout()
{
    //Ext.getCmp('main').doLayout(); Non più necessario con ExtJs 6
}

var firstLayout=true;
var outersouthIds;
var outersouthIds_
/**
 * Initializes the layout of the application.
 *
 * @return {void}
 */
function layoutInit()
{
    /********** MAIN LAYOUT **********/
    var header=build(config.header.left,'left')+build(config.header.right,'right');
    var footer=build(config.footer.left,'left')+build(config.footer.right,'right');

    /**Configure infos position: south (default) or in map area. */
    outersouthIds=['outersouth','south','soutDetachButton',false];
    outersouthIds_=['outersouth_','south_','soutDetachButton_',true];
    if(config.layout.infosInSouth!=undefined){
        if(!config.layout.infosInSouth){
            outersouthIds_=['outersouth','south','soutDetachButton',false];
            outersouthIds=['outersouth_','south_','soutDetachButton_',true];
        }
    }

    var westTitle=(config.layout.west.title!=undefined)?config.layout.west.title+" ("+MM.Version+")": "MapTime Explorer ("+MM.Version+")"
    if(config.layout.showMTEVersion!=undefined){
        if(!config.layout.showMTEVersion)
            westTitle=(config.layout.west.title!=undefined)?config.layout.west.title: "MapTime Explorer";
    }

    Ext.create('Ext.container.Viewport', {
        layout: 'border',
        id : 'main',
        cls: 'modern-viewport fade-in',
        items: [
            {   region: 'north',
                id:'north',
                collapsible: config.layout.north.collapsible,
                collapsed: (config.layout.north.collapsed==undefined)?null:config.layout.north.collapsed,
                border: false,
                height:config.layout.north.height,
                hidden:(config.layout.north.hidden==undefined)?true:config.layout.north.hidden,
                html: (config.layout.north.html==undefined) ? null : config.layout.north.html
            },
            {   region: 'west',
                id:'outerwest',
                split: true,
                collapsible:config.layout.west.collapsible,
                collapsed: (config.layout.west.collapsed==undefined)?null:config.layout.west.collapsed,
                width: config.layout.west.width,
                xtype:'panel',
                layout:'fit',
                cls: 'modern-panel',
                header : {
                    title: westTitle,
                    icon : (config.layout.west.icon!=undefined)?config.layout.west.icon: "resources/logos/irrisatth.png",
                    iconCls: (config.layout.west.icon!=undefined)?config.layout.west.iconCls: null
                },
                items : [{
                    id:'west',
                    xtype : 'tabpanel',
                    activeTab : 0,
                    cls: 'modern-tabpanel',
                    items:[]
                }]
            },
            {   region: 'south',
                id : outersouthIds[0],
                height:(config.layout.south.height==0)?300:config.layout.south.height,
                collapsible: true,
                split:true,
                layout : 'fit',
                collapsed: true,
                xtype: 'panel',
                cls: 'modern-panel',
                hidden:outersouthIds[3],
                items:[{
                    id: outersouthIds[1],
                    xtype : 'tabpanel',
                    activeTab : 0,
                    cls: 'modern-tabpanel',
                    items:[],
                    listeners:{
                        remove: function(container, component, eOpts){
                            if(container.activeTab==null){
                                container.up('panel').setCollapsed(true);
                            }
                        }
                    }
                }],
                tools:[
                    {
                        iconCls: 'far fa-window-restore',
                        id: outersouthIds[2],
                        tooltip: 'Detach',
                        detach: true,
                        handler: layoutDetach
                    }
                ]
            },
            {   region: 'east',
                id:'outereast',
                hidden:(config.layout.east.hidden==undefined)?true:config.layout.east.hidden,
                split: true,
                collapsible: config.layout.east.collapsible,
                collapsed: (config.layout.east.collapsed==undefined)?null:config.layout.east.collapsed,
                width: config.layout.east.width,
                xtype : 'panel',
                layout:'fit',
                cls: 'modern-panel',
                header : {
                    title : (config.layout.east.title==undefined)?null:config.layout.east.title,
                    icon : (config.layout.east.icon==undefined)?null:config.layout.east.icon
                },
                items : [{
                    id:'east',
                    xtype : 'tabpanel',
                    activeTab : 0,
                    cls: 'modern-tabpanel',
                    items:[]
                }]
            },
            {   region: 'center',
                layout: {
                    type: 'vbox',
                    pack: 'start',
                    align: 'stretch'
                },
                defaults: {
                    frame: true
                },
                items:[
                    {   xtype:'panel',
                        layout: {
                            type: 'vbox',
                            pack: 'start',
                            align: 'stretch'
                        },
                        height: '100%',
                        items:[
                            {   id:'mapPanel',
                                xtype:'panel',
                                height: '100%',
                                header : (config.layout.center!=undefined)?{
                                    title : (config.layout.center.title!=undefined)?config.layout.center.title: null,
                                    icon : (config.layout.center.icon!=undefined)?config.layout.center.icon: null
                                }:null,
                                html: '<div id="progressbar" class="progressbar"></div><div id="map" class="map"></div>',
                                listeners: {
                                    afterrender: MM.mapInit,
                                    resize: function () {
                                        var size = [document.getElementById(this.id + "-body").offsetWidth, document.getElementById(this.id + "-body").offsetHeight];
                                        MM.map.setSize(size);
                                        MM.map.updateSize();
                                    }
                                },
                                flex:2
                            },
                            {   id : outersouthIds_[0],
                                height:(config.layout.south.height==0)?300:config.layout.south.height,
                                collapsible: true,
                                split:true,
                                layout : 'fit',
                                collapsed: true,
                                xtype: 'panel',
                                hidden:outersouthIds_[3],
                                items:[{
                                    id:outersouthIds_[1],
                                    xtype : 'tabpanel',
                                    activeTab : 0,
                                    items:[],
                                    listeners:{
                                        remove: function(container, component, eOpts){
                                            if(container.activeTab==null){
                                                container.up('panel').setCollapsed(true);
                                            }
                                        }
                                    }
                                }],
                                tools:[
                                    {   iconCls: 'far fa-window-restore',
                                        id: outersouthIds_[2],
                                        tooltip: 'Detach',
                                        detach: true,
                                        handler: layoutDetach
                                    }
                                ],
                                flex:1
                            }
                        ]
                    }
                ]
            }
        ],
        listeners:{
            afterlayout: function( container, layout, eOpts ){
                if(firstLayout){
                    MM.map.getView().fit(MM.extent, MM.map.getSize());
                    firstLayout=false;
                    MM.layersArrange();
                }
            },
            afterrender: function( container, eOpts ){
                if(getCookie('themes')==null){
                    var themesHref=isMobile()? themesData[1].uri: themesData[0].uri;
                    Ext.util.CSS.swapStyleSheet('theme', themesHref);
                    setTimeout("updateLayout()", 500);
                    setCookie('themes', themesHref);
                }
                else{
                    var themesHref = getCookie('themes');
                    Ext.util.CSS.swapStyleSheet('theme', themesHref);
                    setTimeout("updateLayout()", 500);
                }
            }
        }
    });

    p = Ext.create('Ext.ProgressBar', {
        renderTo: 'progressbar',
        text:'Ready',
        id:'pbar',
        cls:'left-align'
    });
    p.updateProgress(1,'Ready');
}

var dSoutnBuffer = 200;
Ext.create('Ext.window.Window', {
    detachOnRemove: true,
    id: 'dSouth',
    width: window.innerWidth - dSoutnBuffer, //800,
    height: window.innerHeight - dSoutnBuffer, //600,
    closable: false,
    maximizable: true,
    collapsible: true,
    constrain: true,
    layout: 'fit',
    scrollable: true,
    //alwaysOnTop:true,
    items: []
});

/**
 * Detaches or attaches the panel based on the button state.
 *
 * @param {Object} btn - The button object triggering the detachment/attachment.
 * @param {Object} event - The event object associated with the button click.
 * @return {void} No return value.
 */
function layoutDetach(btn, event) {
    var mainPanel = Ext.getCmp('outersouth');
    var panel = Ext.getCmp('south');
    var win = Ext.getCmp('dSouth');
    var button = Ext.getCmp('soutDetachButton');
    win.setTitle(mainPanel.getTitle());
    if (button.detach) {
        mainPanel.remove(panel, false);
        mainPanel.hide();
        win.add(panel);
        win.show();
        button.setIconCls('far fa-window-maximize');
        button.setTooltip('Attach');
        button.detach = false;
        win.addTool(button);
        button.setIconCls('far fa-window-maximize');
    } else {
        mainPanel.show();
        mainPanel.expand();
        win.remove(panel, false);
        mainPanel.add(panel);
        win.hide();
        mainPanel.setLayout('fit');
        button.setTooltip('Dettach');
        button.setIconCls('far fa-window-restore');
        Ext.getCmp('soutDetachButton').detach = true;
        mainPanel.addTool(button);
    }
}

var p;

function LayoutAdminInit()
{
    /********** MAIN LAYOUT **********/
    var header=build(config.header.left,'left')+build(config.header.right,'right');
    var footer=build(config.footer.left,'left')+build(config.footer.right,'right');
    var title=(config.layout.mainTitle!=undefined)?config.layout.mainTitle: "MapTime Explorer";
    var icon=(config.layout.mainIcon!=undefined)?config.layout.mainIcon: "resources/logos/irrisatth.png";

    Ext.create('Ext.container.Viewport', {
        layout: 'border',
        id : 'main',
        items: [
            {   region: 'north',
                id:'adminnorth',
                //html: header,
                collapsible: true,
                collapsed: true,
                xtype:'panel',
                split:true,
                //border: false,
                height: 100,
                header : {
                    title : title+" Admin",
                    icon : icon
                }
            },
            {   region: 'west',
                id:'adminwest',
                split: true,
                collapsible: true,
                collapsed: false,
                width: 300,
                xtype:'tabpanel',
                layout:'fit',
                header : {
                    title : "West",
                    icon : null
                },
                items:[]
            },
            {   region: 'south',
                id : 'adminsouth',
                height:300,
                collapsible: true,
                split:true,
                layout : 'fit',
                collapsed: true,
                xtype: 'tabpanel',
                items:[],
                header : {
                    title : "South",
                    icon : null
                }
            },
            {   region: 'east',
                id:'admineast',
                split: true,
                collapsible: true,
                collapsed: true,
                width: 250,
                xtype : 'panel',
                layout:'fit',
                header : {
                    title : "East",
                    icon : null
                }
            },
            {   region: 'center',
                id:'admincenter',
                xtype:'panel',
                scrollable:true,
                html: '<div id="jsoneditor"></div>',
                header : {
                    title : "Center",
                    icon : null
                }
            }
        ],
        listeners:{
            afterlayout: function( container, layout, eOpts ){
                if(firstLayout){
                    var configuration={
                        region:'west',
                        editor:{
                            container:document.getElementById('jsoneditor'),
                            options:{
                                schema:datasetsSchema
                            }
                        }
                    }
                    Ext.getCmp('adminwest').add(MM._buildAdmin(configuration));
                    //Ext.getCmp('adminwest').setCollapsed(false);
                    /*var container=document.getElementById('jsoneditor');
                    var option={};
                    editor= new JSONEditor(container,option);
                    editor.set(datasets);*/
                    firstLayout=false;
                }
            },
            afterrender: function( container, eOpts ){
                if(getCookie('themes')==null){
                    var themesHref=isMobile()? themesData[1].uri: themesData[0].uri;
                    Ext.util.CSS.swapStyleSheet('theme', themesHref);
                    setTimeout("updateLayout()", 500);
                    setCookie('themes', themesHref);
                }
                else{
                    var themesHref = getCookie('themes');
                    Ext.util.CSS.swapStyleSheet('theme', themesHref);
                    setTimeout("updateLayout()", 500);
                }
            }
        }
    });
}

/**
 * Builds a string containing HTML elements based on the configuration and position.
 *
 * @param {Array} cfg - The configuration array containing image information.
 * @param {string} position - The position of the HTML elements.
 * @return {string} The constructed HTML string.
 */
function build(cfg,position)
{
    var img;
    var s = '<div style=\"float:'+position+'; widh:450px;\">';
    for (var i=0;i<cfg.length;i++){
        img = '<img src=\"resources/logos/'+ cfg[i].image+'" height=\"50\"/>';
        if((typeof cfg[i].url!='undefined')&&(cfg[i].url!='')) {
            s += '<a href=\"'+cfg[i].url+'\"  target=\"_blank\">' + img + '</a>';
        }else{
            s += img;
        }
    }
    s += '</div>';
    return s;
}
