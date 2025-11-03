<?php

session_start();

require_once('../../etc/dbconfig.php');

if(file_exists('../../etc/blddatasets.php')){
	include('../../etc/blddatasets.php');
}
if(file_exists('../../etc/builduser.php')){
	include('../../etc/builduser.php');
}

require_once('../../server/find_layer.php');

function dataset($sql) {
	global $conn;
	//do_txt_log('dataset','');
	$res = pg_query($conn,$sql);
	$n = 0;
	$data=array();
	while($r = pg_fetch_assoc($res)) {
		foreach($r as $idx=>$val)
			$r1[$idx] = $val; // iconv('UTF-8','LATIN1',$val);
		$data[] = $r1;
		$n++;
	}
	$response['totaldata']= $n;
	$response['data'] = $data;
	$response['success'] = true;
	return $response;
}

function get_gdalsrsinfo($tif) {	
	$cmd = "gdalsrsinfo -o PROJJSON $tif";
	$res = [];
	exec($cmd,$res);
	//echo count($res) . "\n";
	$jss = implode('',$res);
	$js = json_decode($jss,true);
	return $js;
}

function get_gdalinfo($tif,$dohist=false) {
	if ($dohist) {
		$hist = '-hist';
	}
	else {
		$hist ='';
	}

	$cmd = "gdalinfo -json -stats $hist $tif";
	$res = [];
	exec($cmd,$res);
	//echo count($res) . "\n";
	$jss = implode('',$res);
	$js = json_decode($jss,true);
	return $js;
}

function get_ogrinfo($zip) {
	$cmd = "ogrinfo -so -wkt_format WKT1 -al /vsizip/$zip";
	$f = fopen('logs/pl.txt',"a");
	fwrite($f,"get_ogrinfo($zip)\n");
	fwrite($f,"CMD $cmd\n");
	fwrite($f,"\n");
	fclose($f);
	$res = [];
	exec($cmd,$res);
	return $res;
}

function publish_ras($id) {
global $conn,$gsworkspace,$datadir;
	$tif = "$datadir/players_$id.tif";
	$lay = "players_$id";
	$jj = get_gdalinfo($tif);
	$jj = get_gdalinfo($tif);
//	echo "<b>JJ</b> ". json_encode($jj) . "<br>";
	$bandno = count($jj['bands']);
	$min = $jj['bands'][0]['min'];
	$max = $jj['bands'][0]['max'];
	$mean = $jj['bands'][0]['mean'];
//	echo "<b>BN,MIN,MAX</b> $bandno,$min,$max,$mean<br>";
	$sql = "UPDATE mte.players SET minv=$min,maxv=$max,meanv=$mean WHERE id=$id";
//	echo "<b>SQL</b> $sql</br>";
	pg_query($conn,$sql);
	if ($bandno==3) {
		$style = 'raster';
	}
	else {
		$style = 'enea_genraster';
	}
	$cmd = "python3 publish_ras.py $gsworkspace $tif $lay $style";
	$f = fopen('logs/pl.txt',"a");
	fwrite($f,"publish_ras($id)\n");
	fwrite($f,"CMD $cmd\n");
	fwrite($f,"\n");
	fclose($f);
	$rs = [];
	exec($cmd,$rs);
}

function publish_vec($lay,$type,$id) {
global $conn,$gsworkspace,$datadir,$dbname;
	if ($type==1) {
		$style = 'point';
	}
	else if ($type==2) { 
		$style = 'line';
	}
	else if ($type==3){
		$style = 'polygon_empty';
	}
	$cmd = "python3 publish_vec.py $gsworkspace $dbname $lay $lay $style auto $dbname";	// WORKSPACE STORE LAYER TABLENAME STYLE SRID [DBNAME]
	$f = fopen('logs/pl.txt',"a");
	fwrite($f,"publish_vec($lay,$type,$id)\n");
	fwrite($f,"CMD $cmd\n");
	fwrite($f,"\n");
	fclose($f);
	$rs = [];
	exec($cmd,$rs);
}

function load_vec($zip,$tbl,$id) {
global $conn,$gsworkspace,$datadir,$dbname;
	$cmd = "ogr2ogr -of PostgreSQL -overwrite -nlt PROMOTE_TO_MULTI -nln $tbl -lco PRECISION=NO PG:'host=localhost dbname=$dbname user=postgres password=ariespac3' /vsizip/$zip";
	$sql1 = "ALTER TABLE $tbl RENAME COLUMN ogc_fid TO gid";
	$sql2 = "ALTER TABLE $tbl RENAME COLUMN wkb_geometry TO the_geom";
	$f = fopen('logs/pl.txt',"a");
	fwrite($f,"load_vec($zip,$tbl,$id)\n");
	fwrite($f,"CMD $cmd\n");
	fwrite($f,"SQL1 $sql1\n");
	fwrite($f,"SQL2 $sql2\n");
	fwrite($f,"\n");
	fclose($f);
	$res = [];
	exec($cmd,$res);
	pg_query($conn,$sql1);
	pg_query($conn,$sql2);
}

// sort_by_quantity
function cmp_qt($a, $b) {
    if ($a['quantity'] == $b['quantity']) {
        return 0;
    }
    return ($a['quantity'] < $b['quantity']) ? -1 : 1;
}

$dbg = ( isset($_REQUEST['debug']) ? true : false);
$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );

$uid = (isset($_SESSION['id']) ? $_SESSION['id'] : -1);
$user_id = (isset($_SESSION['id']) ? $_SESSION['id'] : 0);

$datadir = '../../raster/players';

if ($dbg)
	echo "USER_ID/ENV $user_id,$env<br>";

if ($mode) {
	if ($dbg) echo "<b>DINAMIC</b><br>";
	$dataset_s = blddatasets($user_id,$env,'../');
	if ($dbg) echo "<b>DS_LEN </b>" . strlen($datasets_s) . "<br>";
}
else {
	if ($dbg) echo "<b>STATIC</b><br>";
	if(file_exists('../../etc/users.json')){
		$users_s = file_get_contents('../../etc/users.json');
		$users = json_decode($users_s,true);
		if (is_array($users[$user_id]["datasets"]))
			$datasets = $users[$user_id]["datasets"][$env];
		else
			$datasets = $users[$user_id]["datasets"];
	}
	else {
		$datasets = "datasets.json";
	}
	$dataset_f = "../../etc/$datasets";
	$dataset_s = file_get_contents($dataset_f);
}

if ($dbg) {
	echo "<b>DS_F</b> " . $dataset_f . "<br>";
	echo "<b>DS_L</b> " . strlen($dataset_s) . "<br>";
//	echo "<b>DS</b> $dataset_s<br>"; 
}

$datasets = json_decode($dataset_s,true);
$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();

$conn = pg_connect($connection);
$act = $_REQUEST['act'];
$id = (isset($_REQUEST['id']) ? $_REQUEST['id'] : 0);
$title = $_REQUEST['title'];

$fname = (isset($_FILES['datum']) ? $_FILES['datum']['name'] : '');		// input filename
$tname = (isset($_FILES['datum']) ? $_FILES['datum']['tmp_name'] : '');	// temporary input filename

$pi = pathinfo($fname);
$ext = strtolower($pi['extension']);

switch($act) {
case 'userlayers':
	$sql ="SELECT *,title as rawtitle,concat(title,' (',id,')') as title from mte.players WHERE NOT deleted AND owner_id=$uid ORDER BY id desc";
//	echo "$sql<br>";
	$reply = dataset($sql);
break;
case 'deletelayer':
	$sql ="UPDATE mte.players SET deleted=true WHERE id=$id";
	pg_query($conn,$sql);
	$reply = [
		'success' => true
	];
break;
case 'updatetitle':
	$title = $_REQUEST['title'];
	$titlex = pg_escape_string($title);
	$sql ="UPDATE mte.players SET title='$titlex' WHERE id=$id";
	pg_query($conn,$sql);
	$reply = [
		'success' => true
	];
break; 
case 'upload':
	if ($ext=='tif' || $ext=='tiff') {
		$values = "'" . pg_escape_string($title) . "','raster','" . pg_escape_string($fname) . "','',$uid,$env";
		$sql = "INSERT INTO mte.players(title,type,filename,resourcename,owner_id,env_id) VALUES($values) RETURNING id";
		$res = pg_query($conn,$sql);
		$r = pg_fetch_assoc($res);
		$id = $r['id'];
		$resname = "players_$id";
		$oname = "players_$id.tif";
		$sql = "UPDATE mte.players SET resourcename='$resname' WHERE id=$id"; 
		pg_query($conn,$sql);
		$rc = move_uploaded_file($tname,"$datadir/$oname");
		$tif = "$datadir/$oname";
		$jj = get_gdalinfo($tif);
		$jj = get_gdalinfo($tif);
		if (count($jj['bands'])==3) {
			$subtype = 'rgb';
			$dt = $jj['bands'][0]['type'];
			$ndv = ( isset($jj['bands'][0]['noDataValue']) ? $jj['bands'][0]['noDataValue'] : 'null' );
		}
		else {
			$dt = $jj['bands'][0]['type'];
			$ndv = ( isset($jj['bands'][0]['noDataValue']) ? $jj['bands'][0]['noDataValue'] : 'null' );
			switch($dt) {
			case 'Byte':
			case 'Int8':
			case 'Int16':
			case 'Int16':
				$subtype = 'integer';
			break;
			case 'UInt32':
			case 'Int32':
				$subtype = 'real';
			break;
			case 'UInt64':
			case 'Int64':
				$subtype = 'real';
			break;
			case 'Float32':
			case 'Float64':
			case 'CInt16':
			case 'CInt32':
			case 'CFloat32':
			case 'CFloat64':
				$subtype = 'real';
			break;
			}
		}
		$sql = "UPDATE mte.players SET subtype='$subtype',datatype='$dt',ndv=$ndv WHERE id=$id";
		$f = fopen('logs/pl.txt',"a");
		fwrite($f,"upload_tif($resname)\n");
		fwrite($f,"	$dt,$ndv=>$subtype\n");
		fwrite($f,"SQL $sql\n");
		fclose($f);
		pg_query($conn,$sql);
		publish_ras($id);
		$low = $jj['bands'][0]['min'];
		$high = $jj['bands'][0]['max'];
		$src = "players";
		$epenv = 'low:%low%;high:%high%';
		$epenv = str_replace(['%low%','%high%'],[$low,$high],$epenv);
		$to = ["info","downloadlayer"];
		$references = [
			"geoserver" => "players_$id",
            "datum" => sprintf("%s/players_%d.tif",$src,$id),
			"extraParams" => ["env"=>$epenv],
			"getBboxURI" => "plugins/publishLayers/PLayers.php?act=tif_bbox&lay=" . sprintf("%s/players_%d.tif",$src,$id),
            "cors" => null
		];
		$ni[] = [
			'name' => "players_$id",
			'title' => $title,
			'type' => 'raster',
			'menu' => [],
			'tools'  => $to,
			'visibility' => true, // $def_visibility,
			'references' => $references
		];
		$reply = [
			'success' => true,
			'id' => $id,
			'oname' => $oname,
			'fname' => $fname,
			'low' => $low,
			'high' => $high,
			'reply' => [
				'group' => 'players',
				'grouptitle' => 'Layers Utente',
				'items' => $ni,
			],

		];
	}
	else if ($ext=='zip') {
		$values = "'" . pg_escape_string($title) . "','vector','" . pg_escape_string($fname) . "','',$uid,$env";
		$sql = "INSERT INTO mte.players(title,type,filename,resourcename,owner_id,env_id) VALUES($values) RETURNING id";
		$res = pg_query($conn,$sql);
		$r = pg_fetch_assoc($res);
		$id = $r['id'];
		$resname = "players_$id";
		$tbl = "players_$id";			// ev. aggiungere schema
		$sql = "UPDATE mte.players SET resourcename='$resname' WHERE id=$id"; 
		pg_query($conn,$sql);

		$oname = "players_$id.zip";
		$rc = move_uploaded_file($tname,"$datadir/$oname");
		chmod("$datadir/$oname",0777);
		$jj = get_ogrinfo("$datadir/$oname");

		load_vec("$datadir/$oname",$tbl,$id);
		$sql = "SELECT ST_SRID(the_geom) as srid,lower(GeometryType(the_geom)) as type FROM $tbl LIMIT 1";
		$res = pg_query($conn,$sql);
		$r = pg_fetch_assoc($res);
		switch($r['type']) {
		case 'point':
		case 'multipoint':
			$type = 1;
			$subtype = 'point';
		break;
		case 'line':
		case 'multiline':
		case 'linestring':
		case 'multilinestring':
			$type = 2;
			$subtype = 'line';
		break;
		case 'polygon':
		case 'multipolygon':
			$type = 3;
			$subtype = 'polygon';
		break;
		default:
			$type = 4;
			$subtype = 'geometry';
		break;
		}
		$sql = "UPDATE mte.players SET subtype='$subtype' WHERE id=$id";
		pg_query($conn,$sql); 
		publish_vec($resname,$type,$id);

		$to = ["info","attributesT","downloadlayer"];
		$references = [
			'geoserver' => $resname,
			'type' => 'postgis',
            'datum' => $tbl,
			'fidfield' => 'gid',
			'idfield' => 'gid',
            'cors' => null,
			'precalculated' => false

		];
		$ni[] = [
			'name' => $resname,
			'title' => $title,
			'type' => 'vector',
			'menu' => [],
			'tools'  => $to,
			'visibility' => true, // $def_visibility,
			'references' => $references
		];
		$reply = [
			'success' => true,
			'id' => $id,
			'oname' => $oname,
			'fname' => $fname,
			'low' => $low,
			'high' => $high,
			'reply' => [
				'group' => 'players',
				'grouptitle' => 'Layers Utente',
				'items' => $ni,
			],

		];
	}
	else {
		$reply = [
			'success' => false,
			'fname' => $fname,
			'pi' => $pi,
			'ext'=> $ext,
			'type' => $r['type'],
			'errors' => [
				'reason' => 'File type not valid'
			],
		];
	}
	break;
case 'publish':
	echo "<b>CWD</b> " . getcwd() . "<br>"; 
	echo "<b>ID</b> $id<br>";
	$sql = "SELECT * FROM mte.players WHERE id=$id";
	$res = pg_query($conn,$sql);
	$r = pg_fetch_assoc($res);
	if ($r['type']=='raster') {
		publish_ras($id);
	}
	else if ($r['type']=='vector') {
		publish_vec($id);
	}
	$reply = [
		'success' => true
	];
break;
case 'updatestyle':
	if ($dbg)
		echo "<b>REQUEST</b> " . json_encode($_REQUEST) . "<b>";
	$resourcename = $_REQUEST['resourcename'];
	$styletype = $_REQUEST['styletype'];
	if (isset($_REQUEST['data'])) {
		$data = $_REQUEST['data'];
		$datax = json_decode($data,true);
		$datas = $datax;
		usort($datas,"cmp_qt");
	}
	if ($dbg) {
		echo "<b>RES</b> $resourcename<br>";
		echo "<b>STYLE</b> '$styletype'<br>";
		echo "<b>DATA</b><br>";var_dump($data);echo "<br>";
		// id,quantity,color,opacity
		echo "<b>DATAX</b><br>";var_dump($datax);echo "<br>";
		echo "<b>DATAS</b><br>";var_dump($datas);echo "<br>";
	}
	if ($styletype=='intervals') {
		$protostylefn = "styles/raster_discretecolors.sld";
		$ce = '';
		for($i=0;$i<count($datas);$i++) {
			$d = $datas[$i];
			if ($dbg) {
				echo "<b>D</b> ";var_dump($d);echo "<br>";
			} 
			$ce .= "<ColorMapEntry color=\"#$d[color]\" label=\"$d[quantity]\" quantity=\"$d[quantity]\" opacity=\"$d[opacity]\" />\n";
		}
	}
	else if ($styletype=='gradient') {
		$protostylefn = "styles/raster_colorgradient.sld";
		$ce = '';
		for($i=0;$i<count($datas);$i++) {
			$d = $datas[$i];
			if ($dbg) {
				echo "<b>D</b> ";var_dump($d);echo "<br>";
			} 
			$ce .= "<ColorMapEntry color=\"#$d[color]\" label=\"$d[quantity]\" quantity=\"$d[quantity]\" opacity=\"$d[opacity]\" />\n";
		}
	}
	else if ($styletype=='point') {
		$protostylefn = "styles/point_simplepointwithstroke.sld";
	}
	else if ($styletype=='line') {
		$protostylefn = "styles/line_simpleline.sld";
	}
	else if ($styletype=='polygon') {
		$protostylefn = "styles/polygon_transparentpolygon.sld";
	}

	$protostyle = file_get_contents($protostylefn);
	if ($dbg)
		echo "<b>STYLE $protostylefn</b><br><pre>$protostyle</pre><br>";

	$in = [
		'%CE%',
		'%MARK%',
		'%STROKE%',
		'%STROKE-WIDTH%',
		'%FILL%',
		'%FILL-OPACITY%',
		'%SIZE%',
	];
	$out = [
		$ce,
		$_REQUEST['mark'],
		$_REQUEST['stroke'],
		$_REQUEST['stroke-width'],
		$_REQUEST['fill'],
		$_REQUEST['fill-opacity'],
		$_REQUEST['size']
	];

	$style = str_replace($in,$out,$protostyle);

	if ($dbg)
		echo "<b>STYLE</b><br><pre>$style</pre><br>";
	$stylenm = "${gsworkspace}_$resourcename";
	$stylefn = "tmp/${gsworkspace}_$resourcename.sld";
	if ($dbg)
		echo "<b>STYLE</b> $stylefn</b><br><pre>$style</pre><br>";
	$rc = file_put_contents($stylefn,$style);
	if ($dbg)
		echo "<b>RC</b> " . ($rc===false ? 'false' : $rc) . "<br>";
	$cmd = "python3 publish_style.py $stylenm $stylefn";
	if ($dbg)
		echo "<b>CMD</b> $cmd<br>";
	$res = [];
	exec($cmd,$res);
	$cmd = "python3 set_style.py $gsworkspace $resourcename $stylenm";
	if ($dbg)
		echo "<b>CMD</b> $cmd<br>";
	$res = [];
	exec($cmd,$res);
	$reply = [
		'success' => true
	];
break;
case 'tif_values':
	$hist_collapse = false;
	$layer = ( isset($_REQUEST['layer']) ? $_REQUEST['layer'] : '');
	$date = ( isset($_REQUEST['date']) ? $_REQUEST['date'] : '');
//	echo json_encode($datasets) . "<br>"; 
//	echo json_encode($inrasters) . "<br>"; 
	$layx = recursive_find($datasets,$layer);
	if ($dbg) {
		echo '<b>1</b> ' . json_encode($layx) . "<br>";
	}
	$abspath = false;
	if ($layx[0]==false) {
		if (isset($inrasters[$layer])) {
			$layx[0] = true;
			$layx[1] = [
				'type'=>'raster',
				'references' => ['datum' => $inrasters[$layer]]
			];
			$abspath = true;
		}
	}
//	echo '<b>2</b> ' . json_encode($layx) . "<br>";
	if ($layx[0]==false) {
		$res = ['success'=>false,'err'=>'layer not found'];
		echo json_encode($res);
		exit(0);
	}

//	echo '<b>3</b> ' . json_encode($layx) . "<br>";

	$lay = $layx[1];
	if ($lay['type']=='raster') {
		if ($abspath)
			$fname = $lay['references']['datum'];
		else
			$fname = "../../raster/" . $lay['references']['datum'];
	}
	else if ($lay['type']=='tsraster') {
		if ($abspath)
			$fname = $lay['references']['datum'] . $date . ".tif";
		else
			$fname = "../../raster/" . $lay['references']['datum'] . $date . ".tif";
	}
	else {
		$res = ['success'=>false,'err'=>'layer type not supported'];
		echo json_encode($res);
		exit(0);
	}
	$cmd = "/opt/gdalx/gdal_values -json $fname";
//	echo "<b>CMD</b> $cmd<br>";
	$res = [];
	$rc = exec($cmd,$res);
	$resx = implode('',$res);
//	echo "<b> OUT</b> $resx<br>";
	$resj = json_decode($resx,true);
	$resj['success'] = true;
	echo json_encode($resj);
	exit(0);
break;
case 'tif_info':
	$hist_collapse = false;
	$hist_no = 32;
	$layer = ( isset($_REQUEST['layer']) ? $_REQUEST['layer'] : '');
	$date = ( isset($_REQUEST['date']) ? $_REQUEST['date'] : '');
	$layx = recursive_find($datasets,$layer);
	if (layx[0]==false) {
		$res = ['success'=>false,'err'=>'layer not found'];
		echo json_encode($res);
		exit(0);
	}
	$lay = $layx[1];
	if ($lay['type']=='raster') {
		$fname = "../../raster/" . $lay['references']['datum'];
	}
	else if ($lay['type']=='tsraster') {
		$fname = "../../raster/" . $lay['references']['datum'] . $date . ".tif";
	}
	else {
		$res = ['success'=>false,'err'=>'layer type not supported'];
		echo json_encode($res);
		exit(0);
	}
	$cmd = "gdalinfo -json -stats -hist $fname";
//	echo "USER_ID/ENV $user_id,$env\n>";
//	echo "LAYER $layer\n";
//	echo "DATASETS " . ($datasets==null ? 'ERR' : 'OK') . "\n";
//	echo "LAY "  . ($lay==null ? 'ERR' : 'OK') . "\n";
//	echo json_encode($lay) . "\n";
//	echo "TYPE $lay[type]\n";
//	echo "CMD $cmd\n";
	$res = [];
	$rc = exec($cmd,$res);
	$resx = implode('',$res);
	$resj = json_decode($resx,true);
	unset($resj['driverShortName']);
	unset($resj['driverlongName']);
	unset($resj['files']);
	if ($hist_collapse) {
	}
	$resj['success'] = true;
	echo json_encode($resj);
break;
case 'tif_bbox':
//	echo json_encode($_REQUEST) . "<br>";
	$datapath = '../../raster/';
	$lay = $_REQUEST['lay'];
	$file = "$datapath/$lay";
//	echo "$file<br>";
	$info = get_gdalinfo($file);
	$srs = get_gdalsrsinfo($file);
//	echo json_encode($info) . "<br>";
//	echo json_encode($srs) . "<br>";
//	$cs = $info['coordinateSystem'];
	$cc = $info['cornerCoordinates'];
	$ll = $cc['lowerLeft'];
	$ur = $cc['upperRight'];
	// "id": {    "authority": "EPSG",    "code": 32633 }
	$epsg = $srs['id']['authority'] . ':' . $srs['id']['code']; 
	$xmin = $ll[0];
	$xmax = $ur[0];
	$ymin = $ll[1];
	$ymax = $ur[1];
	$reply = [
		'success' => true,
		'bbox' => [
			'epsg' => $epsg,
			'bbox' => [ $xmin , $ymin , $xmax ,$ymax ] 
		]
	];
break;
default:
	$reply = [
		'success' => false,
		'error' => "Unknown act '$act'",
	];
break;
}

echo json_encode($reply);

?>

