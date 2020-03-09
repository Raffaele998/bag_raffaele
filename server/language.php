<?php
/*	echo ";\n";
echo utf8_decode(locale_get_display_language('fr', 'fr'));
echo ";\n";*/
require_once('../etc/dbconfig.php');
$lang_id = array();
$path = "../etc/i18n";
$h = opendir($path);
$i = 0;
while($f=readdir($h)){
	if(!is_dir("$path/$f")){
//		echo "$f " . substr($f,-5) . "<br>";
		if (substr($f,-5)=='.json') {
			$sf = explode('_',$f);
			if($sf[0]=='locale'){
				$ssf = explode("-",$sf[1]);
				if(strlen($ssf[0])==2){
					if($i==0){
						$def_lang = $ssf[0];
					}
					else if($ssf[0] == $default_lang){
						$def_lang = $ssf[0];
					}

					$lang_id[]=array(
						"id" => $ssf[0],
						"file" => $f,
						"lang" => locale_get_display_language($ssf[0],$ssf[0])
					);
					$i++;
				}
			}
		}
	}
}

echo json_encode(array("default"=>$def_lang,"languages"=>$lang_id));
/*echo json_last_error_msg ();
echo "<br/>";
echo json_last_error ();*/
?>
