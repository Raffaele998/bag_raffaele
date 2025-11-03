<?php
	session_start();

	require_once('../etc/dbconfig.php');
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
	//var_dump($_SESSION);echo "<br>";
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );

	$users_s = file_get_contents('../etc/users.json');
	$users = json_decode($users_s,true);

	if (isset($users[$user_id]['env'])) {
		$envs = $users[$user_id]['env'];
		for($i=0;$i<count($envs);$i++) {
			$data[] = ['id'=>$i,'name'=>$envs[$i]];
		}
	}
	else {
		$data = ['id'=>0,'name'=>'Default'];
	}

	$reply = [
		'success' => true,
		'data' => $data,
		'totaldata' => count($data)
	]; 
	echo json_encode($reply);
?>
