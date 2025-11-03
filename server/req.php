<?php
ob_start();

function debugging($type,$var)
{
	echo "DEBUGGING:<br>";
	switch($type){
		case "datasets":
			$dataset_f = $var[0];
			$dataset_s = $var[1];
			$datasets_err = $var[2];
			$datasets_errmsg = $var[3];
			$datasets = $var[4];
			echo "READ datasets:<ul>";
			echo "<li> file: $dataset_f </li>";
			echo "<li> contents: $dataset_s </li>";
			echo "<li> var_dump: ";var_dump($datasets);
			echo "</li>";
			echo "<li> error: $datasets_err </li>";
			echo "<li> error message: $datasets_errmsg</li>";
			echo "</ul>END<br/>";
		break;
		default:
			echo "$type :";
			var_dump($var);
			echo "<br/>";
		break;
	}
	echo "END DEBUGGING<br>";
}

function error($error_reason)
{
	$error = array("error_reason" => $error_reason);
	$to_return = array("success" => false, "error" => $error);
	return json_encode($to_return);
}

function find($where, $what, $how)
{
	global $datasets;
	global $datasets_plugin;
	global $dbg;

	//echo "<b>FIND</b> ";var_dump($datasets);echo "<br>";
	switch($where){
		case "datasets":
			switch($what){
				case "layer_name":
					if($dbg) debugging("searching layer: ", $how);
// ORA
					$rc = recursive_find($datasets,$how);
					$to_return = $rc[1];
// ERA:
//					for($i = 0; $i<count($datasets); $i++) {
//						foreach($datasets[$i]['items'] as $ds) {
//							if ($ds['name']==$how) {
//								if($dbg) debugging("layer found: ", $ds);
//								$to_return = $ds;
//							}
//						}
//					}
					if ($datasets_plugin!=null) {
						$pp = strrpos('$',$how);
						if (!($pp===false)) {
							$how = substr($how,0,$pp-1);
						}
						if($dbg) debugging("searching layer: ", $how);
// ORA
						$rc = recursive_find($datasets_plugin,$how);
						$to_return = $rc[1];
// ERA:
//						for($i = 0; $i<count($datasets_plugin); $i++) {
//							foreach($datasets_plugin[$i]['items'] as $ds) {
//								if ($ds['name']==$how) {
//									if($dbg) debugging("layer found: ", $ds);
//									$to_return = $ds;
//								}
//							}
//						}
					}
					if($dbg && !isset($to_return)) debugging("layer not found", $how);
				break;
			}
		break;
	}
	return $to_return;
}

// for WMS GetFeatureInfo request 
function request_parser($res)
{
global $dbg;
	$data = array();
    $fields = array();
    $geometryType = 'Point';
    $total_data = isset($res['totalFeatures']) ? $res['totalFeatures'] : 1;
	if (isset($res['crs'])) {
	    $tmp = $res['crs']['properties']['name'];
        $srs = "EPSG:".explode('::',$tmp)[count(explode('::',$tmp)) - 1];
	}
//--	echo "<b>RES</b> " ; var_dump($res);echo "<br>";
	if ($res===null) {
		$total_data=0;
		$success = false;
	}
	else {
	    if (count($res['features']) > 0 ){
//  	     	if ($res['features'][0]['geometry'] != null) {
//      	      $coor = $res['features'][0]['geometry']['coordinates'];
//          	  $geometryType = $res['features'][0]['geometry']['type'];
//        	}
			$feats = $res['features'];
        	for ($i = 0; $i < count($feats); $i++) {
            	array_push($data,$feats[$i]['properties']);
            	if($feats[$i]['geometry'] != null){
                	$data[count($data) - 1]['geometry'] = $feats[$i]['geometry'];
                	$data[count($data) - 1]['srs'] = $srs;
                	$data[count($data) - 1]['fidx'] = $feats[$i]['id'];
            	}
        	}
		}
		if ($total_data=='unknown') {
			$total_data=count($res['features']);
		}
		$success = true;
    }

//    $success=(count($data)>0);
    return array('success'=>$success, 'totaldata' => $total_data, 'data'=>$data);
}

function fields_parser($res)
{
	$fields = array();
	$enabled_types = array("int","number","string","boolean","date","date-time");
	$txlated_types = array("int","number","string","boolean","date","date");		// TENERE IN SYNC!!!
	if(count($res['featureTypes'][0]['properties']) > 0){
		for($i = 0; $i < count($res['featureTypes'][0]['properties']); $i++){
			$type = $res['featureTypes'][0]['properties'][$i]['localType'];
			$cippa = array_search($type, $enabled_types);
			if($cippa!==false){
				array_push($fields, array("name"=> $res['featureTypes'][0]['properties'][$i]['name'], "type"=> $txlated_types[$cippa]));
			}
			else if(($res['featureTypes'][0]['properties'][$i]['name']!='geom')&&($res['featureTypes'][0]['properties'][$i]['name']!="the_geom")){
				array_push($fields,array("name"=> $res['featureTypes'][0]['properties'][$i]['name']));
			}
		}
		array_push($fields,array("name"=>"srs"));
		array_push($fields,array("name"=>"fidx"));
		array_push($fields,array("name"=>"geometry"));
	}
	return $fields;
}

//b==fidx, a==ordinamento
function compare($a1,$a2,$b1,$b2,$dir){
	if($b1==$b2){
		return 0;
	}
	else if($a1==$a2){
		return ($b1<$b2 ? -1 : 1);
	}
	else{
		if($dir=="ASC"){
			return ($a1<$a2 ? -1 : 1);
		}
		else{
			return ($a1<$a2 ? 1 : -1);
		}
	}
}

// interpolazione delle coordinate
function to_coord($i,$j,$w,$h,$bb,$srid) {
	global $dbg;
	if ($dbg) {
		echo "<b>to_coord</b> i=$i, j=$j, w=$w h=$h bbox=" . json_encode($bb) . ' ' . $srid . '<br>'; 
	}
	$xx = $j/$w;
	$yy = $i/$h;
	$x = $bb['xmin'] + ($bb['xmax']-$bb['xmin'])*$xx;
	$y = $bb['ymin'] + ($bb['ymax']-$bb['ymin'])*$yy;
	if ($dbg) {
		echo "<b>to_coord</b> x=$x y=$y xx=$xx yy=$yy<br>"; 
	}

	return array($x,$y);
}

function build_url_rasdaman($base,$params,$limit,$start,$sort,$filter,$datas,$nolimit=false) {
	global $dbg;
	global $crsserver;

	if ($dbg) {
		echo "<b>build_url_rasdaman</b> $base<br>";
		debugging('<b>params</b>',$params);
		debugging('<b>start limit</b>',"$start $limit");
	}
	$bb = explode(',',$params['bbox']);
	$bbox = array(
		'xmin' => $bb[0],
		'xmax' => $bb[2],
		'ymin' => $bb[1],
		'ymax' => $bb[3]
	);
	$coord = to_coord($params['i'],$params['j'],$params['width'],$params['height'],$bbox,$params['crs']);
	if ($dbg) {
		debugging('<b> x/y</b>',$coord);
	}
	$y = $coord[0];
	$x = $coord[1];
	
	$bs = $datas['references']['geoserverurlsrv'];
	$cov = $params['layers'];

	$crsx = explode(':',$params['crs']);
	$crs = $crsx[1];
	if ($datas['type']=='raster') {
		if ($cov=='EU_IMP_3035') {
			$subset = "X($x,$x)&subset=Y($y,$y)";
		}
		else {
			$subset = "Lon($x,$x)&subset=Lat($y,$y)";
		}
	}
	else if($datas['type']=='tsraster') {
		$covx = explode('&',$cov);
		if ($covx[0]=='EU_IMP_3035') {
			$subset = "X($x,$x)&subset=Y($y,$y)";
		}
		else {
			$subset = "Lon($x,$x)&subset=Lat($y,$y)";
		}
	}
	if ($datas['type']=='raster')
		$url = "$bs?&service=WCS&version=2.0.1&request=GetCoverage&coverageId=$cov&subset=$subset&subsettingCrs=$crsserver/$crs&format=text/csv";
	else if ($datas['type']=='tsraster') {
		$covx = explode('&',$cov);
		$timex = explode('=',$covx[1]);
		$time = substr($timex[1],1,-1); // substr($timex[1],0,4) . '-' . substr($timex[1],4,2) . '-' . substr($timex[1],6,2);
		$url = "$bs?&service=WCS&version=2.0.1&request=GetCoverage&coverageId=$covx[0]&subset=ansi(%22$time%22)&subset=$subset&subsettingCrs=$crsserver/$crs&format=text/csv";
	}
	return $url;
}

function build_url($base,$params,$limit,$start,$sort,$filter,$nolimit=false) {
	global $dbg;
	if (strpos($base,'?')===false)
		$chr = '?';
	else
		$chr = '&';
	$url = $base . $chr;
	if ($dbg) {
		echo "<b>build_url</b><br>";
		echo "base:$base<br>";
		echo "params:";var_dump($params);echo "<br>";
		echo "service:" . $params['service'] . "<br>";
		echo "limit:$limit,start $start<br>"; 
		echo "sort:";var_dump($sort);echo "<br>";
		echo "filter:";var_dump($filter);echo "<br>";
		echo "nolimit:",var_dump($nolimit);echo "<br>";
	}
	$filter = str_replace(['<','>',' '],['%3c','%3e','%20'],$filter);
	switch($params['service']) {
	case 'WFS':
		switch($params['version']) {
		case '2.0.0':
			if ($nolimit)
				$extraurl = ($sort!='' ? "sortby=$sort&" : '' ) . ($filter != '' ? "CQL_FILTER=$filter&" : '');
			else
				$extraurl = "count=$limit&startindex=$start&" . ($sort!='' ? "sortby=$sort&" : '' ) . ($filter != '' ? "CQL_FILTER=$filter&" : '');
		break;
		case '1.1.0':
		case '1.0.0':
			if ($nolimit)
				$extraurl = ($sort!='' ? "sortby=$sort&" : '' ) . ($filter != '' ? "CQL_FILTER=$filter&" : '');
			else
				$extraurl = "maxfeatures=$limit&startindex=$start&" . ($sort!='' ? "sortby=$sort&" : '' ) . ($filter != '' ? "CQL_FILTER=$filter&" : '');
		break;
		default:
			$extraurl = '';
		break;
		}
		break;
	case 'WMS':
	default:
		$extraurl = '';
		break;
	}
	foreach($params as $field => $value){
		if($field != 'url'){
			if ($field=='sqlparams' || $field=='geomname') {	// sono i parametri NUOVI per le query sql
				;
			}
			else {
				if ($field=='viewparams')
					$v = urlencode($value);
				else
					$v = $value;
				$url .= "$field=$v&";
			}
		}
	}
	$url .= $extraurl;
	return $url;
}

function operator_translate($operator)
{
	$return='';
	switch ($operator){
		case 'eq':
			$return='%3D';
		break;
		case 'gt':
			$return='>';
		break;
		case 'lt':
			$return='<';
		break;
		case '==':
			$return='=';
		break;
		default:
			$return=$operator;
		break;
	}
	return $return;
}

function sql_operator_translate($operator) {
	$return='';
	switch ($operator){
		case 'eq':
			$return='=';
		break;
		case 'gt':
			$return='>';
		break;
		case 'lt':
			$return='<';
		break;
		default:
			$return=$operator;
		break;
	}
	return $return;
}

function udt2js_type($s) {
	switch($s) {
	case 'int':
	case 'int2':
	case 'int4':
	case 'int8':
		return 'int';
	case 'varchar':
		return 'string';
	case 'bool':
	case 'boolean':
	case 'logical':
		return 'boolean';
	case "numeric":
	case "float4":
	case "float8":
		return 'real';
	default:
		return 'string';
	}
}

// versione estesa che spegne gli errori SSL
function file_get_contents_ex($url) {
	$arrContextOptions= [
    	'ssl' => [
       		'verify_peer' => false,
       		'verify_peer_name' => false,
    	]
	]; 
	return file_get_contents($url,false, stream_context_create($arrContextOptions));
}

/********** MAIN **********/

session_start();

require_once('../etc/dbconfig.php');
require_once('find_layer.php');
require_once('xlslib.php');

global $connection;

require_once('build_lib.php');
if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
if (file_exists('../plugins/blddatasets.php')){
	include('../plugins/blddatasests.php');
}

$dbg = (isset($_REQUEST['debug']) && ($_REQUEST['debug'] == 'true')) ? true : false;
if ($dbg) echo "DEBUG<br>";

$user_id=$_SESSION['id'];
if (!isset($user_id))
	$user_id = '0';

if ($dbg)
	echo "USER_ID $user_id<br>";

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
// lettura del datasests.json principale
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s = blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		//echo "usermode<br>";
		$users_s = file_get_contents('../etc/users.json');
		$users = json_decode($users_s,true);
		if (is_array($users[$user_id]["datasets"]))
			$datasets = $users[$user_id]["datasets"][$env];
		else
			$datasets = $users[$user_id]["datasets"];
	}
	else {
		//echo "singlemode<br>";
		$datasets = "datasets.json";
	}

	//echo "$datasets<br>";
	$dataset_f = "../etc/$datasets";
	//echo "$datasets_f<br>";
	$dataset_s = file_get_contents($dataset_f);
}

$datasets = json_decode($dataset_s,true);
$datasets_err = json_last_error();
$datasets_errmsg = json_last_error_msg();

//if ($dbg) debugging('datasets',array($dataset_f, $dataset_s, $datasets_err, $datasets_errmsg, $datasets));

// lettura del datasets.json dei plugin ( opzionale )
$datasets_n="datasets.json";
$dataset_f = "../plugins/$datasets_n";
if (file_exists($dataset_f)) {
	$dataset_plugin_s = file_get_contents($dataset_f);
	$datasets_plugin = json_decode($dataset_plugin_s,true);
	if ($dbg) debugging('datasets_plugins',array($dataset_f, $dataset_plugins_s, $datasets_err, $datasets_errmsg, $datasets));
}
else {
	$datasets_plugin = null;
}


$mode = $_REQUEST['mode'];
if($dbg) {
	debugging("<b>mode</b>",$mode);
	debugging("<b>_REQUEST</b>",$_REQUEST);
}

$params = isset($_REQUEST['params']) ? json_decode($_REQUEST['params'],true) : null;
if (true) {
	$extraparams = array();
	if (isset($params)) {
		foreach($params as $i=>$v) {
			switch($i) {
			case 'url':
			case 'service':
			case 'version':
		    	case 'request':
		    	case 'format':
			case 'transparent':
		    	case 'query_layers':
		    	case 'layers':
		    	case 'tiled':
		    	case 'info_format':
		    	case 'i':
		    	case 'j':
		    	case 'width':
		    	case 'height':
		    	case 'crs':
		    	case 'styles':
		    	case 'bbox':
			break;
			default:
				$extraparams[$i] = $v;
			}
		}
	}
}
else {	// NON USABILE
	$extraparams = $params['params'];
}

if($dbg) debugging("<b>params</b>",$params);

$layer_type = (isset($_REQUEST['layer_type']) ? $_REQUEST['layer_type'] : '');

if ($dbg) {
	debugging('<b>layer_type</b>',$layer_type);
	debugging('<b>layer_name</b>',$params['layer_name']);
}

$base = (isset($params['url']) ? $params['url'] : '');
$start = ( isset($_REQUEST['start']) ? $_REQUEST['start'] : 0 );
$limit = ( isset($_REQUEST['limit']) ? $_REQUEST['limit'] : 0 );
//FILTERING
if(isset($_REQUEST['filter'])){
	$filterer = json_decode($_REQUEST['filter'],true);
	$filter = '';
	$sqlfilter = 'true';
	for($i=0; $i<count($filterer); $i++){
		$and = ($i==0)? "" : "%20AND%20";
		switch($filterer[$i]["operator"]){
			case 'like':
				$operator = 'ilike';
				$sqloperator = ' ilike ';
				$pre = "'%25";
				$sqlpre = "'%";
				$post = "%25'";
				$sqlpost = "%'";
			break;
			default:
				$operator = operator_translate($filterer[$i]["operator"]);
				$sqloperator = sql_operator_translate($filterer[$i]["operator"]);
				$pre = "'";
				$sqlpre = "'";
				$post = "'";
				$sqlpost = "'";
			break;
		}
		$filter .= $and.$filterer[$i]["property"]."%20".$operator."%20".$pre.$filterer[$i]["value"].$post;
		$sqlfilter .= ' AND '.$filterer[$i]["property"].$sqloperator.$sqlpre.$filterer[$i]["value"].$sqlpost; 
	}
}else {
	$filterer = null;
	$filter = '';
	$sqlfilter = 'true';
}
if($dbg) {
	echo "<b>filter</b><br>";
	echo "filterer: " . json_encode($filterer) . "<br>";
	echo "filter: " . $filter . "<br>";
	echo "sqlfilter: " . $sqlfilter . "<br>";
	echo "<b>end filter</b><br>";	
}

//SORTING
if(isset($_REQUEST['sort'])){
	if(isset($_REQUEST['dir'])){
		$sorter = array(array("property"=>$_REQUEST['sort'], "direction"=>$_REQUEST['dir']));
	}else{
		$sorter = json_decode($_REQUEST['sort'],true);
	}
	if($dbg) {
		var_dump($_REQUEST['sort']);
		var_dump($sorter);
	}
	$order = ($sorter[0]["direction"] == "ASC") ? "A" : "D";
	$sort = $sorter[0]["property"]."+$order";
	$sqlsort = "ORDER BY " . $sorter[0]["property"] . ' ' . $sorter[0]["direction"];	// PER IL TSVECTOR
}
else {
	$sorter = null;
	$sort = '';
	$sqlsort = '';					// PER IL TSVECTOR
}
if($dbg) {
	echo "<b>sort</b><br>";
	echo "sorter: " . json_encode($sorter) . "<br>";
	echo "sort: " . $sort . "<br>";
	echo "sqlsort: " . $sqlsort . "<br>";
	echo "<b>end sort</b><br>";
}
switch($mode){
	case 'build_store':
		if ($layer_type=='tsvector' && !isset($params['url']) ) {	// DA COMPLETARE IN VERSIONE GENERALE
			if ($dbg) {
				echo "<b>build_store_1</b><br>";
			}
			//var_dump($_REQUEST);echo "<<br>";
			//var_dump($params);echo "<br>";
			$layer_name = $params['layer_name'];
			$datas = find('datasets','layer_name',$layer_name);
			if ($dbg)
				debugging('<b>datas</b>',$datas);
			//var_dump($data);echo "<br>";
			$datum = $datas['references']['datum'];
			$datum_data = $datas['references']['datumdata'];
			$idfield = ( isset($datas['references']['idfield']) ? $datas['references']['idfield'] : 'gid' );
			//echo "$sql<br>";
			$conn = pg_connect($connection);
			if (isset($params['gid'])) {	// richiesta col gid
				$gid = $params['gid'];
				$distance = 0.0;
			}
			else {							// richiesta con le coordinate
				$x = $params['coor'][0];
				$y = $params['coor'][1];
				//var_dump($datasets);echo "<br>";
				//echo "$layer_name<br>";
				$sqld = "SELECT st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),3857),3857)) as distance,$idfield as gid FROM $datum ORDER BY st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),3857),3857)) limit 1";
				$res = pg_query($conn,$sqld);
				$r = pg_fetch_assoc($res);
				$gid = $r['gid'];
				$distance = $r['distance'];
			}
                        $sql = "SELECT count(*) as cc FROM $datum_data WHERE gid=$gid AND $sqlfilter $sqlsort";
                        $res = pg_query($conn,$sql);
                        $r = pg_fetch_assoc($res);
                        $nnt = $r['cc'];
			$sql = "SELECT * FROM $datum_data WHERE $idfield=$gid AND $sqlfilter $sqlsort OFFSET $start LIMIT $limit";
			$res = pg_query($conn,$sql);
			$nn = 0;
			while($r = pg_fetch_assoc($res)) {
				$nn++;
				$data[] = $r;
			}
			$response['success'] = true;
			$response['totaldata'] = $nnt;
			$response['data'] = $data;
			$response['metaData'] = array('gid'=>$gid);
//			$response['sqld'] = $sqld;
			$response['sql'] = $sql;
//			$response['gid'] = $gid;
//			$response['distance'] = $distance;
			//echo "<br>";
			//var_dump($response); 
			//exit(0);
			$response['mymode'] = 'vector';
		}
		else {
			if ($dbg) {
				echo "<b>build_store_2</b><br>";
			}
			$layer_name = $params['layer_name'];
			$datas = find('datasets','layer_name',$layer_name);	
			$dp = ( isset($datas['decimalPrecision']) ? $datas['decimalPrecision'] : 2 ); 
			if ($dbg) {
				debugging('<b>datas</b>',$datas);
				echo "<b>datas_type</b> $datas[type]<br>";
			}
			if ( ($datas['type']=='raster' || $datas['type']=='tsraster') && isset($datas['references']['type']) && $datas['references']['type']=='rasdaman') {
				$url = build_url_rasdaman($base,$params,$limit,$start,$sort,$filter,$datas);
				if($dbg) debugging('<b>url</b>', $url);
				$rs = file_get_contents($url);
				if ($dbg)
					debugging('<b>RS</b>',$rs);	
				$rs1 = str_replace('{','',str_replace('}','',$rs));
				$rsx = round($rs1,$dp);
				$response = array('success'=>$success, 'totaldata'=>1, 'data'=>array(array('GRAY_INDEX'=>$rsx)));
				$response['mymode'] = 'raster1';
			}
			else if ( ($datas['type']=='raster') && isset($datas['references']['type']) && $datas['references']['type']=='xyz') {
				// DA IMPLEMENTARE!!!
				$success = true;
				$response = array('success'=>$success, 'totaldata'=>1, 'data'=>array(array('GRAY_INDEX'=>666)));
				$response['mymode'] = 'raster1aa';
			}
			else if ( ($datas['type']=='raster') && isset($datas['references']['type']) && $datas['references']['type']=='AE') {
				// DA IMPLEMENTARE!!!
				//echo "<b>PRE</b> ";var_dump($params);echo"<br>";
				$params['info_format'] = 'text/html';
				//echo "<b>POST</b> ";var_dump($params);echo"<br>";

				$url = build_url($base,$params,$limit,$start,$sort,$filter);
				//echo "<b>URL</b> $url<br>";

				$html = file_get_contents($url);		
				//echo $html;
				//echo "<br>";
				$xp = '/([\x00-\xff]+)NationalCadastralReference\<\/th\>\<td\>([.]+)\<\/td\>\<\/tr\>([\x00-\xff]+)/';
				$xp = '/([\x00-\xff]+)(NationalCadastralReference)(\<\/th\>\<td\>)(.+)_(.+)\.(.+)(\<\/td\>\<\/tr\>)([\x00-\xff]+)/';
				//$html = "pippo\npluto";
				//$xp = '/([\x00-\xff]+)(.+)/';
				$rc= preg_match($xp,$html,$mm);
				//echo "RC $rc "; var_dump(count($mm)); echo " ";echo "$mm[4] $mm[5] $mm[6]"; echo "<br>";
 
				$mm[5] = substr($mm[5],0,-2);
				$success = true;
				$data = [
					[
						"Comune"=>$mm[4],"Foglio"=>$mm[5],"Particella"=>$mm[6]
					]
				];

				$response = array('success'=>$success, 'totaldata'=>count($data), 'data'=>$data);
				$response['mymode'] = 'rasterAE';
			}
			else if ( ($datas['type']=='tsraster') && isset($datas['references']['type']) && $datas['references']['type']=='xyz') {
				$success = true;
				//var_dump($_REQUEST);echo "<br>";
				//var_dump($_REQUEST['params']);echo "<br>";
				//var_dump($datas);echo "<br>";
				$bs = $datas['references']['datum'];
				$params = json_decode($_REQUEST['params'],true);
				$xdt = $params['date'];
				$x = $params['coor'][0];
				$y = $params['coor'][1];
				$gg = '{"type":"Point","coordinates":[' . $x . ',' . $y . ']}';
				$srs = $params['srid'];
				$srsx = explode(':',$srs);
				$crs = $srsx[1];
				$time = substr($xdt,0,4) . '-' . substr($xdt,4,2) . '-' . substr($xdt,6,2);
				$url = "$bs?date=$time&dateFrom=$time&srcSrid=$crs&srid=$crs&geometry=$gg&daily=1";
				//echo "xdt $xdt time $time bs $bs gg $gg<br>";
				if ($dbg)
					echo "url $url<br>";
				$rs = file_get_contents($url);						// MC skippa eventuali errori di rasdaman
				if ($dbg)
					echo "rs $rs<br>";
				$rsx = json_decode($rs,true);
				if ($dbg)
					echo "rsx " . json_encode($rsx) . "<br>";
				if (isset($rsx[0]['mean']))
					if ($rsx[0]['mean']==null)
						$rr = null;
					else
						$rr = round($rsx[0]['mean'],$dp); /* *$scalef */
				else 	
					$rr = null;
				
				$response = array('success'=>$success, 'totaldata'=>1, 'data'=>array(array('GRAY_INDEX'=>$rr)));
				$response['mymode'] = 'raster1ab';
			}
			else if ( ($datas['type']=='tsraster') && isset($datas['references']['type']) && $datas['references']['type']=='postgis') {
				$bbx = explode(',',$params['bbox']);
				$vp = explode(':',$params['viewparams']);
				$date = $vp[1];
				if (isset($_REQUEST['coor'])) {
					$coor = json_decode($_REQUEST['coor']);
					$x = $coor[0];
					$y = $coor[1];
					$i = -1;
					$j = -1;
					$w = -1;
					$h = -1;
					$srid = 3857;
				}
				else {
					$i = $params['i'];
					$j = $params['j'];
					$w = $params['width'];
					$h = $params['height'];
					$x = $bbx[0]+(($bbx[2]-$bbx[0])*$i)/$w;
					$y = $bbx[1]+(($bbx[3]-$bbx[1])*$j)/$h;
					$srid = explode(':',$params['crs'])[1];
				}
				$pp = "st_makepoint($x,$y),$srid)";
				$sql = str_replace('%pp%',$pp,$datas['references']['datum']);
				$sql .= " AND basedate='$date'"; 
				if ($dbg) {
					echo "<b>PARMS</b> $params[i] $params[j] $params[width] $params[height] '$params[bbox]'<br>";
					echo "<b>VPARMS</b> $params[viewparams]<br>";
					echo "<b>BBOX</b> $bbx[0] $bbx[1] $bbx[2] $bbx[3]<br>";
					echo "<b>X/Y</b> $x $y<br>";
					echo "<b>SQL</b> $sql<br>";
				}

				$myhost = $host;
				if (isset($datas['references']['datumdb'])) {
					$dbnamex = $datas['references']['datumdb'];
					$dbnamey = explode('@',$dbnamex);
					$dbname = $dbnamey[0];
					if (count($dbnamey)>1) {
						$myhost = $dbnamey[1];
					}
					$ccx = "host=$myhost port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
				}
				else {
					$ccx = $connection;
				}
				if ($dbg) {
					echo "<b>HOST</b> $myhost<br>";
					echo "<b>DB</b> $dbname<br>"; 
					echo "<b>CCX</b> $ccx<br>";
					echo "<b>SQL</b> $sql<br>";
				}
				$conn = pg_connect($ccx);
				$res = pg_query($conn,$sql);
				$r = pg_fetch_assoc($res);
				if ($dbg) {
					var_dump($r);
				}
				if (isset($datas['references']['infofields'])) {
					$data = [];
					$flds = $datas['references']['infofields'];
					for($i=0;$i<count($flds);$i++) {
						$data[] = [$flds[$i]['name']=>$r[$flds[$i]['name']]];
					}
				}
				else {
					$rr = $r['v'];		
					$data = array(array('GRAY_INDEX'=>$rr));
				}
				$success = true;
				$response = array('success'=>$success,'totaldata'=>count($data), 'data'=>$data);
				$response['mymode'] = 'raster1ac';
//				$response['sql'] = $sql;
//				$response['idx'] = $r['k'];
//				$response['pp'] = $pp;
//				$response['i'] = $i;
//				$response['j'] = $j;
//				$response['w'] = $w;
//				$response['h'] = $h;

			}
			else {
				if ($dbg) {
					echo "<b>build_store_LAST</b><br>";
				}
				$layer_name = $params['layer_name'];
				$datas = find('datasets','layer_name',$layer_name);
				if ($dbg)
					debugging('<b>datas</b>',$datas);
				//var_dump($data);echo "<br>";
				$datum = $datas['references']['datum'];
				//$datum_data = $datas['references']['datumdata']; // NON USATO!!!
				$idfield = ( isset($datas['references']['idfield']) ? $datas['references']['idfield'] : 'gid' );
				if ($sort=='') {
					$sort = $idfield;
				}
				$url = build_url($base,$params,$limit,$start,$sort,$filter);
				if (isset($gfi_buffer))
					$url .= $gfi_buffer;
				if($dbg) debugging('<b>url</b>', $url);
				$url=str_replace(' ','%20',$url);
				$res = json_decode(file_get_contents_ex($url),true);
				$response = request_parser($res);
				$response['mymode'] = "raster2 $layer_type";
			}
//			$response['wmsurl'] = $url;
		}
	break;
	case 'build_xls':
		$layer_name = $params['layer_name'];
		//echo "CC ".count($datasets)."<br/>";
		$datas = find('datasets','layer_name',$layer_name);
		//echo json_encode($datas);
		//echo "<br/><br/>";
		//echo "<br/>".$layer_name."<br/>";
		$url = build_url($base,$params,$limit,$start,$sort,$filter,true);
		if($dbg) debugging("url", $url);
		$res = json_decode(file_get_contents($url),true);
		$resexport = $res['features'];
		$rescount = $res['totalFeatures'];
		$xls = xls_header();
		if(isset($datas['grid'])){
			//echo "GRID ".json_encode($datas['grid'])."<br/>";
			for($i=0;$i<count($datas['grid']['fields']); $i++){
				$flds[]=['name'=>$datas['grid']['fields'][$i]['text'], 'field'=>$datas['grid']['fields'][$i]['dataIndex']];
			}
			for($i=0;$i<count($resexport);$i++) {
				//echo "property: ".json_encode($resexport[$i]['properties'])."<br/>";
				$data=[];
				for($j=0;$j<count($flds);$j++){
					$data[$flds[$j]['name']]=$resexport[$i]['properties'][$flds[$j]['field']];
				}
				if ($i==0) {
					$xls .= xls_head($data);
				}
				//echo "new Data. ".json_encode($data)."<br/>";
				$xls .= xls_row($data);
			}
		}
		else{
			//echo "NO GRID <br/>";
			for($i=0;$i<count($resexport);$i++) {
				if ($i==0) {
					$xls .= xls_head($resexport[$i]['properties']);
				}
				$xls .= xls_row($resexport[$i]['properties']);
			}
		}		
		if ($dbg)
			exit(0);
		$xls .= xls_footer();
		xls_pragmas();
		echo $xls;
		return;
	break;
	case 'fields':
		if($layer_type == 'vector'){			// PER I VETTORIALI
			switch($params['service']){
				case "WFS":
					$typename = "typename=$params[typename]";
				break;
				case "WMS":
				default:
					$typename = "typename=$params[query_layers]";
				break;
			}
			$service = "service=wfs&version=2.0.0";
			$request = "request=DescribeFeatureType";
			//$typename = "typename=$params[typename]";
			$outputformat = "outputformat=application/json";
			if (strpos($base,'?')===false)
				$chr = '?';
			else
				$chr = '&';
			$url = $base.$chr.$service."&".$request."&".$typename."&".$outputformat;
			if ($dbg) {
				echo "<b>URL</b> $url<br>";
			}
			$res = json_decode(file_get_contents_ex($url), true);
			if ($dbg) {
				echo "<b>RESP</b> ";var_dump($res);echo "<br>";
			}
			$response = fields_parser($res);
			//aggiungere geometry,srs,fidx?
		} 
		else if ($layer_type == 'tsvector'){		// DA COMPLETARE IN VERSIONE GENERALE
			$doelab = true;
			switch($params['service']){
				case "DIRECT":						// usato solo dal tsvector per anas ??
					$doelab = false;
					$layername = $params['layer_name'];
					$response = array( 
						array("name"=>"id", "type"=>"int"),
						array("name"=>"dataprelievo", "type"=>"date"),
						array("name"=>"datacertificato", "type"=>"date"),
						array("name"=>"nome", "type"=>"string"),
						array("name"=>"descrizione", "type"=>"string"),
						array("name"=>"filename", "type"=>"string"),
					);
				break;
				case "WFS":
					$typename = "typename=$params[typename]";
				break;
				case "WMS":
				default:
					$typename = "typename=$params[query_layers]";
				break;
			}
			if ($doelab) {
				$service = "service=wfs&version=2.0.0";
				$request = "request=DescribeFeatureType";
				//$typename = "typename=$params[typename]";
				$outputformat = "outputformat=application/json";
				$url = $base."?".$service."&".$request."&".$typename."&".$outputformat;
				$res = json_decode(file_get_contents($url), true);
				$response = fields_parser($res);
				//aggiungere geometry,srs,fidx?
			}
		} else {		// PER I RASTER
			$layer_name = $params['layer_name'];
			if ($dbg) 
				echo "ln '$layer_name'<br>";
			
			$datas = find('datasets','layer_name',$layer_name);
			if ($dbg) {
				var_dump($datas);echo "<br>";
			}
			if ( ($datas['type']=='raster') && isset($datas['references']['type']) && $datas['references']['type']=='AE') {
				$response = [
					["name"=>"Comune", "type" => "string"],
					["name"=>"Foglio", "type" => "string"],
					["name"=>"Particella", "type" => "string"],
				];
			}
			else if (isset($datas['references']['infofields'])) {
				$response = $datas['references']['infofields'];
			}
			else {
				$response =[["name"=>"GRAY_INDEX", "type" => "string"]];
			}
		}
	break;
	case 'page':
		if ($dbg) {
			echo "<b>PAGE</b><br>";
		}
//		$f = fopen('/tmp/zzz/__page.log','a');
//		fwrite($f,"----\n");
		$fidx = $_REQUEST['fidx'];
		$o_value = $_REQUEST['orderedValue'];
		$page_size = $_REQUEST['pageSize'];
		$upper = $_REQUEST['totaldata'];
		$layer_name = $_REQUEST['layer_name'];
		$resource = find('datasets','layer_name',$layer_name);
		$grid = $resource['grid']; 
		if ($dbg) {
			echo "<b>RESOURCE</B> " . json_encode($resource) ."<br>";
			echo "<b>GRID</b> " . json_encode($grid) . "<br>"; 
		}
		// verifica se il layer e' uno di quelli a record cancellabili e identifica il campo di cancellazione
		$delfld = '';
		if (isset($grid)) {
			$gridf = $grid['fields'];
			for($i=0;$i<count($gridf);$i++) {
				if (isset($gridf[$i]['delfield']) & $gridf[$i]['delfield']==true) {
					$delfld = $gridf[$i]['dataIndex'];
					break;
				}
			}
		}
		if ($delfld=='') {
			$delwhere = 'true';
		}
		else {
			$delwhere = "NOT $delfld";
		}
		if ($dbg) {
			echo "<b>DELFIELD</b> '$delfld' '$delwhere'<br>";
		}
		$datas= $resource;
		$lower = 0;
		$found = false;
		if($sorter!=null){
			$field = $sorter[0]["property"];
			$dir = $sorter[0]["direction"];
		}
		$i=0;
		$reference_type = 'normal';
		if(isset($resource['references']['type'])){
			$reference_type = $resource['references']['type'];
			$reference_fid = $resource['references']['fidfield'];
			$table = $resource['references']['datum'];
			$fidx_prefix = explode(':',$params['query_layers'])[1];
		}
//		fwrite($f,"$page_size $upper $layer_name #$o_value# '$fidx' $reference_type $reference_fid $table $fidx_prefix\n");
		if ($dbg) {
			echo "<b>reference_type</b> '$reference_type'<br>";
		}
		$service = "service=wfs&version=2.0.0";
		$request = "request=GetFeature";
		$typename = "typename=$params[query_layers]";
		$outputformat = "outputformat=application/json";

		if(true) {
			// versione ottimizzata una query e fetch_assoc() con start
			if($reference_type=='postgis'){
				$flds = ( $sorter == null ? "$reference_fid" : "$reference_fid,$field" );
				$srt =  ( $sorter == null ? "$reference_fid" : "$field $dir,$reference_fid" );
				if (isset($params['viewparams'])) {
					$sqlp = $datas['references']['sqlparams']; // $params['sqlparams'];
					if ($dbg)
						echo "<b>SQLPARAMS '$sqlp'</b><br>";
					$n = strpos($params['viewparams'],':');
					$nm = substr($params['viewparams'],0,$n);
					$nv = substr($params['viewparams'],$n+1);
					if ($dbg) {
						echo "($n) ($nm) ($nv)<br>";
					}
					if($nm=='where') {	// viewparams particolare
						$nv = str_replace("\\,",',',$nv);
//						$sql = "SELECT $flds FROM $table WHERE $nv AND $sqlfilter AND $delwhere ORDER BY $srt";
						$sql = "SELECT $flds FROM $table WHERE (($sqlp)) AND $sqlfilter AND $delwhere ORDER BY $srt";
					}
					else {
//						$sql =  "SELECT $flds FROM $table WHERE $nm='$nv' AND $sqlfilter AND $delwhere ORDER BY $srt";
						$sql =  "SELECT $flds FROM $table WHERE (($sqlp)) AND $sqlfilter AND $delwhere ORDER BY $srt";
					}								
				}
				else {
					$sql = "SELECT $flds FROM $table WHERE $sqlfilter AND $delwhere ORDER BY $srt";
				}
				$myhost = $host;
				if (isset($datas['references']['datumdb'])) {
					$dbnamex = $datas['references']['datumdb'];
					$dbnamey = explode('@',$dbnamex);
					$dbname = $dbnamey[0];
					if (count($dbnamey)>1) {
						$myhost = $dbnamey[1];
					}
					$ccx = "host=$myhost port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
				}
				else {
						$ccx = $connection;
				}
				if ($dbg) {
					echo "<b>HOST</b> $myhost<br>";
					echo "<b>DB</b> $dbname<br>"; 
					echo "<b>CCX</b> $ccx<br>";
					echo "<b>SQL</b> $sql<br>";
				}
				$conn = pg_connect($ccx);
//				fwrite($f,"$sql\n");
				$result = pg_query($conn, $sql);
				if($dbg) debugging("query: ",$sql);
				if (!$result) {
					echo "An error occurred.\n";
					exit;
				}
			}
			while(!$found){
				$start = (int)(($lower+$upper)/2);
				$i++;
//				fwrite($f,"$i $lower $upper $start\n");
				//echo "$i; $lower; $upper; $start <br/>";
				//if($i==20) exit;
				//DONT USE GEOSERVER VIEWS BUT ONLY POSTGRES VIEWS
				if($reference_type!='postgis'){
					$extraurl = "count=1&startindex=$start&" . ($sorter!=null ? "sortby=$sort" : '' );
					$extras = '';
					foreach($extraparams as $idx=>$val) {
						$extras .= "$idx=$val&";
					}
					$extras = substr($extras,0,-1);
					$url = $base."?".$service."&".$request."&".$typename."&".$outputformat;
					$url.="&".$extraurl ."&" .$extras;
					if($dbg) debugging("url to get page", $url);
					$res = request_parser(json_decode(file_get_contents($url),true));
					$fidx2compare = $res["data"][0]['fidx'];
					if($dbg) debugging('fidx: ',$fidx);
					if($dbg) debugging("fidx to compare: ",$fidx2compare);
					if($sorter != null){
						$a1=$o_value;
						$a2=$res["data"][0][$field];
					}else{
						$a1=$a2=0;
						$dir = "ASC";
					}
				}
				else{
					$row = pg_fetch_assoc($result,$start);
					$fidx2compare = $fidx_prefix.".".$row[$reference_fid];
					if($dbg) debugging('fidx: ',$fidx);
					if($dbg) debugging("fidx to compare: ",$fidx2compare);
					if($sorter != null){
						$a1=$o_value;
						$a2=$row[$field];
					}else{
						$a1=$a2=0;
						$dir = "ASC";
					}

				}
				//var_dump($res);
				$fidx1= substr($fidx,strrpos($fidx,'.') + 1);
				$fidx2= substr($fidx2compare,strrpos($fidx2compare,'.') + 1);
				$cc = compare($a1,$a2,$fidx1,$fidx2,$dir);
				//echo "$a1; $a2; $fidx; ".$res["data"][0]['fidx']."; $cc<br/>";
				if($dbg) debugging('upper and lowr: ',"$upper, $lower");
				if($cc==0){
					$found = true;
				}else if ($cc<0){
					$upper=$start;
				}else{
					$lower=$start;
				}

				if($dbg){
					debugging("cc",$cc);
					debugging("a1",$a1);
					debugging("a2",$a2);
					debugging("fidx1",$fidx1);
					debugging("fidx2",$fidx2);
					debugging("lower",$lower);
					debugging("upper",$upper);
					debugging("diff",(int)(($upper-$lower)/2));
					$found |= ($i==20);
				}
				$found |= ((int)(($upper-$lower)/2)==0);//($upper == $lower);
			}
			$page = 1 + (int)($start/$page_size) ;
//			fwrite($f,"$start $page_size $page\n");
			$response = array('success'=>true,  'data'=>array('page'=>$page));

		}
		else {
			// versione ottimizzata una query per ogni posizione e fetch_assoc() standard
			while(!$found){
				$start = (int)(($lower+$upper)/2);
				$i++;
//				fwrite($f,"$i $lower $upper $start\n");
				//echo "$i; $lower; $upper; $start <br/>";
				//if($i==20) exit;
				//DONT USE GEOSERVER VIEWS BUT ONLY POSTGRES VIEWS
				if($reference_type!='postgis'){
					$extraurl = "count=1&startindex=$start&" . ($sorter!=null ? "sortby=$sort" : '' );
					$url = $base."?".$service."&".$request."&".$typename."&".$outputformat;
					$url.="&".$extraurl;
					//echo "$url<br/>";
					if($dbg) debugging("url to get page", $url);
					$res = request_parser(json_decode(file_get_contents($url),true));
					$fidx2compare = $res["data"][0]['fidx'];
					if($dbg) debugging('fidx: ',$fidx);
					if($dbg) debugging("fidx to compare: ",$fidx2compare);
					if($sorter != null){
						$a1=$o_value;
						$a2=$res["data"][0][$field];
					}else{
						$a1=$a2=0;
						$dir = "ASC";
					}
				}
				else{
					$sql = ($sorter == null ? "SELECT $reference_fid FROM $table ORDER BY $reference_fid LIMIT 1 OFFSET $start" :
											  "SELECT $reference_fid,$field FROM $table ORDER BY $field $dir, $reference_fid LIMIT 1 OFFSET $start" );
					$myhost = $host;
					if (isset($datas['references']['datumdb'])) {
						$dbnamex = $dataset['references']['datumdb'];
						$dbnamey = explode('@',$dbnamex);
						$dbname = $dbnamey[0];
						if (count($dbnamey)>1) {
							$myhost = $dbnamey[1];
						}
						$ccx = "host=$myhost port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
					}
					else {
						$ccx = $connection;
					}
					if ($dbg) {
						echo "<b>HOST</b> $myhost<br>";
						echo "<b>DB</b> $dbname<br>"; 
						echo "<b>CCX</b> $ccx<br>";
						echo "<b>SQL</b> $sql<br>";
					}
					$conn = pg_connect($ccx);
//					fwrite($f,"$sql\n");
					$result = pg_query($conn, $sql);
					if($dbg) debugging("query: ",$sql);
					if (!$result) {
				  		echo "An error occurred.\n";
				  		exit;
					}

					$row = pg_fetch_assoc($result);
					$fidx2compare = $fidx_prefix.".".$row[$reference_fid];
					if($dbg) debugging('fidx: ',$fidx);
					if($dbg) debugging("fidx to compare: ",$fidx2compare);
					if($sorter != null){
						$a1=$o_value;
						$a2=$row[$field];
					}else{
						$a1=$a2=0;
						$dir = "ASC";
					}

				}
				//var_dump($res);
				$fidx1= substr($fidx,strrpos($fidx,'.') + 1);
				$fidx2= substr($fidx2compare,strrpos($fidx2compare,'.') + 1);
				$cc = compare($a1,$a2,$fidx1,$fidx2,$dir);
				//echo "$a1; $a2; $fidx; ".$res["data"][0]['fidx']."; $cc<br/>";
				if($dbg) debugging('upper and lowr: ',"$upper, $lower");
				if($cc==0){
					$found = true;
				}else if ($cc<0){
					$upper=$start;
				}else{
					$lower=$start;
				}

				if($dbg){
					debugging("cc",$cc);
					debugging("a1",$a1);
					debugging("a2",$a2);
					debugging("fidx1",$fidx1);
					debugging("fidx2",$fidx2);
					debugging("lower",$lower);
					debugging("upper",$upper);
					debugging("diff",(int)(($upper-$lower)/2));
					$found |= ($i==20);
				}
				$found |= ((int)(($upper-$lower)/2)==0);//($upper == $lower);
			}
			$page = 1 + (int)($start/$page_size) ;
//			fwrite($f,"$start $page_size $page\n");
			$response = array('success'=>true,  'data'=>array('page'=>$page));

		}
	break;
	case 'whoami':
		if (isset($_SESSION['id']))
			$response = array('success'=>true, 'userid'=> $_SESSION['id']);
		else
			$response = array('success'=>true, 'userid'=> -1);
	break;
	case 'getalldate':
		$layer_name = $_REQUEST['layer_name'];
		$resource = find('datasets','layer_name',$layer_name);
		$datumdata = $resource['references']['datumdata'];
		$conn = pg_connect($connection);
		$sql = "SELECT DISTINCT to_char(dataprelievo,'YYYYmmdd') as dataprelievo FROM $datumdata ORDER BY dataprelievo";
		$result = pg_query($conn, $sql);
		$date = '';
		$td = 0;
		while($row=pg_fetch_assoc($result)) {
			$td++;
			$date[] .= $row['dataprelievo'];
		}
		echo json_encode(array('success'=>true,'totaldata'=>4,'date'=>$date,'layer'=>$layer_name,'data'=>$datumdata));
		return;
	break;
	case 'vectorfind':
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = $datas['references']['datumdata'];
//		var_dump($params);echo "<br>";
//		var_dump($datas);echo "<br>";
//		echo "'$layer_name' '$table' '$table_data'<br>";
		
		$x = $params['geom']['coord'][0];
		$y = $params['geom']['coord'][1];
		$srsx = explode(':',$params['geom']['srs']);
		$srs = $srsx[1];
		$sqld = "SELECT st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),$srs),$srs)) as distance,gid FROM $table ORDER BY st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),$srs),$srs)) limit 1";
//		echo "$sqld<br>";
		$res = pg_query($conn,$sqld);
		$r = pg_fetch_assoc($res);
		if ($r==false) {
			$gid = -1;
			$distance = 0;
			$cc = 0;
		}
		else {
			$gid = $r['gid'];
			$distance = $r['distance'];
			$sql = "SELECT count(*) as cc FROM $table_data WHERE gid=$gid";
			$res = pg_query($conn,$sql);
			$r = pg_fetch_assoc($res);
			$cc = $r['cc'];
		}
		$response = array(
			'success'=> true,
			'gid'=>$gid,
			'distance'=>$distance,
			'cc'=>$cc
		);		
	break;
	case 'vectorcombo':							// usato per popolare gli eventuali combobox nei layer editabili
		//$layer_name = $params['layer_name'];
		//$datas = find('datasets','layer_name',$layer_name);

		$di = $_REQUEST['dataindex'];
		$dix = explode('_',$di);
		$sql = "SELECT id,name FROM $dix[0] ORDER BY name";

		$conn = pg_connect($connection);
		$res = pg_query($conn,$sql);
		if (pg_num_rows($res)==0) {
			$sql = "SELECT rid as id,name FROM $dix[0] ORDER BY name";
		}
		$res = pg_query($conn,$sql);
		$data = [];
		while($r = pg_fetch_assoc($res)) {
			$data[] = $r;
		}		
		$response = [
			'success'=>true,
			'totaldata'=> count($data),
			'data'=>$data
		];
	break;
	case 'vectorcreate':	// aggiunta di una geometria ad un layer
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$prj = (isset($datas['references']['datumprj']) ? $datas['references']['datumprj'] : '') ;
		$table_data = $datas['references']['datumdata'];
		$geom = $params['geom'];
		$s_srs = substr($geom['crs']['properties']['name'],5);
		$tg = json_encode($geom['features'][0]['geometry']);
		$the_geom = str_replace("\\",'',$tg);
		$record = $params['record'];

		$fields = 'the_geom,';
		if ($prj=='') {
			$values = 'st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . '),';
		}
		else {
			$values = 'st_transform(st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . '),' . $prj . '),';
		}
		foreach($record as $idx=>$val) {
			$fields .= '"' . $idx . '",';
			$values .= pg_escape_literal($val) . ',';
		}
		$fields = substr($fields,0,-1);
		$values = substr($values,0,-1);
		$sql = "INSERT INTO \"$table\"($fields) VALUES($values) RETURNING gid"; 
		$res = pg_query($conn,$sql);
		$r = pg_fetch_assoc($res);
		$gid = $r['gid'];
		$response = array(
			'success'=> true,
			'gid'=>$gid,
			'sql'=>$sql,
			'layer_name'=>$layer_name,
			'datum'=>$table,
			'geom'=>$geom,
			'the_geom'=>$the_geom,
			's_srs'=>$s_srs
		);
	break;
	case 'vectorupdate':	// aggiornamento di una geometria ad un layer
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = $datas['references']['datumdata'];

		$gid = $params['gid'];
		$geom = $params['geom'];
		$values = 'the_geom=' . ',';
		foreach($record as $idx=>$val) {
			$values .= '"' . $idx . '"=' . pg_escape_literal($val) . ',';
		}
		$values = substr($values,0,-1);
		$sql = "UPDATE \"$table\" SET $values WHERE gid=$gid"; 
		$response = array('success'=>true,'sql'=>$sql);

	break;
	case 'vectorupdatemulti':	// aggiornamento di geometrie di un layer
		$conn = pg_connect($connection);
		$layer_name = $_REQUEST['layer_name'];
		$features = json_decode($_REQUEST['features'],true);
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = $datas['references']['datumdata'];
		$prj = (isset($datas['references']['datumprj']) ? $datas['references']['datumprj'] : '') ;
		$s_srs = 3857;		// fixed for now!!

		//echo "<b>LAYER_NAME/TABLE/PRJ</b> '$layer_name/'$table'/'$prj'<br>";
		//echo "<b>FEAT</b><br>";

		$ok = true;
		for($i=0;$i<count($features['features']);$i++) {
 			$feat = $features['features'][$i];
			$the_geom = json_encode($feat['geometry']);
			if ($prj=='') {
				$values = 'st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . ')';
			}
			else {
				$values = 'st_transform(st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . '),' . $prj . ')';
			}

			$idx = $feat['properties']['featIdValue'];
			//echo "<b>$i: </b>" . $idx . ' - ' . $the_geom .  "<br>";
			$sql = "SELECT st_isvalid($values),st_isvalidreason($values);";
			//echo "<b>SQL </b>$sql<br>";
			$res = pg_query($conn,$sql);
			$r = pg_fetch_assoc($res);			
			if ($r['st_isvalid']=='f') {
				$ok = false;
			}	
		}
		if ($ok) {
			for($i=0;$i<count($features['features']);$i++) {
 				$feat = $features['features'][$i];
				$the_geom = json_encode($feat['geometry']);
				if ($prj=='') {
					$values = 'st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . ')';
				}
				else {
					$values = 'st_transform(st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . '),' . $prj . ')';
				}
				$idx = $feat['properties']['featIdValue'];
				//echo "<b>$i: </b>" . $idx . ' - ' . $the_geom .  "<br>";
				$sql = "UPDATE \"$table\" SET the_geom=$values WHERE gid=$idx";
				//echo "<b>SQL </b>$sql<br>";
				$res = pg_query($conn,$sql);
			}
			$response = array('success'=>true,'sql'=>'');
		}
		else {
			$response = array('success'=>$ok,'errors'=>['reason'=>'At least a geometry is not valid'],'sql'=>'');
		}
	break;
	case 'vectordestroy':	// eliminazione di una geometria da un layer
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = $datas['references']['datumdata'];

		$gid = $params['record']['gid'];
		$sql = "DELETE FROM \"$table\" WHERE gid=$gid"; 
		pg_query($conn,$sql);
		$response = array('success'=> true,'gid'=>$gid,'sql'=>$sql);
	break;
	case 'geomfields':	// ritorna una struttura con le colonne per l'editing delle geometrie
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = (isset($datas['references']['datumdata']) ? $datas['references']['datumdata'] : '');

		// recupera colonne e tipi dalla tabella nel DB
		$sql = "select column_name,data_type,udt_name from information_schema.columns where table_name='$table'";
		$res = pg_query($conn,$sql);
		while($r = pg_fetch_assoc($res)) {
			if ( $r['column_name']!='gid' && $r['column_name']!='the_geom' && $r['column_name']!='geom' ) {
				$ffields[] = array(
					'name'=>$r['column_name'],
					'title'=>ucfirst(strtolower($r['column_name'])),
					'type'=> udt2js_type($r['udt_name'])
				);
			}
		}
		$response = array('success'=>true,'datum'=>$table,'datum_data'=>$table_data,'fields'=>$ffields);
	break;
	case 'bbox':
		$conn = pg_connect($connection);
		//echo json_encode($datasets);echo "<br>";
		//echo json_encode($params);echo "<br>";
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		//echo json_encode($datas);echo "<br>";
		$table = $datas['references']['datum'];
		$where = $datas['references']['extraParams']['sqlparams'];
		$geom =  (isset($datas['references']['extraParams']['geomname']) ? $datas['references']['extraParams']['geomname'] : 'the_geom');
		$sql = "SELECT 
			st_xmin(st_extent(st_transform($geom,3857))) as xmin, 
			st_ymin(st_extent(st_transform($geom,3857))) as ymin,
			st_xmax(st_extent(st_transform($geom,3857))) as xmax, 
			st_ymax(st_extent(st_transform($geom,3857))) as ymax 
			FROM $table WHERE $where";
		//echo "$sql<br>";
		$res = pg_query($conn,$sql);
		$r = pg_fetch_assoc($res);
		$response = array('success'=>true,'bbox'=>array('bbox'=> array(floatval($r['xmin']),floatval($r['ymin']),floatval($r['xmax']),floatval($r['ymax'])), 'epsg'=>'EPSG:3857'));
	break;
	case 'bbox2':
		$layer_name = $params['layer_name'];
		
	break;
	case 'download':
		$layer_name = $_REQUEST['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$where = $datas['references']['extraParams']['sqlparams'];
		$geom =  $datas['references']['extraParams']['geomname'];
		$dest = ' /vsistdout/'; 		// destination file name
		$src = "PG:'$connection'";		// source
		$lay = $table;			// source layer 
		$cmd = "ogr2ogr -f KML $dest $src $lay";
//		echo "$cmd<br>";
		ob_clean();
		header('Content-type: text/xml');
		header('Content-Disposition: attachment; filename="' . "$lay.kml" .'"');
		passthru($cmd);
		exit(0);
	break;
	default:
		$response = error("Not implemented case: $mode");
	break;
}

echo json_encode($response);
?>
