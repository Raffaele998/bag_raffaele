<?php

function rec_datasets_scan(&$dt){
	$path="../etc/";
	global $subs;
	for($i=0;$i<count($dt);$i++) {
		if(isset($dt[$i]["INCLUDE"])) {
			$in_datasets_src = file_get_contents($path.$dt[$i]["INCLUDE"]);
			$in_datasets= json_decode($in_datasets_src, true);
			$dt[$i]=$in_datasets;
			$subs=true;
		}
		else if (!isset($dt[$i]['type'])) {
			rec_datasets_scan($dt[$i]['items']);
		}
	}
}

function datasets_scan(&$dt){
	$subs=true;
	while($subs){
		$subs=false;
		rec_datasets_scan($dt);
	}
}

function get_dataset($user_id, $env, $expath = '')
{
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