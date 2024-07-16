<?php

session_start();

function get_userid($un) {
	global $users_from_db;
	if($users_from_db){
		$id = get_user($un);
		if($id<0){
			$uid = 0;
		}
		else {
            if (is_array($id)) {
                $uid = $id['id'];
            }
            else {
                $uid = $id;
            }
		}
	}
	else if (file_exists('../etc/users.json')) {
		$users_s = file_get_contents('../etc/users.json',true);
		$users = json_decode ($users_s,true);
		$result = false;
		for($i=0;$i<count($users);$i++) {
			if ($users[$i]['name']==$un) {
				$uid = $i;
			}
		}
	}
	else {
		$uid = 0;
	}
	return $uid;
}

require_once('build_lib.php');
require_once('../etc/dbconfig.php');
if(file_exists('../etc/blddatasets.php')){
	include('../etc/blddatasets.php');
}
if(file_exists('../etc/builduser.php')){
	include('../etc/builduser.php');
}


if(isset($_SESSION['id'])){
	$user_id=$_SESSION['id'];
}
else{
	$user_id=null;
}

if (isset($_REQUEST['EXTUID'])) {
	$user_id = $_REQUEST['EXTUID'];
}
else if (isset($_REQUEST['NAME'])) {	// tenta accesso diretto per nome utente
	$un = $_REQUEST['NAME'];
	$user_id = get_userid($un);
}

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
$extras = (isset($_REQUEST['extras']) ? $_REQUEST['extras'] : ''); 
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );

if ($mode) {
	echo blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users = json_decode($users_s,true);
		$datasets = $users[$user_id]["datasets"];
		if (is_array($datasets)) {
			$datasets = $datasets[$env];
		}
	}
	else {
		$datasets = "datasets.json";
	}
	readfile("../etc/$datasets");
}
?>
