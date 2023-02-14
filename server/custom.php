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

	require_once('../etc/dbconfig.php');
	if(file_exists('../etc/buildcustom.php')){
		include('../etc/buildcustom.php');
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
	if (isset($_REQUEST['EXTUID'])) {		// tenta accesso diretto per UID
		$user_id = $_REQUEST['EXTUID'];
	}
	else if (isset($_REQUEST['NAME'])) {	// tenta accesso diretto per nome utente
		$un = $_REQUEST['NAME'];
		$user_id = get_userid($un);
		//echo "GOT FOR $un -> $user_id<br>";
	}
	$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );

	//var_dump($_SESSION);echo "<br>";
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	//echo "<b>mode</b> " . ($mode ? 'true' : 'false') . '<br>'; 
	if ($mode) {
		return buildcustom($user_id,$env);
	}
	else {
		if (is_null($user_id)) {
			$custom="custom.json";
		}
		else if(file_exists('../etc/users.json')){
			$users_s = file_get_contents('../etc/users.json');
			$users=json_decode($users_s,true);
			$custom = $users[$user_id]["custom"];
			if (is_array($custom)) {
				$custom = $custom[$env];
			}
		}
		else {
			$custom = "custom.json";
		}
		//echo "<b>custom</b> ../etc/$custom<br>";
		readfile("../etc/$custom");
	}
?>
