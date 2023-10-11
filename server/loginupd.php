<?php
session_start();

include_once('../etc/dbconfig.php');
include_once('../etc/builduser.php');


$id = $_SESSION['id'];

$oldpswd = $_REQUEST['oldpass'];
$newpswd = $_REQUEST['newpass'];

//echo "$id,$oldpswd,$newpswd<br>";

if (true) {						// manca la parte di "admin"
	if($users_from_db){
		$result = false;
		$reaso = "DB users not implemented";
//		$id = check_user($un,$pswd);
//		if($id<0){
//			$result=false;
//		}
//		else {
//			$result=true;
//            if (is_array($id)) {
//                $uid = $id['id'];
//            }
//            else {
//                $uid = $id;
//            }
//			$_SESSION['id']=$uid;
//		}
	}
	else if (file_exists('../etc/users.json')) {
		$users_s = file_get_contents('../etc/users.json',true);
		$users = json_decode ($users_s,true);

		$oldpswdmd5 = md5($oldpswd);
		$newpswdmd5 = md5($newpswd);
		$result = ($users[$id]['password']==$oldpswd) || ($users[$id]['password']==$oldpswdmd5);
		if($result){
			$users[$id]['password'] = $newpswdmd5;
			$users_x = json_encode($users,JSON_PRETTY_PRINT);
			file_put_contents('../etc/users.json',$users_x);
			$reason = '';
		}
		else {
			$reason = 'Invalid old password';
		}
		
	}
	else {
		$result = false;
		$reason = "Missing users.json file";
	}
}

$reply = [
	'success' => $result,
	'errors' => [ 
		'reason' => $reason
	]
];

echo json_encode( $reply );


?>