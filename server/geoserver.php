<?php

// $ref = nome del layer
// $ws = nome del workspace
// $user = credenziali d'accesso a geoserver nel formato login:password
// $source_file = nome del file raster da caricare
// $stile_name = nome dello stile
// $test =flag di test, solo echo del comando no esecuzione


/*

	$r  = "<featureType><name>$name$</name><nativeName>$name$</nativeName><title>$name$</title>";
	$r .= "<keywords><string>$name$</string></keywords><srs>EPSG:$srs$</srs>";
	$r .= "<projectionPolicy>FORCE_DECLARED</projectionPolicy><enabled>true</enabled>";
	$r .= "<metadata><entry key=\"cachingEnabled\">false</entry><entry key=\"JDBC_VIRTUAL_TABLE\">";
    $r .= "<virtualTable><name>$name$</name><sql>SELECT * FROM $table$ WHERE %where%</sql>";
	$r .= "<escapeSql>false</escapeSql><keyColumn>$gid$</keyColumn>";
	$r .= "<geometry><name>$geom$</name><type>Geometry</type><srid>$srs</srid></geometry>";
	$r .= "<parameter><name>where</name><defaultValue>true</defaultValue><regexpValidator>[^;]+</regexpValidator></parameter>";
	$r .= "</virtualTable></entry></metadata></featureType>";

*/

function PublishCmd($id,$cmd) {
	echo "<b>$id</b> " .  htmlspecialchars($cmd) . "<br>";
}

function BuildDefineXML($name,$srs,$table,$gid,$geom,$bbox,$type,$where=false) {
	$r  = "<featureType><name>$name</name><nativeName>$name</nativeName><title>$name</title>";
	$r .= "<keywords><string>$name</string></keywords><srs>EPSG:$srs</srs>";
	$r .= "<projectionPolicy>FORCE_DECLARED</projectionPolicy><enabled>true</enabled>";
	$r .= $bbox;
	$r .= "<metadata><entry key=\"cachingEnabled\">false</entry><entry key=\"JDBC_VIRTUAL_TABLE\">";
	if ($where) {
	    $r .= "<virtualTable><name>$name</name><sql>SELECT * FROM $table WHERE %where%</sql>";
	}
	else {
	    $r .= "<virtualTable><name>$name</name><sql>SELECT * FROM $table</sql>";
	}
	$r .= "<escapeSql>false</escapeSql><keyColumn>$gid</keyColumn>";
	$r .= "<geometry><name>$geom</name>";
	if ($type!='')
		$r .= "<type>$type</type>";
	else
		$r .= "<type>Geometry</type>";

	$r .= "<srid>$srs</srid></geometry>";
	if ($where) {
		$r .= "<parameter><name>where</name><defaultValue>true</defaultValue><regexpValidator>[^;]+</regexpValidator></parameter>";
	}
	$r .= "</virtualTable></entry></metadata></featureType>";
	return $r;
}

//
// pubblica un raster in formato tiff
//
function PublishRaster($ref,$ws,$user,$source_file,$stile_name,$test=true) {
	global $datapath,$baseurl;

	$X = "PUT";
	$H = "Content-type: text/plain"; 
	$d = "file://$source_file";
	$url = "workspaces/$ws/coveragestores/$ref/external.geotiff?configure=first&coverageName=$ref";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD1",$pr_cmd1);
	}
	else {
		exec($pr_cmd1);
	}

	$H = "Content-type: text/xml";
	$d = "<layer><defaultStyle><name>$stile_name</name></defaultStyle></layer>";
	$url = "layers/$ws:$ref";
	$pr_cmd2 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD2",$pr_cmd2);
	}
	else {
		exec($pr_cmd2);
	}
}

//
// pubblica uno shape arcgis
//
function PublishShape($ref,$ws,$user,$source_file,$stile_name,$test=true) {
	global $datapath,$baseurl;

	$X = "PUT";
	$H = "Content-type: text/plain"; 
	$d = "file://$source_file";
	$url = "workspaces/$ws/coveragestores/$ref/external.geotiff?configure=first&coverageName=$ref";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD1",$pr_cmd1);
	}
	else {
		exec($pr_cmd1);
	}

	$H = "Content-type: text/xml";
	$d = "<layer><defaultStyle><name>$stile_name</name></defaultStyle></layer>";
	$url = "layers/$ref";
	$pr_cmd2 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD2",$pr_cmd2);
	}
	else {
		exec($pr_cmd2);
	}
}

//
// pubblica uno shape postgis
//
function PublishPG($ref,$ws,$user,$source_file,$srs,$gid,$geom,$bbox,$stile_name,$test=true) {
	global $datapath,$baseurl;
	global $gspgstore;
	$X = "POST";
	$H = "Content-type: text/xml";
	$d = BuildDefineXML($source_file,$srs,$source_file,$gid,$geom,$bbox,'',true);
	$url = "workspaces/$ws/datastores/$gspgstore/featuretypes";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";

	if ($test)
		PublishCmd("CMD1",$pr_cmd1);
	else
		exec($pr_cmd1);

	$X = "PUT";
	$H = "Content-type: text/xml";
	$d = "<layer><defaultStyle><name>$stile_name</name></defaultStyle></layer>";
	$url = "layers/$ref";
	$pr_cmd2 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test)
		PublishCmd("CMD2",$pr_cmd2);
	else
		exec($pr_cmd2);

}

//
// cancella un layer
//
function DeleteLayer($ws,$user,$name) {
	global $datapath,$baseurl;
	global $gspgstore;

}

function CreateWorkspace($ws,$user,$test=true) {
	global $datapath,$baseurl;

	$X = "POST";
	$H = "Content-type: text/xml";
	$d = "<workspace><name>$ws</name></workspace>";
	$url = "workspaces";
	$pr_cmd1 = "curl -u $user -X$X -H '$H' -d '$d' '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD1",$pr_cmd1);
	}
	else {
		exec($pr_cmd1);
	}
}

function Reload($ws,$user,$test=true) {
	global $datapath,$baseurl;

	$X = "POST";
	$url = "reload";
	$pr_cmd1 = "curl -u $user -X$X '$baseurl$url'";
	if ($test) {
		PublishCmd("CMD1",$pr_cmd1);
	}
	else {
		exec($pr_cmd1);
	}
}

?>
