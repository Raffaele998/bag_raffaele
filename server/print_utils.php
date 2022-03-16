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

function wmsurl($w,$h,$srid,$bb,$gshost,$userlayer,$userlayervp) {
	if ($userlayervp=='') 
		$url = "http://$gshost?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=&BBOX=$bb";
	else
		$url = "http://$gshost?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPARENT=true&LAYERS=$userlayer&TILED=true&viewparams=$userlayervp&WIDTH=$w&HEIGHT=$h&CRS=EPSG%3A$srid&STYLES=&BBOX=$bb";
	return $url;
}

function legurl($gshost,$userlayer,$userlayervp) {
	if ($userlayervp=='') 
		$url = "http://$gshost?REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=20&HEIGHT=20&LAYER=$userlayer";
	else
		$url = "http://$gshost?REQUEST=GetLegendGraphic&VERSION=1.0.0&FORMAT=image/png&WIDTH=20&HEIGHT=20&LAYER=$userlayer";
	return $url;
}

?>