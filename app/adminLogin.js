
var timeout = 10*60*1000

Ext.application({
    name   : 'MTE - Admin',

    launch : function() {

    	setCookie('logged',false,0);
		setCookie('logid',-1,0);
    	var dataLang;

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
	            console.info('etc/i18n/'+localfile+' no found');
	        }
	    });

	    langStore = Ext.create('Ext.data.Store' ,{
            fields:['id','file','lang'],
            data:dataLang
        });

	    langLoad();

        if(typeof locale=='undefined'){
        	fieldLabel = 'Language';
        }
        else {
        	fieldLabel = locale.language;
        }

        var langCombo = Ext.create('Ext.form.ComboBox',{
            id: 'languagescombo',
            fieldLabel: fieldLabel,
            locales: ['language'],
            store: langStore,
            queryMode: 'local',
            displayField: 'lang',
            valueField: 'id',
            value: getCookie('langId'),
            listeners:{
                'select': function(combo,record,eOpts){
                    changeLang(record.get('id'));
                }
            }
        })

        Ext.create('Ext.form.Panel', {
		    title: 'MTE Login Admin',
		    url: 'server/login.php',
		    method: 'POST',
		    frame:true,
		    width: 320,
		    bodyPadding: 10,

		    defaultType: 'textfield',
		    renderTo: Ext.getBody(),
		    layout: 'anchor',
		    defaults: {
		        anchor: '100%'
		    },
		    style: "margin: 200px auto 0px auto;",

		    items: [{
		        allowBlank: false,
		        fieldLabel: locale.userName,
		        locales:['userName'],
		        name: 'un',
		        emptyText: 'user name',
		        listeners: {
	                specialkey: function(field, e){
	                    if (e.getKey() == e.ENTER) {
	                        var form = field.up('form').getForm();
	                        submitForm(form);
	                    }
	                }
	            }
		    }, {
		        allowBlank: false,
		        fieldLabel: locale.password,
		        locales:['password'],
		        name: 'pswd',
		        emptyText: 'password',
		        inputType: 'password',
		        listeners: {
	                specialkey: function(field, e){
	                    // e.HOME, e.END, e.PAGE_UP, e.PAGE_DOWN,
	                    // e.TAB, e.ESC, arrow keys: e.LEFT, e.RIGHT, e.UP, e.DOWN
	                    if (e.getKey() == e.ENTER) {
	                        var form = field.up('form').getForm();
	                        submitForm(form);
	                    }
	                }
	            }
		    },langCombo],

		    buttons: [
		        {
		        	text:locale.login,
		        	locales:['login'],
		        	formBind: true, //only enabled once the form is valid
			        disabled: true,
			        handler: function() {
			            var form = this.up('form').getForm();
			            submitForm(form);
			        }
		        }
		    ]
		});

    }
});

function submitForm(form)
{
	if (form.isValid()) {
		form.submit({
			params:{
				mode:'admin'
			},
			success: function(form, action) {
				setCookie('logged',true,10000);
				window.location.assign("templateadmin.html");
			},
			failure: function(form, action) {
				setCookie('logged',false,0);
				setCookie('logid',-1,0);
				//form.reset();
				Ext.Msg.alert('Failed', "User Name or password wrong!<br/> Please contact <a href=\"mailto:info@ariespace.com\">info@ariespace.com</a>");
			}
		});
	}
}

function langLoad(){
	langFile = langStore.getAt(langStore.findExact('id',getCookie('langId'))).get('file');

	Ext.Ajax.request({
	    async:false,
	    timeout: timeout,
	    url:"etc/i18n/" + langFile,
	    success:function(response,opts){
	        locale = Ext.decode(response.responseText);
	        //MM = new MapManager();
	    },
	    faillure: function(response,opts){
	        console.info('etc/i18n/'+localfile+' no found');
	    }
	});
}

function changeLang(langId)
{
    setCookie('langId',langId);
    langLoad();
    Ext.ComponentManager.each(function(k,v,l){
        if(typeof v.locales != 'undefined'){
            switch (v.xtype){
                case 'button':
                case 'gridcolumn':
                case 'widgetcolumn':
                case 'checkcolumn':
                case 'menuitem':
                case 'splitbutton':
                    v.setText(locale[v.locales[0]]);
                    if(typeof v.locales[1] != 'undefined'){
                        v.setTooltip(locale[v.locales[1]]);
                    }
                break;
                case 'textfield':
                case 'numberfield':
                case 'combo':
                case 'combobox':
                case 'radio':
                case 'checkbox':
                case 'slider':
                case 'sliderfield':
                    v.setFieldLabel(locale[v.locales[0]]);
                break;
                case 'window':
                case 'treepanel':
                case 'panel':
                case 'form':
                case 'gridpanel':
                case 'grid':
                    v.setTitle(locale[v.locales[0]]);
                break;
                default:
                    console.info('xtype not in list: '+v.xtype);
                break;
            }
        }
    })
}
