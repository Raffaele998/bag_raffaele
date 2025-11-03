<?php
	session_start();
	require_once('../etc/dbconfig.php');
	if(file_exists('../etc/buildplugins.php')){
		include('../etc/buildplugins.php');
	}
//	echo "lippa";
	if(isset($_SESSION['id'])){
		$user_id=$_SESSION['id'];
	}
	else{
		$user_id=null;
	}

	$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );

	//var_dump($_SESSION);echo "<br>";
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	//echo "<b>mode</b> " . ($mode ? 'true' : 'false') . '<br>'; 
	if ($mode) {
//		echo "a";
		return buildplugins($user_id,$env);
	}
	else {
//		echo "b";
		if (is_null($user_id)) {
//			echo "c"; 
			$plugins="plugins.json";
		}
		else if(file_exists('../etc/users.json')){
//			echo "d";
			$users_s = file_get_contents('../etc/users.json');
			$users = json_decode($users_s,true);
			if (isset($users[$user_id]["plugins"])) {
				$plugins = $users[$user_id]["plugins"];
				if (is_array($plugins)) {
					$plugins = $plugins[$env];
				}
			}
			else
				$plugins = "plugins.json";
		}
		else {
//			echo "e";
			$plugins="plugins.json";
		}
		//echo "<b>plugins</b> ../etc/$plugins<br>";
		readfile("../etc/$plugins");
	}

?>