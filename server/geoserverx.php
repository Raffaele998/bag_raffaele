<?php

//$OGRsrc = "PG:dbname=soilpro host=localhost port=5432 user=postgres password=ariespac3";
//$ConnStr = "host=localhost dbname=soilpro user=postgres password=ariespac3";

$pr_cmd1 = '';
$pr_cmd2 = '';

$br = "\n"; // "<br>";
$pre = "";  // "<pre>";
$epre = ""; // "</pre>";

$baseurl = "http://localhost:8080/geoserver/rest/";

function GS_log($txt) {
  if (false) {
    $f = fopen("/tmp/gs.txt","a");
    if ($f===false)
      return ;
    fwrite($f,"$txt\n");
    fclose($f);
  }
}

// $ref = nome del layer
// $ws = nome del workspace
// $user = credenziali d'accesso a geoserver nel formato login:password
// $source_file = nome del file raster da caricare
// $stile_name = nome dello stile
// $test =flag di test, solo echo del comando no esecuzuione
function PublishRaster($ref,$ws,$user,$source_file,$stile_name,$test=true) {
	global $datapath,$baseurl;
	global $pr_cmd1,$pr_cmd2;
	global $br,$pre,$epre;
	GS_log("-- PUBLISH RASTER -- ");

	$X = "PUT";
	$H = "Content-type: text/plain"; 
	$d = "file://$source_file";
	$url = "workspaces/$ws/coveragestores/$ref/external.geotiff?configure=first&coverageName=$ref";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		echo "CMD1 $pre$pr_cmd1$epre$br";
	}
	else {
		GS_log($pr_cmd1);
		exec($pr_cmd1);
	}

	$H = "Content-type: text/xml";
	$d = "<layer><defaultStyle><name>$stile_name</name></defaultStyle></layer>";
	$url = "layers/$ws:$ref";
	$pr_cmd2 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		echo "CMD2 $pre$pr_cmd2$epre$br";
	}
	else {
		GS_log($pr_cmd2);
		exec($pr_cmd2);
	}
}

function PublishShape($ref,$ws,$user,$source_file,$stile_name,$test=true) {
	global $datapath;
	global $baseurl;
	global $pr_cmd1;
	global $pr_cmd2;
	global $br,$pre,$epre;
	GS_log("-- PUBLISH SHAPE -- ");

	$X = "PUT";
	$H = "Content-type: text/plain"; 
	$d = "file://$source_file";
	$url = "workspaces/$ws/coveragestores/$ref/external.geotiff?configure=first&coverageName=$ref";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		echo "CMD1 $pre$pr_cmd1$epre$br";
	}
	else {
		exec($pr_cmd1);
	}

	$H = "Content-type: text/xml";
	$d = "<layer><defaultStyle><name>$stile_name</name></defaultStyle></layer>";
	$url = "layers/$ref";
	$pr_cmd2 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		echo "CMD2 $pre$pr_cmd2$epre$br";
	}
	else {
		exec($pr_cmd2);
	}
}

function CreateWorkspace($ws,$user,$test=true) {
	global $baseurl;
	global $pr_cmd1;
	global $pr_cmd2;
	global $br,$pre,$epre;

	$X = "POST";
	$H = "Content-type: text/xml";
	$d = "<workspace><name>$ws</name></workspace>";
	$url = "workspaces";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		echo "CMD1 $pre$pr_cmd1$epre$br";
	}
	else {
		exec($pr_cmd1);
	}
}

function Reload($ws,$user,$test=true) {
	global $baseurl;
	global $pr_cmd1;
	global $pr_cmd2;
	global $br,$pre,$epre;
	GS_log("-- RELOAD -- ");

	$X = "POST";
	$url = "reload";
	$pr_cmd1 = "curl -u $user -X$X '$baseurl$url'";
	if ($test) {
		echo "CMD1 $pre$pr_cmd1$epre$br";
	}
	else {
		GS_log($pr_cmd1);
		exec($pr_cmd1);
	}
}

?>
