<?php
// 
// gestione dei layer, creazione view,pubblicazione in geoserver ...
//


/*

raccoglie le statistiche sul vettoriale:

select st_extent(geom),
st_xmin(st_extent(geom)),
st_xmax(st_extent(geom)),
st_ymin(st_extent(geom)),
st_ymax(st_extent(geom)),
st_xmin(st_envelope(st_union(geom))),
st_xmax(st_envelope(st_union(geom))),
st_ymin(st_envelope(st_union(geom))),
st_ymax(st_envelope(st_union(geom))),
st_srid(st_envelope(st_union(geom))),
count(*)
from meteo20140401

xml per la pubblicazione 

<layerGroup>

<workspace>workspace</workspace>
<name>014531_layer_group</name>
<layers>
<layer>014531_layer</layer>
<layer>014531_layer_watermark</layer>
</layers>
<styles>
<style>raster</style>
<style>sld_watermark</style>
</styles>
<bounds>
<minx>12.91</minx>
<miny>-6.97</miny>
<maxx>14.32</maxx>
<maxy>-5.44</maxy>
<crs>EPSG:4326</crs>
</bounds>
</layerGroup>

curl per la pubblicazione

sudo curl -v -u user:pwd -XPOST -d @yourxmlfile.xml -H "Content-type: text/xml" http://localhost:8080/geoserver/rest/layergroups

*/
require_once('../etc/dbconfig.php');
require_once('geoserver.php');
require_once('gdal.php');
require_once('debug.php');


function do_query($sql) {
	global $dbg;
	if (false /* $dbg */)
		echo "<b>sql</b> $sql<br>";
	else
		pg_query($sql);
	
}

function create_view($name,$query) {
	$sql = "BEGIN;";
	do_query($sql);
	$sql = "DROP VIEW IF EXISTS $name;";
	do_query($sql);
	$sql = "CREATE VIEW $name AS $query;";
	do_query($sql);
	$sql = "COMMIT;";
	do_query($sql);
}

function get_geoinfo($name) {
	global $dbg;
	$sql  = "SELECT count(*) as size,st_xmin(st_envelope(st_union(geom))) as xmin,st_xmax(st_envelope(st_union(geom))) as xmax,";
	$sql .= "st_ymin(st_envelope(st_union(geom))) as ymin,st_ymax(st_envelope(st_union(geom))) as ymax,st_srid(st_envelope(st_union(geom))) as srid ";
	$sql .= "FROM $name";
	if (false /* $dbg */) {
		echo "<b>sql</b> $sql<br>";
		return $false;
	}
	else {
		$res = pg_query($sql);
		$r = pg_fetch_assoc($res);
		echo "<b>info</b> ";var_dump($r);echo "<br>";
		return $r;
	}
}

function publish_view($ref,$name,$srs,$gid,$geom,$bbox,$style) {
	global $dbg;
	global $ws,$gsuser;
	$user = 'USER';
	$source_file = $name;
	$stile_name = $style;
	if ($dbg)
		echo "<b>publish</b> $ref,$name,$style<br>";
	PublishPG($ref,$ws,$gsuser,$source_file,$srs,$gid,$geom,$bbox,$stile_name,$dbg);
}

function create_vts_views($item,$srctblx,$datefld,$style) {
	var_dump($item);echo "<br>";
	$dates = $item['date'];
	$srctbl =  $item['references']['datum'];
	echo "<b>table</b> $srctbl<br>";
	foreach($dates as $date) {
		$datex = $date;
		if ($srctblx!='')
			$query = "SELECT $srctblx WHERE $datefld='$datex'";
		else
			$query = "SELECT * FROM $srctbl WHERE $datefld='$datex'";
		$name = "$srctbl$date";
		create_view($name,$query); 
		$info = get_geoinfo($name); 
		$ref = $item['references']['geoserver'] . $date;
		$srs = $info['srid'];
		$gid = 'id';	
		$bbox = "<nativeBoundingBox><minx>$info[xmin]</minx><maxx>$info[xmax]</maxx><miny>$info[ymin]</miny><maxy>$info[ymax]</maxy><crs class=\"projected\">EPSG:$srs</crs></nativeBoundingBox>";
		$geom = 'geom';
		publish_view($ref,$name,$srs,$gid,$geom,$bbox,$style);
	}
}


function pubblica_raster($src,$gsname,$gsuser,$gsws,$gsstile) {
	global $canpublish,$testpublish;
	echo "pubblica_raster $src,$gsname,$gsuser,$gsws,$gsstile<br>";
	if ($canpublish['raster']) {
		if ($testpublish['raster']) {
			;
		}
		else {
			;
		}
	}
}

function pubblica_postgis($src,$gsname,$gsuser,$gsws,$gsstile) {
	global $canpublish,$testpublish;
	echo "pubblica_postgis $src,$gsname,$gsuser,$gsws,$gsstile<br>";
	if ($canpublish['postgis']) {
		if ($testpublish['postgis']) {
			;
		}
		else {
			;
		}
	}
}

function pubblica_shape($src,$gsname,$gsuser,$gsws,$gsstile) {
	global $canpublish,$testpublish;
	echo "pubblica_shape $src,$gsname,$gsuser,$gsws,$gsstile<br>";
	if ($canpublish['shape']) {
		if ($testpublish['shape']) {
			;
		}
		else {
			;
		}
	}
}

function arrcollect($arr) {
	$r = '';
	foreach($arr as $a)
		$r .= "$a,";
	return substr($r,0,-1);
}

function vdefault($v,$def='') {
	return ( isset($v) ? $v : $def);
}

function second($sep,$s) {
	$ss = explode($sep,$s);
	return $ss[1];
}

session_start();
$user_id=$_SESSION['id'];
if (!isset($user_id))
	$user_id = '0';

require_once('build_lib.php');
if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '' );

$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s = blddatasets($user_id,$env);
}
else {
	$dataset_f = '../etc/datasets.json';
	$dataset_s = file_get_contents($dataset_f);
}

$datasets = json_decode($dataset_s,true);

$codepath = "/opt/gdalx";
$gsws = $gsworkspace;
$gsuser = "admin:61yogurt";
$gspgstore = 'sarno';
$baseurl = 'http://localhost:8080/geoserver/rest/';

$canpublish = array('raster'=>true,'postgis'=>true,'shape'=>true);
$testpublish = array('raster'=>true,'postgis'=>true,'shape'=>true);

	$act = (isset($_REQUEST['act']) ? $_REQUEST['act'] : '');
	$dbg = (isset($_REQUEST['debug']) ? true : false );
	$dbg = false;

	pg_connect($connection);


	foreach($datasets as $vv) {
		foreach($vv['items'] as $ds) {
			$ref = $ds['references'];
			if ($ds['type']=='tsraster' || $ds['type']=='raster') {
				$israster = true;
			}
			else {
				$israster = false;
			}
			if ($ds['type']=='tsraster' || $ds['type']=='tsvector') {
				$multi = true;
 				$date = '(' . arrcollect($ds['date']) . ')';
				$datesz = 'size ' . count($ds['date']);
			}
			else {
				$multi = false;
				$date ='';
				$datesz = '';
			}
			echo "<b>$vv[name] $ds[name]</b> $ds[type] $ref[geoserver] $ref[datum] $datesz $date<br>";
			if ($multi) {
				foreach($ds['date'] as $dt) {
					if ($israster) {
						echo "pubblica RASTER<br>";
						$gsstile = vdefault($ref['stile'],'raster');
						$src = $ref['datum'] . $dt . '.tif';
						$gsname = second(':',$ref['geoserver']) . $dt;
						pubblica_raster($src,$gsname,$gsuser,$gsws,$gsstile);
					}
					else {
						if ($ref['type']=='postgis') {
							$src = '';
							$gsname = second(':',$ref['geoserver']);
							echo "pubblica POSTGIS<br>";
							$gsstile = vdefault($ref['stile'],'poligoni');
							pubblica_postgis($src,$gsname,$gsuser,$gsws,$gsstile);
						}
						else {
							echo "pubblica SHAPE<br>";
							$src = '';
							$gsname = second(':',$ref['geoserver']);
							$gsstile = vdefault($ref['stile'],'poligoni');
							pubblica_shape($src,$gsname,$gsuser,$gsws,$gsstile);
						}
					}
				}
			}
			else {
				if ($israster) {
					echo "pubblica RASTER<br>";
					$src = $ref['datum'];
					$gsname = second(':',$ref['geoserver']) . $dt;
					$gsstile = vdefault($ref['stile'],'raster');
					pubblica_raster($src,$gsname,$gsuser,$gsws,$gsstile);
				}
				else {
					if ($ref['type']=='postgis') {
						echo "pubblica POSTGIS<br>";
						$src = '';
						$gsname = second(':',$ref['geoserver']);
						$gsstile = vdefault($ref['stile'],'poligoni');
						pubblica_postgis($src,$gsname,$gsuser,$gsws,$gsstile);
					}
					else {
						echo "pubblica SHAPE<br>";
						$src = '';
						$gsname = second(':',$ref['geoserver']);
						$gsstile = vdefault($ref['stile'],'poligoni');
						pubblica_shape($src,$gsname,$gsuser,$gsws,$gsstile);
					}
				}
			}
		}
	}
?>
