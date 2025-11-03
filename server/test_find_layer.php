<?php

// test del find del layer

require_once('find_layer.php'),

$dataset_f = '../etc/datasets.json';

$dataset_s = file_get_contents($dataset_f);
$datasets = json_decode($dataset_s,true);

//var_dump($datasets);echo "\n";

$layer = 'catastali_pontinia';		// dall'agropontino

echo "NAIVE_FIND\n";

$rc = naive_find($datasets,$layer);

echo "FOUND " . ($rc[0]? 'true':'false') . "\n";
var_dump($rc[1]);

echo "RECURSIVE_FIND\n";

$rc = recursive_find($datasets,$layer);

echo "FOUND " . ($rc[0]? 'true':'false') . "\n";
var_dump($rc[1]);


?>

