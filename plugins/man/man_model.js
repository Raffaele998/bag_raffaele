Ext.define('requestsModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'requester_id',
            type: 'integer'
        },
        {   name: 'requester_name',
            type: 'string'
        },
        {   name: 'requester_surname',
            type: 'string'
        },
        {   name: 'requester_internal_',
            type: 'boolean',
            calculate: function(data){
                if(data.requester_internal=='f'){
                    return 'No';
                }
                else{
                    return 'Sì';
                }
            }
        },
        {   name: 'external',
            type: 'string'
        },
        {   name: 'requestdate',
            type: 'date'
        },
        {   name: 'executiondate',
            type: 'date'
        },
        {   name: 'priority_id',
            type: 'integer'
        },
        {   name: 'priority_descr',
            type: 'string'
        },
        {   name: 'description',
            type: 'string'
        },
        {   name: 'rdlstatus_id',
            type: 'integer'
        },
        {   name: 'rdlstatus_descr',
            type: 'string'
        },
        {   name: 'requester_internal',
            type:'string'
        }
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'requestsStore',
    model:'requestsModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'rdl',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.define('odlModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'rdl_id',
            type: 'integer'
        },
        {   name: 'activity_id',
            type: 'integer'
        },
        {   name: 'activity_description1',
            type: 'string'
        },
        {   name: 'activitydetail',
            type: 'string'
        },
        {   name: 'protocol',
            type: 'string'
        },
        {   name: 'scheduleddatestart',
            type: 'date'
        },
        {   name: 'scheduleddateend',
            type: 'date'
        },
        {   name: 'executiondatestart',
            type: 'date'
        },
        {   name: 'executiondateend',
            type: 'date'
        },
        {   name: 'weather',
            type: 'string'
        },
        {   name: 'note',
            type: 'string'
        },
        {   name: 'executors_id',
            type: 'string'
        },
        {   name: 'vehicles_id',
            type: 'string'
        },
        {   name: 'equipments_id',
            type: 'string'
        },
        {   name: 'materials_id',
            type: 'string'
        },
        {   name:'system_id',
            type: 'integer'
        },
        {   name: 'system_description',
            type: 'string'
        },
        {   name: 'odlstatus_id',
            type: 'integer'
        },
        {   name: 'odlstatus_descr',
            type: 'string'
        }
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'odlStore',
    model:'odlModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'odl',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.define('requesterModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'name',
            type: 'string'
        },
        {   name: 'surname',
            type: 'string'
        },
        {   name: 'phone',
            type: 'string'
        },
        {   name: 'email',
            type: 'string'
        },
        {   name: 'internal_',
            type: 'boolean',
            calculate: function(data){
                if(data.internal=='f'){
                    return 'No';
                }
                else{
                    return 'Sì';
                }
            }
        },
        {   name: 'internal',
            type: 'string'
        },
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'requesterStore',
    model:'requesterModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'requester',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.define('executorModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'name',
            type: 'string'
        },
        {   name: 'surname',
            type: 'string'
        },
        {   name: 'phone',
            type: 'string'
        },
        {   name: 'email',
            type: 'string'
        }
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'executorStore',
    model:'executorModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'executor',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.define('activitiesModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'code1',
            type: 'string'
        },
        {   name: 'description1',
            type: 'string'
        }
    ]
});


Ext.define('registryModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'code',
            type: 'string'
        },
        {   name: 'description',
            type: 'string'
        }
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'activitiesStore',
    model:'activitiesModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'activity',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'vehiclesStore',
    model:'registryModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'vehicle',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'equipmentsStore',
    model:'registryModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'equipment',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'materialsStore',
    model:'registryModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'material',
            sub:'read'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});


Ext.define('comboModel',{
    extend: 'Ext.data.Model',
    fields:[
        {   name: 'id',
            type: 'integer'
        },
        {   name: 'name',
            type: 'string'
        }
    ]
});

Ext.create('Ext.data.Store',{
    storeId:'requesterComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'requester'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'priorityComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'priority'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'executorComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'executor'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'activitiesComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'activity'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'equipmentsComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'equipment'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'vehiclesComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'vehicle'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'materialsComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'material'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

Ext.create('Ext.data.Store',{
    storeId:'systemsComboStore',
    model:'comboModel',
    asynchronousLoad:true,
    autoLoad:true,
    pageSize:20,
    remoteSort:true,
    proxy:{
        type:'ajax',
        url:"plugins/man/man.php",
        extraParams:{
            act:'combo',
            sub:'system'
        },
        reader:{
            type:'json',
            rootProperty: 'data',
            totalProperty: 'totaldata'
        },
        listeners:{
            exception: exception
        }
    }
});

/******************************************************************************************************************************/

function exception(proxy, response, operation, eOpts)
{
    console.info(response);
    Ext.Msg.alert('ERROR',response.responseJson.errors.reason+" (act: "+response.responseJson.act+")");
}