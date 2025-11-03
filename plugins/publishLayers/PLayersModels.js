Ext.define('PLUserLayersModel',{
    extend: 'Ext.data.Model',
    fields:[
        { name:'id', type:'integer' },
        { name:'title', type:'string' },
        { name:'rawtitle', type:'string' },
        { name:'type', type:'string'},
        { name:'filename', type:'string' },
        { name:'datacreation', type:'date'},
        { name:'resourcename', type:'string'},
        { name:'minv', type:'number'},
        { name:'maxv', type:'number'},
        { name:'meanv', type:'number'},
        { name:'ndv', type:'number'},
    ]
});

/* ********** Stores ********** */

Ext.create('Ext.data.Store', {
    storeId: 'PLUserLayersStore',
    model: 'PLUserLayersModel',
    //autoLoad: true,
    proxy: {
        type: 'ajax',
        url: 'plugins/publishLayers/PLayers.php',
        extraParams: {
            act: 'userlayers',
            env:localStore.getItem('env')
        },
        reader: {
            type: 'json',
            rootProperty: 'data'
        }
    }
});