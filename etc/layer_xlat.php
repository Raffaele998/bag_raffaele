<?php
//
// routine per la conversione dei valori dei rasters
//

function model5($v) {
	switch($v) {
	case -1:
		$v1 = 'Losses';
	break;
	case 0:
		$v1 = 'Unchanged';
	break;
	case 1:
		$v1 = 'Gain';
	break;
	default:
		$v1 = $v;
	}
	return $v1;
}

function mode5_type($v) {
	return 'string';
}


?>