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
	global $dbg;

	switch($where){
		case "datasets":
			switch($what){
				case "layer_name":
					if($dbg) debugging("searching layer: ", $how);
					for($i = 0; $i<count($datasets); $i++) {
						foreach($datasets[$i]['items'] as $ds) {
							if ($ds['name']==$how) {
								if($dbg) debugging("layer found: ", $ds);
								$to_return = $ds;
							}
						}
					}
					if($dbg && !isset($to_return)) debugging("layer not found", $how);
				break;
			}
		break;
	}
	return $to_return;
}

function request_parser($res)
{
	$data = array();
    $fields = array();
    $geometryType = 'Point';
    $total_data = isset($res['totalFeatures']) ? $res['totalFeatures'] : 1;

    if (count($res['features']) > 0 ){
       	if ($res['features'][0]['geometry'] != null) {
            $coor = $res['features'][0]['geometry']['coordinates'];
            $geometryType = $res['features'][0]['geometry']['type'];
            $tmp = $res['crs']['properties']['name'];
            $srs = "EPSG:".explode('::',$tmp)[count(explode('::',$tmp)) - 1];
        }
        for ($i = 0; $i < count($res['features']); $i++) {
            array_push($data,$res['features'][$i]['properties']);
            if($res['features'][$i]['geometry'] != null){
                $data[count($data) - 1]['geometry'] = $res['features'][$i]['geometry'];
                $data[count($data) - 1]['srs'] = $srs;
                $data[count($data) - 1]['fidx'] = $res['features'][$i]['id'];
            }
        }
    }

	if ($total_data=='unknown') {
		$total_data=count($res['features']);
	}

    $success=(count($data)>0);
    return array('success'=>$success, 'totaldata' => $total_data, 'data'=>$data);
}

function fields_parser($res)
{
	$fields = array();
	$enabled_types = array("int","number","string","boolean","date");
	if(count($res['featureTypes'][0]['properties']) > 0){
		for($i = 0; $i < count($res['featureTypes'][0]['properties']); $i++){
			$type = $res['featureTypes'][0]['properties'][$i]['localType'];
			if(in_array($type, $enabled_types)){
				array_push($fields, array("name"=> $res['featureTypes'][0]['properties'][$i]['name'], "type"=> $type));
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

function build_url($base,$params,$limit,$start,$sort,$filter,$nolimit=false) {
	$url = $base . "?";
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
			$url .= "$field=$value&";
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
require_once('xlslib.php');

global $connection;


if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
$user_id=$_SESSION['id'];
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s= blddatasets();
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
	}
	else {
		$datasets="datasets.json";
	}
	$dataset_f = "../etc/$datasets";
	$dataset_s = file_get_contents($dataset_f);
}

$datasets = json_decode($dataset_s,true);

$datasets_err = json_last_error();
$datasets_errmsg = json_last_error_msg();

$dbg = (isset($_REQUEST['debug']) && ($_REQUEST['debug'] == 'true')) ? true : false;

if ($dbg) echo "DEBUG<br>";
if ($dbg) debugging('datasets',array($dataset_f, $dataset_s, $datasets_err, $datasets_errmsg, $datasets));

$mode = $_REQUEST['mode'];
if($dbg) debugging("mode",$mode);

$params = json_decode($_REQUEST['params'],true);
if($dbg) debugging("params",$params);

$layer_type = $_REQUEST['layer_type'];

$base = $params['url'];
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
if($dbg) debugging("filter",$filterer);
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
if($dbg) debugging("sort",$sorter);

switch($mode){
	case 'build_store':
		if ($layer_type=='tsvector' && !isset($params['url']) ) {	// DA COMPLETARE IN VERSIONE GENERALE
			//var_dump($_REQUEST);echo "<<br>";
			//var_dump($params);echo "<br>";
			$layer_name = $params['layer_name'];
			$datas = find('datasets','layer_name',$layer_name);
			//var_dump($data);echo "<br>";
			$datum = $datas['references']['datum'];
			$datum_data = $datas['references']['datumdata'];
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
				$sqld = "SELECT st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),3857),3857)) as distance,gid FROM $datum ORDER BY st_distance(the_geom,st_transform(st_setsrid(ST_Point($x,$y),3857),3857)) limit 1";
				$res = pg_query($conn,$sqld);
				$r = pg_fetch_assoc($res);
				$gid = $r['gid'];
				$distance = $r['distance'];
			}
			$sql = "SELECT * FROM $datum_data WHERE gid=$gid AND $sqlfilter $sqlsort OFFSET $start LIMIT $limit";
			$res = pg_query($conn,$sql);
			$nn = 0;
			while($r = pg_fetch_assoc($res)) {
				$nn++;
				$data[] = $r;
			}
			$response['success'] = true;
			$response['totaldata'] = $nn;
			$response['data'] = $data;
			$response['metaData'] = array('gid'=>$gid);
//			$response['sqld'] = $sqld;
			$response['sql'] = $sql;
//			$response['gid'] = $gid;
//			$response['distance'] = $distance;
			//echo "<br>";
			//var_dump($response); 
			//exit(0);
		}
		else {
			$url = build_url($base,$params,$limit,$start,$sort,$filter);
			if($dbg) debugging("url", $url);
			$res = json_decode(file_get_contents($url),true);
			$response = request_parser($res);
		}
	break;
	case 'build_xls':
		$url = build_url($base,$params,$limit,$start,$sort,$filter,true);
		if($dbg) debugging("url", $url);
		$res = json_decode(file_get_contents($url),true);
		$resexport = $res['features'];
		$rescount = $res['totalFeatures'];
		$xls = xls_header();
		for($i=0;$i<count($resexport);$i++) {
			if ($i==0) {
				$xls .= xls_head($resexport[$i]['properties']);
			}
			$xls .= xls_row($resexport[$i]['properties']);
		}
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
			$url = $base."?".$service."&".$request."&".$typename."&".$outputformat;
			$res = json_decode(file_get_contents($url), true);
			$response = fields_parser($res);
			//aggiungere geometry,srs,fidx?
		} else if ($layer_type == 'tsvector'){		// DA COMPLETARE IN VERSIONE GENERALE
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
			$response = array(array("name"=>"GRAY_INDEX", "type" => "float"));
		}
	break;
	case 'page':
//		$f = fopen('/tmp/zzz/__page.log','a');
//		fwrite($f,"----\n");
		$fidx = $_REQUEST['fidx'];
		$o_value = $_REQUEST['orderedValue'];
		$page_size=$_REQUEST['pageSize'];
		$upper = $_REQUEST['totaldata'];
		$layer_name = $_REQUEST['layer_name'];
		$resource = find('datasets','layer_name',$layer_name);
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
		while(!$found){
			$start = (int)(($lower+$upper)/2);
			$i++;
//			fwrite($f,"$i $lower $upper $start\n");
			//echo "$i; $lower; $upper; $start <br/>";
			//if($i==20) exit;
			$extraurl = "count=1&startindex=$start&" . ($sorter!=null ? "sortby=$sort" : '' );
			$service = "service=wfs&version=2.0.0";
			$request = "request=GetFeature";
			$typename = "typename=$params[query_layers]";
			$outputformat = "outputformat=application/json";
			$url = $base."?".$service."&".$request."&".$typename."&".$outputformat;
			$url.="&".$extraurl;
			//echo "<br/>";
			if($dbg) debugging("url to get page", $url);
			//DONT USE GEOSERVER VIEWS BUT ONLY POSTGRES VIEWS
			if($reference_type!='postgis'){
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
				$conn = pg_connect($connection);
//				fwrite($f,"$sql\n");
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
//		fwrite($f,"$start $page_size $page\n");
		$response = array('success'=>true,  'data'=>array('page'=>$page));
	break;
	case 'whoami':
		$response = array('success'=>true, 'userid'=> $_SESSION['id']);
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
			$date .= "\"$row[dataprelievo]\",";
		}
		$date = substr($date,0,-1);
		echo "{success:true,totaldata:4,date:[$date],layer:\"$layer_name\",data:\"$datumdata\"}";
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
	case 'vectorcreate':	// aggiunta di una geometria ad un layer
		$conn = pg_connect($connection);
		$layer_name = $params['layer_name'];
		$datas = find('datasets','layer_name',$layer_name);
		$table = $datas['references']['datum'];
		$table_data = $datas['references']['datumdata'];
		$geom = $params['geom'];
		$s_srs = substr($geom['crs']['properties']['name'],5);
		$tg = json_encode($geom['features'][0]['geometry']);
		$the_geom = str_replace("\\",'',$tg);
		$record = $params['record'];

		$fields = 'the_geom,';
		$values = 'st_setsrid(st_geomfromgeojson(' . pg_escape_literal($the_geom) . '),' . $s_srs . '),';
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
	case 'vectorupdate':	// aggiornamento di una  geometria ad un layer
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
		$response = array('success'=> true,'sql'=>$sql);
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
		$table_data = $datas['references']['datumdata'];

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
	default:
		$response = error("Not implemented case: $mode");
	break;
}

echo json_encode($response);
?>
