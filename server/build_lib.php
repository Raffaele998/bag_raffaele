<?php


$datasets_scan_subs = false;

function rec_datasets_scan(&$dt) {
global $dbg;
global $datasets_scan_subs;
	$path = dirname(__FILE__) . "/../etc/";
	for($i=0;$i<count($dt);$i++) {
		if(isset($dt[$i]["INCLUDE"])) {
			$in_datasets_src = file_get_contents($path.$dt[$i]["INCLUDE"]);
			if (isset($dt[$i]["REPLACE"])) {
				foreach($dt[$i]["REPLACE"] as $src => $dst) {
					$in_datasets_src = str_replace($src,$dst,$in_datasets_src);
				}
			}
			$in_datasets = json_decode($in_datasets_src, true);
			$dt[$i] = $in_datasets;
			$datasets_scan_subs = true;
		}
		else if (!isset($dt[$i]['type'])) {
			rec_datasets_scan($dt[$i]['items']);
		}
	}
}

function datasets_scan(&$dt) {
global $dbg;
global $datasets_scan_subs;
	if ($dbg) {
		echo "<b>datasets_scan</b> " . getcwd() . " " . dirname(__FILE__) . "<br>";
	}
	$datasets_scan_subs = true;
	while($datasets_scan_subs) {
		$datasets_scan_subs = false;
		rec_datasets_scan($dt);
	}
}

function get_dataset($user_id, $env, $expath = '') {
global $dbg;
	$us_s = file_get_contents($expath . '../etc/users.json');
	$us = json_decode($us_s,true);
 
	$u = $us[$user_id];

	if (is_array($u['datasets']))	
		$dataset = $u['datasets'][$env];
	else
		$dataset = $u['datasets'];

	return $dataset;

}

?>