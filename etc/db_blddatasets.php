<?php
//
// una versione del blddatasets che pesca i dati dal DB 
//

function ds_header() {
	return '[';
}

function ds_footer() {
  return ']';
}

function ds_block($name,$title) {
	$s  = '{"name":"' .$name . '","title":"' . $title . '",';
	$s .= '"items": [';
	return $s;
}

function ds_blockend($more=false) {
  return ']}' . ( $more ? ',' : '');
}

function ds_item($name,$title,$type,$visibility='') {
  if ($visibility=='')
    $s  = '{"name":"' . $name . '","title":"' . $title . '","type":"' . $type . '",';
  else
    $s  = '{"name":"' . $name . '","title":"' . $title . '","type":"' . $type . '","visibility":' . ($visibility ? 'true': 'false')  . ',';
  return $s;
}

function ds_menu($menu='') {
  if (is_array($menu)) {
    $s  = '"menu": [';
    foreach($menu as $v) {
      $s .= '"' . $v . '",';
    }
    $s = substr($s,0,-1);    
    $s .= '],';
  }
  else {
    $s = '"menu": [' . $menu . '],';
  }
  return $s; 
}

function ds_tools($tools=''){
  if (is_array($tools)) {
    $s  = '"tools": [';
    foreach($tools as $v) {
      $s .= '"' . $v . '",';
    }
    $s = substr($s,0,-1);
    $s .= '],';
  }
  else {
    $s = '"tools": [' . $tools . '],';
  } 
  return $s;
}

function ds_chart($type,$um,$lbound,$ubound) {
  $s = '"chart": {"type": "' . $type . '","um": "' . $um . '","bounds": [' . $lbound . ',' . $ubound . ']},';
  return $s;
}

function ds_dates($dates) {
  if (is_array($dates)) {
    $s = '"dates": [';
    foreach($dates as $v) {
      $s .= '"' . $v . '",';
    }
    $s = substr($s,0,-1);
  }
  else {
    $s = $dates;
  }
	$s .= '],';
  return $s;
}

function ds_reference($geoserver,$datum,$idfield='') {
  $s  = '"references": {';
  $s .= '"geoserver": "' . $geoserver . '","datum": "' . $datum . '"';
  if ($idfield!='')
    $s .= ',"idfield" : "' . $idfield .'"';
  $s .= '}';
  return $s;
}

function ds_itemend($more=false) {
  return '}' . ( $more ? ',' : '');
}

function ds_comma() {
  return ',';
}

function db_get_date($sql,$col) {
  $dt = array();
  $res = pg_query($sql);
  while($r=pg_fetch_assoc($res) )
    $dt[] = $r[$col];
  return $dt;
}

function dbblddatasets() {
	global $host,$dbport,$dbname,$dbuser,$dbpwd,$schema,$gsworkspace,$datapath;
	$dbc = pg_connect("host=$host port=$dbport dbname=$dbname user=$dbuser password=$dbpwd");

	// estrazione delle liste di date
	$date_atm = db_get_date("SELECT to_char(data,'YYYYMMDD') as datax FROM dataset ORDER BY data",'datax');
  $date_etp = db_get_date("SELECT to_char(data,'YYYYMMDD') as datax FROM irriset WHERE published ORDER BY data",'datax');
	$date_dec = array("20150610","20150620","20150630","20150710","20150720","20150730","20150809","20150819","20150829","20150908","20150918","20150924");

	// header del dataset.json
	$s  = ds_header();
	
	$s .= ds_block('layers','layers');

  $s .= ds_item('plot','Parcelle','vector',true);
  $s .= ds_menu();
  $s .= ds_tools(array("info","attributesT","ZSVector"));
  $s .= ds_reference("test:plot","plot","idpoligoni");
  $s .= ds_itemend(true);

  $s .= ds_item('cons','Consorzi di bonifica','vector',true);
  $s .= ds_menu();
  $s .= ds_tools(array("info","attributesT","ZSVector"));
  $s .= ds_reference("test:consorzi","consorzi_bonifica","id_cdb");
  $s .= ds_itemend(true);

  $s .= ds_item('distr','Distretti irrigui','vector',true);
  $s .= ds_menu();
  $s .= ds_tools(array("info","attributesT","ZSVector"));
  $s .= ds_reference("test:distretti","distretti_irrigui_wgs84","id");
  $s .= ds_itemend(true);

  $s .= ds_item('maschera','Aree irrigue','vector',true);
  $s .= ds_menu();
  $s .= ds_tools(array("info","attributesT"));
  $s .= ds_reference("test:maschera","maschera_vairano_presenzano","id");
  $s .= ds_itemend(true);

  $s .= ds_item('atm_','Satellite','tsraster');
  $s .= ds_menu();
  $s .= ds_tools(array("info","slider"));
  $s .= ds_dates($date_atm);
  $s .= ds_reference("test:atm_","atm_");
  $s .= ds_itemend(true); 

  $s .= ds_item('lai_','Indice di area fogliare','tsraster');
  $s .= ds_menu();
  $s .= ds_tools(array("info","infoT","ZSRaster","slider"));
  $s .= ds_dates($date_atm);
  $s .= ds_reference("test:lai_","lai_");
  $s .= ds_itemend(true); 

  $s .= ds_item('dec_etp_','ETp aggregato a 10 gg.','tsraster');
  $s .= ds_menu();
  $s .= ds_tools(array("info","infoT","ZSRaster","slider"));
  $s .= ds_dates($date_dec);
  $s .= ds_chart('column','mm',0,100);
  $s .= ds_reference("test:dec_etp_avg_","dec_etp_avg_");
  $s .= ds_itemend(true); 

  $s .= ds_item('dec_cwr_','Fabbisogno irriguo aggregato a 10 gg.','tsraster');
  $s .= ds_menu();
  $s .= ds_tools(array("info","infoT","ZSRaster","slider"));
  $s .= ds_dates($date_dec);
  $s .= ds_chart('column','mm',0,100);
  $s .= ds_reference("test:dec_cwr_avg_","dec_cwr_avg_");
  $s .= ds_itemend(); 

  $s .= ds_blockend();
  
  $s .= ds_footer(); 
   
	return $s;
}


// programma di test
$host = 'localhost';
$dbport = 5432;
$dbname = 'piram';
$dbuser = 'postgres';
$dbpwd = 'ariespac3';
$schema = '';
$gsworkspace = 'test';
$datapath = '/home/luigi/grib/raster/';

echo dbblddatasets();

?>
