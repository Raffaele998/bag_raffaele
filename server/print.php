<?php
ob_start();
session_start();
require_once('../etc/dbconfig.php');
include_once('../etc/builduser.php');
require_once('find_layer.php');
require_once('print_utils.php');
require_once('fpdf/fpdf.php');
require_once('fpdf/memimage.php');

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
}

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : 0);

$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	$dataset_s = blddatasets($user_id,$env);
    $custom_s = bldcustom($user_id,$env); 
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

$debug = ( isset($_REQUEST['debug']) ? true : false );

$dopng = ( isset($_REQUEST['dopng']) && $_REQUEST['dopng']=='true' ? true : false );
$transparency = ( isset($_REQUEST['transparency']) ? $_REQUEST['transparency'] : 60 );
$scale = ( isset($_REQUEST['scale']) ? $_REQUEST['scale'] : 1 );
$size = ( isset($_REQUEST['format']) ? $_REQUEST['format'] : 'A4');
$orientation = ( isset($_REQUEST['layout']) ? $_REQUEST['layout'] : 'L');
$style = ( isset($_REQUEST['style']) ? $_REQUEST['style'] : '');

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

	if ($style='fullpage') {
		if (orientation=='P') {
			$lm = 10;		// left margin
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
		else {
			$lm = 10;
			$ww = $pgw-2*$lm;		// width effettiva dell'immagine nel pdf
			$hh = $pgh-2*$lm;
		}
		$basew = $ww;   // dimensioni w ed h della immagine
		$baseh = $hh;
	}
	else{
		$basew = 600;   // dimensioni w ed h della immagine
		$baseh = 400;
		if (orientation=='P') {
			$lm = 10;		// left margin
			$ww = 190;		// width effettiva dell'immagine nel pdf
		}
		else {
			$lm = 10;
			$ww = 190;		// width effettiva dell'immagine nel pdf
		}
	}

	$w = $basew*$scale;
	$h = $baseh*$scale;
	$bbox = bbbox($r,$w,$h);

	$osmurl = osmurl($w,$h,$srid,$bbox);
	if ($debug) {
		echo "BBOX $bbox<br>";
		echo "<b>OSM</b> $osmurl<br>";
	}
// fetch image in GD

	$bg = imagecreatefrompng($osmurl);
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

	$lays = $params['layers'];
	for($i=0;$i<count($lays);$i++) {
		$lay = $lays[$i];
		$layer = $lay['name'];
		$date = $lay['date'];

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
            else if ($dsref['type']=='imagemosaic') {    // TBI supporto per le serie temporali "imagemosaic"
				$userlayervp = '';
				$userlayer .= "_$date";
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

		$wmsurl = wmsurl($w,$h,$srid,$bbox,$gshost,$userlayer,$userlayervp);

		$layers[] = $layer;
		$wmsurls[] = $wmsurl;

		if ($debug) {
			echo "<b>$i</b> $lay[name] @ '$date' $lay[zindex] '$dslay[type]' '$dsref[type]' '$userlayer' '$userlayervp'<br>";
			echo "<b>$i WMS</b> $wmsurl<br>";
		}
// fetch image in GD and overlay to bg
		$fgn = imagecreatefrompng($wmsurl);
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

		$legurl = legurl($gshost,$userlayer,$userlayervp,30);
		$legn = imagecreatefrompng($legurl);
		$legimgs[] = $legn;
		$legurls[] = $legurl;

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
			if ($style=='fullpage') {
				$pdf->GDImage($bg, $lm, $lm, $ww,$hh);		// altezza automatica
			}
			else {
				$pdf->GDImage($bg, $lm, $lm, $ww);		// altezza automatica
			}
			if ($style=='fullpage') {
				$pdf->addPage();
			}
			$pdf->SetXY($lm,5+$lm+$ww*$bg_y/$bg_x);
			$pdf->SetFontSize(8);
			for($i=0;$i<count($wmsurls);$i++) {
				$pdf->Write(5,"LAYER (" . $i . ') ' . $layers[$i]);
				$pdf->ln();
				$pdf->Write(5,$wmsurls[$i]);
				$pdf->ln();
				$pdf->Write(5,$legurls[$i]);
				$pdf->ln();
				$pdf->Write(5,imagesx($legimgs[$i]) . ' ' . imagesy($legimgs[$i]));
				$pdf->ln();
				$y = $pdf->GetY();
				$pdf->GDImage($legimgs[$i], 10, $y, imagesx($legimgs[$i])/10);
				$pdf->SetY($y+10);
			}
			$pdf->Write(5,"STYLE '$style'");
			$pdf->ln();
			$pdf->Write(5,"WW $ww W/H $w/$h");
			$pdf->ln();
 			$pdf->Write(5,"PAGEW/PAGEH $pgw/$pgh");
			$pdf->ln();
 			$pdf->Write(5,"BASEW/BASEH $basew/$baseh");
			$pdf->ln();
			$pdf->Write(5,"BGX/BGY $bg_x/$bg_y");
			$pdf->ln();
			$pdf->Write(5,"R " . json_encode($r));
			$pdf->ln();
			$pdf->Write(5,"BBOX " . json_encode($bbox));
			$pdf->ln();

			$pdf->Output();
		}
	}
//	$reply = ['success'=>true];
//	echo json_encode($reply);
?>
