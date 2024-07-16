<?php
//
// gestione dei risultati precalcolati per lo zonal-attibute vector/raster
//

require_once('../etc/dbconfig.php');
require_once('gdal.php');
require_once('find_layer.php');

function nannize($v) {
	if ($v=='nan' || $v=='-nan')
		$v = '0';
	else if ($v=='inf' || $v=='-inf')
		$v = '0';
	return $v;
}

function insert($vector,$raster,$gid,$data,$area,$min,$max,$avg,$stddev,$count) {
	$sql = "insert into zaresults(vector,raster,gid,data,area,min,max,avg,stddev,count) VALUES ('$vector','$raster',$gid,'$data',$area,$min,$max,$avg,$stddev,$count);";
	pg_query($sql);
}

// trova il riferimento allo shape/raster/time_serie
// non usato!
function lookup($datasets,$name) {
	foreach($datasets[0]['items'] as $ds) {			
		if ($ds['name']==$name) {
			return $ds;
		}
	}
	return false;
}

function do_list($datasets) {
	foreach($datasets as $dsx) {
		foreach($dsx['items'] as $ds) {
			if ($ds['type']=='vector')
				$dsv[] = $ds['name'];
			else if ($ds['type']=='tsraster') {
				$dsr[] = $ds['name'];
				$dsrt[] = "tsraster";
				$dsrn[] = count($ds['date']);
			}
			else if ($ds['type']=='raster') {
				$dsr[] = $ds['name'];
				$dsrt[] = "raster";
				$dsrn[] = 1;
			}
		}
	}
	echo "vectors: " . count($dsv) . " rasters: " . count($dsr) . "<br>";
	echo "<table border=1>";
	echo "<tr><th></th>";
	for($i=0;$i<count($dsr);$i++) {
		$v = "$dsr[$i] size $dsrn[$i]";
		echo "<th>$v</th>";
	}
	echo "<th></th></tr>";
	echo "<tr><td></td>";
	for($i=0;$i<count($dsr);$i++) {
		$v = $dsr[$i];
		$link = "zabuilder.php?act=add&raster=$v"; 
		echo "<td><a href=\"$link\">Generate All</a></td>";
	}
	echo "<td></td></tr>";
	foreach($dsv as $v) {
		echo "<tr><th>$v</th>";
		foreach($dsr as $r) {
			$link = "zabuilder.php?act=add&vector=$v&raster=$r";
			$sql = "select count(*) as cc FROM zaresults WHERE raster='$r' AND vector='$v'";
			$res = pg_query($sql);
			$r = pg_fetch_assoc($res);
			$nn = $r['cc'];
			echo "<td>No. Rec. $nn <a href=\"$link\">Generate</a></td>";
		}
		$link = "zabuilder.php?act=add&vector=$v";
		echo "<td><a href=\"$link\">Generate All</a></td>";			
		echo "</tr>";
	}
	echo "</table>";
}

function generateone($datasets,$shp,$layer) {
	global $datapath,$codepath,$OGRPostgis;

	$dbg = false;
	$test = false;
	$store = true;

	$feat = '';											// il/i poligoni su cui calcolare lo ZA, se vuoto per tutti i poligoni
	$rc = recursive_find($datasets,$layer); 
	$foundlayer = ($rc[0]?1:0);
	$dslayer = $rc[1];

	$rc = recursive_find($datasets,$shjp); 
	$foundshp = ($rc[0]?1:0);
	$dsshp = $rc[1];

	if($dslayer['type']=='tsraster') {
		$datex = $dslayer['date'];					// tutte le date di una time serie
	}
	else {
		$datex[] = '';								// singola raster
	}
	if ($dbg) {
		echo "layer: '$layer' $foundlayer shp: '$shp' $foundshp<br>";
		echo "dates: ";var_dump($datex);echo "<br>";
		if (count($datex)==1 && $datex[0]=='')
			echo "single raster<br>";
		else
			echo "time_series<br>";
	}
// 		-sql $sql
// 		-l $layername
// 		-where $where

	$OType = "Int32";												// tipo di dato per il raster di mascheratura
	$sql = '';
	$mode = 'shape';
	$layername = $dsshp['references']['datum'];
	$srcfld = $dsshp['references']['idfield'];
	$where = ( $feat=='' ? '' : "-where '$srcfld in ($feat)'" );
	if ( isset($dsshp['references']['type']) && $dsshp['references']['type']=='postgis' ) {
		if ($dbg)
			echo "Shape is POSTGIS<br>";
		$OGRsrc = $OGRPostgis;
		$OGRlayer = $layername;
	}
	else {
		$OGRsrc = "../$datapath/" .$dsshp['references']['datum'] . '.shp';
		$OGRlayer = '';
	}
	if ($dbg) {
		echo "-- layername: $layername srcfld: $srcfld where: $where ogrsrc: $OGRsrc<br>"; 
	}

	$currelement = 0;
	foreach($datex as $date) {										// per tutte le date ...
		$currelement++;
		if ($dbg)
			echo "PROCESSING ($currelement) $date<br>";
		
		$srcraster = "../$datapath/" . $dslayer['references']['datum'] . $date . '.tif' ;
		$srcinfo = gdalinfo($srcraster);
		$tmplayer = "ZAB";
		$tmpshp = "/tmp/ZAB.shp";
		$tmpdst = "/tmp/ZABX.tif";
		$SRID = $srcinfo['AUTHCODE'];
		$pxsz = abs($srcinfo['PIXELSZX']) . ' ' . abs($srcinfo['PIXELSZY']);
		if ($dbg)
			echo "srcraster '$srcraster' OGRsrc '$OGRsrc'<br>";
		$cmd = "ogr2ogr -a_srs EPSG:$SRID -t_srs EPSG:$SRID $tmpshp $OGRsrc $OGRlayer";
		if ($dbg)
			echo "$cmd<br>";
		if (!$test) {
			$res = array();
			exec($cmd,$res);
			if ($dbg)
				var_dump($res);
		}
		// rasterizza lo shape 
		$cmd = "gdal_rasterize -a $srcfld $where -l $tmplayer -a_srs EPSG:$SRID -a_nodata -99999 -init -99999 -tr $pxsz -ot $OType $tmpshp $tmpdst";	
		if ($dbg)
			echo "$cmd<br>";
		if (!$test) {
			$res = array();
			exec($cmd,$res);
			if ($dbg)
				var_dump($res);
		}
		// esegue lo zonal statistics
		$cmd = "$codepath/gdal_za -jj -s -z $tmpdst $srcraster";
		if ($dbg)
			echo "$cmd<br>";
		if (!$test) {
			$res = array();
			$rc = exec($cmd,$res);
			if ($dbg)
				var_dump($res);
			$sx = '';				// raccoglie l'output lo concatena e lo decodifica
			foreach($res as $v)
				$sx .= $v;
			$sj = json_decode($sx,true);
			if ($sj['success']==true) {
				$r = $sj['data'];
				if ($sdbg)
					echo " gdal_za found " . count($r) . "<br>";
				foreach($r as $r1) {
					$gid = $r1['idx'];
					$area = nannize($r1['area']);
					$min = nannize($r1['min']);
					$max = nannize($r1['max']);
					$avg = nannize($r1['avg']);
					$stddev = nannize($r1['stddev']);
					$count = $r1['count'];
					$datez = substr($date,0,4) . '-' . substr($date,4,2) . '-' . substr($date,6,2);
					if ($store) 
						insert($shp,$layer,$gid,$datez,$area,$min,$max,$avg,$stddev,$count);
				}
			}
			else {
				echo "gdal_za failure<br>";
				echo "--- " . json_last_error() . "<br>";
				echo "--- " . json_last_error_msg() . "<br>";
				echo $sx;
				$errcount++;
			}
		}
		@unlink('/tmp/ZAB.shp');
		@unlink('/tmp/ZAB.shx');
		@unlink('/tmp/ZAB.dbf');
		@unlink('/tmp/ZAB.prj');
		@unlink($tmpdst);
	}
	return 0;

}

function generate($datasets,$shp,$layer) {
	if ($shp=='') {
		foreach($datasets as $dsx) {
			foreach($dsx['items'] as $ds) {							// trova il riferimento al raster/time_serie
				if ($ds['type']=='vector') {
					$shp1 = $ds['name'];
					generateone($datasets,$shp1,$layer);
				}
			}
		}
	}
	else if ($layer=='') {
		foreach($datasets as $dsx) {
			foreach($dsx['items'] as $ds) {							// trova il riferimento al raster/time_serie
				if ($ds['type']=='raster' || $ds['type']=='tsraster') {
					$layer1 = $ds['name'];
					generateone($datasets,$shp,$layer1);
				}
			}
		}
	}
	else {
		generateone($datasets,$shp,$layer);
	}
}

function generateall($datasets) {
	global $dbg;

	foreach($datasets as $dsx) {
		foreach($dsx['items'] as $ds) {
			if ($ds['type']=='vector')
				$vectors[] = $ds['name'];
			else if ($ds['type']=='tsraster')
				$rasters[] = $ds['name'];
			else if ($ds['type']=='raster')
				$rasters[] = $ds['name'];
		}
	}
	$recno = 0;
	$errcount = 0;
	foreach($rasters as $layer) {
		foreach($vectors as $shp) {
			$recno += generate($datasets,$shp,$layer);
		}
	}
	echo "recno $recno errcount $errcount<br>";
	return $recno;
}

function home() {
global $connection;
global $datasets;
		echo "<b>Gestione dei dati per lo zonal-attribute</b><br>";
		echo "<b>CONNECTION</b> $connection<br>";
		echo "<a href=\"zabuilder.php?act=list\">Manage</a><br>";
		echo "<a href=\"zabuilder.php?act=create\">Create zaresults</a><br>";
		echo "<a href=\"zabuilder.php?act=truncate\">Truncate zaresults</a><br>";
		echo "<a href=\"zabuilder.php?act=drop\">Drop zaresults</a><br>";

		echo "<table border=1>";
		echo "<tr><th>Name</th><th>Type</th><th>Size</th><th></th></tr>";
		foreach($datasets as $dsx) {
			foreach($dsx['items'] as $ds) {
				echo "<tr><td>$ds[name]</td><td>$ds[type]</td><td>";
				if ($ds['type']=='tsraster')
					echo count($ds['date']); 
				else
					echo "N/A";
				echo "</td><td><a href=\"zabuilder.php?act=detail&item=$ds[name]\">Details</td></td></tr>";
			}
		}
		echo "<table>";
}


// main entry
	session_start();

$user_id=$_SESSION['id'];
require_once('build_lib.php');
if (!isset($user_id))
	$user_id = '0';

	if(file_exists('../etc/blddatasets.php')){
    	include('../etc/blddatasets.php');
	}
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	if ($mode) {
		$dataset_s = blddatasets($user_id);
	}
	else {
		$dataset_f = '../etc/datasets.json';
		$dataset_s = file_get_contents($dataset_f);
	}

	$datasets = json_decode($dataset_s,true);

	$codepath = "/opt/gdalx";
	$OGRPostgis = "PG:\"dbname='$dbname' host='$host' port='$dbport' user='$dbuser' password='$dbpwd'\"";

	$dbg = true;
	$test = false;

	$errcount = 0;

	pg_connect($connection);
	$act = (isset($_REQUEST['act']) ? $_REQUEST['act'] : '');
	$dbg = (isset($_REQUEST['debug']) ? true : false );

	switch($act) {
	case '':
		home();
	break;
	case 'detail':
		$item = $_REQUEST['item'];
		echo "<b>Details for '$item'</b><br>";
		foreach($datasets as $dsx) {
			foreach($dsx['items'] as $ds) {
				if ($ds['name']==$item) {
					foreach($ds as $i=>$v) {
						echo "$i ";
						if (is_array($v)) {

						}
						else {
							echo "$v<br>";
						}
					}
				}
			}
		}
	break;
	case 'dataset':
		var_dump($datasets);
	break;
	case 'create':
		$sql  = "CREATE TABLE IF NOT EXISTS zaresults (id serial NOT NULL,vector character varying,raster character varying,gid integer,data date,";
		$sql .= "area double precision,min double precision,max double precision,avg double precision,stddev double precision,count integer,";
		$sql .= "CONSTRAINT \"zaresults_PK\" PRIMARY KEY (id)) WITH (OIDS=FALSE);";
		$sql .= "ALTER TABLE zaresults OWNER TO postgres;";
		$sql .= "CREATE INDEX \"zaresults_IDX1\" ON zaresults USING btree(vector COLLATE pg_catalog.\"default\", raster COLLATE pg_catalog.\"default\", gid, data);";
		@pg_query($sql);
		home();
	break;
	case 'truncate':
		@pg_query("TRUNCATE zaresults;");
		home();
	break;
	case 'drop':
		@pg_query("DROP TABLE IF EXISTS zaresults;");
		home();
	break;
	case 'generate':
		$n = generateall($datasets);
		echo "Inseriti $n records<br>";
	break;
	case 'add':
		$vector = (isset($_REQUEST['vector']) ? $_REQUEST['vector'] : '');
		$raster = (isset($_REQUEST['raster']) ? $_REQUEST['raster'] : '');
		//echo "ADD<br>";
		$n = generate($datasets,$vector,$raster);
		//echo "DONE<br>";
		do_list($datasets);
	break;
	case 'delete':
		$vector = (isset($_REQUEST['vector']) ? $_REQUEST['vector'] : '');
		$raster = (isset($_REQUEST['raster']) ? $_REQUEST['raster'] : '');
		if ( $vector=='' && $raster=='' )
			$sql = "DELETE FROM zaresults WHERE true";
		else if ($vector=='')
			$sql = "DELETE FROM zaresults WHERE raster='$raster';";
		else if ($raster=='')
			$sql = "DELETE FROM zaresults WHERE vector='$vector';";
		else
			$sql = "DELETE FROM zaresults WHERE raster='$raster' AND vector='$vector';";
		pg_query($sql);
	break;
	case 'list':
		do_list($datasets);
	break;
	case 'stats':
		$sql = "SELECT vector,raster,count(*) as cc from zaresults GROUP BY vector,raster ORDER BY vector,raster";
		$res = pg_query($sql);
		echo "<table border=1>";
		echo "<tr><th>Vettore</th><th>Raster</th><th># Records</th></tr>";
		while ($r=pg_fetch_assoc($res)) {
			echo "tr><td>$r[vector]</td><td>$r[raster]</td><td>$r[cc]</td></tr>";
		}
		echo "</table>";
	break;
	}

?>
