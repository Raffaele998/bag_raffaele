
var timeout = 10*60*1000;
var config;
var _MTEVersion_
var isMobile=false;

Ext.application({
    name   : 'MTE',

    /**
     * Initializes the application by performing the following steps:
     * 1. Retrieves the version information from the server.
     * 2. Clears the local storage.
     * 3. Clears the 'logged' and 'logid' cookies.
     * 4. Retrieves the project information from the server.
     * 5. Retrieves the language information from the server.
     * 6. Creates a combo box for selecting the language.
     * 7. Creates a form panel for the login form.
     *
     * @return {void}
     */
    launch : function() {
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
		localStore= new Ext.util.LocalStorage({id:'MTE'});
		localStore.clear();
    	setCookie('logged',false,0);
		setCookie('logid',-1,0);
    	var dataLang;
		//var config;

		Ext.Ajax.request({
			async:false,
			timeout : timeout,
			url:"etc/projectinfo.json",//"server/custom.php",//"etc/custom.json",
			success:function(response, opts) {
				config = Ext.decode(response.responseText);
				if(config.footer.left[0]!=undefined){
					document.getElementById('left').innerHTML=config.footer.left[0];
				};
				if(config.footer.right[0]!=undefined){
					document.getElementById('right').innerHTML=config.footer.right[0];
				}
				if(config.footer.address[0]!=undefined){
					document.getElementById('address').innerHTML=config.footer.address[0];
				}
				if(config.noLogin == undefined){
					config.noLogin = false;
				}
				config.user.resetPassword=(config.user==undefined)?false:config.user.resetPassword;
			},
			failure: function(response, opts) {
				console.error('server-side failure with status code ' + response.status + '(check projectinfo.json)');

				config={
					"layout":{
						"title":"MTE"
					},
					"user":{
						"resetPassword":false
					},
					"footer":{
						"left":[
							"<a href='http://ariespace.com' target='_blank'><img src='resources/logos/logo_aries.jpg' height='110px'></a>"
						],
						"right":[]
					}
				}
				if(config.footer.left[0]!=undefined){
					document.getElementById('left').innerHTML=config.footer.left[0];
				};
				if(config.footer.right[0]!=undefined){
					document.getElementById('right').innerHTML=config.footer.right[0];
				}
				config.user.resetPassword=(config.user==undefined)?false:config.user.resetPassword;
				config.noLogin = false;
			}
		});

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
		var loginWidth=400;
		var mobile='';
		var labelAlign='left'
		var style="margin: 200px auto 0px auto;";
		if(isMobile){
			mobile+=' mobile';
			loginWidth= 300;
			labelAlign='top';
			var style="margin: 70px auto 0px auto;";
		}

		var loginItems=[];
		/*loginItems.push({
			xtype: 'image',
			height: 150,
			//width: 10,
			margin: '0 0 0 0',
			src: 'resources/logos/logo_aries.svg'
			//src: Ext.theme.name === "Aria" ? 'resources/images/SenchaLogoWht.svg' : 'resources/images/SenchaLogoLg.svg'
		});*/
		if(!config.noLogin){
			loginItems.push({	fieldLabel: locale.userName,
				allowBlank: false,
				locales:['userName'],
				name: 'un',
				//emptyText: 'Type demo for demo version',
				listeners: {
					specialkey: function(field, e){
						if (e.getKey() == e.ENTER) {
							var form = field.up('form').getForm();
							submitForm(form);
						}
					}
				}
			});
			loginItems.push({	fieldLabel: locale.password,
				allowBlank: false,
				locales:['password'],
				name: 'pswd',
				//emptyText: 'Type demo for demo version',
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
			});
		}
		loginItems.push({	fieldLabel: locale.license2,
			xtype:'checkbox',
			locales:['license2'],
			id:'licenseagreement',
			labelWidth:loginWidth/1.15
		});
		loginItems.push({	fieldLabel: locale.privacy,
			xtype:'checkbox',
			locales:['privacy'],
			id:'privacypolicy',
			labelWidth:loginWidth/1.15
		});
		loginItems.push(langCombo);

        Ext.create('Ext.form.Panel', {

			title: (config.layout.title==undefined)? 'MTE Login V.'+_MTEVersion_: config.layout.title+ ' Login V.'+_MTEVersion_+mobile,
		    url: 'server/login.php',
		    method: 'POST',
		    frame:true,
		    width: loginWidth,
		    bodyPadding: 10,

		    defaultType: 'textfield',
		    renderTo: Ext.getBody(),
		    layout: 'anchor',
		    defaults: {
		        anchor: '100%',
				labelAlign: labelAlign
		    },
		    style: style,

		    items: loginItems,

		    buttons: [
				{	text:locale.resetPassword,
					locales:['resetPassword'],
					hidden: !config.user.resetPassword,
					handler: function(btn,eopt){
						console.log(window.location.href);
					}
				},
		        {	text:locale.login,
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

/**
 * Submits the form if the license agreement and privacy policy checkboxes are checked.
 *
 * @param {Ext.form.Panel} form - The form to be submitted.
 * @return {void} This function does not return anything.
 */
function submitForm(form)
{
	if (Ext.getCmp('licenseagreement').getValue() && Ext.getCmp('privacypolicy').getValue()){
		if (form.isValid()) {
			form.submit({
				success: function(form, action) {
					//var resp=Ext.JSON.decode(action.response.responseText);
					setCookie('logged',true,10000);
					setCookie('isMobile',isMobile,10000);
					localStore.setItem('role',action.result.role);
					Ext.getBody().mask('Starting ....');
					if(isMobile){
						window.location.assign("templatemobile.html");
					}
					else{
						window.location.assign("template.html");
					}
				},
				failure: function(form, action) {
					setCookie('logged',false,0);
					setCookie('logid',-1,0);
					//form.reset();
					Ext.Msg.alert('Failed', "User Name or password wrong!<br/> Please contact <a href=\"mailto:support@ariespace.com\">support@ariespace.com</a>");
				}
			});
		}
	}
	else{
		Ext.Msg.alert(locale.alert,locale.acceptLicenceAndPrivacy);
	}
}

/**
 * Loads the language file based on the 'langId' cookie and decodes the response into the 'locale' variable.
 *
 * @return {void} This function does not return anything.
 */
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

/**
 * Change the language and update the components based on the selected language.
 *
 * @param {type} langId - The ID of the selected language
 * @return {type} This function does not return anything.
 */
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