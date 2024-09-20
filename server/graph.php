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

http://192.168.0.20/bag2/server/graph.php?layer=meteo_tsr_r_t2&x=1750166.6666666667&y=4897500&srs=EPSG:3857&pixels=0&start&end
http://meteo:meteo1@192.168.0.20/bag2/server/graph.php?layer=meteo_tsr_r_t2&x=1750166.6666666667&y=4897500&srs=EPSG:3857&pixels=0&start&end
*/

session_start();
require_once('../etc/dbconfig.php');
include_once('../etc/builduser.php');
require_once('find_layer.php');
require_once('debug.php');

global $connection;

function YYYYMMDD_to_($d) {
	return substr($d,0,4) . '-' . substr($d,4,2) . '-' . substr($d,6,2);
}
require_once('build_lib.php');
if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}

if (isset($_SESSION['id'])) {
	$user_id=$_SESSION['id'];
//	echo "USER_ID $user_id<br>\n";
//	exit(0);
}
else {
	echo "NO USER_ID<br>\n";
	echo "AUTH U/P $_SERVER[PHP_AUTH_USER] $_SERVER[PHP_AUTH_PW]<br>\n";
	$un = (isset($_SERVER['PHP_AUTH_USER']) ? $_SERVER['PHP_AUTH_USER'] : null);
	$pswd = (isset($_SERVER['PHP_AUTH_PW']) ? $_SERVER['PHP_AUTH_PW'] : null);

	if($users_from_db){
		$id = check_user($un,$pswd);
		if($id<0){
			$result=false;
		}
		else {
			$result=true;
            if (is_array($id)) {
                $uid = $id['id'];
            }
            else {
                $uid = $id;
            }
			$_SESSION['id']=$uid;
		}
	}
	else if (file_exists('../etc/users.json')) {
		$users_s = file_get_contents('../etc/users.json',true);
		$users = json_decode ($users_s,true);
		$result = false;
		for($i=0;$i<count($users);$i++) {
			if ($users[$i]['name']==$un) {
				$result = ($users[$i]['password']==$pswd);
				if($result){
					$_SESSION['id']=$i;
				}
			}
		}
	}
	else {
		$result = (( $un == $login) && ($pswd == $password)) ? true : false;
	}
	$user_id=$_SESSION['id'];
//	echo "USER_ID $user_id<br>\n";
//	exit(0);
}

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_f = "<BLDDATASETS>";
	$dataset_s= blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users = json_decode($users_s,true);
		if (is_array($users[$user_id]["datasets"]))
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
$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();

$extraparm = ''; // "[-l_srs srs_def] [-geoloc] [-wgs84]";

$def_highspeed = true;
$show_time = false;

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

	// per il  ncWMS
	$c_i = $_REQUEST['i'];
	$c_j = $_REQUEST['j'];
	$c_w = $_REQUEST['w'];
	$c_h = $_REQUEST['h'];
	$c_bb = str_replace(['[',']'],['',''],$_REQUEST['bbox']);
	$c_bbx = explode(',',$c_bb);
	$c_minx = floatval($c_bbx[0]);
	$c_miny = floatval($c_bbx[1]);
	$c_maxx = floatval($c_bbx[2]);
	$c_maxy = floatval($c_bbx[3]);

	if ($dbg) {
		echo "<b>C:</b> $x $y $c_i $c_j $c_w $c_h $c_bb<br>";
		echo "<b>C:</b> $c_minx $c_miny $c_maxx $c_maxy<br>";
		$xx = $c_minx+$c_i*($c_maxx-$c_minx)/$c_w;
		$yy = $c_miny+($c_h-$c_j)*($c_maxy-$c_miny)/$c_h;
		echo "<b>C:</b> $xx $yy<br>";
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

	$rc = recursive_find($datasets,$layer);
	$dataset = $rc[1]; 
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
					echo "<b>LAYER $i </b> " . $dataset['graphParams']['charts'][$i]['layer'] . "<br>";
				}
				$ll = $dataset['graphParams']['charts'][$i]['layer'];
				$rc = recursive_find($datasets,$ll);
				$subds = $rc[1];
				$bn = $subds['references']['datum'];
				if ($dbg)
					echo "<b>DATUM $i </b>" . $bn . "<br>";

				$basename[] = $bn;
				$baselayers[] = $ll;
				$basedates[] = $subds['date'];
				$basereftype[] = $subds['references']['type'];
				$baseds[] = $subds;

			}
			if ($dbg) {
				for($i=0;$i<count($basename);$i++)
					echo "<b>LAYER/NAME/TYPE </b>$baselayers[$i],$basename[$i],$basereftype[$i]<br>";
			}
		}
		else {
			$basename = $dataset['references']['datum'];
		}
		if (isset($dataset['references']['type']) && $dataset['references']['type']=='xyz') {
/*
{
	"name":"boku_ndvi_",
	"title":"NDVI Boku XYZ",
	"type":"tsraster",
	"menu":[],
	"tools":["timetools","info","infoT"],
	"date":[
		"20190302","20190304","20190307","20190309","20190314",
		"20190317","20190319","20190327","20190401","20190403",
		"20190406","20190408","20190411","20190413","20190416",
		"20190418","20190426","20190428","20190503","20190506",
		"20190508","20190511","20190513","20190516","20190518",
		"20190523","20190526","20190528","20190531","20190602",
		"20190605","20190607","20190615","20190617","20190620",
		"20190622","20190625","20190627","20190630","20190702",
		"20190705","20190710","20190715","20190720","20190722",
		"20190730","20190801","20190804","20190806","20190809",
		"20190811","20190814","20190816","20190819","20190821",
		"20190824","20190826","20190829","20190831","20190903",
		"20190905","20190908","20190910","20190913","20190915",
		"20190918","20190920","20190923","20190925","20190928",
		"20190930","20191003","20191008","20191010","20191013",
		"20191015","20191018","20191020","20191023","20191028",
		"20191104","20191107","20191109","20191112","20191114",
		"20191117","20191119","20191122","20191124","20191127",
		"20191129","20191202","20191204","20191207","20191209",
		"20191212","20191214","20191217","20191219","20191222",
		"20191224","20191227","20200101","20200103","20200108",
		"20200111","20200113","20200116","20200118","20200121",
		"20200126","20200131","20200202","20200205","20200210",
		"20200212","20200215","20200217","20200220","20200222",
		"20200225","20200227","20200301","20200306","20200308",
		"20200311","20200313","20200316","20200318","20200321",
		"20200323","20200326","20200328","20200331","20200402",
		"20200405","20200410","20200412","20200415","20200417",
		"20200422","20200425","20200427","20200430","20200505",
		"20200510","20200512","20200515","20200517","20200520",
		"20200522","20200525","20200530","20200601","20200604",
		"20200606","20200609","20200611","20200614","20200621",
		"20200624","20200626","20200629","20200701","20200704",
		"20200706","20200709","20200714","20200716","20200719",
		"20200721","20200724","20200726","20200729","20200731",
		"20200803","20200805","20200810","20200813","20200818",
		"20200820","20200823","20200825"
	],
	"visibility":false,
	"default":true,
	"references":{
		"type":"xyz",
		"geoserverurl":"https:\/\/ivfl-arc.boku.ac.at\/api\/type\/ndvi\/date\/{date}\/xyz\/{x}_{y}_{z}",
		"geoserver":"",
		"datum":"https://ivfl-arc.boku.ac.at/api/type/ndvi/timeseries",
		"styleUrl":"https:\/\/ivfl-arc.boku.ac.at\/api\/type\/ndvi\/legend?fontColor=black&height=100&width=25&fontSize=12"
	},
	"chart":"column",
	"bounds":[0,1]
}

*/

			if ($dbg) {
				echo "<b>XYZ(BOKU) MODE</b><br>";
			}
			$scalef = .001;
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
				if(true) {
					$resfld = 'value'; // ERA 20230613 :'mean';
					$xdates = [];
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
							$xres[$dt] = null;
						}
						else {
							if ($dbg) { echo "--- skipping $dt by date <br>";}
						}
					}
					if($dbg) {
						echo "--- count " . count($dates) . ' ' . count($xdates) . "<br>";
						echo "--- range " . $xdates[0] . ' ' . $xdates[count($xdates)-1] . "<br>";
					}
					$srsx = explode(':',$srs);
					$crs = $srsx[1];
					$bs = $basename;
					$gg = '{"type":"Point","coordinates":[' . $x . ',' . $y . ']}';
					if ($dbg)
						echo "<b>BS</b> $bs<br>";
					$times = substr($xdates[0],0,4) . '-' . substr($xdates[0],4,2) . '-' . substr($xdates[0],6,2);
					$timee = substr($xdates[count($xdates)-1],0,4) . '-' . substr($xdates[count($xdates)-1],4,2) . '-' . substr($xdates[count($xdates)-1],6,2);
					$url = "$bs?dateTo=$timee&dateFrom=$times&srcSrid=$crs&srid=$crs&geometry=$gg";
					if (isset($dataset['references']['daily'])) {
						$url .= '&daily=1';
					}
					if ($dbg)
						echo "<b>$url</b><br>";
					$urlx = str_replace([ '{','}','[',']' ],['%7b','%7d','%5b','%5d'], $url);
					if(true) {
						$cmd = "curl -X GET '$urlx'";
						if ($dbg)
							echo "<b>$cmd</b><br>";
						$resc = [];
						$rc = exec($cmd,$resc,$rv);
						if ($dbg) 
							echo "RC $rc RV $rv<br>";
						$rs = '';
						for($i=0;$i<count(resc);$i++)
							$rs .= $resc[$i];
					}
					else {
						$rs = @file_get_contents($urlx);						
					}
					$rsx = json_decode($rs,TRUE);
					if ($dbg) {
						echo "<b>RS</b> '$rs'</br>";
						echo "<b>RSX</b>";var_dump($rsx);echo "</br>";
					}
					for($i=0;$i<count($rsx);$i++) {
						$dd = str_replace('-','',$rsx[$i]['date']);
						if($dbg)
							echo $rsx[$i]['date'] . ' ' . $dd . "<br>";
 						$xres[$dd] = $rsx[$i]['raster'][0][$resfld];	// ERA 20230613: $rsx[$i][$resfld]
					}
					for($i=0;$i<count($xdates);$i++) {
						$res[] = [ 'date'=>$xdates[$i],'value'=>$xres[$xdates[$i]] ];
					}
					$result = json_encode($res);
				}
				else {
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
					$bs = $basename;
					if ($dbg)
						echo "<b>BS</b> $bs<br>";
					$result = '[';
					$comma = '';
					$gg = '{"type":"Point","coordinates":[' . $x . ',' . $y . ']}';
					$nnc = 0;
					foreach($xdates as $xdt) {
						$time = substr($xdt,0,4) . '-' . substr($xdt,4,2) . '-' . substr($xdt,6,2);
						$url = "$bs?date=$time&dateFrom=$time&srcSrid=$crs&srid=$crs&geometry=$gg";
						if ($dbg)
							echo "<b>$url</b><br>";
//						$rr = 0.4;
//						if ($nnc<20) {
							$rs = @file_get_contents($url);						// MC skippa eventuali errori di rasdaman
							if ($dbg)
								echo "<b>RS</b> '$rs'</br>";
							$rsx = json_decode($rs,true);
							if ($dbg) {
								var_dump($rsx);echo '<br>';
							}
							if (isset($rsx[0]['mean']))
								if ($rsx[0]['mean']==null)
									$rr = 'null';
								else
									$rr = $rsx[0]['mean'] /* *$scalef */ ;
							else 	
								$rr = 'null';
//							$nnc++;
//						}
						$result .= $comma.'{"date":' . "\"$xdt\"" . ',"value":' . $rr . '}';
						$comma = ',';
					}
					$result .= ']';
				}
			}
		}
		else if (isset($dataset['references']['type']) && $dataset['references']['type']=='rasdaman') {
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
		else if (isset($dataset['references']['type']) && $dataset['references']['type']=='postgis') {
			$x = $_REQUEST['x'];
			$y = $_REQUEST['y'];
			$srid = explode(':',$_REQUEST['srs'])[1];
			if ($dbg) {
				echo "<b>POSTGIS MODE</b><br>";
			}

			$pp = "st_makepoint($x,$y),$srid)";
			$sql = str_replace('%pp%',$pp,$dataset['references']['datum']);
			$sql .= " ORDER BY date";
			$myhost = $host;
			if (isset($dataset['references']['datumdb'])) {
				$dbnamex = $dataset['references']['datumdb'];
				$dbnamey = explode('@',$dbnamex);
				$dbname = $dbnamey[0];
				if (count($dbnamey)>1) {
					$myhost = $dbnamey[1];
				}
				$ccx = "host=$myhost port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
			}
			else {
				$ccx = $connection;
			}
			if ($dbg) {
				echo "<b>HOST</b> $myhost<br>";
				echo "<b>DB</b> $dbname<br>"; 
				echo "<b>CCX</b> $ccx<br>";
				echo "<b>SQL</b> $sql<br>";
			}
			$conn = pg_connect($ccx);
			$res = pg_query($conn,$sql);
			if ($dbg) {
				echo "<b>SQL_NO</b> " . pg_num_rows($res) . "<br>";
				echo "<b>DATE_NO</b> " . count($dataset['date']) . "<br>";
			}
			$result = '[';
			$comma = '';
			if(pg_num_rows($res)>0) {
				while($r = pg_fetch_assoc($res)) {
					$dt = $r['date'];
					if (in_array($dt,$dataset['date'])) {
						$rr = $r['v'];
						$result .= $comma . '{"date":' . "\"$dt\"" . ',"value":' . $rr . '}'; 
						$comma = ',';
					}
				}
			}
			else {
				foreach($dates as $dt) {
					if ($dbg) {
						echo "$dt<br>";
					}
					$rr = 'null';
					$result .= $comma . '{"date":' . "\"$dt\"" . ',"value":' . $rr . '}'; 
					$comma = ',';
				}
			}
			$result .= ']';

		}
		else {
			$ncp = strpos($basename,"ncWMS://");
			if ($ncp===0) {
				$datum = substr($basename,strlen("ncWMS://"));
				$gsurl = $dataset['references']['geoserverurlsrv'];
				if ($dbg) {
					echo "<b>ncWMS MODE</b> $datum @ $gsurl<br>";
				}
				$dates = $dataset['date'];
				$xdates = [];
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
						$xres[$dt] = null;
					}
					else {
						if ($dbg) { echo "--- skipping $dt by date <br>";}
					}
				}
				if (count($xdates)>0) {
					$sst = YYYYMMDD_to_($xdates[0]);
					$sen = YYYYMMDD_to_($xdates[count($xdates)-1]);
					$url = sprintf("%s?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetTimeSeries&FORMAT=image/jpeg&TIME=%sT00:00:00.000Z/%sT00:00:00.000Z&QUERY_LAYERS=%s&STYLES&LAYERS=%s&INFO_FORMAT=text/csv&FEATURE_COUNT=1000&X=%d&Y=%d&SRS=%s&WIDTH=%d&HEIGHT=%s&BBOX=%s",
						$gsurl,$sst,$sen,$datum,$datum,$c_i,$c_j,$srs,$c_w,$c_h,$c_bb);
					if ($dbg) {
						echo "<b>DATE</b> " . count($xdates) . " " . $xdates[0] . " " . $xdates[count($dates)-1] . "<br>"; 
						echo "<b>DATE</b> $sst $sen<br>";
						echo "<b>URL</b> $url<br>";
					}
					$res = file($url,FILE_IGNORE_NEW_LINES);
					if ($dbg) {
						echo "<b>RES_C</b> " . count($res) ."<br>";
					}
					$result = '[';
					$comma = '';
					for($i=3;$i<count($res);$i++) {
						$ln = explode(',',$res[$i]);
						$dtx = str_replace('-','',substr($ln[0],0,10));
						$vvx = $ln[1];
						if ($vvx=='')
							$rr = 'null';
						else
							$rr = $vvx;
						$result .= $comma.'{"date":' . "\"$dtx\"" . ',"value":' . $rr . '}';
						$comma = ',';
					}
					$result .= ']';
				}
				else {
					$result = '[]';
				}
			}
			else {
				if ($dbg) {
					echo "<b>TIF MODE</b><br>";
					if (is_array($basename)) {
						echo "<b>BASENAME ARRAY:</b> count=" . count($basename) . "<br>";
						foreach($basename as $idx=>$bn) {
							echo "<b>.. $idx</b> $bn<br>";
						}
					}
					else {
						echo "<b>BASENAME SINGLE</b><br>";
							echo ".. $basename<br>";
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
						$reftype = $basereftype[$u];
						$dates = $basedates[$u];
						if ($dbg) {
							echo "<b>DOING</b> ($reftype) $basename(" . count($dates) . ")<br>";
						}
						$result .= "\"$baselayers[$u]\":";
						if ($reftype=='postgis') {
							if ($dbg) {
								echo "<b>MASTER</b> " . $dataset['name'] . ' - ' . $dataset['date'][0] . ' - ' . $dataset['date'][count($dataset['date'])-1] . "<br>";
								echo "<b>DS</b> " . json_encode($baseds[$u]['references']) . "<br>";
								echo "<b>DATUM</b> " . $baseds[$u]['references']['datum'] ."<br>";
								echo "<b>DATUMDB</b> " . $baseds[$u]['references']['datumdb'] ."<br>";
							}
							$datelow = $dataset['date'][0];
							$datehigh = $dataset['date'][count($dataset['date'])-1];
							$x = $_REQUEST['x'];
							$y = $_REQUEST['y'];
							$srid = explode(':',$_REQUEST['srs'])[1];
							if ($dbg) {
								echo "<b>POSTGIS MODE</b><br>";
							}

							$pp = "st_makepoint($x,$y),$srid)";
							$sql = str_replace('%pp%',$pp,$baseds[$u]['references']['datum']);
							$sql .= " ORDER BY date";
							$myhost = $host;
							if (isset($baseds[$u]['references']['datumdb'])) {
								$dbnamex = $baseds[$u]['references']['datumdb'];
								$dbnamey = explode('@',$dbnamex);
								$dbname = $dbnamey[0];
								if (count($dbnamey)>1) {
									$myhost = $dbnamey[1];
								}
								$ccx = "host=$myhost port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
							}
							else {
								$ccx = $connection;
							}
							if ($dbg) {
								echo "<b>HOST</b> $myhost<br>";
								echo "<b>DB</b> $dbname<br>"; 
								echo "<b>CCX</b> $ccx<br>";
								echo "<b>SQL</b> $sql<br>";
							}
							$conn = pg_connect($ccx);
							$res = pg_query($conn,$sql);
							if ($dbg) {
								echo "<b>SQL_NO</b> " . pg_num_rows($res) . "<br>";
								echo "<b>DATE_NO</b> " . count($dataset['date']) . "<br>";
								echo "<b>DATELIMIT</b>  $datelow - $datehigh<br>";
							}

							$result .= '[';
							$comma = '';
							while($r=pg_fetch_assoc($res)) {
								if ($dbg) {
									echo "<b>..R</b> $r[date] , $r[v]<br>";
								}
							
								$dt = $r['date'];
								$rr = $r['v'];
								if ($dt>=$datelow && $dt<=$datehigh) {
									$result .= $comma . '[' . "\"$dt\"" . ',' . $rr . ']';
									$comma = ',';
								}
							}
							$result .= '],';
						}
						else {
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
					$n = 1;
					$xdates = [];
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
							if ($dbg) { echo "--- adding $n ../$datapath/$basename$dt.tif <br>";}
							fwrite($f1,"../$datapath/$basename$dt.tif\n");
							$xdates[] = $dt;
						}
						else {
							if ($dbg) { echo "--- skipping ../$datapath/$basename$dt.tif by date <br>";}
						}
						$n++;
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
					if ($dbg) { echo "--- CMD '$cmd'<br>";echo "--- CMDRC '$cmdrc'<br>--- CMDREPLY '$cmdreply'<br>";echo "--- RESDUMP " . count($res) . "<br>";var_dump($res);echo "<br>";}
					$result = '[';
					$comma = '';
					if ($dbg) { echo "---C_XDATES " . count($xdates) . "<br>";}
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
