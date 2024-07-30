<?php
session_start();

$idc=1;
$datatreestoreData=array();

$env=$_REQUEST['env'];

function get_userid($un) {
    global $users_from_db;
    if($users_from_db){
        $id = get_user($un);
        if($id<0){
            $uid = 0;
        }
        else {
            if (is_array($id)) {
                $uid = $id['id'];
            }
            else {
                $uid = $id;
            }
        }
    }
    else if (file_exists('../etc/users.json')) {
        $users_s = file_get_contents('../etc/users.json',true);
        $users = json_decode ($users_s,true);
        $result = false;
        for($i=0;$i<count($users);$i++) {
            if ($users[$i]['name']==$un) {
                $uid = $i;
            }
        }
    }
    else {
        $uid = 0;
    }
    return $uid;
}

function bld_datatreestore($items, $parent_id)
{
    global $datatreestoreData;
    global $idc;
    $idp= $parent_id;
    for ($i=0; $i<count($items); $i++){
        if(isset($items[$i]["items"])){
            $array=array(
                'allowDrag' => true,
                'allowDrop' => true,
                'checked' => false,
                'expandable' => true,
                'expanded' => $items[$i]["expanded"],
                //'group'=> $items[$i]["name"],
                //'iconCls'=> "fas fa-folders layerTreeBlue",
                'id'=> $items[$i]["name"],
                'text'=> $items[$i]["title"],
                'qtitle'=> $items[$i]["title"],
                'qtip'=> $items[$i]["title"],
                'qshowDelay'=> 0,
                'parentId'=> $parent_id,
                'leaf'=> count($items[$i]["items"])==0?true:false,
                "iconCls"=>'fas fa-table-tree'
            );
            $datatreestoreData[]=$array;
        }
        else{
            $array=array(
                'allowDrag' => true,
                'allowDrop' => true,
                'checked' => false,
                //'group'=> $items[$i]["name"],
                //'iconCls'=> "fas fa-folders layerTreeBlue",
                'id'=> $items[$i]["name"],
                'text'=> $items[$i]["title"],
                'qtitle'=> $items[$i]["title"],
                'qtip'=> $items[$i]["title"],
                'qshowDelay'=> 0,
                'parentId'=> $parent_id,
                'zIndex'=>null,
                'layer'=>null,
                'iIndex'=>$idc,
                'leaf'=> true,
                'dataset'=>$items[$i]
            );

            switch ($items[$i]['type']) {
                case 'raster':
                    $array['iconCls']='fas fa-image';
                    break;
                case 'vector':
                case 'tsvector':
                    if(isset($items[$i]["visibility"])){
                        $array['checked']=$items[$i]["visibility"];
                    }        
                    $array['iconCls']='fas fa-vector-polygon';
                    break;
                case 'tsraster':
                    $array['iconCls']='fas fa-layer-group';
                    $array['data']=$items[$i]['date'][count($items[$i]['date'])-1];
                    $array['text'].=" (".$items[$i]['date'][count($items[$i]['date'])-1].")";
                    break;
            };

            $datatreestoreData[]=$array;
            $idc++;
        }
        if(isset($items[$i]["items"])){
            bld_datatreestore($items[$i]["items"], $items[$i]['name']);
        }
    }
}

require_once('../etc/dbconfig.php');
require_once('build_lib.php');
if(file_exists('../etc/blddatasets.php')){
    include('../etc/blddatasets.php');
}
if(file_exists('../etc/builduser.php')){
    include('../etc/builduser.php');
}

if(isset($_SESSION['id'])){
	$user_id=$_SESSION['id'];
}
else{
	$user_id=null;
}


if (isset($_REQUEST['EXTUID'])) {
	$user_id = $_REQUEST['EXTUID'];
}
else if (isset($_REQUEST['NAME'])) {	// tenta accesso diretto per nome utente
	$un = $_REQUEST['NAME'];
	$user_id = get_userid($un);
}

$extras = (isset($_REQUEST['extras']) ? $_REQUEST['extras'] : ''); 
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );

if ($mode) {
	$dataset=blddatasets($user_id, $env);
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
	}
	else {
		$datasets="datasets.json";
	}

	$dataset= file_get_contents("../etc/$datasets",true);

}

$data = json_decode($dataset,true);

bld_datatreestore($data,'root');

$datatreestore=array(
    'success'=>true,
    'data'=>$datatreestoreData,
    'totalcount'=>count($datatreestoreData)
);

echo json_encode($datatreestore);

?>