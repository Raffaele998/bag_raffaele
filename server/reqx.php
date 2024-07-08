<?php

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
    }

    $success=(count($data)>0);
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
	$url = $base . "?";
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
	default:
		return 'string';
	}
}

/********** MAIN **********/

session_start();

require_once('../etc/dbconfig.php');
require_once('find_layer.php');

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

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '' );
// lettura del datasests.json principale
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s= blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		//echo "usermode<br>";
		$users_s = file_get_contents('../etc/users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
	}
	else {
		//echo "singlemode<br>";
		$datasets="datasets.json";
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
$datasets_n = "datasets.json";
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

$params = (isset($_REQUEST['params']) ? json_decode($_REQUEST['params'],true) : null);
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

switch($mode){
	case 'update':
		$layer_name = $_REQUEST['layer_name'];
		$resource = find('datasets','layer_name',$layer_name);
		$ref = $resource['references'];
		if (isset($ref['datumedit']))
			$datum = $ref['datumedit'];
		else
			$datum = $ref['datum'];
		$grd = $resource['grid'];

//		echo json_encode($_REQUEST);echo "<br>";
//		echo json_encode($ref);echo "<br>";
//		echo json_encode($grd);echo "<br>";
//		echo "$datum<br>";

//		$connection="host=192.168.0.20 port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";

		$conn = pg_connect($connection);

		$datums = explode('.',$datum);
		if (count($datums)==1) {
			$sch = 'public';
			$tbl = $datum;
		}
		else {
			$sch = $datums[0];
			$tbl = $datums[1];
		}
		$sqlt = "SELECT table_schema,table_name,column_name,data_type,udt_name FROM information_schema.columns WHERE table_schema = '$sch' AND table_name='$tbl'";
		$res = pg_query($conn,$sqlt);
		while($r = pg_fetch_assoc($res)) {
			$cols[$r['column_name']] = $r;
		}

		$flds = '';
		foreach($_REQUEST as $idx=>$v) {
			switch($idx) {
			case 'mode':
			case 'layer_name':
			case 'env':
			break;
			case 'fidfield':
				$wh = "$ref[fidfield]=$v";
			break;
			default:
// i checkbox per i boolean vanno configurati per trasmettere 0 e 1 invece di false e true
//				if ($v=='true')
//					$flds .= "$idx=true,";
//				else if ($v=='false')
//					$flds .= "$idx=false,";
//				else

				if ($v=='')
					$flds .= "$idx=null,";
				else
					$flds .= "$idx='" . pg_escape_string($v) . "',";
			break;
			}
		}
		$flds = substr($flds,0,-1);

		$sql = "UPDATE $datum SET $flds WHERE $wh";
//		echo "$sql<br>";
		pg_query($conn,$sql);

		$response = ['success'=>true,'totaldata'=>1,'layer'=>$layer_name,'sql'=>$sql];
	break;
	case 'duplicate':
// $sql1 = "SELECT column_name,ordinal_position,data_type FROM information_schema.columns WHERE table_schema='$sch' AND table_name='$tbl'";
// $sql2 = "SELECT tco.constraint_name,kcu.ordinal_position as position,kcu.column_name as key_column FROM information_schema.table_constraints tco
// JOIN information_schema.key_column_usage kcu on kcu.constraint_name = tco.constraint_name and kcu.constraint_schema = tco.constraint_schema and kcu.constraint_name = tco.constraint_name
// WHERE tco.constraint_type = 'PRIMARY KEY' and kcu.table_schema='$sch' and kcu.table_name=='$tbl' ORDER BY position";

		$layer_name = $_REQUEST['layer_name'];
		$resource = find('datasets','layer_name',$layer_name);
		$ref = $resource['references'];
		$datum = $ref['datum'];

		$conn = pg_connect($connection);

		$datums = explode('.',$datum);
		if (count($datums)==1) {
			$sch = 'public';
			$tbl = $datum;
		}
		else {
			$sch = $datums[0];
			$tbl = $datums[1];
		}
		$sql1 = "SELECT column_name,ordinal_position,data_type FROM information_schema.columns WHERE table_schema='$sch' AND table_name='$tbl'";
		$sql2 = "SELECT tco.constraint_name,kcu.ordinal_position as position,kcu.column_name as key_column FROM information_schema.table_constraints tco
				JOIN information_schema.key_column_usage kcu on kcu.constraint_name = tco.constraint_name and kcu.constraint_schema = tco.constraint_schema and kcu.constraint_name = tco.constraint_name
				WHERE tco.constraint_type = 'PRIMARY KEY' and kcu.table_schema='$sch' and kcu.table_name=='$tbl' ORDER BY position";
		$sql3 = "INSERT INTO $sch.$tbl($flds) SELECT $flds FROM $sch.$tbl WHERE $id=$idv";
		break;
	default:
		$response = error("Not implemented case: $mode");
	break;
}

echo json_encode($response);
?>
