<?php
// 
// test dei dati caricati nel sistema
// 
require_once('../etc/dbconfig.php');
require_once('gdal.php');

session_start();

function test_geoserver($type,$datatype,$base,$idx='') {
	$full = "$base$idx";
	echo ".... TEST_GEOSERVER $type $datatype $base,$idx <b>$full</b><br>";
}

function test_datum($type,$datatype,$base,$idx='') {
	global $datapath;
	global $rasterinfo,$rasterbase,$rasteridx;
	if ($type=='raster'||$type=='tsraster') {
		if ($idx!='')
			$full = "../$datapath/$base$idx.tif";
		else
			$full = "../$datapath/$base";
		$fex = file_exists($full);
		$fexs = ( $fex ? 'Trovato' : 'NON trovato' ); 
		$infos ='';
		if ($fex) {
			if ($rasterinfo && $base==$rasterbase && $idx==$rasteridx) {
				$info = gdalinfo($full);
				foreach($info as $i=>$v) {
					if ( $i!='NAME' && $i!='FULLDRIVER' && $i!='MINVALUE' && $i!='MAXVALUE' && $i!='AVGVALUE' && $i!='STDDEVVALUE' && $i!='GEOTR1' && $i!='GEOTR2')
						$infos .= "...... $i $v<br>";
				}
			}
		}
		echo ".... TEST_DATUM $type $datatype $base $idx <b>$full</b> $fexs <a href=\"?rasterinfo=true&base=$base&idx=$idx\">Info</a><br>";
		if ($infos!='')
	 		echo $infos;
		
	}
	else {
		echo ".... TEST_DATUM $type $datatype $base $idx<br>";
	}
}

$user_id=$_SESSION['id'];
if (!isset($user_id))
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

$rasterinfo = ( isset($_REQUEST['rasterinfo']) ? true : false );
$rasterbase = ( isset($_REQUEST['base']) ? $_REQUEST['base'] : '' );
$rasteridx = ( isset($_REQUEST['idx']) ? $_REQUEST['idx'] : '' );

 
$datasets = json_decode($dataset_s,true);
var_dump($mode);echo "<br>";
var_dump($rasterinfo);echo "<br>";
var_dump($rasterbase);echo "<br>";
var_dump($rasteridx);echo "<br>";

//var_dump($datasets);
foreach($datasets as $dsi=>$dsv) {
	echo "<b>FOLDER IDX: $dsi NAME: $dsv[name] TITLE: $dsv[title]</b><br>";
	foreach($dsv['items'] as $lai => $lav) {
		$lar = $lav['references'];
		if ($lav[type]=='tsraster') {
			$cc = count($lav['date']);
			$ccs = "SIZE: " . count($lav['date']);
		}
		else {
			$cc = -1;
			$ccs = '';
		}
		echo "LAYER IDX: $lai NAME: $lav[name] TITLE: $lav[title] TYPE: $lav[type] $cc<br>";
		echo "-- GEOSERVER: $lar[geoserver] DATUM: $lar[datum]<br>";
//		var_dump($lav);echo "<br>";
		if ($cc>=0) {
			foreach($lav['date'] as $dt) {
				test_geoserver($lav[type],$lar['type'],$lar['geoserver'],$dt);
				test_datum($lav[type],$lar['type'],$lar['datum'],$dt);
			}
		}
		else {
			test_geoserver($lav[type],$lar['type'],$lar['geoserver']);
			test_datum($lav[type],$lar['type'],$lar['datum']);
		}
	}
}

?>
