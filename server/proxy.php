<?php
/**
 * Created by PhpStorm.
 * User: luigi
 * Date: 13/01/15
 * Time: 10.53
 */

function flog_text($txt) {
    $f = fopen("/tmp/myLog.txt","a");
    fprintf($f,"$txt\n");
    fclose($f);
}

function fvar_dump($title,$data) {
    $f = fopen("/tmp/myLog.txt","a");
    fprintf($f,"$title\n");
    if (is_array($data)) {
        foreach($data as $i=>$v) {
            fprintf($f,"$i ");
            if (is_array($v))
                fprintf($f,"array!!");
            else
                fprintf($f,$v);
            fprintf($f,"\n");
        }
    }    
    else {
        fprintf($f,$data);
    }
    fprintf($f,"....\n");
    fclose($f);
}

function xvar_dump($title,$data) {
 echo "$title:";
 if (is_array($data))
  var_dump($data);
 else
  echo $data;
 echo "<br>";
}
 
 
$url=$_REQUEST["url"];

$arrContextOptions= [
    'ssl' => [
       'verify_peer' => false,
       'verify_peer_name' => false,
    ]
]; 

/*----log	
	flog_text('-----START-----');
	flog_text(date('dd/mm/aaaa'));
	flog_text("URL: ".$url);
	flog_text("Response: ".file_get_contents($url));
	flog_text('-----END-----');
*/
echo file_get_contents($url,false, stream_context_create($arrContextOptions));
    
?>
