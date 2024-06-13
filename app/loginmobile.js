
var timeout = 10*60*1000;
var config;
var _MTEVersion_
var isMobile=true;
var langStore;

Ext.application({
    name   : 'MTE',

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

		login();
    }
});

function login()
{
	var height=650;
	var container=Ext.create('Ext.Container',{
		autoSize: true,
		fullscreen: true,
		centered: true,
        shadow:true,
		profiles: {
			defaults: {
				width: 340,
				height: 544
			},
			phone: {
				defaults: {
					// reset the properties for phone
					height: undefined,
					margin: undefined,
					padding: undefined,
					shadow: undefined,
					width: undefined
				}
			}
		},
		width: 340,
		height: height,
		layout: {
			type: 'vbox',
			pack: Ext.platformTags.phone && window.orientation === 0 ? 'center' : undefined,
			align: 'middle'
		},
		scrollable: 'y',
		otherContent: [
			{
				type: 'Controller',
				path: 'modern/src/view/templates/LoginController.js'
			}
		],
		// setting the background of the container
		style: 'background-color: var(--base-color)',

		items: [
			{	reference: 'formLogin',
				xtype: 'formpanel',
				url: 'server/login.php',
				height: height,
				width: 340,
				layout: {
					type: 'vbox',
					align: 'middle'
				},
				bodyPadding: 30,
				items: [
					{	xtype: 'image',
						height: 90,
						width: 280,
						alt: 'sencha-logo-image',
						src: 'resources/logos/logo_ARIES_MTE.png',
					},
					{	html: locale.login,
						xtype: 'component',
						width: 280,
						height: 27,
						style: {
							'font-size': '20px',
							'text-align': 'center',
							'margin': 'auto'
						}
					},
					{	xtype: 'component',
						reference: 'formLoginFailure',
						tpl: '<tpl if="errors.length">' +
							'<span class="x-fa fa-exclamation-circle" style="color: red;">' +
							' Login Failure</span>' +
							'</tpl>',
						height: 26,
						width: 280,
						style: {
							'font-size': '20px',
							'text-align': 'center',
							'margin': 'auto'
						}
					},
					{	label: locale.userName,
						locales:['userName'],
						xtype: 'textfield',
						allowBlank: false,
						required: true,
						width: 280,
						name: 'un',
						placeholder: locale.userName,
						errorTarget: 'qtip',
						style: {
							'margin': 'auto'
						},
						responsiveConfig: {
							'desktop': {
								errorTarget: 'side'
							}
						}
					},
					{	label: locale.password,
						locales:['password'],
						xtype: 'passwordfield',
						allowBlank: false,
						required: true,
						width: 280,
						name: 'pswd',
						placeholder: locale.userName,
						errorTarget: 'qtip',
						style: {
							'margin': 'auto'
						},
						responsiveConfig: {
							'desktop': {
								errorTarget: 'side'
							}
						}
					},
					{	label: locale.language,
						id: 'languagescombo',
						xtype:'combobox',
						width: 280,
						editable:false,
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
					},
					{	boxLabel: locale.license3,
						locales:['license3'],
						id:'licenseagreement',
						xtype: 'checkbox',
						width: 280,
						bodyAlign: 'left',
						name: 'remember',
						style: {
							'font-size': '16px',
							'letter-spacing': '1.25px',
							'color': 'rgba(17, 17, 17, 0.54)',
							'margin': 'auto'
						}
					},
					{	boxLabel: locale.privacy2,
						locales:['privacy2'],
						xtype: 'checkbox',
						id:'privacypolicy',
						width: 280,
						bodyAlign: 'left',
						name: 'remember',
						style: {
							'font-size': '16px',
							'letter-spacing': '1.25px',
							'color': 'rgba(17, 17, 17, 0.54)',
							'margin': 'auto'
						}
					},
					{
						xtype: 'button',
						text: locale.login,
						locales:['login'],
						autoSize: true,
						handler: function(){
							var form = this.up('panel');
							submitForm(form);
						},
						width: 280,
						ui: 'action',
						style: {
							'text-align': 'center',
							'letter-spacing': '1.25px',
							'font-size': '14px',
							'margin': 'auto'
						}
					}
				]
			}
		]
	});

	container.show();
}

function submitForm(form)
{
	if (Ext.getCmp('licenseagreement').getChecked() && Ext.getCmp('privacypolicy').getChecked()){
		if (form.validate()) {
			form.submit({
				success: function(form, action) {
					setCookie('logged',true,10000);
					setCookie('isMobile',isMobile,10000);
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
                case 'slider':
                case 'sliderfield':
				case 'passwordfield':
                    v.setLabel(locale[v.locales[0]]);
					v.setPlaceholder(locale[v.locales[0]]);
                break;
                case 'checkbox':
					v.setBoxLabel(locale[v.locales[0]]);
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