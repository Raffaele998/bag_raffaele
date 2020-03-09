<?php

//
// http://192.168.0.15/bag1/server/za.php?layer=ndvi&date=20140612&shp=distretti&debug=true
//
// come funziona lo ZA vettoriale!!!!
// 1) se e' una geometria crea uno shape temporaneo in formato GeoJSON
// per ogni data : 
//
//

session_start();

require_once('../etc/dbconfig.php');
require_once('gdal.php');
require_once('debug.php');

function match_srcinfo($old,$new) {
	global $dbg;
	if (!isset($old['AUTHCODE'])) {		// old e' vuoto
		if ($dbg)
			echo "match_srcinfo OLD VUOTO<br>";	
		return false;
	}
	if ($old['AUTHCODE']!=$new['AUTHCODE']) {
		if ($dbg)
			echo "match_srcinfo DIFF AUTHCODE<br>";	
		return false;
	}
	if ( ($old['SIZEX']!=$new['SIZEX']) ) {
		if ($dbg)
			echo "match_srcinfo DIFF SIZE_X $old[SIZEX] $new[SIZEX]<br>";			
		return false;
	}

	if ( ($old['SIZEY']!=$new['SIZEY']) ) {
		if ($dbg)
			echo "match_srcinfo DIFF SIZE_Y $old[SIZEY]!=$new[SIZEY]<br>";			
		return false;
	}
	if ( ($old['ORIGINX']!=$new['ORIGINX']) ) {
		if ($dbg)
			echo "match_srcinfo DIFF ORIGIN_X $old[ORIGINX] $new[ORIGINX]<br>";	
		return false;
	}
	if ( ($old['ORIGINY']!=$new['ORIGINY']) ) {
		if ($dbg)
			echo "match_srcinfo DIFF ORIGIN_Y $old[ORIGINY] $new[ORIGINY]<br>";	
		return false;
	}
	if ( ($old['PIXELSZX']!=$new['PIXELSZX']) || ($old['PIXELSZY']!=$new['PIXELSZY']) ) {
		if ($dbg)
			echo "match_srcinfo DIFF PIXEL_SZ_XY $old[PIXELSZX] $new[PIXELSZX] $old[PIXELSZY] $new[PIXELSZY]<br>";	
		return false;
	}
	return true;	
}

if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
$user_id=$_SESSION['id'];
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s = blddatasets($user_id);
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

$codepath = "/opt/gdalx";

$at = '-at';		// enable all-touched mode

$zatable = "zaresults";


//	var_dump($_REQUEST);

	$dbg = ( isset($_REQUEST['debug']) ? $_REQUEST['debug'] : false );
	$stop = ( isset($_REQUEST['stop']) ? $_REQUEST['stop'] : false );

	if ($dbg)
		echo "DEBUG $zatbl<br>";

	if (isset($_REQUEST['start'])) {			// supporto per data iniziale/data finale solo time series
		if ($_REQUEST['start']=='') {
			$start = '';
			$teststart = false;
		}
		else {			
			$start = new DateTime($_REQUEST['start']);
			$teststart = true;
		}
	}
	else { 
		$start = '';
		$teststart = false;
	}
	if (isset($_REQUEST['end'])) {
		if ($_REQUEST['end']=='') {
			$end = '';
			$testend = false;
		}
		else {			
			$end = new DateTime($_REQUEST['end']);
			$testend = true;
		}
	}
	else {
		$end = '';
		$testend = false;
	}

	$jj = time();
	$ii = 0;

	$layer = $_REQUEST['layer']; 										// il vector o la time series su cui calcolare lo ZA
	$datein = ( isset($_REQUEST['date']) ?  $_REQUEST['date'] : '' );	// la data su cui calcolare, se vuota per tutte le date
	$shp = ( isset ($_REQUEST['shp']) ? $_REQUEST['shp'] : '' );		// lo shape su cui calcolare lo ZA
	$feat = ( isset($_REQUEST['feat']) ?  $_REQUEST['feat'] : '' );		// il/i poligoni su cui calcolare lo ZA, se vuoto per tutti i poligoni
	$featv = explode(',',$feat);
	$geom = ( isset($_REQUEST['geom']) ?  $_REQUEST['geom'] : '' );

	if ($dbg) {
		echo "FEAT: " ; var_dump($feat);echo "<br>";
		echo "FEATV: " ;var_dump($featv);echo "<br>";
	}

	for($i=0;$i<count($datasets);$i++) {							// trova il riferimento al vector/time_serie
		foreach($datasets[$i]['items'] as $ds) {							
			if ($ds['name']==$layer) {
				if ($dbg)
					echo "MATCH RASTER $layer - $ds[name]<br>";
				$dslayer = $ds;
			}
		}
	}

	if ($geom!='') {													// geometria in chiaro
		$i = time();
		$geomlayer = "ZG$i";
	}
	if ($shp!='') {
		for($i=0;$i<count($datasets);$i++) {							// trova il riferimento allo shape
			foreach($datasets[$i]['items'] as $ds) {
				if ($ds['name']==$shp) {
					if ($dbg)
						echo "MATCH SHAPE $layer - $ds[name]<br>";
					$dsshp = $ds;
				}
			}
		}
		// se i risultati dello za sono precalcolati !!!
		$zaontbl =  ( isset($dsshp['references']['precalculated']) ? $dsshp['references']['precalculated'] : false );
		$zatbl = ( $zaontbl ? 'true' : 'false' );
	}
	else {
		$zaontbl = false;
	}

	if ($dslayer['type']=='tsvector') {		// source data is a time series
		if ($datein=='') {
			foreach($dslayer['date'] as $dt) {
				$dtx = new DateTime($dt);
				$ok = true;
				if ($teststart) {
					if ($dtx<$start)
						$ok = false;
				}
				if ($testend) {
					if ($dtx>$end)
						$ok = false;
				}
				if ($ok)
					$datex[] = $dt;									// tutte le date di una time serie
			}
		}
		else {
			$datex[] = $datein;											// singola data
		}
		$tsmode = true;
	}
	else {
		$datex[]='';
		$tsmode=false;
	}
	if ($stop) {
		var_dump($datex);
		return ;
	}

	if ($dbg) {
		var_dump($dslayer);echo "<br>";
		var_dump($dsshp);echo "<br>";
	}


	$OType = "Int32";												// tipo di dato per il raster di mascheratura
	$sql = '';
	if ($geom!='') {
		$mode = 'json';
		$layername = $geomlayer;
		$srcfld = 'gid';
		$OGRsrc = $geomfname;
	}
	else {
		$mode = 'shape';
		if (isset($dsshp['references']['type'])&&($dsshp['references']['type']=='postgis')) {
			$layername = $dsshp['references']['datum']; 
			$srcfld = $dsshp['references']['idfield'];
			$where = ( $feat=='' ? '' : "-where '$srcfld in ($feat)'" );
			$OGRsrc = "PG:\"dbname='$dbname' host='$host' port='5432' user='$dbuser' password='$dbpwd'\"";
			$srclayer = "$layername";
			$ssrs = ""; // "-s_srs EPSG:32630";
		}
		else {
			$layername = $dsshp['references']['datum'];
			$srcfld = $dsshp['references']['idfield'];
			$where = ( $feat=='' ? '' : "-where '$srcfld in ($feat)'" );
			$OGRsrc = "../$datapath/" . $dsshp['references']['datum'] . '.shp';
			$sqrlayer = "";
			$ssrs = "";
		}
	}

	pg_connect($connection);
	$featsql = ( $feat=='' ? true : "gid in ($feat)"); 

	$outputv['success'] = true;
	$outputv['totaldata'] = 0;
	$outputv['data'] = array();
	$outputv['mode'] = $mode;
	$outputv['ontbl'] = $zaontbl;

	if ($tsmode) {
		// serie temporale di vettori ( singola data o data multipla ) NON IMPLEMENTATO
		$nr = 0;
		$nn = 0;
		$srcinfo_old = array();
		foreach($datex as $date) {										// per tutte le date ...
			$nn++;
			if ($dbg)
				echo "<b>PROCESSING $date</b><br>";
			$srcraster = "../$datapath/" . $dslayer['references']['datum'] . $date . '.tif' ;
			if($dbg) echo "SOURCE: $srcraster<br/>";
			$srcinfo = gdalinfo($srcraster);
			$SRID = $srcinfo['AUTHCODE'];
			$pxsz = abs($srcinfo['PIXELSZX']) . ' ' . abs($srcinfo['PIXELSZY']);
			if ($dbg) {
				echo "SRCRASTER '$srcraster' OGRSRC '$OGRsrc'<br>";
				echo "--$SRID $pxsz<br>";
			}
			if ($zaontbl) {
				$sql = "SELECT gid as idx,min,max,avg,stddev,count,area FROM $zatable WHERE vector='$shp' AND raster='$layer' AND $featsql AND data='$date' ORDER BY gid";
				if ($dbg)
					echo "SQL: $sql<br>";
				$res = pg_query($sql);
				while( $r1=pg_fetch_assoc($res) ) {
					$r2['date'] = $date;
					if (in_array($r1['idx'],$featv)) {
						foreach($r1 as $idx=>$v) {
							$r2[$idx] = $v;
						}
						$outputv['data'][] = $r2;				
						$outputv['totaldata']++;
					}
					else {
						if ($dbg) {
							echo "<b>SKIP $r1[idx]</b><br>";
						}
					}
				}
			}
			else {
//				if ($dbg) {
//					echo "MATCHING OLD<br>";
//					foreach($srcinfo_old as $idx=>$oo)
//						echo "$idx $oo<br>";
//					echo "MATCHING CURR<br>";
//					foreach($srcinfo as $idx=>$oo)
//						echo "$idx $oo<br>";
//				}
				if (!match_srcinfo($srcinfo_old,$srcinfo)) {
					if ($dbg)
						echo "NOMATCH<br>";
					$nr++;
					$srcinfo_old = $srcinfo;
					// $i = time();
					$tmplayer = "ZSH_" . $jj . "_$i";
					$tmpshp = "/tmp/$tmplayer.shp";
					$i++;
					$tmpdst = tempnam("/tmp", "ZA");
					// riproietta lo shape nell proiezione del raster
					$cmd = "ogr2ogr -a_srs EPSG:$SRID -t_srs EPSG:$SRID $ssrs $tmpshp $OGRsrc $srclayer";
					if ($dbg)
						echo "$cmd<br>";
					$rrx = array();
					exec($cmd,$rrx);
					if ($dbg) {
						echo "OGR2OGR OUT: ";var_dump($rrx);echo "<br>";
					}
					// rasterizza lo shape 
					$cmd = "gdal_rasterize $at -a $srcfld $where -l $tmplayer -a_srs EPSG:$SRID -a_nodata -99999 -init -99999 -tr $pxsz -ot $OType $tmpshp $tmpdst";	
					if ($dbg)
						echo "$cmd<br>";
					$rrx = array();
					exec($cmd,$rrx);
					if ($dbg) {
						echo "GDAL_RASTERIZE OUT: ";var_dump($rrx);echo "<br>";
					}
					chmod($tmpdst,0755);
				}
				else {
					if ($dbg)
						echo "MATCH<br>";
				}
				// esegue lo zonal statistics
				$cmd = "$codepath/gdal_za -jj -s -z $tmpdst $srcraster";
				if ($dbg)
					echo "$cmd<br>";
				$res = array();
				$rc = exec($cmd,$res);
				$sx = '';				// raccoglie l'output lo concatena e lo decodifica
				foreach($res as $v)
					$sx .= $v;
				$sj = json_decode($sx,true);
	
				if ($sj['success']==true) {
					if ($dbg)
						echo "SUCCESS<br>";
					$r = $sj['data'];
					foreach($r as $r1) {
						$r2['date'] = $date;
						if (in_array($r1['idx'],$featv)) {
							foreach($r1 as $idx=>$v) {
								$r2[$idx] = $v;
							}
							$outputv['data'][] = $r2;
							$outputv['totaldata']++;
						}
						else {
							if ($dbg) {
								echo "<b>SKIP $r1[idx]</b><br>";
							}
						}
					}
				}
				else {
					if ($dbg) {
						echo "FAILURE<br>";
						foreach($res as $v)
							echo "$v<br>";
					}
				}
			}
		}
	}
	else {
		// vettore singolo
		$srcvector = $dslayer['references']['datum'];

		if ($mode=='json') {
			$xx = json_decode($geom,true);
//			var_dump($xx);echo "<br>";
			$xy = $xx['features'];
//			var_dump($xy);echo"<br>";
			if (count($xy)==1) {
				$xg = $xy[0]['geometry'];
			}
			else {
				$xg = $xy[0]['geometry'];
			}
//			var_dump($xg);echo "<br>";
			$prjx = $xx['crs']['properties']['name'];
			$prjy = explode(":",$prjx);
			$prj = $prjy[1];
//			var_dump($prj);echo "<br>";
			$xy = json_encode($xg);
			$fromgeom = "st_transform(st_setsrid(st_geomfromgeojson('$xy'),$prj),32633)";
			$sql = "SELECT 'EPSG:32633' as srs,st_asgeojson(st_intersection($srcvector.the_geom,$fromgeom)) as geometry,$srcvector.*,1 as {$shp}_gid from $srcvector where st_intersects($srcvector.the_geom,$fromgeom)";
//			echo "$sql";
//			exit(0);
		}
		else {
			$fromgeom = "$layername.the_geom";
			$sql = "SELECT 'EPSG:32633' as srs,st_asgeojson(st_intersection($srcvector.the_geom,$fromgeom)) as geometry,$srcvector.*,$layername.gid as {$shp}_gid from $srcvector inner join $layername on st_intersects($srcvector.the_geom,$fromgeom) where $layername.gid in ($feat)";
		}
		if ($dbg)
			echo "SRCVECTOR '$srcvector' SQL '$sql'<br>";

		$res = pg_query($sql);
		while( $r1=pg_fetch_assoc($res) ) {
			foreach($r1 as $idx=>$v) {
				if ($idx!='the_geom')
					$r2[$idx] = $v;
			}
			$outputv['data'][] = $r2;				
			$outputv['totaldata']++;
		}

	}

	if ($dbg)
		var_dump($outputv);
	$outputv['rasters'] = $nn;
	$outputv['rasterize'] = $nr;
	echo json_encode($outputv);
?>
