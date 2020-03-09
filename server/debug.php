<?php
// liberia di funzuoni di debug

$flog_file = "/tmp/debug.txt";
$flog_debug = true;

$flog_file11 = "/tmp/debug11.txt";
$flog_debug11 = true;

// inserisce una riga di testo nel file di debug
function flog_text($txt) {
    global $flog_file,$flog_debug;
    $f = fopen($flog_file,"a");
    fprintf($f,"$txt\n");
    fclose($f);
    @chmod($flog_file,0777);
}

// fa il dump di una variabile nel file di debug ( $data puo' essere un vettore di al piu' un livello )
function fvar_dump($title,$data) {
    global $flog_file,$flog_debug;
    $f = fopen($flog_file,"a");
    if (is_array($data)) {
        fprintf($f,"$title\n");
        foreach($data as $i=>$v) {
            fprintf($f,"$i ");
            if (is_array($v))
                fprintf($f,"array!\n");
            else
                fprintf($f,"$v\n");
        }
        fprintf($f,"....\n");
    }
    else {
        fprintf($f,"$title=$data\n");
    }
    fclose($f);
    @chmod($flog_file,0777);
}

function flog_text11($txt) {
    global $flog_file11,$flog_debug11;
    $f = fopen($flog_file11,"a");
    fprintf($f,"$txt\n");
    fclose($f);
    @chmod($flog_file11,0777);
}

function flog_vartext11() {
    global $flog_file11,$flog_debug11;
    $f = fopen($flog_file11,"a");
	for($i=0;$i<func_num_args();$i++)
    	fprintf($f,func_get_arg($i) . " , ");
	fprintf($f,"\n");
    fclose($f);
    @chmod($flog_file11,0777);
}

function fvar_dump11($title,$data) {
    global $flog_file11,$flog_debug11;
    $f = fopen($flog_file11,"a");
    if (is_array($data)) {
        fprintf($f,"$title\n");
        foreach($data as $i=>$v) {
            if (is_array($v)) {
            	fprintf($f,"$i ARRAY:\n");
				foreach($v as $i1=>$v1) {
					if (is_array($v1))
               			fprintf($f,"..  $i1 ARRAY\n");
					else
	               		fprintf($f,"..  $i1 $v1\n");
				}
			}
            else
                fprintf($f,"$i $v\n");
        }
        fprintf($f,"....\n");
    }
    else {
        fprintf($f,"$title=$data\n");
    }
    fclose($f);
    @chmod($flog_file11,0777);
}

function xvar_dump($title,$data) {
	echo "<b>$title:</b>";
	if (is_array($data))
		var_dump($data);
	else
		echo $data;
	echo "<br>";
}

?>
