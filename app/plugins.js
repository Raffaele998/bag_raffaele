//
// loadable custom plugins table
//
var plugins_data = {};

//
// standard (builtin) plugins table
//
var standard_data = {
	popup: {
		popup: function(lay,record,custom) {
			Ext.Msg.alert('popup',lay);
		}
	},
	vector: {
		find: function(lay,record,custom) {
			console.log(lay);
			console.log(record);
			console.log(custom);
			var rc = {success:false};
			if (true){
				var params = {
           			mode: 'vectorfind',
					params:Ext.JSON.encode({
						layer_name: lay,
						geom : custom
                    })
				};
				Ext.Ajax.request({
		                	async: false,
		                	url: 'server/req.php',
		                	timeout : timeout,
		                	params: params,
		                	success: function (response, opts) {
		                    	console.log(response.responseText);
								var resp = Ext.JSON.decode(response.responseText);
								rc.success = true;
								rc.gid = resp.gid;
								rc.distance = resp.distance;
								rc.cc = resp.cc;
		                	},
		                	failure: function (response, opts) {
		                    	console.error('server-side failure with status code ' + response.status);
								rc.success=false;
		                	}
		            	});
			}

			return rc;
		},
		add: function(lay,record,custom) {
			console.log(lay);
			console.log(record);
			console.log(custom);
			var rc = {success:true};
			if (true) {
				var params = {
                    mode: 'vectorcreate',
                    params:Ext.JSON.encode({
                    layer_name: lay,
					record : record,
					geom : custom
                    			})
				};
				Ext.Ajax.request({
		                	async: false,
		                	url: 'server/req.php',
		                	timeout : timeout,
		                	params: params,
		                	success: function (response, opts) {
		                    	console.log(response.responseText);
								rc.success=true;
		                	},
		                	failure: function (response, opts) {
		                    	console.error('server-side failure with status code ' + response.status);
								rc.success=false;
		                	}
		            	});
			}
			return rc;
		},
		update: function(lay,record,custom) {
			console.log(lay);
			console.log(record);
			console.log(custom);
			var rc = {success:true};
			if (false) {
				var params = {
                    			mode: 'vectorupdate',
                    			params:Ext.JSON.encode({
                       				layer_name: lay,
						record : record,
						geom : custom
                    			})
				};
				Ext.Ajax.request({
		                	async: false,
		                	url: 'server/req.php',
		                	timeout : timeout,
		                	params: params,
		                	success: function (response, opts) {
		                    	console.log(response.responseText);
								rc.success=true;
		                	},
		                	failure: function (response, opts) {
		                    	console.error('server-side failure with status code ' + response.status);
								rc.success=false;
		                	}
		            	});
			}
			return rc;

		},
		destroy: function(lay,record,custom) {
			console.log("destroy");
			console.log(lay);
			console.log(record);
			console.log(custom);

			var rc = {success:false};
			if (true) {
				var rc1 = this.find(lay,record,custom);
				if (rc1.success==false) {
					Ext.Msg.alert('Error',locale.genericError);
				}
				else {
					if (rc1.cc>0) {
						Ext.Msg.alert('Error', locale.undeletableGeometry);
					}
					else {
						Ext.MessageBox.confirm('Conferma',locale.destroyConfirm, function(btn){
        					if(btn=='yes'){
								rc.success = true;
								var params = {
                    				mode: 'vectordestroy',
                    				params:Ext.JSON.encode({
                    					layer_name: lay,
										record : {gid:rc1.gid},
                    				})
								};
								Ext.Ajax.request({
		            				async: false,
		            				url: 'server/req.php',
		            				timeout : timeout,
		            				params: params,
		            				success: function (response, opts) {
		              					console.log(response.responseText);
										var resp = Ext.JSON.decode(response.responseText);
										var now=new Date;
            							MM.selectedLayer.getSource().updateParams({"time":now.toISOString()});
										rc.success=true;
		            				},
		            				failure: function (response, opts) {
		               					console.error('server-side failure with status code ' + response.status);
										rc.success=false;
		            				}
		       					});
							}
						})
					}
				}
			}
			return rc;
		}
	},
	tsvector: {
		timeseries: function(lay,record,custom) {
			console.log("timeseries");
			console.log(lay);
			console.log(record);
			console.log(custom);
			var type = 'tsvector0';
			var url = '';
			var layer = MM._getLayerByName(lay);
			var title = 'Attributi';
			var coorObj = {gid:record.gid};
			MM._requestParse(type,url,layer,title,coorObj,null);
		}
	}

};

//
// dispatcher function for plugins
//
// plugin -> plugin name
// lay    -> layer name
// record -> data record
// custom -> extra data
//
function plugins_dispatcher(plugin,lay,record,custom) {
	//console.log(plugin);
	//console.log(lay);
	//console.log(record);
	var cmd = plugin.split('.');
	if (cmd[0]=='plugins') {
		plugins_data[cmd[1]][cmd[2]](lay,record,custom);
		return {success:true};
	}
	else if (cmd[0]=='standard') {
//		Ext.Msg.alert('plugins_dispatcher - standard',plugin + ' ' + lay);
		return standard_data[cmd[1]][cmd[2]](lay,record,custom);
	}
}
