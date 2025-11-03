var PLayers = {
    pluginTitle:'Publish Layers',
    sevUrl:'plugins/publishLayers/PLayers.php',
    init: function () {
        console.log('Plugins PublishLayers')
    },
    getButton: function() {
        var button=Ext.create('Ext.button.Button',{
            tooltip: 'User layers manager',
            iconCls: 'fas fa-bars-progress layerTreeBlue',
            userCls: 'x-btn-default-toolbar-small',
            iconAlign:'bottom',
            handler: function(bth, eOpts){
                PLayers.userLayersManager(); //PLayers.uploadWindow();
            }

        });
        return button;
    },
    userLayersManager: function(){
        if(Ext.getCmp('PLayersWindow')){
            Ext.getCmp('PLayersWindow').close();
        }

        var grid= Ext.create('Ext.grid.Panel', {
            scrollable: true,
            store: Ext.StoreManager.lookup('PLUserLayersStore'),
            viewConfig: {
                emptyText: 'No layers to show',
                deferEmptyText: false
            },
            tbar:[
                {   text: 'Upload',
                    iconCls: 'fas fa-cloud-arrow-up layerTreeBlue',
                    handler: function(bth, eOpts){
                        PLayers.uploadWindow();
                    }
                },
                "->",
                {   text: 'Reload',
                    iconCls: 'fas fa-sync layerTreeBlue',
                    handler: function(btn, eOpts){
                        var store=btn.up('grid').getStore();
                        store.reload();
                    }
                }
            ],
            autoLoad:true,
            columns: [
                { text: 'ID', dataIndex: 'id', width: 75},
                { text: 'Title', dataIndex: 'title', flex: 1 },
                { text: 'Type', dataIndex: 'type', flex: 1 },
                { text: 'File name', dataIndex: 'filename', flex: 1 },
                { text: 'Creation date', dataIndex: 'datacreation', xtype:'datecolumn', dateFormat: 'd/m/Y', width: 100 },
                {   text: 'Actions',
                    tooltip: 'Actions',
                    xtype: 'actioncolumn',
                    width: 85,
                    menuDisabled:true,
                    sortable:false,
                    items:[
                        {   tooltip:'Change title',
                            iconCls: 'pl_change_title',
                            handler: function(grid, rowIndex, colIndex, item, e, record){
                                PLayers.changeTitle(record);
                            }
                        },
                        {   tooltip:'Edit style',
                            iconCls: 'pl_style_edit',
                            isDisabled: function(view, rowIndex, colIndex, item, record){
                                if(record.get('subtype')=='rgb'){
                                    return true;
                                } else {
                                    return false;
                                }
                            },
                            handler: function(grid, rowIndex, colIndex, item, e, record){
                                styleWindows.setStyle(record,PLayers.sevUrl);
                            }
                        },
                        {   tooltip:'Delete',
                            iconCls: 'pl_delete',// 'fad fa-trash layerTreeBlack',//s'delete',
                            handler: function(grid, rowIndex, colIndex, item, e, record){
                                console.log(record);
                                var store=grid.getStore();
                                Ext.Msg.show({
                                    title:'Save Changes?',
                                    message: 'You are deleting a the layer: '+record.get('title')+'. Do you want to continue?',
                                    buttons: Ext.Msg.YESNO,
                                    icon: Ext.Msg.QUESTION,
                                    fn: function(btn) {
                                        if (btn === 'yes') {
                                            Ext.Ajax.request({
                                                async: false,
                                                url:"plugins/publishLayers/PLayers.php",
                                                params:{
                                                    act: "deletelayer",
                                                    id:record.get('id'),
                                                    env:localStore.getItem('env')
                                                },
                                                resourcename:record.get('resourcename'),
                                                success: function(response, opts){
                                                    console.log(opts);
                                                    var res=Ext.JSON.decode(response.responseText);
                                                    var mtconfig=MM._getLayerByName(record.get('resourcename')).getProperties().MTConfig;
                                                    MM.removeLayer(mtconfig);
                                                    Ext.StoreManager.lookup('PLUserLayersStore').reload()
                                                },
                                                failure: function (response, opts) {
                                                    console.error('server-side failure with status code ' + response.errors.reason);
                                                }
                                            });
                                        } else if (btn === 'no') {
                                            console.log('No pressed');
                                        }
                                    }
                                });                       
                            }
                        }
                    ]
                }
            ]
        });

        Ext.create('Ext.window.Window', {
            id:'PLayersWindow',
            title: 'User layers manager',
            iconCls: 'fas fa-bars-progress layerTreeBlue',
            height: 600,
            width: 800,
            scrollable:true,
            collapsible: true,
            layout: 'fit',
            items: grid
        }).show();
    },
    uploadWindow: function() {
        if(Ext.getCmp('PLuploadWindow')){
            Ext.getCmp('PLuploadWindow').close();
        }

        var form = Ext.create('Ext.form.Panel', {
            frame: true,
            bodyPadding: '10 10 0',
            scrollable: true,
            url: 'plugins/publishLayers/PLayers.php',
            id:'PLayerForm',
            baseParams:{
                act:'upload',
                env:localStore.getItem('env')
            },
            defaults: {
                anchor: '100%',
                allowBlank: false,
                msgTarget: 'side',
                labelAlign: 'top'
            },

            items: [
                {   fieldLabel: 'Title (in layer tree)',
                    xtype: 'textfield',
                    name: 'title',
                    allowBlank: false,
                },
                {   fieldLabel: 'datum',
                    xtype: 'filefield',
                    emptyText: 'Select an image',
                    name: 'datum',
                    buttonText: '',
                    allowBlank: false,
                    accept: ".tif, .tiff ,.zip",
                    buttonConfig: {
                        iconCls: 'fas fa-layer-group'
                    }
                },
                {   title: 'Info',
                    iconCls: 'fas fa-circle-info',
                    xtype: 'panel',
                    headerPosition:'bottom',
                    collapsible: true,
                    collapsed:true,
                    border:false,
                    bodyBorder: false,
                    height: 100,
                    scrollable:true,
                    bodyPadding: '10 0 0 0',
                    html:"<div><h8>Only files .zip, .tif and .tiff are accepted!</h8></div>"
                }
            ],

            buttons: [
                {   text: 'Upload',
                    handler: function(btn, eOpts){
                        var form = btn.up('form').getForm();
                        if (form.isValid()) {
                            // Submit the Ajax request and handle the response
                            Ext.getCmp('PLayerForm').mask('Uploading....')    
                            form.submit({
                                success: function(form, action) {              
                                    Ext.Msg.alert('Success', "Datum in publishing ...");
                                    //Ext.data.StoreManager.lookup('enea-jobsStore').reload();
                                    //var res=Ext.JSON.decode(response.responseText);
                                    var res=action.result;
                                    //Add new layer to the layerTree
                                    var parent=res.reply.group;
                                    var node=MM.layerStore.getNodeById(parent);
                                    for(var i in res.reply.items){
                                        MM.addLayer(1, res.reply.items[i], parent, node.data.text, node.data.expanded);
                                    }
                                    Ext.getCmp('PLayerForm').unmask();
                                    Ext.StoreManager.lookup('PLUserLayersStore').reload();  
                                    form.owner.up('window').close();
                                },
                                failure: function(form, action) {
                                    console.error(action.result);
                                    Ext.Msg.alert(
                                        'Failed',
                                        action.result ? action.result.errors.reason : 'No response'
                                    );
                                    Ext.getCmp('PLayerForm').unmask();
                                }
                            });
                        }
                    }
                }, 
                {   text: 'Close',
                    handler: function(btn, eOpts) {
                        btn.up('form').reset();
                        btn.up('window').close();
                    }
                }
            ]
        });

        Ext.create('Ext.window.Window', {
            id:'PLuploadWindow',
            title: 'File upload',
            height: 300,
            width: 450,
            scrollable:true,
            collapsible: true,
            layout: 'fit',
            items: form
        }).show();
    },

    changeTitle: function(record){
        var form = Ext.create('Ext.form.Panel', {
            frame: true,
            bodyPadding: '10 10 0',
            scrollable: true,
            url: 'plugins/publishLayers/PLayers.php',
            id:'PLayerFormTitle',
            baseParams:{
                act:'updatetitle',
                id:record.get('id'),
                env:localStore.getItem('env')
            },
            defaults: {
                anchor: '100%',
                allowBlank: false,
                msgTarget: 'side',
                labelAlign: 'top'
            },

            items: [
                {   fieldLabel: 'Title (in layer tree)',
                    xtype: 'textfield',
                    name: 'title',
                    allowBlank: false,
                    value:record.get('rawtitle')
                }
            ],

            buttons: [
                {   text: 'Change',
                    handler: function(btn, eOpts){
                        var form = btn.up('form').getForm();
                        if (form.isValid()) {
                            // Submit the Ajax request and handle the response
                            Ext.getCmp('PLayerFormTitle').mask('Uploading....')    
                            form.submit({
                                success: function(form, action) {              
                                    Ext.getCmp('PLayerFormTitle').unmask();
                                    form.owner.up('window').close();
                                    location.reload();
                                },
                                failure: function(form, action) {
                                    console.error(action.result);
                                    Ext.Msg.alert(
                                        'Failed',
                                        action.result ? action.result.errors.reason : 'No response'
                                    );
                                    Ext.getCmp('PLayerFormTitle').unmask();
                                }
                            });
                        }
                    }
                }, 
                {   text: 'Close',
                    handler: function(btn, eOpts) {
                        btn.up('form').reset();
                        btn.up('window').close();
                    }
                }
            ]
        });

        Ext.create('Ext.window.Window', {
            id:'PLuploadTitleWindow',
            title: 'File upload',
            height: 300,
            width: 450,
            scrollable:true,
            collapsible: true,
            layout: 'fit',
            items: form
        }).show();
    }   
}

plugins_data["publishlayers"] = PLayers;