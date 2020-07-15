<?php
/*
 * graph.php
 *
 * Copyright 2012 Luigi Marotta & Marco Colandrea@ariespace s.r.l <luigi.marotta@ariespace.com>
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston,
 * MA 02110-1301, USA.
 *
 *
 */

 /**************************************************************
 * estrazione dei dati da una timseries per i grafici
 * act string non usato
 * layer string
 * x number x coordinate
 * y number y coordinate
 * srs string projection
 **************************************************************/

/*

http://192.168.0.20/bag2/server/graph.php?layer=combo&x=-529555.731959701&y=5151244.210194598&srs=EPSG%3A3857&pixels=0&start=&end=&debug=true

*/

session_start();
require_once('../etc/dbconfig.php');
require_once('debug.php');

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

$extraparm = ''; // "[-l_srs srs_def] [-geoloc] [-wgs84]";

$def_highspeed = true;
//$show_time = true;

	if (isset($_REQUEST['act']))
		$act = $_REQUEST['act'];
	else
		$act = '';
	if (isset($_REQUEST['highspeed'])) {
		if ($_REQUEST['highspeed']=='true' || $_REQUEST['highspeed']==1)
			$highspeed = true;
		else
			$highspeed = false;
	}
	else {
		$highspeed = $def_highspeed;
	}
	//echo "highspeed " . ( $highspeed ? 'true' : 'false' ) . "<br>";

	if (isset($_REQUEST['debug']))
		$dbg = $_REQUEST['debug'];
	else
		$dbg = false;
	if ($dbg)
		echo "DEBUG<br>";
	if ($dbg) {
		echo "<b>_REQUEST</b> ";var_dump($_REQUEST);echo "<br>";
		echo "DATASET_F $dataset_f<br>";
		echo "DATASET_S $dataset_s<br>";
		echo "<b>DATASETS</b> ";var_dump($datasets);echo "<br>";
		echo "DATASET_ERR $datasets_err $datasets_errmsg<br>";
	}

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

//	$start = new DateTime("2014-07-05");
//	$teststart=false;
//	$end = new DateTime("2014-11-17");
//	$testend=false;

	$layer = $_REQUEST['layer']; 	//'ndvi';
	if ($dbg)
		echo "LAYER: $layer<br>";
	if ($layer=='cwrDec' || $layer=='etpDec')	// PEZZOTTONE PER CARLO
		$scale = 1.0; // .408;
	else
		$scale = 1.0;

	$x = $_REQUEST['x'];			// 1000;
	$y = $_REQUEST['y'];			// 1030;
	if (isset($_REQUEST['srs'])) {
		$srs = $_REQUEST['srs'];
		$extraparm = "-l_srs $srs";
		if ($dbg)
			echo "<b>SRS</b> $srs<br>";
	}
	else {
		if ($dbg)
			echo "<b>SRS</b> UNSET<br>";
	}
	// numero dei pixel d'intorno ( solo per raster tif )
	$pixels = (isset($_REQUEST['pixels']) ?  $_REQUEST['pixels'] : 0);
	switch($pixels) {
	case -1:
		$pixels = '-9';
	break;
	case 0:
		$pixels = '';
	break;
	case 1:
		$pixels = '-9';
	break;
	case 2:
		$pixels = '-25';
	break;
	default:
		$pixels = '';
	break;
	}

	for($i=0;$i<count($datasets);$i++) {
		foreach($datasets[$i]['items'] as $ds) {
			if ($ds['name']==$layer) {
				if ($dbg)
					echo "match<br>";
				$dataset = $ds;
			}
		}
	}

	if ($dbg) {
		echo "<b>DATASET</b> ";var_dump($dataset);echo "<br>";
	}

	if ($highspeed) {
		if ($dbg) {
			echo "<b>HIGH SPEED MODE</b><br>";
		}
		$starttime = microtime(true);
		$dates = $dataset['date'];
		if (isset($dataset['graphParams'])) {
			for($i=0;$i<count($dataset['graphParams']['charts']);$i++) {
				if ($dbg) {
					echo "<b>-" . $dataset['graphParams']['charts'][$i]['layer'] . "-</b><br>";
				}
				$ll = $dataset['graphParams']['charts'][$i]['layer'];
				for($j=0;$j<count($datasets);$j++) {
					foreach($datasets[$j]['items'] as $ds) {
						if ($ds['name']==$ll) {
							if ($dbg)
								echo "match<br>";
							$subds = $ds;
						}
					}
				}
				$bn = $subds['references']['datum'];
				if ($dbg)
					echo "<b>--" . $bn . "--</b><br>";
	
				$basename[] = $bn;
				$baselayers[] = $ll;
				$basedates[] = $subds['date'];
			}
			if ($dbg) {
				for($i=0;$i<count($basename);$i++)
					echo "<b>---$basename[$i],$baselayers[$i]---</b><br>";
			}
		}
		else {
			$basename = $dataset['references']['datum'];
		}
		if (isset($dataset['references']['type']) && $dataset['references']['type']=='rasdaman') {
			if ($dbg) {
				echo "<b>RASDAMAN MODE</b><br>";
			}
			if (is_array($basename)) {			// DA COMPLETARE
				$basenames = $basename;
				$result = '[';
				foreach($basenames as $basename) {
					$result .= '[';
					$comma = '';
				}
				$result = substr($result,0,-1);	// remove last comma!
				$result .= ']';
			}
			else {
				if ($dbg) {
					$sf = ($start!='' ?  $start->format("Y-m-d") : 'unset');
					$ef = ($end!='' ? $end->format("Y-m-d") : 'unset' );
					echo "--- datelimit $sf, $ef<br>";
				}
				foreach($dates as $dt) {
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
					if ($ok) {
						if ($dbg) { echo "--- adding $dt <br>";}
						$xdates[] = $dt;
					}
					else {
						if ($dbg) { echo "--- skipping $dt by date <br>";}
					}
				}
				$srsx = explode(':',$srs);
				$crs = $srsx[1];
				$bs = $dataset['references']['geoserverurlsrv'];
				$result = '[';
				$comma = '';
				foreach($xdates as $xdt) {
					$time = substr($xdt,0,4) . '-' . substr($xdt,4,2) . '-' . substr($xdt,6,2);
					if ($layer=='EU_IMP_3035') {
						$subset = "X($y,$y)&subset=Y($x,$x)";
					}
					else {	
						$subset = "Lon($y,$y)&subset=Lat($x,$x)";
					}
					$url = "$bs?&service=WCS&version=2.0.1&request=GetCoverage&coverageId=$layer&subset=ansi(%22$time%22)&subset=$subset&subsettingCrs=$crsserver/$crs&format=text/csv";
					if ($dbg)
						echo "<b>url $xdt $time</b> $url<br>";
						$rs = @file_get_contents($url);						// MC skippa eventuali errori di rasdaman
						if ($dbg)
							echo "<b>RS</b> '$rs'</br>";	
						$rr = str_replace('{','',str_replace('}','',$rs));
						if($dbg)
							echo "<b>RES</b> '$rr'</br>";
					if ($rr=='') {											//MC patcha l'output se vuoto metti 0
						if($dbg)
							echo "<b>PATCH_RR</b></br>";
						$rr = 0;
					}
					$result .= $comma.'{"date":' . "\"$xdt\"" . ',"value":' . $rr . '}';
					$comma = ',';

				}
				$result .= ']';
			}
// $url = "$bs?&service=WCS&version=2.0.1&request=GetCoverage&coverageId=$covx[0]&subset=ansi(%22$time%22)&subset=Lon($x,$x)&subset=Lat($y,$y)&subsettingCrs=http://www.opengis.net/def/crs/EPSG/0/$crs&format=text/csv";
// http://143.225.214.167:9282/landsupport/server/graph.php?layer=EU_IMP&x=923318.6945136525&y=5798864.098312154&srs=EPSG%3A3857&pixels=0&start=&end=
		}
		else {
			if ($dbg) {
				echo "<b>TIF MODE</b><br>";
				if (is_array($basename)) {
					echo "BASENAME ARRAY<br>";
					foreach($basename as $bn) {
						echo "..$bn<br>";
					}
				}
				else {
					echo "BASENAME SINGLE<br>";
						echo "..$basename<br>";
				}
			}
			if (is_array($basename)) {			// DA COMPLETARE
				if ($dbg) {
					$sf = ($start!='' ?  $start->format("Y-m-d") : 'unset');
					$ef = ($end!='' ? $end->format("Y-m-d") : 'unset' );
					echo "--- datelimit $sf, $ef<br>";
				}
				$basenames = $basename;
				$result = '{';
				for($u=0;$u<count($basenames);$u++) {
					$basename = $basenames[$u];
					$dates = $basedates[$u];
					$result .= "\"$baselayers[$u]\":";
					$srcfile1 = tempnam("/tmp", "DAT");
					$f1 = fopen($srcfile1,"w");
					$xdates = array();
					foreach($dates as $dt) {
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
						if ($ok) {
							if ($dbg) { echo "--- adding ../$datapath/$basename$dt.tif <br>";}
							fwrite($f1,"../$datapath/$basename$dt.tif\n");
							$xdates[] = $dt;
						}
						else {
							if ($dbg) { echo "--- skipping ../$datapath/$basename$dt.tif by date <br>";}
						}
					}
					fclose($f1);
					if ($dbg) {
						echo "--- srcfile dump<br>";
						readfile($srcfile1);
						echo "<br>";
					}
					$cmd = "/opt/gdalx/gdallocationinfoex -valonly $pixels $extraparm -f $srcfile1 $x $y";
					$res = array();
					exec($cmd,$res);
					if ($dbg) { echo "--- $cmd<br>";var_dump($res);echo "<br>";}

					$result .= '[';
					$comma = '';
					for($i=0;$i<count($xdates);$i++) {
						$dt = $xdates[$i];
						if ($res[$i]=='')
							$rr = 'null';
						else
							$rr = $scale * ( isset($res[$i]) ? $res[$i] : 0 );
						$result .= $comma . '[' . "\"$dt\"" . ',' . $rr . ']';
						$comma = ',';
					}
					$result .= '],';
				}
				$result = substr($result,0,-1);
				$result .= '}';
			}
			else {
				if ($dbg) {
					$sf = ($start!='' ?  $start->format("Y-m-d") : 'unset');
					$ef = ($end!='' ? $end->format("Y-m-d") : 'unset' );
					echo "--- datelimit $sf, $ef<br>";
				}
				$srcfile1 = tempnam("/tmp", "DAT");
				$f1 = fopen($srcfile1,"w");
				foreach($dates as $dt) {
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
					if ($ok) {
						if ($dbg) { echo "--- adding ../$datapath/$basename$dt.tif <br>";}
						fwrite($f1,"../$datapath/$basename$dt.tif\n");
						$xdates[] = $dt;
					}
					else {
						if ($dbg) { echo "--- skipping ../$datapath/$basename$dt.tif by date <br>";}
					}
				}
				fclose($f1);
				chmod($srcfile1,0644);
				if ($dbg) {
					echo "--- srcfile '$srcfile1'dump<br>";
					readfile($srcfile1);
					echo "<br>";
				}
				$cmd = "/opt/gdalx/gdallocationinfoex -valonly $pixels $extraparm -f $srcfile1 $x $y";
				//$cmd = "cat $srcfile1";
				$cmdreply = exec($cmd,$res,$cmdrc);
				if ($dbg) { echo "--- CMD '$cmd'<br>";echo "--- CMDRC '$cmdrc'<br>--- CMDREPLY '$cmdreply'<br>";echo "--- RESDUMP<br>";var_dump($res);echo "<br>";}
				$result = '[';
				$comma = '';
				for($i=0;$i<count($xdates);$i++) {
					$dt = $xdates[$i];
					if ($res[$i]=='')
						$rr = 'null';
					else
						$rr = $scale * ( isset($res[$i]) ? $res[$i] : 0 );
					$result .= $comma.'{"date":' . "\"$dt\"" . ',"value":' . $rr . '}';
					$comma = ',';
				}
				$result .= ']';
			}
		}
		$endtime = microtime(true);
		if ($show_time)
			echo "time elapsed " . ($endtime-$starttime) . "<br>";
	}
	else {
		if ($dbg) {
			echo "<b>LOW SPEED MODE</b><br>";
		}
		$starttime = microtime(true);
		$dates = $dataset['date'];
		$basename = $dataset['references']['datum'];
		if (is_array($basename)) {
			if ($dbg) {
				echo "<b>MULTIPLE LAYER</b><br>";
			}
			// multiple layer evaluation DA TESTARE E METTERE A PUNTO
			$basenames = $basename;
			$result = '[';
			foreach($basenames as $basename) {
				$result .= '[';
				$comma = '';
				foreach($dates as $dt) {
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
					if ($ok) {
						$srcfile = "../$datapath/$basename$dt.tif";
						$cmd = "/opt/gdalx/gdallocationinfoex -valonly $pixels $extraparm $srcfile $x $y";
						$res = array();
						exec($cmd,$res);
						if ($dbg) { echo "--- $cmd<br>";var_dump($res);echo "<br>";}
						if ($res[0]=='')
							$rr = 'null';
						else
							$rr = $scale * ( isset($res[0]) ? $res[0] : 0 );
						$result .= $comma.'{"date":' . "\"$dt\"" . ',"value":' . $rr . '}';
						$comma = ',';
					}
				}
				$result .= '],';
			}
			$result = substr($result,0,-1);	// remove last comma!
			$result .= ']';
		}
		else {
			if ($dbg) {
				echo "<b>SINGLE LAYER</b><br>";
			}
			// single layer evaluation
			$result = '[';
			$comma = '';
			foreach($dates as $dt) {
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
				if ($ok) {
					$srcfile = "../$datapath/$basename$dt.tif";
					$cmd = "/opt/gdalx/gdallocationinfoex -valonly $pixels $extraparm $srcfile $x $y";
					$res = array();
					exec($cmd,$res);
					if ($dbg) { echo "--- $cmd<br>";var_dump($res);echo "<br>";}
					if ($res[0]=='')
						$rr = 'null';
					else
						$rr = $scale * ( isset($res[0]) ? $res[0] : 0 );
					$result .= $comma.'{"date":' . "\"$dt\"" . ',"value":' . $rr . '}';
					$comma = ',';
				}
			}
			$result .= ']';
		}
		$endtime = microtime(true);
		if ($show_time)
			echo "time elapsed " . ($endtime-$starttime) . "<br>";
	}
	echo $result;
?>
