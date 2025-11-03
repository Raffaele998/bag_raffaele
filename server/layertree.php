<?php
session_start();

require_once('../etc/dbconfig.php');

function makebranch($item,$parent)
{
    $branch=[
        "text" => $item["title"],
        "iconCls" => "fas fa-folders layerTreeBlue",
        "id" => $item["name"],
        "parentId" => $parent,
        "group" => $item["name"],
        "expanded" => $item["expanded"],
        "leaf" => false,
        "allowDrag" => true,
        "allowDrop" => true,
        "checked" => false
    ];
    return($branch);
}

function makeleaf($item,$parent,$datasetsName,$datasetsTitle)
{
    global $ocs;
    $icon=$item["icon"];
    $MTConfig= [
        "group" => $parent,
        "groupTitle" => $datasetsTitle,
        "groupExpanded" => $datasetsExpanded,
        "type"=>$item["type"],
        "name"=>$item["name"],
        "icon"=>$icon,
        "titlePrefix"=>$item["title"],
        "tools"=>$item["tools"],
        "cors"=>($item["references"]["cors"] == null) ? null : $items["references"]["cors"],
        "actioncolumn"=>$item["actioncolumn"],
        "toolbar"=>$item["toolbar"],
        "idfield"=>$item["references"]["idfield"],
        "references"=>$item["references"],
        "grid"=>$item["grid"],
        "default"=>($item["default"] == null) ? true: $item["default"],
        "timeGroup"=>$item["timegroup"],
        "geoserverurl"=>($item["references"]["geoserverurl"]==null) ? $ocs["geoserver"]["url"] :$item["references"]["geoserverurl"],
        "geoserverurlsrv"=>($item["references"]["geoserverurlsrv"]==null) ? $ocs["geoserver"]["urlsrv"] :$item["references"]["geoserverurlsrv"],
        "decimalPrecision"=>$item["decimalPrecision"]==null ? 2 : $item["decimalPrecision"],
        "toolActions"=>$item["toolActions"],
        "titleSuffix"=>$item["titleSuffix"],
        "MMHidden"=>$item["hidden"] == null ? false: $item["hidden"],
        "edit"=>$item["edit"],
        "visibility"=>$item["visibility"] == null ? false : $item["visibility"],
    ];

    switch($item["type"]){
        case 'raster':
            $iconCls="fad fa-map layerTreeBlue";
            $MTConfig['title']=$item["title"];
            break;
        case 'vector':
        case "GeoJSON":
            $iconCls="fas fa-vector-square layerTreeBlue";
            $MTConfig['title']=$item["title"];
            break;
        case 'tsraster':
            $date=$item["date"][count($item["date"]) - 1];
            $MTConfig["title"]=$item["title"].' ('.$date.')';
            $MTConfig["date"]=$date;
            $MTConfig["allDate"]=$item["date"];
            $iconCls="fad fa-layer-group layerTreeBlue";
            break;
        case 'tsvector':
            $MTConfig["tsactioncolumn"]= $item["tsactioncolumn"];
            $MTConfig["tstoolbar"]= $item["tstoolbar"];
            $iconCls="fas fa-bezier-curve layerTreeBlue";
            break;
    }

    if($icon==null){
        $MTConfig["iconCls"]=$iconCls;
    }
    if($item["graphParams"] != null){
        $MTConfig["graphParams"] = $item["graphParams"];
    }
    else{
        $MTConfig["bounds"] = $item["bounds"];
        $MTConfig["um"] = $item["um"];
        $MTConfig["chartNavigator"]= $item["chartNavigator"];
        $MTConfig["rangeSelected"]= $item["rangeSelected"];
    }


    $leaf=[
        "text"=>$item['title'],
        "icon"=>$icon,
        "iconCls" => $iconCls,
        "id" => $item["name"],
        "parentId" => $parent,
        "group" => $item["name"],
        "type" => $item["type"],
        "leaf"=>true,
        "checked" => false,
        "MTConfig"=>$MTConfig
    ];
    return($leaf);
}

function process($item,$parent,$datasetsName,$datasetsTitle,$node)
{
    global $layerTree;
    if(is_array($item["items"])){
        if($node==$parent)
            array_push($layerTree,makebranch($item,$parent));
        if(count($item['items'])==0){
            //echo 'no leaf<br>';
        }
        else{
            for($i=0;$i<count($item['items']);$i++){
                process($item["items"][$i],$item["name"],$item['text'],$item['expanded'],$node);
            }
        }
    }
    else{
        if($node==$parent)
            array_push($layerTree,makeleaf($item,$parent,$datasetsName,$datasetsTitle));
    }
}

/** MAIN **/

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
$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '' );
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );


if ($mode) {
	$ds= blddatasets($user_id,$env);
}
else {
	if(file_exists('../etc/users.json')){
		$users_s = file_get_contents('../etc/users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
        $custom=$users[$user_id]["custom"];
	}
	else {
		$datasets="datasets.json";
        $custom="custom.json";
	}
	$ds=file_get_contents("../etc/$datasets");
    $cs=file_get_contents("../etc/$custom");
}
$ods=json_decode($ds,true);
$ocs=json_decode($cs,true);
$layerTree=[];

if($_REQUEST["node"]=="root"){
    $mainBranch=[
        "text" => 'Base Layer',
        "iconCls" => "fas fa-folders layerTreeBlue",
        "id" => 'baselayer',
        "parentId" => 'root',
        "group" => 'baselayer',
        "expanded" => true,
        "leaf" => false,
        "allowDrag" => false,
        "allowDrop" => false,
        "checked" => false
    ];
    array_push($layerTree,$mainBranch);
}

if($_REQUEST["node"]=='baselayer'){
    $bMTConfig=
    [   
        "group" => 'baselayer',
        "type"=> 'AerialWithLabels',
        "name"=>    'Bing Aerial',
        "icon"=>"fad fa-globe-stand layerTreeBlue",
        "visibility"=>true
    ];

    $baseLeaf=[
        "text"=>'Bing Aerial',
        /*"icon"=>$icon,
        "iconCls" => $iconCls,*/
        "id" => 'bing',
        "parentId" => 'baselayer',
        "group" => 'baselayer',
        "type" => 'baselayer',
        "leaf"=>true,
        "checked" => false,
        "MTConfig"=>$bMTConfig
    ];
    array_push($layerTree,$baseLeaf);
}

for($i=0; $i<count($ods); $i++){
    $item=$ods[$i];
    process($item,'root',$item['text'],$item['expanded'],$_REQUEST["node"]);
}

echo json_encode($layerTree);
?>