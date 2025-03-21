<?php
ob_start();
session_start();

require_once('../etc/dbconfig.php');
include_once('../etc/builduser.php');
require_once('find_layer.php');
require_once('print_utils.php');
require_once('fpdf/fpdf.php');
require_once('fpdf/memimage.php');

require_once('build_lib.php');
if(file_exists('../etc/buildcustom.php')){
   	include('../etc/buildcustom.php');
}

if(file_exists('../etc/blddatasets.php')){
   	include('../etc/blddatasets.php');
}

// disabilita la verifica dei certificati SSL nei download ( file_get_contents )
function disable_ssl_veryfy() {
	$zzzarrContextOptions = [
  		'ssl' => [
   			'verify_peer' => false,
   			'verify_peer_name' => false,
   		]
	]; 
	stream_context_set_default($zzzarrContextOptions);
}

// download di una immagine da server remoto
// bypassa malfunzionamenti
function imagecreatefrompng_ex($url) {
global $debug;
	if ($debug) {
		echo "<b>ICFP URL</b> (" . strlen($url) . ') #' . $url . "#<br>";
	}
	$sss = file_get_contents($url);
	$size = strlen($sss);
	if ($debug) {
		echo "<b>ICFP Ba SIZE</b> " . $size . "<br>";
	}
	if (true)
		$bg = imagecreatefromstring($sss);
	else
		$bg = imagecreatefrompng($url);
	return $bg;
}

define("LEGEND_ONMAPTOPLEFT",1);
define("LEGEND_ONMAPBOTOMLEFT",2);
define("LEGEND_ONMAPTOPRIGHT",3);
define("LEGEND_ONMAPBOTTOMRIGHTLEFT",4);
define("LEGEND_LEFT",5);
define("LEGEND_RIGHT",6);
define("LEGEND_BOTTOM",7);
define("LEGEND_NEXTPAGE",8);

//echo json_encode(gd_info());
//exit(0);

$debug = ( isset($_REQUEST['debug']) ? true : false );
$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : 0);

if (isset($_SESSION['id'])) {
	$user_id=$_SESSION['id'];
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
}

if ($debug)
 echo "<b>USER_ID/ENV</b> $user_id/$env<br>\n";


$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($debug)
 echo "<b>MODE</b> ". ($mode ? 'true' : 'false') . "<br>";
if ($mode) {
	$dataset_s = blddatasets($user_id,$env);
    $custom_s = buildcustom($user_id,$env);
 	if ($debug) 
		echo "<b>LEN DATASET/CUSTOM</b> " . strlen($dataset_s) . '/' . strlen($custom_s) ."<br>"; 
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
        if (is_array($datasets)) {
            $datasets = $datasets[$env];
        }
        $customs =$users[$user_id]['custom'];
        if (is_array($customs)) {
            $customs = $customs[$env];
        }
	}
	else {
		$datasets="datasets.json";
        $customs="customs.json";
	}
	$dataset_f = "../etc/$datasets";
	$dataset_s = file_get_contents($dataset_f);
	$custom_f = "../etc/$customs";
	$custom_s = file_get_contents($custom_f);
}

$datasets = json_decode($dataset_s,true);
$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();
$customs = json_decode($custom_s,true);

$glgeoserver = $customs['geoserver']['urlsrv'];

disable_ssl_veryfy();

$dopng = ( isset($_REQUEST['dopng']) && $_REQUEST['dopng']=='true' ? true : false );
$transparency = ( isset($_REQUEST['transparency']) ? $_REQUEST['transparency'] : 60 );
$scale = ( isset($_REQUEST['scale']) ? $_REQUEST['scale'] : 1 );
$size = ( isset($_REQUEST['format']) ? $_REQUEST['format'] : 'A4');
$orientation = ( isset($_REQUEST['layout']) ? $_REQUEST['layout'] : 'L');
$style = ( isset($_REQUEST['style']) ? $_REQUEST['style'] : '');

if ($orientation=='P')
	$legendposition = LEGEND_NEXTPAGE; 	// LEGEND_ONMAPTOPLEFT;
else
	$legendposition = LEGEND_RIGHT; 	// LEGEND_ONMAPTOPLEFT;

	$paramss = $_REQUEST['params'];
	$params = json_decode($paramss,true);
	if ($debug) {
		echo "<b>DATASETS</b> " . $datasets . "<br>";
        echo "<b>CUSTOM</b> " . $customs . "<br>";
        echo "<b>GL_GEOSERVER</b> $glgeoserver<br>";
		echo "<b>PARAMS</b> ";var_dump($params);echo "<br>";
	}

	$srid = explode(':',$params['epsg'])[1];
	$r = [
		'xmin' => $params['mapextent'][0],
		'ymin' => $params['mapextent'][1],
		'xmax' => $params['mapextent'][2],
		'ymax' => $params['mapextent'][3]
	];

	$pdf = new PDF_MemImage($orientation,'mm',$size);	
	$pdf->addPage();
	$pgw = round($pdf->GetPageWidth(),1);
	$pgh = round($pdf->GetPageHeight(),1);

	$pdf->SetFont('Arial',$fontst,$fontsz);
	$pdf->SetXY(10,10);

	if ( in_array($legendposition,[LEGEND_ONMAPTOPLEFT,LEGEND_ONMAPBOTOMLEFT,LEGEND_ONMAPTOPRIGHT,LEGEND_ONMAPBOTTOMRIGHTLEFT])) {
		if ($orientation=='P') {
			$lm = 10;		// left margin
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
			$xx = 10;
		}
		else {
			$lm = 10;
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
			$xx = 10;
		}
	}
	else if ($legendposition==LEGEND_LEFT) {
		if ($orientation=='P') {
			$lm = 10;		// left margin
			$ww = $pgw-2*$lm;-50;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
		else {
			$lm = 10;
			$ww = $pgw-2*$lm-50;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
	}
	else if ($legendposition==LEGEND_RIGHT) {
		if ($orientation=='P') {
			$lm = 10;		// left margin
			$ww = $pgw-2*$lm-50;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
		else {
			$lm = 10;
			$ww = $pgw-2*$lm-50;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
	}
	else {
		if ($orientation=='P') {
			$lm = 10;		// left margin
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
		else {
			$lm = 10;
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
	}

	$basew = 10*$ww;   // dimensioni w ed h della immagine
	$baseh = 10*$hh;

	$w = $basew*$scale;
	$h = $baseh*$scale;
	$bbox = bbbox($r,$w,$h);
	$bboxv = explode(',',$bbox);
	$xsize = $bboxv[2]-$bboxv[0];	// dimensione in metri della mappa
	$ysize = $bboxv[3]-$bboxv[1];

	$osmurl = osmurl($w,$h,$srid,$bbox);
	if ($debug) {
		echo "<b>BBOX</b> $bbox<br>";
		echo "<b>OSM</b> $osmurl<br>";
	}

// fetch image in GD
	$bg = imagecreatefrompng_ex($osmurl);
	$trbg = imagecolortransparent($bg);
	$xrbg = $trbg & 0x7fffffff;
	imagealphablending($bg,true);
	$size = imagesx($bg)*imagesy($bg);

	$bg_x = imagesx($bg);
	$bg_y = imagesy($bg);

//	$ff = file_get_contents($osmurl);
//	$size = strlen($ff);
	if ($debug) {
		echo "<b>B SIZE</b> " . $size . "<br>";
		echo "<b>B </b> " . sprintf("%016x %016x",$trbg,$xrbg) . "<br>";
	}

	$wmsurls = [];
	$lays = $params['layers'];
//	for($i=0;$i<count($lays);$i++) {
	for($i=count($lays)-1;$i>=0;$i--) {
		$lay = $lays[$i];
		$layer = $lay['name'];
		$date = $lay['date'];
		if (isset($lay['style']))		
			$sty = $lay['style'];
		else
			$sty = '';
		$ds = recursive_find($datasets,$layer);
		//var_dump($dslay);
		$dslay = $ds[1];
		$dsref = $dslay['references'];
		$userlayer = $dsref['geoserver'];
        if (isset($dsref['geoserverurlsrv']))
    		$gshost = $dsref['geoserverurlsrv'];
        else
    		$gshost = $glgeoserver; // 'localhost:8080/geoserver/wms';
		if ($dslay['type']=='tsraster') {
			if ($dsref['type']=='postgis') {
				$userlayervp = "date%3A$date";
			}
            else if ($dsref['type']=='imagemosaic') {    // supporto per le serie temporali "imagemosaic"
				$userlayervp = '';
				$xdate = substr($date,0,4) . "-" . substr($date,4,2) . "-" . substr($date,6,2); 
				$userlayer .= "&TIME=$xdate";
            } 
			else {
				$userlayervp = '';
				$userlayer .= "_$date";
			}
		}
		else if ($dslay['type']=='tsvector') {
			$userlayervp = '';
		}
		else if ($dslay['type']=='vector') {
			$userlayervp = '';
		}		

		$wmsurl = wmsurl($w,$h,$srid,$bbox,$gshost,$userlayer,$userlayervp,$sty);

		$layers[] = $layer;
		$layernames[] = $dslay['title'];
		$wmsurls[] = $wmsurl;

		if ($debug) {
			echo "<b>$i</b> $lay[name] @ '$date' $lay[zindex] '$dslay[type]' '$dsref[type]' '$userlayer' '$userlayervp'<br>";
			echo "<b>$i WMS</b> $wmsurl<br>";
		}
// fetch image in GD and overlay to bg
		$fgn = imagecreatefrompng_ex($wmsurl);
		imagealphablending($fgn,true);
		$trfg = imagecolortransparent($fgn);
		$xrfg = $trfg & 0x7fffffff;
 		imagecolortransparent($fgn,$xrfg);

		$size = imagesx($bg)*imagesy($bg);

//		$ffn = file_get_contents($wmsurl);
//		$size = strlen($ffn);
		if ($debug) {
			echo "<b>$i SIZE</b> " . $size . "<br>";
			echo "<b>B </b> " . sprintf("%016x %016x",$trfg,$xrfg) . "<br>";
		}

		imagecopymerge($bg,$fgn,0,0,0,0,$bg_x,$bg_y,$transparency);

		if ($sty=='') {						// non e' uno stile alternativo 
			if (isset($dsref['styleUrl']))
				$legurl = legurlx($gshost,$dsref['styleUrl'],30);
			else
				$legurl = legurl($gshost,$userlayer,$userlayervp,30);
		}
		else {								// e' uno stile alternativo
			if (isset($dsref['styleUrl']))
				$legurl = legurlx($gshost,$dsref['styleUrl'],30);
			else
				$legurl = legurlst($gshost,$userlayer,$userlayervp,$sty,30);
		}

		$legn = imagecreatefrompng_ex($legurl);
		$size = imagesx($legn) . 'x' . imagesy($legn);
		if ($debug) {
			echo "<b>$i LEG_URL</b> $legurl<br>";
			echo "<b>$i SIZE</b> $size<br>";
		}

		$legimgs[] = $legn;
		$legurls[] = $legurl;

	}
	// stampa del regolo delle distanze
	$linecol = imagecolorallocate($bg,50,50,50);
	$rulefrac = 0.08;		// 8% della dimensione
	$rulerx = rulersz($xsize*$rulefrac);
	$rulerstr = ( $rulerx<1000 ? "$rulerx m" : $rulerx/1000 . " km");
	$rulerdohalf = true;
	$rx = 80;				// margine sinistro
	$ry = $baseh-100;		// margine in basso
	$rl = $basew*$rulerx/$xsize;	// lunghezza del ruler
	$rh = 3;				// spessore del ruler
	$rb = 30; 				// lunghezza ali lateriali
	$rt = $rulerstr;		// testo del ruler 
	$rf = "./Arial.ttf";

	imagefilledrectangle($bg,$rx,    $ry,    $rx+$rl,    $ry+$rh,$linecol);
	imagefilledrectangle($bg,$rx-$rh,$ry-$rb,$rx,        $ry+$rh,$linecol);
	imagefilledrectangle($bg,$rx+$rl,$ry-$rb,$rx+$rl+$rh,$ry+$rh,$linecol);
	if ($rulerdohalf)
		imagefilledrectangle($bg,$rx+$rl/2,$ry-$rb/2,$rx+$rl/2+$rh,$ry+$rh,$linecol);
	imagettftext($bg,30,0,$rx+$rl+20,$ry,$linecol,$rf,$rt);
//	imagettftext($bg,30,0,$rx+$rl+20,$ry-100,$linecol,$rf,$rt);

//	imagefttext($bg,10,0,$rx+$rl+20,$ry,$linecol,$rf,$rt);
//	imagechar($bg,5, $rx+$rl+20, $ry, '1', $linecol);

	if ($legendposition==LEGEND_ONMAPTOPLEFT) {
		$ypos = 50;
		imagettftext($bg,25,0,20,$ypos,$linecol,$rf,"LEGENDA:");
		$ypos += 30;
		for($i=0;$i<count($legimgs);$i++) {
			$ii = $i;
			imagettftext($bg,25,0,20,$ypos,$linecol,$rf,$layernames[$i]);
			$ypos += 30;
			imagecopymerge($bg,$legimgs[$ii],20,$ypos,0,0,imagesx($legimgs[$ii]),imagesy($legimgs[$ii]),100);
			$ypos += 30+30+imagesy($legimgs[$ii]);
		}
	}
	else if ($legendposition==LEGEND_ONMAPTOPRIGHT) {
		$ypos = 50;
	}
	if (!$debug) {
		ob_clean();
		if ($dopng) {
			$ff = imagepng($bg);
			header('Content-type:image/png');
			header("Content-length: $size");
			echo $ff;
		}
		else {
			$pdf->GDImage($bg, $lm, $lm, $ww,$hh);		// altezza fissa
			$pdf->Rect($lm-1,$lm-1,$ww+2,$hh+2,'D');
			if ($legendposition==LEGEND_LEFT) {
			}
			if ($legendposition==LEGEND_RIGHT) {
				$hh = 5;
				$pdf->SetFontSize(9);
				$x = $pgw-$lm-50+3;
				$y = $lm;
				$pdf->SetXY($x,$y);
				$pdf->Write($hh,'LEGENDA:');
				$y += $hh+2;
				for($i=0;$i<count($wmsurls);$i++) {
					$pdf->SetXY($x,$y);
					$pdf->Write($hh,$layernames[$i]);
//					echo $pgw-$x . ' ' . $y . ' ' . imagesx($legimgs[$i])/8 . ' ' . imagesy($legimgs[$i])/8 . '<br>';
//					$pdf->Rect($x,$y+$hh,imagesx($legimgs[$i])/8,imagesy($legimgs[$i])/8,'D');
					$y += $hh;
					$pdf->SetXY($x,$y);
					$pdf->GDImage($legimgs[$i], $x, $y, imagesx($legimgs[$i])/8);
					$y += imagesy($legimgs[$i])/8;
					$y += 2;		// interlinea
				}
				$pdf->Rect($x-1,$lm-1,50-1,$y-$m+2);

				
				$pdf->SetLineWidth(0.8);
				$pdf->Rect($lm-3,$lm-3,$pgw-2*$lm+6,$pgh-2*$lm+6,'D');
				$pdf->SetLineWidth(0.2);

//				exit(0);
			}
			else if ($legendposition==LEGEND_NEXTPAGE) {
				$pdf->addPage();
				$hh = 5;
				$pdf->SetFontSize(9);
				$x = $lm+2;
				$y = $lm;
				$pdf->SetXY($x,$y);
				$pdf->Write($hh,'LEGENDA:');
				$y += $hh+2;
				for($i=0;$i<count($wmsurls);$i++) {
					$pdf->SetXY($x,$y);
					$pdf->Write($hh,$layernames[$i]);
//					echo $x . ' ' . $y . ' ' . imagesx($legimgs[$i])/8 . ' ' . imagesy($legimgs[$i])/8 . '<br>';
//					$pdf->Rect($x,$y+$hh,imagesx($legimgs[$i])/8,imagesy($legimgs[$i])/8,'D');
					$y += $hh;
					$pdf->SetXY($x,$y);
					$pdf->GDImage($legimgs[$i], $x, $y, imagesx($legimgs[$i])/8);
					$y += imagesy($legimgs[$i])/8;
					$y += 2;		// interlinea
				}
//				exit(0);
			}

// debug data on pdf
if (false) {
			$pdf->addPage();
			for($i=0;$i<count($wmsurls);$i++) {
				$pdf->Write($hh,"LAYER (" . $i . ') ' . $layers[$i] );
				$pdf->ln();
				$pdf->Write($hh,$wmsurls[$i]);
				$pdf->ln();
				$pdf->Write($hh,"LEGURL " . $legurls[$i] . ' (' . imagesx($legimgs[$i]) . ' ' . imagesy($legimgs[$i]) .')');
				$pdf->ln();
			}
			$pdf->ln();
			$pdf->Write($hh,"STYLE '$style'");
			$pdf->ln();
			$pdf->Write($hh,"WW $ww W/H $w/$h");
			$pdf->ln();
 			$pdf->Write($hh,"PAGEW/PAGEH $pgw/$pgh");
			$pdf->ln();
 			$pdf->Write($hh,"BASEW/BASEH $basew/$baseh");
			$pdf->ln();
			$pdf->Write($hh,"BGX/BGY $bg_x/$bg_y");
			$pdf->ln();
			$pdf->Write($hh,"R " . json_encode($r));
			$pdf->ln();
			$pdf->Write($hh,"BBOX " . json_encode($bbox));
			$pdf->ln();
			$pdf->Write($hh,"SIZEX $xsize $rulerx $rulerstr");
			$pdf->ln();
			$pdf->Write($hh,json_encode($_REQUEST));
			$pdf->ln();
}

			$pdf->Output();
		}
	}
//	$reply = ['success'=>true];
//	echo json_encode($reply);
?>
