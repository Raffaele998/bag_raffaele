<?php
	session_start();
	require_once('../etc/dbconfig.php');
	if(file_exists('../etc/blddatasets.php')){
    	include('../etc/blddatasets.php');
	}
	$user_id=$_SESSION['id'];
	$extras = (isset($_REQUEST['extras']) ? $_REQUEST['extras'] : ''); 
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	if ($mode) {
		echo blddatasets($user_id);
	}
	else {
		if(file_exists('../etc/users.json')){
			$users_s = file_get_contents('../etc/users.json');
			$users=json_decode($users_s,true);
			$datasets=$users[$user_id]["datasets"];
		}
		else {
			$datasets="datasets.json";
		}
		readfile("../etc/$datasets");
	}
?>
