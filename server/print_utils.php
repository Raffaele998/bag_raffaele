<?php

// https://ows.mundialis.de/services/service?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities
// layer disponibili/attivo
		$bglay = 'OSM-WMS';
//		$bglay = 'TOPO-WMS';
//		$bglay = 'TOPO-OSM-WMS';
//		$bglay = 'OSM-Overlay-WMS';
//		$bglay = 'SRTM30-Hillshade';
//		$bglay = 'SRTM30-Colored';
//		$bglay = 'SRTM30-Colored-Hillshade';
//		$bglay = 'SRTM30-Contour';

// prepara la stringa bbox a partire dal bounding box
function bbbox($r,$imgw,$imgh) {
	$sx = ($r['xmax']-$r['xmin'])/2;	// mezza dimensione
	$sy = ($r['ymax']-$r['ymin'])/2;
	$cx = ($r['xmax']+$r['xmin'])/2;	// centro
	$cy = ($r['ymax']+$r['ymin'])/2;

 	$imgw *= 2;
	$imgh *= 2;

	//echo "SZ $imgw $imgh<br>";
	//echo "CC $cx $cy<br>";
	//echo "PR SS $sx $sy<br>";
	//echo "PR S " . $sx/$sy . "<br>";
	//echo "PR I " . $imgw/$imgh . "<br>"; 
	if ( ($sx/$sy) > ($imgw/$imgh) ) {
		$sy = $sx*($imgh/$imgw);
	}
	else {
		$sx = $sy*($imgw/$imgh);
	}
	//echo "AF SS $sx $sy<br>";
	//echo "AF S " . $sx/$sy . "<br>";
	//echo "AF I " . $imgw/$imgh . "<br>"; 
	$xxmin = $cx-$sx;
	$xxmax = $cx+$sx;
	$yymin = $cy-$sy;
	$yymax = $cy+$sy;

	$bb = "$xxmin,$yymin,$xxmax,$yymax";

	return $bb;
}

// url del layer di sfondo 
function osmurl($w,$h,$srid,$bb) {
	global $bglay;
	$osmurl = "https://ows.mundialis.de/services/service?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$bglay&TILED=false&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=&BBOX=$bb";
	return $osmurl;
}

function wmsurl($w,$h,$srid,$bb,$gshost,$userlayer,$userlayervp,$sty='') {
global $debug;
	if ($debug) 
		echo "<b>wmsurl($w,$h,$srid,$bb,$gshost,$userlayer,$userlayervp,$sty)<b><br>";
    if (strpos($gshost,'?')===false)
	    $br = '?';
	else
	    $br = '&';
	if ($userlayervp=='') {
		if ($sty=='')
			$url = "$gshost{$br}SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=&BBOX=$bb";
		else
			$url = "$gshost{$br}SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=$sty&BBOX=$bb";
	}
	else {
		if ($sty=='')
			$url = "$gshost?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&viewparams=$userlayervp&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=&BBOX=$bb";
		else
			$url = "$gshost?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&viewparams=$userlayervp&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=$sty&BBOX=$bb";
	}
	if ($debug) 
		echo "<b>wmsurl.return '$url'</b><br>";
	return $url;
}

// via WMS stile di default
function legurl($gshost,$userlayer,$userlayervp,$wh=20) {
    if (strpos($gshost,'?')===false)
	    $br = '?';
	else
	    $br = '&';
	if ($userlayervp=='') 
		$url = "$gshost{$br}REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=$wh&HEIGHT=$wh&LAYER=$userlayer";
	else
		$url = "$gshost{$br}REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=$wh&HEIGHT=$wh&LAYER=$userlayer";
	return $url;
}

// via WMS stile alternativo
function legurlst($gshost,$userlayer,$userlayervp,$sty,$wh=20) {
    if (strpos($gshost,'?')===false)
	    $br = '?';
	else
	    $br = '&';
	if ($userlayervp=='') 
		$url = "$gshost{$br}REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=$wh&HEIGHT=$wh&LAYER=$userlayer&STYLE=$sty";
	else
		$url = "$gshost{$br}REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=$wh&HEIGHT=$wh&LAYER=$userlayer&STYLE=$sty";
	return $url;
}

function legurlx($gshost,$style,$wh=20) {
	$url = "../$style";
	return $url;
}

// ritorna la lunghezza del ruler normalizzata
function rulersz($sz) {
	$sizes = [
		1,2,5,
		10,20,50,
		100,200,500,
		1000,2000,5000,
		10000,20000,50000,
		100000
	];
	for($i=0;$i<count($sizes);$i++) {
		if ($sizes[$i]>$sz)
			return $sizes[$i];
	}
	return $sizes[count($sizes)-1];
}
?>
