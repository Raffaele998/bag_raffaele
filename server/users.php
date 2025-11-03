<?php
	require_once('../etc/dbconfig.php');
	if(file_exists('../etc/builduser.php')){
		include('../etc/builduser.php');
	}

	//var_dump($_SESSION);echo "<br>";
	$mode = (isset($users_from_db) ? $users_from_db : false ); // false; // ( isset($dinamic_setup) ? $dinamic_setup : false );
	//echo "<b>mode</b> " . ($mode ? 'true' : 'false') . '<br>'; 
	if ($mode) {
		echo buildusers();
	}
	else {
		$users = "users.json";
		readfile("../etc/$users");
	}

?>