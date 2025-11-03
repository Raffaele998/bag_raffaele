<?php

session_start();

$logfile = '../userlayers/catalog.txt';
$datadir = '../userlayers';
$urldir = 'userlayers';

$uid = (isset($_SESSION['id']) ? $_SESSION['id'] : -1);

$time = time();
$fname = "ul_" . $time . ".kml" ;
$tname = $_FILES['file']['name'];
$pi = pathinfo($tname);
$ext = strtolower($pi['extension']);

//echo "SESSION ";var_dump($_SESSION);echo "<br>";
//echo "REQUEST ";var_dump($_REQUEST);echo "<br>";
//echo "FiLES ";var_dump($_FILES);echo "<br>";
//echo "OUTPUT "; echo "$datadir/$fname <br>";
//echo "URL " : echo "$urldir/$fname <br>";

if ($ext=='kml') {
	$ofn = "$datadir/0_$fname.log";
	$of = fopen($ofn,"w");
	$fnamegg = 'N/A';
	if (true) {
		$rc = move_uploaded_file($_FILES['file']['tmp_name'], "$datadir/0_$fname");
		$cmd = "ogrinfo -q $datadir/0_$fname";
		fwrite($of,"$cmd\n");
		$res = [];
		exec($cmd,$res);
		fwrite($of,count($res) ."\n");
		fwrite($of,"$res[0]\n");
		$ll = explode(' ',$res[0]);
		$layname = $ll[1];
		$cmd = "ogr2ogr -f LibKML -sql 'SELECT FID AS id,* FROM \"$layname\"' $datadir/$fname $datadir/0_$fname";
		fwrite($of,"$cmd\n");
		$res = [];
		exec($cmd,$res);
	}
	else {
		$rc = move_uploaded_file($_FILES['file']['tmp_name'], "$datadir/$fname");
	}
	$rcs = ($rc ? 'T' : 'F');
}
else if ($ext=='geojson') {
	$fnamegg = "ul_" . $time . ".jeogson" ;
	$rc = move_uploaded_file($_FILES['file']['tmp_name'], "$datadir/$fnamegg");
	$cmd = "ogr2ogr -f KML $datadir/$fname $datadir/$fnamegg";
	$rc1 = exec($cmd);
	$rcs = ($rc ? 'T' : 'F');
}


$dtime = date('Y-m-d H:i:s',$time);
@$record = "$time,$dtime,$uid,$rcs,$tname,$fname,$fnamegg\n";
@$f =fopen($logfile,"a");
@fwrite($f,$record);
@fclose($f);

//echo "RC " . ($rc ? 'OK' : 'Error') . "<br>";

$reply = [
	'success' => true,
	'fname' => $tname,
	'name' => $fname,
	'url' => "$urldir/$fname"
];

echo json_encode($reply);

?>
