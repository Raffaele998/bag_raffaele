<?php
//
// un proxy per le richieste POST, trimmato ad hoc per il mappina-fish-printing
//

//	var_dump($_POST);
//	var_dump($_GET);
//	var_dump($_REQUEST);
//	var_dump($HTTP_RAW_POST_DATA);
	$postdata = file_get_contents("php://input");
//	var_dump($postdata);

	$url = $_REQUEST['url'];

	$opts = array(
  		'http'=>array(
    		'method' => "POST",
			'header' => "Content-Type: text/xml",
			'content' => $postdata
  		)
	);

//	var_dump($opts);

	$context = stream_context_create($opts);

	// Open the file using the HTTP headers set above
	$file = file_get_contents($url, false, $context);

//	var_dump($file);
	echo $file;
?>
