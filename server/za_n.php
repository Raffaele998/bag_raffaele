<?php

//
// versione nuova, accelerata
//

//
// http://192.168.0.15/bag1/server/za.php?layer=ndvi&date=20140612&shp=distretti&debug=true
//

// ts singola data
// http://192.168.1.19/bag2/server/za_x.php?layer=etpwcr&titlePrefix=ETc_weekly_S4-15-01%20%5Bmm%5D%20(20231105)&date=20231105&shp=poligoni&shpTitle=Poligoni&feat=12&idfield=gid&srs=EPSG%3A32633&start=&end=&env=0

// ts tutta la serie
// http://192.168.1.19/bag2/server/za_x.php?layer=etpwcr&titlePrefix=ETc_weekly_S4-15-01%20%5Bmm%5D%20(Tutta%20la%20serie%20temporale)&date=&shp=poligoni&shpTitle=Poligoni&feat=12&idfield=gid&srs=EPSG%3A32633&start=&end=&env=0

// come funziona lo ZA
// 1) se e' una geometria crea uno shape temporaneo in formato GeoJSON
// per ogni data : 
//   2) prende lo shape e lo riproietta nella proiezione del raster destinazione (ogr2ogr)
//   3) converte lo shape in un raster (gdal_rasterize)
//   4) esegue lo zonal-attribute (gdal_za)
//
// NUOVA versione ottimizzata
// le serie temporali DEVONO essere impilate
// usa il nuovo gdal_zamulti*
//

session_start();

require_once('../etc/dbconfig.php');
require_once('find_layer.php');
require_once('gdal.php');
require_once('debug.php');

/*
verifica della incoerenza della geometria dei raster

if ($old['AUTHCODE']!=$new['AUTHCODE'])
	return false;
if ( ($old['SIZEX']!=$new['SIZEX']) || ($old['SIZEY']!=$new['SIZEY']) )
	return false;
if ( ($old['ORIGINX']!=$new['ORIGINX']) || ($old['ORIGINY']!=$new['ORIGINY']) )
	return false;
if ( ($old['PIXELSZX']!=$new['PIXELSZX']) || ($old['PIXELSZY']!=$new['PIXELSZY']) )
	return false;

*/

//
// converte il srcfld in 'objectid' se 1) e' abilitata la traduzione 2) srcfld='id'
//
function txlsrcfld($srcfld) {
global $txlat_objectid;
	$txl = ( isset($txlat_objectid) ? $txlatobjectid : true ); 
	if ($txl && $srcfld=='id')
		$xsrcfld = "objectid";
	else
		$xsrcfld = $srcfld;	
	return $xsrcfld;		
}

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

require_once('build_lib.php');
if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}
$user_id=$_SESSION['id'];

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s = blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users = json_decode($users_s,true);
		if (is_array($datasets=$users[$user_id]["datasets"]))
			$datasets = $users[$user_id]["datasets"][$env];
		else
			$datasets = $users[$user_id]["datasets"];
	}
	else {
		$datasets = "datasets.json";
	}
	$dataset_f = "../etc/$datasets";
	$dataset_s = file_get_contents($dataset_f);
}

$datasets = json_decode($dataset_s,true);

$codepath = "/opt/gdalx";
$zaexe = 'gdal_zamulti_nO3 -fld date';
$extexe = 'ogr_extent';

$at = '-at';		// enable all-touched mode

$zatable = "zaresults";

	$act = ( isset($_REQUEST['act']) ? $_REQUEST['act'] : '' );
	$dbg = ( isset($_REQUEST['debug']) ? $_REQUEST['debug'] : false );
	$timing = ( isset($_REQUEST['timing']) ? $_REQUEST['timing'] : false );
	$stop = ( isset($_REQUEST['stop']) ? $_REQUEST['stop'] : false );

	@$flog = fopen('../log/za.log','w');
	@fwrite($flog,json_encode($_REQUEST) . "\n");
 
	$time0 = time();
	if ($timing || $dbg) {
		echo "<b>START TIME </b> $time0<br>";
	}
	if ($dbg)
		echo "<b>ZATABLE</b> '$zatable'<br>";

	if (isset($_REQUEST['start'])) {			// supporto per data iniziale/data finale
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

	@fwrite($flog,"START '" . $start->format('Y m d') . "' END '" . $end->format('Y m d') ."'\n");

	$jj = time();
	$ii = 0;

	$layer = $_REQUEST['layer']; 							// il raster o la time series su cui calcolare lo ZA
	$datein = ( isset($_REQUEST['date']) ?  $_REQUEST['date'] : '' );	// la data su cui calcolare, se vuota per tutte le date
	$shp = ( isset ($_REQUEST['shp']) ? $_REQUEST['shp'] : '' );		// lo shape su cui calcolare lo ZA
	$feat = ( isset($_REQUEST['feat']) ?  $_REQUEST['feat'] : '' );		// il/i poligoni su cui calcolare lo ZA, se vuoto per tutti i poligoni
	$featv = explode(',',$feat);
	$geom = ( isset($_REQUEST['geom']) ?  $_REQUEST['geom'] : '' );

	if ($dbg) {
		echo "<b>START</b> '" . $start->format('Y m d') . "' <b>END</b> '" . $end->format('Y m d') .  "<br>";
		echo "<b>FEAT</b> " ; var_dump($feat);echo "<br>";
		echo "<b>FEATV</b> " ;var_dump($featv);echo "<br>";
	}

	//$rc = naive_find($datasets,$layer);
	$rc = recursive_find($datasets,$layer);
	$dslayer = $rc[1];

	if ($geom!='') {
		if ($dbg) {
			echo "<b>SAVE_GEOM</b><br>";
		}
		$i = time();
		$geomlayer = "ZG$i";
		$geomshp = "/tmp/ZG$i.json";
		$geomfname = $geomshp;
		$f = fopen($geomfname,"w");
		fwrite($f,$geom);
		fclose($f);
		if ($dbg) {
		@$f = fopen("/home/luigi/ttt/xxx.json","w");
		@fwrite($f,$geom);
		@fclose($f);
		}
	}
	if ($dbg)
		echo "<b>SHP</b> $shp<br>";
	if ($shp!='') {
		//$rc = naive_find($datasets,$shp);
		$rc = recursive_find($datasets,$shp);
		$dsshp= $rc[1];
		// se i risultati dello za sono precalcolati !!!
		$zaontbl =  ( isset($dsshp['references']['precalculated']) ? $dsshp['references']['precalculated'] : false );
		$zatbl = ( $zaontbl ? 'true' : 'false' );
	}
	else {
		$zaontbl = false;
	}
	if ($dbg)
		echo "<b>DSSHP</b> " . (isset($dsshp) ? $dsshp : '<MISSING>' ) . "<br>";
	if ($dslayer['type']=='tsraster') {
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
		echo "<b>RASTER</b> "; var_dump($dslayer);echo "<br>";
		echo "<b>DSSHP</b> "; var_dump($dsshp); echo "<br>";
 		echo "<b>RASTER_REF_TYPE</b> " . $dslayer["references"]["type"] . "<br>"; 
		echo "<b>TSMODE</b> " . ($tsmode?'true':'false') . "<br>";
		echo "<b>DATEX</b> "; var_dump($datex);echo "<br>";
	}

// 		-sql $sql
// 		-l $layername
// 		-where $where
	$OType = "Int32";							// tipo di dato per il raster di mascheratura
	$sql = '';
	if ($geom!='') {							// e' usato da i poligoni temporanei ( disegnati o caricati )
		$mode = 'json';
		$layername = $geomlayer;
		$srcfld = $_REQUEST['idfield'];
		$xsrcfld = $_REQUEST['idfield'];
		//$where = ( $feat=='' ? '' : "-where '$srcfld in ($feat)'" );
		$where = '';
		$OGRsrc = $geomfname;
		$srclayer = '';
		$srclayerx = '';
		$ssrs = ''; // -s_srs ' . $_REQUEST['srs'];
	}
	else {
		$mode = 'shape';
		if (isset($dsshp['references']['type'])&&($dsshp['references']['type']=='postgis')) {
			$layername = $dsshp['references']['datum']; 
			$srcfld = $dsshp['references']['idfield'];
			$xsrcfld = txlsrcfld($srcfld);
			$wwhere = ( $feat=='' ? '' : "$xsrcfld in ($feat)" );
			$where = ( $feat=='' ? '' : "-where '$xsrcfld in ($feat)'" );
			$ogrsql = "-sql 'SELECT * FROM $layername WHERE $wwhere'";
			$OGRsrc = "PG:\"dbname='$dbname' host='$host' port='5432' user='$dbuser' password='$dbpwd'\"";
			$srclayer = "$layername";
			$srclayerx= "-sql 'SELECT * FROM $srclayer WHERE $wwhere'";
			$ssrs = ""; // "-s_srs EPSG:32630";
		}
		else {
			$layername = $dsshp['references']['datum'];
			$srcfld = $dsshp['references']['idfield'];
			$xsrcfld = txlsrcfld($srcfld);
			$where = ( $feat=='' ? '' : "-where '$xsrcfld in ($feat)'" );
			$OGRsrc = "../$datapath/" . $dsshp['references']['datum'] . '.shp';
			$srclayer = "";
			$ssrs = "";
		}
	}

	if ($dbg) {
		echo "<b>DSSHP</b> $mode<br>";
		echo "<b>DSSHP</b> $layername<br>";
		echo "<b>DSSHP</b> $srcfld<br>";
		echo "<b>DSSHP</b> $xsrcfld<br>";
		echo "<b>DSSHP</b> $where<br>";
		echo "<b>DSSHP</b> $OGRsrc<br>";
		echo "<b>DSSHP</b> $srclayer<br>";
		echo "<b>DSSHP</b> $srclayerx<br>";
		echo "<b>DSSHP</b> $ssrs<br>";
	}
	if ($zaontbl) {
		pg_connect($connection);
		$featsql = ( $feat=='' ? true : "gid in ($feat)"); 
	}

	if (isset($dslayer["references"]["type"]) && $dslayer["references"]["type"]=='xyz') {
		if ($dbg) { 
			echo "<b>BOKU MODE</b><br>";
			var_dump($dslayer['references']); echo "<br>";
			echo "<b>DATUM</b> " . $dslayer['references']['datum'] . "<br>";
		}
		$datumza = str_replace('/timeseries','/rasterData',$dslayer['references']['datum']);
		$datumza .= "?srcSrid=3857&encode=stats&scale=real&";
		if (isset($dslayer['references']['daily'])) {
			$datumza .= 'daily=1&';
		}
		if ($dbg) 
			echo "<b>DATUMZA</b> " . $datumza . "<br>";
		$ssrs = '';
//		$cmd = "ogr2ogr -f GeoJSON -a_srs EPSG:3857 -t_srs EPSG:3857 $where /vsistdout $tmpshp $OGRsrc $srclayer";
		$cmd = "ogr2ogr -f GeoJSON -a_srs EPSG:3857 -t_srs EPSG:3857 $ogrsql /vsistdout $tmpshp $OGRsrc";
		if ($dbg) 
			echo "<b>OGR2OGR_A</b> $cmd<br>";
		$res = [];
		exec($cmd,$res);
		$geojsonx = '';
		for($i=0;$i<count($res);$i++)
			$geojsonx .= $res[$i];
//		echo "$geojsonx<br>";
		$geojson = json_decode($geojsonx,true);
//		var_dump($geojson);echo "<br>";
		$features = $geojson['features'];
		if ($dbg) 
			echo "<b>FEAT_NO</b> " . count($features) . "<br>";
		for($i=0;$i<count($features);$i++) {
			if ($dbg) {
				echo "<b>FEAT_P $i</b> ";var_dump($features[$i]);echo "<br>";
				echo "<b>FEAT $i ($xsrcfld)</b> '" . $features[$i]['properties'][$xsrcfld] . "'<br>";
			}
			$gg = $features[$i]['geometry'];
			if ($dbg) 
				echo "<b>FEAT G</b>" . json_encode($gg) . "<br>";
			for($j=0;$j<count($datex);$j++) {
				$dt = substr($datex[$j],0,4) . '-' . substr($datex[$j],4,2) . '-' . substr($datex[$j],6,2);
				$urlx =  $datumza . 'dateFrom=' . $dt . '&dateTo=' . $dt . '&geometry=' . urlencode(json_encode($gg));  
				if ($dbg) 
					echo "<b>QRY </b>" .$urlx . "<br>"; 
	
				if(true) {
					$cmd = "curl -X GET '$urlx'";
					if ($dbg)
						echo "<b>$cmd</b><br>";
					$resc = [];
					$rc = exec($cmd,$resc,$rv);
					if ($dbg) 
						echo "RC $rc RV $rv<br>";
					$rs = '';
					for($k=0;$k<count(resc);$k++)
						$rs .= $resc[$k];
				}
				else {
					$rs = @file_get_contents($urlx);						
				}
				$rsx = json_decode($rs,TRUE);
				if ($dbg) {
					echo "<b>RSX</b> ";var_dump($rsx);echo "<br>";
				}
				if (false || (!$rsx==[]))	{	// filtra via i risultati vuoti, settare a true per re-inserirli
					$rsxx = [
						"date"=>$datex[$j],
						"idx"=> $features[$i]['properties'][$xsrcfld],
						"fld"=> $xsrcfld,
						"count"=>$rsx[0]['count'],
					//	"area"=>'',
						"min"=>$rsx[0]['min'],
						"max"=>$rsx[0]['max'],
						"avg"=>$rsx[0]['mean'],
						"stddev"=>$rsx[0]['stddev']
					];
					$outputv['totaldata']++;
					$outputv['data'][] = $rsxx;
				}
			}
		} 
	}
	else {
		if ($tsmode) {
			if ($zaontbl) {
				foreach($datex as $date) {										// per tutte le date ...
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
			}
			else {
				// serie temporale di raster ( singola data o data multipla )
				$nr = 0;
				$nn = 0;
				$srcrasters = '';
				foreach($datex as $date) {										// per tutte le date ...
					$nn++;
					if ($timing||$dbg)
						echo "<b>PROCESSING (" . $nn . ") " . $date . "</b> " . (time()-$time0) . "<br>";
					$datum = $dslayer['references']['datum'];
					if (strpos('{date}',$datum)===false)
						$srcraster = "../$datapath/" . $datum . $date . '.tif' ;
					else
						$srcraster = "../$datapath/" . str_replace('{date}',$date,$datum);
					$srcrasters .= $srcraster . ' '; 
					if ($nn==1) {
						$srcinfo = gdalinfo($srcraster);
						$SRID = $srcinfo['AUTHCODE'];
						$pxsz = abs($srcinfo['PIXELSZX']) . ' ' . abs($srcinfo['PIXELSZY']);
						$pxszc = abs($srcinfo['PIXELSZX']) . ',' . abs($srcinfo['PIXELSZY']);
					}
					if ($dbg) {
						echo "<b>SRCRASTER</b> '$srcraster'<br>";
						echo "<b>SRCMETA</b> srid: $SRID pixelsize: '$pxsz' '$pxszc'<br>";
						echo "<b>OGRSRC</b> '$OGRsrc'<br>";
					}
					if ($nn==1) {	// il vettoriale va rasterizzato SOLO la prima volta
						if ($dbg)
							echo "<b>RASTERIZE</b><br>";
						$i = time();
						$tmplayer = "ZSH_" . $jj . "_$i";
						$tmpshp = "/tmp/$tmplayer.shp";
						$i++;
						$tmpdst = tempnam("/tmp", "ZA");
						// riproietta lo shape nell proiezione del raster
						$cmd = "ogr2ogr -a_srs EPSG:$SRID -t_srs EPSG:$SRID $ssrs $tmpshp $OGRsrc $srclayerx";
						if ($dbg)
							echo "OGR2OGR_B CMD: $cmd<br>";
						$rrx = array();
						@fwrite($flog,"$cmd\n");
						exec($cmd,$rrx);
						if ($dbg) {
							echo "OGR2OGR_B OUT: ";var_dump($rrx);echo "<br>";
						}
						// estrae il bounding box del vettoriale
						$cmd = "$codepath/$extexe -tr $pxszc $tmpshp";
						if ($dbg) 
							echo "OGR_EXTENT: $cmd<br>"; 
						$rrx = array();
						@fwrite($flog,"$cmd\n");
						exec($cmd,$rrx);
						$bbx = $rrx[3];
						$bbxs =explode(' ',$bbx);
						// -te <xmin> <ymin> <xmax> <ymax> -tr <xres> <yres>
						$tex = "$bbxs[1] $bbxs[3] $bbxs[2] $bbxs[4]";
						if ($dbg) {
							echo "OGR_EXTENT OUT: ";var_dump($rrx);echo "<br>";
							echo "BB : $rrx[2]<br>";
							echo "BBX: $bbx<br>"; 
							echo "TEX: $tex<br>";
						}
						// rasterizza lo shape 
						//NON PIU' FATTO SOPRA $xsrcfld = txlsrcfld($srcfld);
						$cmd = "gdal_rasterize $at -a $xsrcfld $where -l $tmplayer -a_srs EPSG:$SRID -a_nodata -99999 -init -99999 -te $tex -tr $pxsz -ot $OType $tmpshp $tmpdst";	
						@fwrite($flog,"$cmd\n");
						if ($dbg)
							echo "GDAL_RASTERIZE CMD: $cmd<br>";
						$rrx = array();
						exec($cmd,$rrx);
						if ($dbg) {
							$fsz = filesize($tmpdst);
							echo "GDAL_RASTERIZE OUT: FSZ $fsz , ";var_dump($rrx);echo "<br>";
						}
						chmod($tmpdst,0755);
					}
				}
				// esegue lo zonal statistics
				@fwrite($flog,"$tmpdst\n");
				$cmd = "$codepath/$zaexe -jj -s -z $tmpdst $srcrasters";
				@fwrite($flog,"$cmd\n");
				if ($dbg)
					echo "GDAL_ZA CMD: $cmd<br>";
				$res = array();
				$rc = exec($cmd,$res);
				$sx = '';				// raccoglie l'output lo concatena e lo decodifica
				foreach($res as $v)
					$sx .= $v;
				$sx = str_replace('nan','0',$sx);
				$outputv = json_decode($sx,true);
				if ($dbg) {
					echo "GDAL_ZA OUT: " . json_encode($outputv) . "<br>";
				}
				
				if ($outputv['success']==true) {
					if ($dbg) 
						echo "SUCCESS<br>";
					for($i=0;$i<count($outputv['data']);$i++) {
						$dti = $outputv['data'][$i]['date'];
						$outputv['data'][$i]['date'] = $datex[$dti];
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
		else {
			// raster singolo
			$srcraster = "../$datapath/" . $dslayer['references']['datum'];
			if($dbg) echo "SOURCE: $srcraster<br/>";
			$srcinfo = gdalinfo($srcraster);
			$SRID = $srcinfo['AUTHCODE'];
			$pxsz = abs($srcinfo['PIXELSZX']) . ' ' . abs($srcinfo['PIXELSZY']);

			if ($dbg) {
				echo "SRCRASTER '$srcraster'<br>";
				echo "SRCMETA srid: $SRID pixelsize $pxsz<br>";
				echo "OGRSRC '$OGRsrc'<br>";
			}
			if ($zaontbl) {
				$sql = "SELECT gid as idx,min,max,avg,stddev,count,area FROM $zatable WHERE vector='$shp' AND raster='$layer' AND $featsql AND data='$date' ORDER BY gid";
				if ($dbg)
					echo "SQL: $sql<br>";
				$res = pg_query($sql);
				while( $r1=pg_fetch_assoc($res) ) {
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
			//	$i = time();
				$tmplayer = "ZSH_" . $jj . "_$i";
				$tmpshp = "/tmp/$tmplayer.shp";
				$i++;
				$tmpdst = tempnam("/tmp", "ZA");
				// riproietta lo shape nell proiezione del raster
				$cmd = "ogr2ogr -a_srs EPSG:$SRID -t_srs EPSG:$SRID $ssrs $tmpshp $OGRsrc $srclayerx";
				if ($dbg)
					echo "OGR2OGR_C CMD: $cmd<br>";
				exec($cmd);
				// rasterizza lo shape 
				$cmd = "gdal_rasterize $at -a $srcfld $where -l $tmplayer -a_srs EPSG:$SRID -a_nodata -99999 -init -99999 -tr $pxsz -ot $OType $tmpshp $tmpdst";	
				if ($dbg)
					echo "GDAL_RASTERIZE CMD: $cmd<br>";
				exec($cmd);

				// esegue lo zonal statistics
				$cmd = "$codepath/gdal_za -jj -s -z $tmpdst $srcraster";
				@fwrite($flog,"$cmd\n");
				if ($dbg)
					echo "GDAL_ZA CMD: $cmd<br>";
				$res = array();
				$rc = exec($cmd,$res);
				$sx = '';				// raccoglie l'output lo concatena e lo decodifica
				foreach($res as $v)
					$sx .= $v;
				$sj = json_decode($sx,true);
	
				if ($sj['success']==true) {
					$r = $sj['data'];
					foreach($r as $r1) {
						if (in_array($r1['idx'],$featv)) {
							foreach($r1 as $idx=>$v) {
								$r2[$idx] = $v;
							}
							$outputv['data'][] = $r2;
							$outputv['totaldata']++;
						}
					}
				}
				else {
				}
//				unlink($tmpdst);
			}
		}
	}

	if ($timing||$dbg)
		echo "<b>END TIME</b> ". (time()-$time0) . "<br>";
	if ($dbg)
		var_dump($outputv);
	$outputv['totaldata'] = $outputv['totalcount'];
	$outputv['success'] = true;
	$outputv['mode'] = $mode;
	$outputv['ontbl'] = $zaontbl;
	$outputv['rasters'] = $nn;
	$outputv['rasterize'] = $nr;

	echo json_encode($outputv);

?>
