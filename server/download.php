<?php

ob_start();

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

$layer_name = $_REQUEST['layer'];
$filename = $_REQUEST['filename'];
$date = ( isset($_REQUEST['date']) ? $_REQUEST['date'] : '' );
$bb = ( isset($_REQUEST['bb']) ? $_REQUEST['bb'] : '' );
$bbprj = ( isset($_REQUEST['bbprj']) ? $_REQUEST['bbprj'] : '' );
$bbx = explode(',',$bb);
$bby = "$bbx[0] $bbx[3] $bbx[2] $bbx[1]";

//var_dump($_REQUEST);
//echo "<br>";

$outfile = tempnam('/tmp','DOWN'); 

$datas = find('datasets','layer_name',$layer_name);
if ($dbg)
	debugging('<b>datas</b>',$datas);

$datum = $datas['references']['datum'];

$srcfile = "../raster/$datum$date.tif";
 
if ($bb!='') {
	$cmd = "gdal_translate -q -r nearest -projwin $bby -projwin_srs EPSG:$bbprj $srcfile $outfile";
	$res = [];
	exec($cmd,$res);
}
else {
	$outfile = $srcfile;
}

//"CMD - $cmd<br>";

header('Content-Type: application/octet-stream');
header('Content-Type: application/donload');
header('Content-Disposition: attachment; filename='.$filename);
//header('Content-Transfer-Encoding: binary');
//header('Content-Length: '.filesize($outfile));
ob_clean();
readfile($outfile);
?>