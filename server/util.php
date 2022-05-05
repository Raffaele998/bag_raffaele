<?php
session_start();
require_once('../etc/dbconfig.php');
if(isset($need_session)){
	/*echo('settata');
	var_dump($need_session);*/
}
else{
	$need_session=true;
}
$action=$_REQUEST['act'];
$result["success"]=false;
switch($action){
	case 'check':
		if($need_session){
			if(isset($_SESSION['id'])){
				$result["success"]=true;
			}
		}
		else{
			$result["success"]=true;
		}
	break;
	default:
		$result["errors"]["reason"]="Richiesta non implementata!";
	break;
}
echo json_encode($result);
?>