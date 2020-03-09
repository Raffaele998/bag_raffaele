<?php

//require_once('../plugins/landsupport/ras_coverage.php');


function static_describecoverage($nil,$src) {
	$inf['dates'] = array('2006/01/01T00','2009/01/01T00','2012/01/01T00','2015/01/01T00');
	return $inf;
}

function blddatasets($user_id) {
	global $connection;
	$dataset = 'datasets.json';

	$conn = pg_connect($connection);

	$dt_s = file_get_contents("../etc/$dataset");
	$dt = json_decode($dt_s,true);

	$roipos = 0;

	if (true) {
		// popolamento dei tsraster di rasdaman IN MANIERA STATICA ed aggancio del folder roi
		for($i=0;$i<count($dt);$i++) {
			if ($dt[$i]['name']=='roi') {
				$roipos = $i;
			}
			for($j=0;$j<count($dt[$i]['items']);$j++) {
				if ($dt[$i]['items'][$j]['type']=='tsraster') {
//					echo "tsraster<br>";
					$ras = $dt[$i]['items'][$j]['references']['geoserverurlsrv'];
					$src = $dt[$i]['items'][$j]['references']['geoserver'];
//					echo "$ras $src<br>";
					$inf = static_describecoverage($ras,$src);
//					var_dump($inf);echo "<br>";
					for($k=0;$k<count($inf['dates']);$k++) {
						$dty = $inf['dates'][$k];
						$dtyy = explode('T',$dty);									// remove time infos
						$dtx = str_replace('/','',str_replace('-','',$dtyy[0]));	// remove / and -
						$dt[$i]['items'][$j]['date'][] = $dtx;
					}
				}
			}
		}
		// aggiunge gli user layer della ROI
		$sql = "SELECT distinct layername FROM system.roi WHERE users_id=$user_id";
		$res = pg_query($conn,$sql);
		while($r = pg_fetch_assoc($res)) {
			$vp = "id:$user_id;layername:$r[layername]";
			$sp = "users_id=$user_id and layername='" . pg_escape_string($r['layername']) . "'";
			$dt[$roipos]['items'][] = array(
				'name' => "userlayer_$r[layername]",
				'title' => $r['layername'],
				'type' => 'vector',
				'menu' => array(),
				'tools'  => array("info","attributesT","downloadlayer","deleteUL"),
				'visibility' => false,
				'references' => array(
					'geoserver' => 'landsupport:roi',
					'type' => 'postgis',
					'datum' => 'system.roi',
					'extraParams' => array(
						'viewparams'=>$vp,
						'sqlparams' => $sp,
						'geomname' => 'geom'
					),
					'fidfield' => 'gid',
					'idfield' => 'gid',
					'precalculated' => false
				)
			);
		}
	}
	else {
		// popolamento dei tsraster di rasdaman
		for($i=0;$i<count($dt);$i++) {
			for($j=0;$j<count($dt[$i]['items']);$j++) {
				if ($dt[$i]['items'][$j]['type']=='tsraster') {
//					echo "tsraster<br>";
					$ras = $dt[$i]['items'][$j]['references']['geoserverurlsrv'];
					$src = $dt[$i]['items'][$j]['references']['geoserver'];
//					echo "$ras $src<br>";
					$inf = ras_describecoverage($ras,$src);
//					var_dump($inf);echo "<br>";
					for($k=0;$k<count($inf['dates']);$k++) {
						$dty = $inf['dates'][$k];
						$dtyy = explode('T',$dty);									// remove time infos
						$dtx = str_replace('/','',str_replace('-','',$dtyy[0]));	// remove / and -
						$dt[$i]['items'][$j]['date'][] = $dtx;
					}
				}
			}
		}
		// aggiunge gli user layer della ROI
		$sql = "SELECT distinct layername FROM system.roi WHERE users_id=$user_id";
		$res = pg_query($conn,$sql);
		while($r = pg_fetch_assoc($res)) {
			$vp = "id:$user_id;layername:$r[layername]";
			$sp = "users_id=$user_id and layername='" . pg_escape_string($r['layername']) . "'";
			$dt[0]['items'][] = array(
				'name' => "userlayer_$r[layername]",
				'title' => $r['layername'],
				'type' => 'vector',
				'menu' => array(),
				'tools'  => array("info","attributesT","downloadlayer","deleteUL"),
				'visibility' => false,
				'references' => array(
					'geoserver' => 'landsupport:roi',
					'type' => 'postgis',
					'datum' => 'system.roi',
					'extraParams' => array(
						'viewparams'=>$vp,
						'sqlparams' => $sp,
						'geomname' => 'geom'
					),
					'fidfield' => 'gid',
					'idfield' => 'gid',
					'precalculated' => false
				)
			);
		}
	}
	return json_encode($dt,true);	

}

?>