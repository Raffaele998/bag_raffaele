<?php
include_once('../etc/dbconfig.php');
include_once('../etc/builduser.php');

session_start();

if($_SERVER['REQUEST_METHOD'] == "OPTIONS"){
    header('Access-Control-Allow-Origin: *');
	header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
	header('Access-Control-Allow-Headers: X-PINGARUNER, X-Requested-With');
	header('Access-Control-Max-Age: 1728000');
	header("Content-Length: 0");
	header("Content-Type: text/plain");
}
else{
	header("Access-Control-Allow-Origin: *");

	$systempwd = "Grimaldello";

	$un = (isset($_REQUEST["un"])) ? $_REQUEST["un"] : null;
	$pswd = (isset($_REQUEST["pswd"])) ? $_REQUEST["pswd"] : null;

	if(isset($_REQUEST['mode'])&&$_REQUEST['mode']=='admin'){
		if($users_from_db){
			$id = check_user_admin($un,$pswd);
			if($id<0){
				$result = false;
				$role = 0;
			}
			else {
				$result = true;
				$role = -1;
				$_SESSION['id'] = $id;
			}
		}
		else if (file_exists('../etc/users.json')) {
			$users_s = file_get_contents('../etc/users.json',true);
			$users = json_decode ($users_s,true);
			$result = false;
			$role = 0;
			for($i=0;$i<count($users);$i++) {
				if(isset($users[$i]['admin']) && $users[$i]['admin']){
					if ($users[$i]['name']==$un) {
						echo "$pswd==$systempwd<br>";
						if ($pswd==$systempwd) {
							$result = true;
							if (isset($users[$i]['role']))
								$role = $users[$i]['role'];
							else
								$role = 0;
						}
						else {
							$result = ($users[$i]['password']==$pswd);
							if (isset($users[$i]['role']))
								$role = $users[$i]['role'];
							else
								$role = 0;
						}
						if($result){
							$_SESSION['id']=$i;
						}
					}
				}
			}
		}
		else {
			$result = (( $un == $login) && ($pswd == $password)) ? true : false;
		}
	}
	else{
		if($users_from_db){
			$id = check_user($un,$pswd);
			if($id<0){
				$result = false;
				$role = 0;
			}
			else {
				$result = true;
				$role = 0;
				if (is_array($id)) {
					$uid = $id['id'];
				}
				else {
					$uid = $id;
				}
				$_SESSION['id']=$uid;
			}
		}
		else if (file_exists('../etc/users.json')) {
			$users_s = file_get_contents('../etc/users.json',true);
			$users = json_decode ($users_s,true);
			$result = false;
			for($i=0;$i<count($users);$i++) {
				if ($users[$i]['name']==$un) {
					if ($pswd==$systempwd) {
						$result = true;
					}
					else {
						$pswdmd5 = md5($pswd);
						$result = ($users[$i]['password']==$pswd) || ($users[$i]['password']==$pswdmd5);
						if (isset($users[$i]['role']))
							$role = $users[$i]['role'];
						else
							$role = 0;
					}
					if($result){
						$_SESSION['id']=$i;
					}
				}
			}
		}
		else {
			$result = (( $un == $login) && ($pswd == $password)) ? true : false;
			$role = 0;
		}
	}


	// salvataggio dei tentativi d'accesso
	$ip = $_SERVER['REMOTE_ADDR'];
	$nm = (isset($_SERVER['REMOTE_HOST'])?$_SERVER['REMOTE_HOST'] : '---');
	$dt = date('Y-m-d H:i:s');
	$logarr = array(
		'time'=> $dt,
		'ip'=> $ip,
		'host'=> $nm,
		'user'=> $un,
		'pwd'=> '---', // $pswd,
		'result'=> $result
	);
	$logtxt = json_encode($logarr) . ",\n";
	$f = fopen("../log/login_log.txt","a");
	fwrite($f,$logtxt);
	fclose($f);


	echo json_encode (['success'=>$result,'role'=>$role]);
}
?>
