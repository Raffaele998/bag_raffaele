<?php
//
// testa un file datasets.json per eventiuali errori
//

$names = [];	
function process_block($bb,$path) {
global $names;
global $fn;
	for($i=0;$i<count($bb);$i++) {
		//echo "TEST " . $path . '/' . $bb[$i]['name'] . "\n";
		$rc = preg_match('/^[_a-zA-Z][_a-zA-Z0_9]*$/', $bb[$i]['name']);
		if ($rc!==1)
			echo "FILE $fn name " . $path . '/' . $bb[$i]['name'] ." non valido\n";
		if (isset($names[$bb[$i]['name']]))
			$names[$bb[$i]['name']] += 1;
		else
			$names[$bb[$i]['name']] = 1;
		if (isset($bb[$i]['items']))
			process_block($bb[$i]['items'], $path . '/' . $bb[$i]['name']);
	}
}

if ($argc==1) {
	echo "USAGE: datasetscheck.php DATASETS.JSON\n";
	exit(0);
}

$fn = $argv[1];
if (!file_exists($fn)) {
	echo "FILE $fn NON TROVATO\n";
	exit(0);
}

$dt_s = file_get_contents($fn);

$dt = json_decode($dt_s,true);
if ($dt===false) {
	echo "FILE $fn non e' un json valido\n";
	echo json_last_error_msg ( ) . "\n";
	exit(0);
}

echo "STEP 1: FILE $fn e' un json valido\n";

if (!is_array($dt)) {
	echo "FILE $fn la struttura non e' un array\n";
	exit(0);
}

echo "STEP 2: FILE $fn verifica name\n";

process_block($dt,'.');
if (count($names)==0) {
	echo "FILE $fn nessun layer definito\n";
}

foreach($names as $idx=>$v) {
	if ($v>1) {
		echo "FILE $fn ELEMENTO '$idx' DUPLICATO\n";
	}
}

echo "FINE\n";
?>