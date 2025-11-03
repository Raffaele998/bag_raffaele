<?php
require_once('../etc/dbconfig.php');
require_once('gdal.php');
require_once('find_layer.php');


if ($argv<=1) {
	echo "USAGE: zabuildersh.php CMD [PARMS]\n";
	exit(0);
}

	$user_id = '0';
	require_once('build_lib.php');
	if(file_exists('../etc/blddatasets.php')){
    	include('../etc/blddatasets.php');
	}
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	if ($mode) {
		$dataset_s = blddatasets($user_id);
	}
	else {
		$dataset_f = '../etc/datasets.json';
		$dataset_s = file_get_contents($dataset_f);
	}

	$datasets = json_decode($dataset_s,true);

$conn = pg_connect($connection);

switch($argv[1]) {
case 'create':
case 'truncate':
case 'drop':
break;
case 'info':
	$sql = "SELECT vector,raster,count(*) AS cc FROM zaresults GROUP BY vector,raster ORDER BY vector,raster";
	$res = pg_query($conn,$sql);
	echo "TOTALS " . pg_numrows($res) . "\n";
	while($r = pg_fetch_assoc($res)) {
		echo "$r[vector],$[raster],$[cc]\n";
	}
break;
case 'dataset':
		var_dump($datasets);
break;
case 'rasters':
break;
case 'vectors':
break;
case 'generate':
break;
case 'delete':
break;	
}


?>
