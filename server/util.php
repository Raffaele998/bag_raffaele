<?php
session_start();

$action=$_REQUEST['act'];
$result["success"]=false;
switch($action){
	case 'check':
		if(isset($_SESSION['id'])){
			$result["success"]=true;
		}
	break;
	default:
		$result["errors"]["reason"]="Richiesta non implementata!";
	break;
}
echo json_encode($result);
?>