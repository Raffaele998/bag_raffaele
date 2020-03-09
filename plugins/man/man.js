// entry point per man
var manFirstExpand = false;

var manPreferences = {
    showInMap: {
        singleMode: true, //true mostra un solo elemento dell'albero alla volta in mappa.
        autoZoom: true //true zoomma automaticamente sul'elemento o sugli elementi dell'albero mostrati in mappa.
    },
    autoExpandOnLoad: false, //true espande il pannello del plugin dopo che è stato caricato.
    mainPanelWidth: 800,
    singleTree: false
}
var mainTreeModels = [], pt = [];

var manLocale;
Ext.Ajax.request({
    async: false,
    timeout: timeout,
    url: 'plugins/man/etc/i18n/' + language,
    success: function (response, opts) {
        manLocale = Ext.decode(response.responseText);
        for (var i in manLocale) {
            locale["man_" + i] = manLocale[i];
        }
    },
    faillure: function (response, opts) {
        console.warn('etc/i18n/' + localfile + ' no found');
    }
});

var rdl=Ext.create('Ext.grid.Panel',{
    title: "Richieste",
    store:Ext.StoreManager.get('requestsStore'),
    iconCls: 'fal fa-user-headset',
    scrollable: true,
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuova Richiesta',
            iconCls:'fal fa-layer-plus',
            handler: function(btn, eOpts){
                newRdl(btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            width: 75,
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'nome del ricihedente',
            flex:1,
            dataIndex: 'requester_name'
        },
        {   text:'cognome del ricihedente',
            flex:1,
            dataIndex: 'requester_surname'
        },
        {   text: 'Interno',
            dataIndex: 'requester_internal_'
        },
        {   text:'<i class="fas fa-calendar-alt"></i>&nbsp;Data richiesta',
            dataIndex: 'requestdate',
            xtype: 'datecolumn'
        },
        {   text:'<i class="fas fa-calendar-alt"></i>&nbsp;Data esecuzione',
            dataIndex: 'executiondate',
            xtype: 'datecolumn'
        },
        {   text:'Priori&agrave;',
            dataIndex: 'priority_descr'
        },
        {   text:'Descrizione',
            flex:2,
            dataIndex: 'description'
        },
        {   text:'<i class="fas fa-traffic-light"></i>&nbsp;Stato',
            dataIndex: 'rdlstatus_descr'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   text:'Modifica Richiesta',
                    iconCls:'man_edit',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        newRdl(item,record);
                    }
                },
                {   text:'Nuovo ODL',
                    tooltip:'Genera ODL',
                    iconCls:'man_newodl',
                    tooltip: 'Genera ODL',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        newOdl(record.get('id'), item);
                    }
                }
            ]

        }
    ],
    listeners:{
        added: onMainPanelAdded,
        afterrender: function (a, b, c, ) {
            Ext.getCmp('east').setActiveTab(0);
        }
    }
});


var executors={   
    title: "Operatori",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('executorStore'),
    iconCls: 'fal fa-user-hard-hat',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuovo Operatore',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newExecutor(btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Nome',
            flex:2,
            dataIndex: 'name'
        },
        {   text:'Cognome',
            flex:2,
            dataIndex: 'surname'
        },
        {   text: 'Telefono',
            dataIndex: 'phone',
        },
        {   text:'Email',
            flex:1,
            dataIndex: 'email'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Dati Esecutore',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newExecutor(item,record);
                    }
                }
            ]

        }
    ]
}

var requester={   
    title: "Richiedenti",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('requesterStore'),
    iconCls: 'fal fa-pray',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuovo Richiedente',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newRequester(btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Nome',
            flex:2,
            dataIndex: 'name'
        },
        {   text:'Cognome',
            flex:2,
            dataIndex: 'surname'
        },
        {   text: 'Telefono',
            dataIndex: 'phone',
        },
        {   text:'Email',
            flex:1,
            dataIndex: 'email'
        },
        {   text:'Interno',
            dataIndex: 'internal_'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Dati Richiedente',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newRequester(item,record);
                    }
                }
            ]

        }
    ]
}

var activities={   
    title: "Attivit&agrave;",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('activitiesStore'),
    iconCls: 'fal fa-digging',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuova Attivit&agrave;',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newActivity('activities',btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Codice',
            flex:1,
            dataIndex: 'code1'
        },
        {   text:'Descrizione',
            flex:2,
            dataIndex: 'description1'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Attivit&agrave;',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newActivity('activities',item,record);
                    }
                }
            ]

        }
    ]
}

var vehicles={   
    title: "Mezzi",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('vehiclesStore'),
    iconCls: 'fal fa-truck-pickup',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuovo Mezzo',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newActivity('vehicles',btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Codice',
            flex:1,
            dataIndex: 'code'
        },
        {   text:'Descrizione',
            flex:2,
            dataIndex: 'description'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Attivit&agrave;',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newActivity('vehicles',item,record);
                    }
                }
            ]

        }
    ]
}

var equipments={   
    title: "Attrezzatura",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('equipmentsStore'),
    iconCls: 'fal fa-hammer',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuova Attrezzature',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newActivity('equipments',btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Codice',
            flex:1,
            dataIndex: 'code'
        },
        {   text:'Descrizione',
            flex:2,
            dataIndex: 'description'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Attivit&agrave;',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newActivity('equipments',item,record);
                    }
                }
            ]

        }
    ]
}

var material={   
    title: "Materiali",
    xtype:'gridpanel',
    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    store:Ext.StoreManager.get('materialsStore'),
    iconCls: 'fal fa-sack',
    defaults: {
        frame: true
    },
    tbar:[
        "->",
        {   text:'Nuovo Materiale',
            iconCls:'fal fa-plus-circle',
            handler: function(btn, eOpts){
                newActivity('materials',btn);
            }
        }
    ],
    columns:[
        {   text:'Id',
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text:'Codice',
            flex:1,
            dataIndex: 'code'
        },
        {   text:'Descrizione',
            flex:2,
            dataIndex: 'description'
        },
        {   xtype: 'actioncolumn',
            width: 50,
            menuDisabled: true,
            sortable:false,
            items:[
                {   iconCls:'man_edit',
                    text:'Modifica Attivit&agrave;',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        console.log(record);
                        newActivity('materials',item,record);
                    }
                }
            ]

        }
    ]
}

pt[pt.length]=rdl;


pt[pt.length] = Ext.create('Ext.grid.Panel',{
    //id: 'man_odl',
    title: "Ordini di Lavoro",
    iconCls: 'fal fa-forklift',
    scrollable: true,
    width: manPreferences.mainPanelWidth,
    defaults: {
        frame: true,
        scrollable:true,
    },
    //header: false,
    store: Ext.StoreManager.get('odlStore'),
    columns: [
        {   text:'Id',
            width: 75,
            dataIndex: 'id',
            xtype: 'numbercolumn',
            format:'0'
        },
        {   text: 'Impianto',
            dataIndex: 'system_description',
            flex: 2
        },
        {   text:'Attivit&agrave;',
            dataIndex: 'activity_description1',
            flex:1
        },
        /*{   text:'Dettaglio attivit&agrave;',
            dataIndex: 'activitydetail',
            flex:1
        },*/
        {   text:'Protocollo',
            dataIndex: 'protocol',
            hidden:true,
        },
        {   text:'<i class="fas fa-calendar-alt"></i>&nbsp;Inizio schedulato',
            dataIndex: 'scheduleddatestart',
            xtype: 'datecolumn'
        },
        {   text:'<i class="fas fa-calendar-alt"></i>&nbsp;Fine schedulato',
            dataIndex: 'scheduleddateend',
            xtype: 'datecolumn'
        },
        {   text:'<i class="fas fa-calendar-check"></i>&nbsp;Inizio attivit&agrave;',
            dataIndex: 'executiondatestart',
            xtype: 'datecolumn'
        },
        {   text:'<i class="fas fa-calendar-check"></i>&nbsp;Fine attivit&agrave;',
            dataIndex: 'executiondateend',
            xtype: 'datecolumn'
        },
        {   text:'Condizioni meteo',
            dataIndex: 'weather',
            hidden:true
        },
        {   text: '<i class="fas fa-traffic-light"></i>&nbsp;Stato',
            dataIndex: 'odlstatus_descr',
            flex:1
        },
        /*{   text: 'Note',
            dataIndex: 'note'
        },*/
        {   xtype: 'actioncolumn',
            width: 75,
            menuDisabled: true,
            sortable:false,
            items:[
                {   text:'Modifica Odl',
                    iconCls:'man_edit',
                    tooltip: 'Modifica',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        newOdl(record.get('rdl_id'), item, record);
                    }
                },
                {   text:'Stampa Odl',
                    iconCls:'man_pdf',
                    tooltip: 'Manda in esecuzione l&apos;Odl',
                    handler: function(greid,rowIndex,colIndex,item,e ,record){
                        console.log(record.get('rdl_id'));
                    }
                },
                {   text:'Chiudi Odl',
                    iconCls:'man_archive',
                    tooltip: 'Chiudi Odl',
                    handler: function(grid, rowIndex, colIndex, item, e, record){
                        //newOdl(record.get('rdl_id'), item, record);
                    }
                }
            ]

        }
    ],
    viewConfig:{
        listeners:{
            expandbody:function(rowNode, record, expandRow, eOpts){
                odlRowExpand(record);
            }
        }
    },
    plugins:{
        rowexpander:{
            rowBodyTpl: Ext.create('Ext.XTemplate',
                '<div id="man_odl_rowexpander{id}"><h3>Caricamento dei dati in corso ... </h3></div>',
                {
                    formatDate: function(v){
                        //return Ext.util.Format.date(v,'d/m/Y');
                    },
                    specialFormat: function(v){}
                }
            )
        }
    }
});

function odlRowExpand(record)
{
    console.log(record);
    var id=record.get('id');
    Ext.Ajax.request({
        url: "plugins/man/man.php",
        params:{
            act:'odl',
            sub:'detail',
            id: id
        },
        success: function (response, options){
            console.log(response);
            var obj=Ext.JSON.decode(response.responseText);
            if(obj.success){
                console.log(obj);
                var header="<div class='shadow p-3 mb-5 bg-white rounded card bg-light mb-3'>";
                header+='<div class="card-body">';
                header+='<h5 class="card-title">ODL id: '+record.get('id')+"; impianto: "+record.get('system_description')+"; attivit&agrave;: "+ record.get('activitydetail')+" ("+record.get('activity_description1')+")</h5>";

                var footer='<div class="card-footer text-muted"> Note: '+record.get('note')+'</div></div></div>';

                var executors='<div class="card bg-light mb-3">';
                executors+='<div class="card-header">Operatori <span class="badge badge-info">'+ obj.executor.data.length+'</span>:</div>';
                executors+='<div class="card-body">';
                executors+='<div class="card-text">';
                for (var i in obj.executor.data){
                    executors+='<p class="card-text">'+obj.executor.data[i].name+" "+obj.executor.data[i].surname+"</p>";
                }
                executors+="</div></div></div>";

                var equipments='<div class="card bg-light mb-3">';
                equipments+='<div class="card-header">Attrezzatura <span class="badge badge-info">'+ obj.equipment.data.length+'</span>:</div>';
                equipments+='<div class="card-body">';
                executors+='<div class="card-text">';
                for (var i in obj.equipment.data){
                    equipments+='<p class="card-text">'+obj.equipment.data[i].description+". codice: "+obj.equipment.data[i].code+"</p>";
                }
                equipments+="</div></div></div>";

                var vehicles='<div class="card bg-light mb-3">';
                vehicles+='<div class="card-header">Mezzi <span class="badge badge-info">'+ obj.vehicle.data.length+'</span>:</div>';
                vehicles+='<div class="card-body">';
                executors+='<div class="card-text">';
                for (var i in obj.vehicle.data){
                    vehicles+='<p class="card-text">'+obj.vehicle.data[i].description+". codice: "+obj.vehicle.data[i].code+"</p>";
                }
                vehicles+="</div></div></div>";

                var materials='<div class="card bg-light mb-3">';
                materials+='<div class="card-header">Materiali <span class="badge badge-info">'+ obj.material.data.length+'</span>:</div>';
                materials+='<div class="card-body">';
                executors+='<div class="card-text">';
                for (var i in obj.material.data){
                    materials+='<p class="card-text">'+obj.material.data[i].description+". codice: "+obj.material.data[i].code+"</p>";
                }
                materials+="</div></div></div>";

                document.getElementById('man_odl_rowexpander'+id).innerHTML=header+executors+equipments+materials+vehicles+footer;
            }
            else{
                var string='Errore '+obj.errors.reason;
                document.getElementById('man_odl_rowexpander'+id).innerHTML=string;
                mask.hide();
            }
        },
        failure: function (response, options){
            var string='server-side failure with status code: '+response.status;
            document.getElementById('man_odl_rowexpander'+id).innerHTML=string;
            mask.hide();
        }
    });
}

pt[pt.length] = new Ext.tab.Panel({
    id: 'man_anagrafica',
    title: "Anagrafiche",
    iconCls: 'fal fa-address-card',
    locales: ['man_elaborations'],
    layout: 'fit',
    width: manPreferences.mainPanelWidth,
    defaults: {
        frame: true
    },
    header: false,
    items: [requester,executors,activities,vehicles,equipments,material]
});

var manplugin = {
    pluginsTabs: [],
    tabAdd: function (idTab) {
        this.pluginsTabs.push(idTab);
    },
    init: function () {
        for (var idx in pt) {
            this.tabAdd(pt[idx].getId());
        }
        for (var i in this.pluginsTabs) {
            Ext.getCmp('east').add(Ext.getCmp(this.pluginsTabs[i]));
        }
    }
}

plugins_data["manplugin"] = manplugin;

function newRequester(btn,record)
{
    var sub='create';
    var submitText='Aggiungi';
    var id;
    var items0=[
        { allowBlank:false, fieldLabel: 'Nome', name: 'name', emptyText: 'nome' },
        { allowBlank:false, fieldLabel: 'Cognome', name: 'surname', emptyText: 'cognome' },
        {   fieldLabel: 'Interno',
            xtype: 'checkboxfield',
            name: 'internal',
            inputValue: true,
            uncheckedValue: false
        }
    ];
    var items1=[
        {   fieldLabel: 'Email',
            name: 'email',
            vtype: 'email',
            emptyText:'email'
        },
        {   fieldLabel: 'Telefono',
            xtype:'textfield',
            emptyText:'telefono',
            regex: /^[0-9]{5,10}$/,
            regexText:'Un numero di telefono valido',
            name: 'phone'
        }
    ];
    if(record!=undefined){
        sub='update';
        submitText='Modifica';

        items0[0].value=record.get('name');
        items0[1].value=record.get('surname');
        items0[2].checked=record.get('internal')=='t'?true:false,

        items1[0].value=record.get('email');
        items1[1].value=record.get('phone');

        id=record.get('id');
    }
    var requesterForm=Ext.create('Ext.form.Panel',{
        frame: true,
        bodyPadding: 10,
        scrollable:true,
        width: 355,
        url:"plugins/man/man.php",
        baseParams:{
            act:'requester',
            sub:sub,
            id:id
        },
        fieldDefaults: {
            labelAlign: 'right',
            labelWidth: 115,
            msgTarget: 'side'
        },
        items:[
            {   xtype: 'fieldset',
                title: 'Info Richiedente',
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },        
                items: items0
            },
            {   xtype: 'fieldset',
                title: 'Contatti',
        
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },
        
                items: items1
            }
        ],
        buttons: [
            {   text:submitText,
                handler:function(btn,eOpts){
                    var form=btn.up('form').getForm();
                    if(form.isValid()){
                        form.submit({
                            success: function(form, action) {
                                var response=Ext.JSON.decode(action.response.responseText)
                                if(response.success){
                                    Ext.StoreManager.get('requesterStore').reload();
                                    Ext.StoreManager.get('requestsStore').reload();
                                    Ext.Msg.alert('Info', 'Record inserito con successo');
                                    //form.owner.up('window').close();
                                }else{
                                    Ext.Msg.alert('Errore',response.errors.reason);
                                }
                            },
                        failure: function(form, action) {
                            Ext.Msg.alert("Errore", action.result.reply);
                                    console.info(action.result.parm);
                            }
                        });
                    }
                }
            },
            {   text:'Chiudi',  
                handler:function(btn, eOpts){
                    btn.up('window').close();
                }
            }
        ]
    });

    Ext.create('Ext.window.Window', {
        title: btn.text,
        iconCls: btn.iconCls,
        width: 640,
        height: 400,
        layout: 'fit',
        items: [requesterForm]
    }).show();
}

function newExecutor(btn,record)
{
    var sub='create';
    var submitText='Aggiungi';
    var id;
    var items0=[
        { allowBlank:false, fieldLabel: 'Nome', name: 'name', emptyText: 'nome' },
        { allowBlank:false, fieldLabel: 'Cognome', name: 'surname', emptyText: 'cognome' },
    ];
    var items1=[
        {   fieldLabel: 'Email',
            name: 'email',
            vtype: 'email',
            emptyText:'email'
        },
        {   fieldLabel: 'Telefono',
            xtype:'textfield',
            emptyText:'telefono',
            regex: /^[0-9]{5,10}$/,
            regexText:'Un numero di telefono valido',
            name: 'phone'
        }
    ];
    if(record!=undefined){
        sub='update';
        submitText='Modifica';

        items0[0].value=record.get('name');
        items0[1].value=record.get('surname');

        items1[0].value=record.get('email');
        items1[1].value=record.get('phone');

        id=record.get('id');
    }
    var executorForm=Ext.create('Ext.form.Panel',{
        frame: true,
        bodyPadding: 10,
        scrollable:true,
        width: 355,
        url:"plugins/man/man.php",
        baseParams:{
            act:'executor',
            sub:sub,
            id:id
        },
        fieldDefaults: {
            labelAlign: 'right',
            labelWidth: 115,
            msgTarget: 'side'
        },
        items:[
            {   xtype: 'fieldset',
                title: 'Info Richiedente',
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },        
                items: items0
            },
            {   xtype: 'fieldset',
                title: 'Contatti',
        
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },
        
                items: items1
            }
        ],
        buttons: [
            {   text:submitText,
                handler:function(btn,eOpts){
                    var form=btn.up('form').getForm();
                    if(form.isValid()){
                        form.submit({
                            success: function(form, action) {
                                var response=Ext.JSON.decode(action.response.responseText)
                                if(response.success){
                                    Ext.StoreManager.get('executorStore').reload();
                                    Ext.Msg.alert('Info', 'Record inserito con successo');
                                    //form.owner.up('window').close();
                                }else{
                                    Ext.Msg.alert('Errore',response.errors.reason);
                                }
                            },
                        failure: function(form, action) {
                            Ext.Msg.alert("Errore", action.result.reply);
                                    console.info(action.result.parm);
                            }
                        });
                    }
                }
            },
            {   text:'Chiudi',  
                handler:function(btn, eOpts){
                    btn.up('window').close();
                }
            }
        ]
    });

    Ext.create('Ext.window.Window', {
        title: btn.text,
        iconCls: btn.iconCls,
        width: 640,
        height: 400,
        layout: 'fit',
        items: [executorForm]
    }).show();
}

function newActivity(type,btn,record)
{
    var sub='create';
    var submitText='Aggiungi';
    var id,act,items, store;
    switch (type) {
        case 'activities':
            act='activity';
            store=Ext.StoreManager.get('activitiesStore').reload();
            items=[
                { allowBlank:false, fieldLabel: 'Codice', name: 'code1'},
                { allowBlank:false, fieldLabel: 'Descrizione', name: 'description1', xtype:'textarea'},
            ];
            if(record!=undefined){
                sub='update';
                submitText='Modifica';

                items[0].value=record.get('code1');
                items[1].value=record.get('description1');

                id=record.get('id');
            }
        break;
        case 'vehicles':
            act='vehicle';
            store=Ext.StoreManager.get('vehiclesStore');
            items=[
                { allowBlank:false, fieldLabel: 'Codice', name: 'code'},
                { allowBlank:false, fieldLabel: 'Descrizione', name: 'description', xtype:'textarea'},
            ];
            if(record!=undefined){
                sub='update';
                submitText='Modifica';

                items[0].value=record.get('code');
                items[1].value=record.get('description');

                id=record.get('id');
            }
        break;
        case 'equipments':
            act='equipment';
            store=Ext.StoreManager.get('equipmentsStore');
            items=[
                { allowBlank:false, fieldLabel: 'Codice', name: 'code'},
                { allowBlank:false, fieldLabel: 'Descrizione', name: 'description', xtype:'textarea'},
            ];
            if(record!=undefined){
                sub='update';
                submitText='Modifica';

                items[0].value=record.get('code');
                items[1].value=record.get('description');

                id=record.get('id');
            }
        break;
        case 'materials':
            act='material';
            store=Ext.StoreManager.get('materialsStore');
            items=[
                { allowBlank:false, fieldLabel: 'Codice', name: 'code'},
                { allowBlank:false, fieldLabel: 'Descrizione', name: 'description', xtype:'textarea'},
            ];
            if(record!=undefined){
                sub='update';
                submitText='Modifica';

                items[0].value=record.get('code');
                items[1].value=record.get('description');

                id=record.get('id');
            }
        break;
    }
    var activityForm=Ext.create('Ext.form.Panel',{
        frame: true,
        bodyPadding: 10,
        scrollable:true,
        width: 355,
        url:"plugins/man/man.php",
        baseParams:{
            act:act,
            sub:sub,
            id:id
        },
        fieldDefaults: {
            labelAlign: 'right',
            labelWidth: 115,
            msgTarget: 'side'
        },
        defaultType: 'textfield',
        defaults: {
            anchor: '100%'
        }, 
        items:items,
        buttons: [
            {   text:submitText,
                handler:function(btn,eOpts){
                    var form=btn.up('form').getForm();
                    if(form.isValid()){
                        form.submit({
                            success: function(form, action) {
                                var response=Ext.JSON.decode(action.response.responseText)
                                if(response.success){
                                    store.reload();
                                    Ext.Msg.alert('Info', 'Record inserito con successo');
                                }else{
                                    Ext.Msg.alert('Errore',response.errors.reason);
                                }
                            },
                        failure: function(form, action) {
                            Ext.Msg.alert("Errore", action.result.reply);
                                    console.info(action.result.parm);
                            }
                        });
                    }
                }
            },
            {   text:'Chiudi',  
                handler:function(btn, eOpts){
                    btn.up('window').close();
                }
            }
        ]
    });

    Ext.create('Ext.window.Window', {
        title: btn.text,
        iconCls: btn.iconCls,
        width: 640,
        height: 400,
        layout: 'fit',
        items: [activityForm]
    }).show();
}

function newRdl(btn, record)
{
    var sub='create';
    var submitText='Aggiungi';
    var id;
    var items=[
        {   xtype: 'combobox',
            fieldLabel: 'Richiedente',
            displayField: 'name',
            valueField:'id',
            name: 'requester_id',
            store: Ext.StoreManager.get('requesterComboStore'),
            minChars: 0,
            queryMode: 'remote',
            allowBlank:false
        },
        {   xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            fieldLabel: 'Date richiesta',
            name: 'requestdate',
            allowBlank: false,
            value: new Date()
        },
        {   allowBlank:true, 
            xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            fieldLabel: 'Date esecuzione',
            name: 'executiondate'
        },
        { xtype:'textarea', fieldLabel: 'Descrizione', name: 'description' },
        { 
            xtype: 'combobox',
            fieldLabel: 'Priorit&agrave:',
            displayField: 'name',
            valueField:'id',
            name: 'priority_id',
            store: Ext.StoreManager.get('priorityComboStore'),
            minChars: 0,
            queryMode: 'remote',
            allowBlank:false
            //allowBlank:false, fieldLabel: 'Prioriy ID', name: 'priority_id' priorityComboStore
        }
    ];
    if(record!=undefined){
        sub='update';
        submitText='Modifica';
        items[1].value=record.get('requestdate');
        items[2].value=record.get('executiondate');
        items[3].value=record.get('description');
        id=record.get('id');
    }
    var rdlForm=Ext.create('Ext.form.Panel',{
        frame: true,
        bodyPadding: 10,
        scrollable:true,
        //width: 355,
        url:"plugins/man/man.php",
        baseParams:{
            act: 'rdl',
            sub: sub,
            id: id
        },
        fieldDefaults: {
            labelAlign: 'right',
            labelWidth: 115,
            msgTarget: 'side',
            anchor: '100%'
        },
        defaultType: 'textfield',
        items: items,
        buttons: [
            {   text:submitText,
                handler:function(btn,eOpts){
                    var form=btn.up('form').getForm();
                    if(form.isValid()){
                        console.log(form.getValues());
                        form.submit({
                            success: function(form, action) {
                                var response=Ext.JSON.decode(action.response.responseText)
                                console.log(response);
                                if(response.success){
                                    Ext.StoreManager.get('requestsStore').reload();
                                    Ext.Msg.alert('Info', 'Record inserito con successo');
                                    //form.owner.up('window').close();
                                }else{
                                    Ext.Msg.alert('Errore',response.errors.reason);
                                }
                            },
                        failure: function(form, action) {
                            Ext.Msg.alert("Errore", action.result.reply);
                                    console.info(action.result.parm);
                            }
                        });
                    }
                }
            },
            {   text:'Chiudi',  
                handler:function(btn, eOpts){
                    btn.up('window').close();
                }
            }
        ]
    });

    Ext.create('Ext.window.Window', {
        title: btn.text,
        iconCls: btn.iconCls,
        width: 640,
        height: 400,
        layout: 'fit',
        items: [rdlForm]
    }).show();
}

function newOdl(rdl_id, btn, record, close)
{
    var sub='create';
    var submitText='Aggiungi';
    var id;
    var allowBlank=true;
    if(close!=undefined){
        allowBlank=false;
    }
    
    var items0=[
        {   fieldLabel: 'Coordinate',
            allowBlank:true,
            name: 'coordinate',
            disabled: true,
        },
        {   fieldLabel: 'Impianto',
            store:Ext.StoreManager.get('systemsComboStore'),
            allowBlank:true, 
            xtype:'combo',
            displayField: 'name',
            valueField:'id',
            name: 'system_id'
        },
        {   fieldLabel: 'Tipo di attivit&agrave;',
            allowBlank:allowBlank, 
            xtype:'combo',
            name: 'activity_id', 
            displayField: 'name',
            valueField:'id',
            store: Ext.StoreManager.get('activitiesComboStore'),
            minChars: 0,
            queryMode: 'remote'
        },
        {   fieldLabel: 'Dettaglio attivit&agrave;',
            xtype: 'textarea',
            name:'activitydetail'
        },
        {   fieldLabel: 'Protocollo (se esterna)',
            name: 'protocol'        
        }
    ];
    var items1=[
        {   fieldLabel: 'Operatori',
            name: 'executor_id',
            allowBlank:allowBlank,
            xtype:'tagfield',
            displayField: 'name',
            valueField:'id',
            store: Ext.StoreManager.get('executorComboStore'),
            minChars: 0,
            queryMode: 'remote',
            encodeSubmitValue:true,
            filterPickList:true
        },
        {   fieldLabel: 'Mezzi',
            name: 'vehicle_id',
            xtype:'tagfield',
            displayField: 'name',
            valueField:'id',
            store: Ext.StoreManager.get('vehiclesComboStore'),
            minChars: 0,
            queryMode: 'remote',
            encodeSubmitValue:true,
            filterPickList:true
        },
        {   fieldLabel: 'Attrezzatura',
            name: 'equipment_id',
            xtype:'tagfield',
            displayField: 'name',
            valueField:'id',
            store: Ext.StoreManager.get('equipmentsComboStore'),
            minChars: 0,
            queryMode: 'remote',
            encodeSubmitValue:true,
            filterPickList:true
        },
        {   fieldLabel: 'Materiale',
            id:'abcd',
            name: 'material_id',
            xtype:'tagfield',
            displayField: 'name',
            valueField:'id',
            store: Ext.StoreManager.get('materialsComboStore'),
            minChars: 0,
            queryMode: 'remote',
            encodeSubmitValue:true,
            filterPickList:true
        },
        /*{   fieldLabel: 'Telefono',
            xtype:'textfield',
            emptyText:'telefono',
            regex: /^[0-9]{5,10}$/,
            regexText:'Un numero di telefono valido',
            name: 'phone'
        }*/
    ];
    var items2=[
        {   fieldLabel: 'Data inizio attivit&agrave; (schedulata)', 
            allowBlank:allowBlank, 
            xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            name: 'scheduleddatestart'
        },
        {   fieldLabel: 'Data fine attivit&agrave; (schedulata)', 
            allowBlank:allowBlank, 
            xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            name: 'scheduleddateend'
        },
        {   fieldLabel: 'Data inizio attivit&agrave; (effettiva)', 
            allowBlank:allowBlank, 
            xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            name: 'executiondatestart'
        },
        {   fieldLabel: 'Data fine attivit&agrave; (effettiva)', 
            allowBlank:allowBlank, 
            xtype: 'datefield',
            format:'d/m/Y',
            submitFormat:'Y/m/d',
            name: 'executiondateend'
        }
    ];
    var items3=[
        {   fieldLabel:'Condizioni meteo',
            name: 'weather'
        },
        {   fieldLabel: 'Note',
            xtype: 'textarea',
            name: 'note'
        }
    ]

    if(record!=undefined){
        sub='update';
        submitText='Modifica';

        items0[1].value=record.get('system_id');
        items0[2].value=record.get('activity_id');
        items0[3].value=record.get('activitydetail'),
        items0[4].value=record.get('protocol'),

        items1[0].value=(record.get('executors_id')=='')?null:Ext.JSON.decode(record.get('executors_id'));
        items1[1].value=(record.get('vehicles_id')=='')?null:Ext.JSON.decode(record.get('vehicles_id'));
        items1[2].value=(record.get('equipments_id')=='')?null:Ext.JSON.decode(record.get('equipments_id'));
        items1[3].value=(record.get('materials_id')=='')?null:Ext.JSON.decode(record.get('materials_id'));

        items2[0].value=record.get('scheduleddatestart');
        items2[1].value=record.get('scheduleddateend');
        items2[2].value=record.get('executiondatestart');
        items2[3].value=record.get('executiondateend');

        items3[0].value=record.get('weather'),
        items3[1].value=record.get('note'),        

        id=record.get('id');
    }

    var Form=Ext.create('Ext.form.Panel',{
        frame: true,
        bodyPadding: 10,
        scrollable:true,
        //width: 355,
        url:"plugins/man/man.php",
        baseParams:{
            act:'odl',
            sub:sub,
            rdl_id:rdl_id,
            id:id
        },
        fieldDefaults: {
            labelAlign: 'top',
            labelWidth: 115,
            msgTarget: 'side'
        },
        items:[
            {   xtype: 'fieldset',
                title: 'Attivit&agrave;',
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },        
                items: items0
            },
            {   xtype: 'fieldset',
                title: 'Personale e materiali',
        
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },
        
                items: items1
            },
            {   xtype: 'fieldset',
                title: 'Tempi di esecuzione',
        
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },
        
                items: items2
            },
            {   xtype: 'fieldset',
                title: 'Varie',
        
                defaultType: 'textfield',
                defaults: {
                    anchor: '100%'
                },
        
                items: items3
            }
        ],
        buttons: [
            {   text:submitText,
                handler:function(btn,eOpts){
                    var form=btn.up('form').getForm();
                    if(form.isValid()){
                        form.submit({
                            success: function(form, action) {
                                var response=Ext.JSON.decode(action.response.responseText)
                                if(response.success){
                                    Ext.StoreManager.get('odlStore').reload();
                                    Ext.Msg.alert('Info', 'Record inserito con successo');
                                    //form.owner.up('window').close();
                                }else{
                                    Ext.Msg.alert('Errore',response.errors.reason);
                                }
                            },
                        failure: function(form, action) {
                            Ext.Msg.alert("Errore", action.result.reply);
                                    console.info(action.result.parm);
                            }
                        });
                    }
                }
            },
            {   text:'Chiudi',  
                handler:function(btn, eOpts){
                    btn.up('window').close();
                }
            }
        ]
    });

    Ext.create('Ext.window.Window', {
        title: btn.text,
        iconCls: btn.iconCls,
        scrollable:true,
        width: 600,
        height: 600,
        layout: 'fit',
        items: [Form]
    }).show();
}

/*-----------------------------*/


function onMainPanelAdded(panel, container, pos, eOpts) 
{
    var outereast = Ext.getCmp('outereast');
    var east = Ext.getCmp('east');
    east.setWidth(manPreferences.mainPanelWidth);
    east.setTitle('');

    /*east.addTool({});
    var announcement={
        tooltip: 'Announcement',
        text:'Announcement',
        iconCls: 'fas fa-bullhorn',
        xtype:'button',
        handler: function(btn,eOpts){
            newsReader(false);
        }
    };
    east.addTool(announcement);*/

    /*east.addTool({});
    var serviceDesk={
        tooltip: 'Service Desk',
        text:'Service Desk',
        iconCls: 'fas fa-bug',
        xtype:'button',
        handler: function(btn,eOpts){
            window.open('https://ariespace.atlassian.net/servicedesk/customer/portal/2/','_blank')
        }
    };
    east.addTool(serviceDesk);*/

    east.addTool({});
    var logOut = {
        tooltip: locale.logout,
        text: locale.logout,
        locales: ['logout', 'logout'],
        iconCls: 'fal fa-sign-out-alt',
        xtype: 'button',
        handler: function (btn, eOpts) {
            removeAllCookie();
            localStore.clear();
            location.reload();
        }
    }
    east.addTool(logOut);

    east.addTool({});

    var detacher = {
        iconCls: 'far fa-window-restore',
        id: 'detachbutton',
        tooltip: 'Detach',
        detach: true,
        handler: detach
    };
    east.addTool(detacher);
    outereast.setTitle('Manutenzione');
    outereast.setListeners({
        expand: function (panel, eOpts) {
            if (!manFirstExpand) {
                Ext.getCmp('outerwest').setCollapsed(true);
                manFirstExpand = true;
            }
        }
    });
    if (manPreferences.autoExpandOnLoad) {
        outereast.expand();
    }
}

function onMainTreeItemClick(treePanel, record, item, index, e, eOpts) 
{
    if (record.get('leaf')) {
        switch (record.get('gid')) {
            //case ''
        }
        modelForm();
    }
}

function onMainTreeItemClickFm(treePanel, record, item, index, e, eOpts) 
{
    if (record.get('leaf')) {
        switch (record.get('gid')) {
            //case ''
        }
        modelForm(record.get('name'),record.get('nome'), record.get('gid'));
    }
    else{
        var store=treePanel.getStore();
        var path=record.getPath();
        var pathA=path.split('/');
        var pathTB=Ext.getCmp('manfmtbar');
        fmResetPath();
        for(var i in pathA){
            if((pathA[i]!='')&&(pathA[i]!='root')){
                var rec=store.getNodeById(pathA[i]);
                pathTB.add({
                    text:rec.get('xtext')+' /',
                    iconCls:'far fa-folder-open',
                    fmNode:rec.get('id'),
                    handler:function(btn,eOpts){
                        Ext.getCmp('mantreepanelfm').setSelection(null);
                        var node=btn.fmNode;
                        fileManagerStore.getProxy().setExtraParam('node',node);
                        fileManagerStore.reload();
                    }
                });
                pathTB.items.items[pathTB.items.items.length-1].setPressed(true);
            }
        }
        fileManagerStore.getProxy().setExtraParam('node',record.get('id'));
        fileManagerStore.reload();
    }
}

function onMainTreeItemClickFm2(treePanel, record, item, index, e, eOpts) 
{
    if (record.get('leaf')) {
        switch (record.get('gid')) {
            //case ''
        }
        modelForm(record.get('name'),record.get('nome'), record.get('gid'));
    }
}

var buffer = 150;
Ext.create('Ext.window.Window', {
    detachOnRemove: true,
    id: 'dwin',
    width: window.innerWidth - buffer, //800,
    height: window.innerHeight - buffer, //600,
    closable: false,
    maximizable: true,
    collapsible: true,
    constrain: true,
    layout: 'fit',
    scrollable: true,
    //alwaysOnTop:true,
    items: []
});


function detach(btn, event) {
    var mainPanel = Ext.getCmp('outereast');
    var panel = Ext.getCmp('east');
    var win = Ext.getCmp('dwin');
    var button = Ext.getCmp('detachbutton');
    win.setTitle(mainPanel.getTitle());
    if (button.detach) {
        mainPanel.remove(panel, false);
        mainPanel.hide();
        win.add(panel);
        win.show();
        button.setIconCls('far fa-window-maximize');
        button.setTooltip('Attach');
        button.detach = false;
    } else {
        mainPanel.show();
        mainPanel.expand();
        win.remove(panel, false);
        mainPanel.add(panel);
        win.hide();
        mainPanel.setLayout('fit');
        button.setTooltip('Dettach');
        button.setIconCls('far fa-window-restore');
        Ext.getCmp('detachbutton').detach = true;
    }
}

/********************* *********************/
