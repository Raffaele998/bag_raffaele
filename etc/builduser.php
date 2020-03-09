<?php
//validazione utente: $un: username; $pswd: password.
//ritrona id utente o -1 se non trovato
function check_user($un,$pswd)
{
	global $connection;
	$conn = pg_connect($connection);
	$ux = pg_escape_string($un);
	$px = pg_escape_string($pswd);
	$sql = "SELECT * FROM system.users WHERE login='$ux' AND passwd='$px'";
	$res = pg_query($conn,$sql);
	$r = pg_fetch_assoc($res);
	if ($r===false) 	
		return -1;
	else
		return $r['id'];
}
?>