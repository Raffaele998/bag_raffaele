<?php

function buildplugins($user_id) {
    readfile("../etc/plugins.json");
    /*
    global $connection;
	$conn = pg_connect($connection);
	$sql = "SELECT * from mte.utenti WHERE id_utente=$user_id";
	$res = pg_query($conn,$sql);
	$r = pg_fetch_assoc($res);
    $plugins = $r['plugins'];
    readfile("../etc/$plugins");
    */
}

?>