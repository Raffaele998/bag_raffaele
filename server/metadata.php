<?php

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
					for($i = 0; $i<count($datasets); $i++) {
						foreach($datasets[$i]['items'] as $ds) {
							if ($ds['name']==$how) {
								if($dbg) debugging("layer found: ", $ds);
								$to_return = $ds;
							}
						}
					}
					if ($datasets_plugin!=null) {
						$pp = strrpos('$',$how);
						if (!($pp===false)) {
							$how = substr($how,0,$pp-1);
						}
						if($dbg) debugging("searching layer: ", $how);
						for($i = 0; $i<count($datasets_plugin); $i++) {
							foreach($datasets_plugin[$i]['items'] as $ds) {
								if ($ds['name']==$how) {
									if($dbg) debugging("layer found: ", $ds);
									$to_return = $ds;
								}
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

/********** MAIN **********/

session_start();

require_once('../etc/dbconfig.php');

$metapath = "/var/www/html/metadataxml";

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

if ($dbg) debugging('datasets',array($dataset_f, $dataset_s, $datasets_err, $datasets_errmsg, $datasets));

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
$sub = (isset($_REQUEST['sub']) ? $_REQUEST['sub'] : '');
$layer = $_REQUEST['layer'];
if($dbg) {
	debugging("<b>mode</b>",$mode);
	debugging("<b>layer</b>",$mode);
	debugging("<b>_REQUEST</b>",$_REQUEST);
}

switch($sub) {
case 'abstract':
	$sourcefilename = "$metapath/$layer.pdf";
	if (!file_exists($sourcefilename)) {
		echo "<br>";
		echo "Abstract file for <b>$layer</b> not available yet<br>";
		echo "<br>";
		echo "File di abstract per <b>$layer</b> non trovato<br>";
	}
	else {
		$filename = "$layer.pdf";
		header("Pragma: public");
		header("Expires: 0");
		header("Cache-Control: must-revalidate, post-check=0, pre-check=0");
		header("Cache-Control: private",false);
		header("Content-Type:application/pdf");
		header("Content-Disposition: attachment; filename=\"$filename\";" );
		header("Content-Transfer-Encoding: binary"); 

		readfile($sourcefilename);
	}
break;
default:
	$sourcefilename = "$metapath/$layer.xml";
	if (!file_exists($sourcefilename)) {
		echo "<br>";
		echo "Metadata file for  <b>$layer</b> not available yet<br>";
		echo "<br>";
		echo "File dei metadati per <b>$layer</b> non trovato<br>";
	}
	else {
		$filename = "$layer.xml";

		header("Pragma: public");
		header("Expires: 0");
		header("Cache-Control: must-revalidate, post-check=0, pre-check=0");
		header("Cache-Control: private",false);
		header("Content-Type:text/xml");
		header("Content-Disposition: attachment; filename=\"$filename\";" );
		header("Content-Transfer-Encoding: binary"); 

		readfile($sourcefilename);
	}
break;
}
?>