<?php

require_once('gdal.php');
	echo "$argc\n";
	echo "$argv[0]\n";
	echo "$argv[1]\n";
	$info = gdalinfo($argv[1]);
	foreach($info as $i=>$v) {
		echo "$i $v\n";
	}

	return;

	for($i=2;$i<$argc;$i++) {
		
		$info = gdalinfo($argv[$i]);
		echo "raster $argv[$i]:\n";
		foreach($info as $i=>$v) {
			echo "$i $v\n";
		}
	}
	
?>	