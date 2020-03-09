<?php
//
// pubblica il contenuto di una directory ( con il match ) usando uno stile specificato
//

require_once('geoserverx.php');
require_once('../etc/dbconfig.php');

$geoserveruser ='admin:61yogurt';	// forse da spostare in ../etc/dbconfig.php

$test = true;

	$host = 'localhost';

	$geoserverws = $_REQUEST['workspace']; //$argv[1];
	$stile = $_REQUEST['stile']; //$argv[3];
	$nameprefix = $_REQUEST['prefix']; // $argv[4];
	$path = $_REQUEST['path']; // $argv[5];
  	$pattern = $_REQUEST['pattern']; // non presente nella versione shell

  if ($test)
	  echo "HOST '$host' WS '$geoserverws' USER '$geoserveruser' STILE '$stile' PREFIX '$nameprefix' PATTERN '$pattern' PATH '$path'\n";

  chdir($path);
  $files = glob($pattern);
  $fileno = 0;
  foreach($files as $f ) {
      $fileno++;
      $ref = $nameprefix . substr($f,0,-4);
      $source_file = "$path/$f";
      if ($test) {
        echo "FILE     $f<br>";
        echo "FULLFILE $source_file<br>";
        echo "NAME     $ref<br>";
      }
      else {
        PublishRaster($ref,$geoserverws,$geoserveruser,$source_file,$stile,false);
      }
  }
  $msg = "Pubblicati $fileno files";
  echo "{success:true,message:\"$msg\"}";
?>
