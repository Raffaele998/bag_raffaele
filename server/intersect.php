<?php

//
// intersezione fra due shape postgis
//
// with a as (select st_union(the_geom) as geom from municipios where id in(1,2,3,4,5,6,7,8))
//select regadios.* from regadios,a where st_intersects(regadios.geom,a.geom) 
//

session_start();
require_once('../etc/dbconfig.php');
require_once('debug.php');

function get_srid_num($s) {
	$sx = explode(':',$s);
	return $sx[1];
}

$dbg=false;

if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
$user_id=$_SESSION['id'];
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s= blddatasets($user_id);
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

$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();

if ($dbg) {
	//var_dump($datasets);echo "<br>";
	echo "$datasets_errmsg<br>";
}

pg_connect($connection);

$act = ( isset($_REQUEST['act']) ? $_REQUEST['act'] : 'data' );
$idx = $_REQUEST['idx'];
$master = $_REQUEST['master'];
$slave = $_REQUEST['slave'];
$mastergeom = ( isset($_REQUEST['mastergeom']) ?  $_REQUEST['mastergeom'] : '' );
$slavegeom = ( isset($_REQUEST['slavegeom']) ?  $_REQUEST['slavegeom'] : '' );

if ($dbg) {
	echo "datasets : " . count($datasets) . "<br>";
	echo "idx: $idx master: $master slave: $slave<br>";
}
	if ($mastergeom!='') {
		$mastergeomds = json_decode($mastergeom,true);
		if ($dbg) {
			echo $mastergeomds['crs']['properties']['name'] . '<br>';
			echo count($mastergeomds['features']) . '<br>';
		}
		$mastertable = ' mastertbl';
		$masterid = '';
		$mastergeomfld = 'geom';
		$mastersrid = get_srid_num($mastergeomds['crs']['properties']['name']);
		$masterwhere = 'true';
		$sql = "CREATE TEMP TABLE mastertbl(geom geometry);";
		if ($dbg) 
			echo "$sql<br>";
		pg_query($sql);
		$sql = "SELECT UpdateGeometrySRID('mastertbl','geom',$mastersrid);";
		if ($dbg) 
			echo "$sql<br>";
		pg_query($sql);
		foreach($mastergeomds['features'] as $ft) {
			$ftx = json_encode($ft['geometry']);
			// echo "$ftx<br>";
			$sql = "INSERT INTO mastertbl(geom) VALUES (st_setsrid(ST_GeomFromGeoJSON('$ftx'),$mastersrid));";
			if ($dbg)
				echo "$sql<br>";
			pg_query($sql);
		}
		$res = pg_query("SELECT count(*) as cc FROM mastertbl;");
		$r = pg_fetch_assoc($res);
		if ($dbg) {
			echo $r['cc'] . '<br>';
		}
	}
	else {
		for($i=0;$i<count($datasets);$i++) {
			foreach($datasets[$i]['items'] as $ds) {
				if ($ds['name']==$master) {
					if ($dbg)
						echo "master match<br>";
					$masterds = $ds;
				}
			}
		}
		$mastertable = $masterds['references']['datum'];
		$masterid = $masterds['references']['idfield'];
		$psql = "SELECT * FROM geometry_columns WHERE f_table_catalog='$dbname' AND f_table_name='$mastertable'";
		$res = pg_query($psql);
		$r = pg_fetch_assoc($res);
		$mastergeomfld = $r['f_geometry_column'];
		$mastersrid = $r['srid'];
		$masterwhere = "$masterid in($idx)";
	}

	if ($slavegeom!='') {
		
		$slavegeomds = json_decode($slavegeom,true);
		if ($dbg) {
			echo $slavegeomds['crs']['properties']['name'] . '<br>';
			echo count($slavegeomds['features']) . '<br>';
			echo "$slavegeom<br>";
		}
		$slavetable = 'slavetbl';
		$slaveid = '';
		$slavegeomfld = 'geom';
		$slavesrid = get_srid_num($slavegeomds['crs']['properties']['name']);
		$sql = "CREATE TEMP TABLE slavetbl(geom geometry);";
		if ($dbg) 
			echo "$sql<br>";
		pg_query($sql);
		$prop = $slavegeomds['features'][0]['properties'];
		if ($dbg) {
			var_dump($prop);echo '<br>';
		}
		$slavefields = '';
		foreach($prop as $n=>$v) {
			$slavefields .= "\"$n\",";
			$sql = "ALTER TABLE slavetbl ADD COLUMN \"$n\" character varying;";
			if ($dbg) 
				echo "$sql<br>";
			pg_query($sql);
		}
		$slavefields = substr($slavefields,0,-1);
		if ($dbg) 
			echo "slavefields $slavefields<br>";
		$sql = "SELECT UpdateGeometrySRID('slavetbl','geom',$slavesrid);";
		if ($dbg) 
			echo "$sql<br>";
		pg_query($sql);
		foreach($slavegeomds['features'] as $ft) {
			$ftp = $ft['properties'];
			$ftx = json_encode($ft['geometry']);
			// echo "$ftx<br>";
			$prop = $ft['properties'];
			$values = '';
			foreach($prop as $n=>$v) {
				$values .= "'$v',";
			}
			$values = substr($values,0,-1);		
			$sql = "INSERT INTO slavetbl(geom,$slavefields) VALUES (st_setsrid(ST_GeomFromGeoJSON('$ftx'),$slavesrid),$values);";
			if ($dbg)
				echo "$sql<br>";
			pg_query($sql);
		}
		$res = pg_query("SELECT count(*) as cc FROM slavetbl;");
		$r = pg_fetch_assoc($res);
		if ($dbg) {
			echo $r['cc'] . '<br>';
		}

	}
	else {
		for($i=0;$i<count($datasets);$i++) {
			foreach($datasets[$i]['items'] as $ds) {
				if ($ds['name']==$slave) {
					if ($dbg)
						echo "slave match<br>";
					$slaveds = $ds;
				}
			}
		}
		$slavetable = $slaveds['references']['datum'];
		$slaveid = $slaveds['references']['idfield'];
		$psql = "SELECT * FROM geometry_columns WHERE f_table_catalog='$dbname' AND f_table_name='$slavetable'";
		$res = pg_query($psql);
		$r = pg_fetch_assoc($res);
		$slavegeomfld = $r['f_geometry_column'];
		$slavesrid = $r['srid'];
	}

if ($dbg) {
	echo "masterds ";var_dump($masterds);echo "<br>";
	echo "slaveds ";var_dump($slaveds);echo "<br>";
	echo "$mastertable $masterid $mastergeomfld<br>";
	echo "$slavetable $slaveid $slavegeomfld<br>";
}


$srid = '3857';

if ($act=='data') {
	$sql  = "with a as (select st_transform(st_union($mastergeomfld),$slavesrid) as geom from $mastertable where $masterwhere) ";
	$sql .= "select $slavetable.*,ST_AsGeoJSON(st_transform($slavetable.$slavegeomfld,$srid)) as geometry from $slavetable,a where st_intersects($slavetable.$slavegeomfld,a.geom)";
}
else if ($act=='count') {
	$sql  = "with a as (select st_transform(st_union($mastergeomfld),$slavesrid) as geom from $mastertable where $masterwhere) ";
	$sql .= "select count(*) as cc from $slavetable,a where st_intersects($slavetable.$slavegeomfld,a.geom)";
}

if ($dbg) {
	echo "$sql<br>";
}

$res = pg_query($sql);

switch ($act) {
case 'data':
	echo '{"type":"FeatureCollection",';
	echo '"crs": {"type": "name","properties": {"name":"ESPG:' .$srid . '"}},';
	echo '"features": [';
	$n=0;
	while ($r = pg_fetch_assoc($res)) {
		if($n>0)
			echo ',';
		echo '{"type":"Feature",';
		$prop = '';
		foreach($r as $i=>$v) {
			if ($i==$slavegeomfld) {
				;
			}
			else if ($i=='geometry') {
				echo "\"$i\":$v";
			}
			else {
				$prop .= "\"$i\":\"$v\",";
			}
		}
		echo ',"properties": {' . substr($prop,0,-1) . '}';
		echo "}";
		$n++;
	}
	echo ']';
	echo '}';
break;
case 'count':
	$r = pg_fetch_assoc($res);
	echo '{"count":';
	echo $r['cc'];
	echo '}';
break;
}

?>