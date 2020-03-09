<?php
// utility di supporto GDAL

// info di un raster
function gdalinfo($raster) {
	$cmd = "/opt/gdalx/gdalx  $raster";
	$r = exec($cmd,$res);
	$info = array();
	foreach($res as $v) {
		$vv = explode(':',$v);
		$info[trim($vv[0])] = trim($vv[1]);
	}
	return $info;
}

// esempio d'uso
//  $raster = "/var/www/html/bag1/raster/ndvi20140511.tif";
//  $info = gdalinfo($raster);
//  foreach($info as $i=>$v)
//	  echo "$i -> '$v' <br>"; 

?>

