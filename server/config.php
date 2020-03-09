<?php
// probabilmente OBSOLETO
	require_once('../etc/dbconfig.php');
	$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
	if ($mode) {
		echo '{"test:"lippa"}';
	}
	else {
		readfile('../etc/datasets.json');
	}
?>
