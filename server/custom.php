<?php
	session_start();
	require_once('../etc/dbconfig.php');
	if(file_exists('../etc/buildcustom.php')){
		include('../etc/buildcustom.php');
	}
	if(isset($_SESSION['id'])){
		$user_id=$_SESSION['id'];
	}
	else{
		$user_id=null;
	}
	//var_dump($_SESSION);echo "<br>";
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	//echo "<b>mode</b> " . ($mode ? 'true' : 'false') . '<br>'; 
	if ($mode) {
		return buildcustom($user_id);
	}
	else {
		if (is_null($user_id)) {
			$custom="custom.json";
		}
		else if(file_exists('../etc/users.json')){
			$users_s = file_get_contents('../etc/users.json');
			$users=json_decode($users_s,true);
			$custom=$users[$user_id]["custom"];
		}
		else {
			$custom="custom.json";
		}
		//echo "<b>custom</b> ../etc/$custom<br>";
		readfile("../etc/$custom");
	}
?>
