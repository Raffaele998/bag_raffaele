<?php

session_start();

function collect_edtl($datasets,&$lay) {
//	echo "<b>COLLECT</b> " . count($datasets) . "<br>";
	for($i=0;$i<count($datasets);$i++) {
//		echo "<b>--COLLECT</b> " . $datasets[$i]['name'] . "<br>";
		if (isset($datasets[$i]['items'])) {
				collect_edtl($datasets[$i]['items'],$lay);
		}
		if (isset($datasets[$i]['geometryEdit'])) {
//			echo "<b>----COLLECT</b> " . 'ge' . "<br>";
			$nm = $datasets[$i]['name'];
			$le = [
				'tbl' => $datasets[$i]['references']['datum'],
				'lay' => $nm,
				'dstsrid' => $datasets[$i]['geometryEdit']['geometrySRID'],
				'idfld' => $datasets[$i]['references']['idfield'],
				'geomfld' => $datasets[$i]['geometryEdit']['geometryField'],
				'geomtype' => $datasets[$i]['geometryEdit']['geometryType'],
				'namefld' => $datasets[$i]['geometryEdit']['nameField'],
				'title' => $datasets[$i]['title'],
			];
			$lay[$nm] = $le;
		}
	}
}

$etcpath = '../etc/';

require_once($etcpath . 'dbconfig.php');
include_once($etcpath . 'builduser.php');
require_once('build_lib.php');
if(file_exists($etcpath . 'blddatasets.php')){
   	include($etcpath . 'blddatasets.php');
}


if (isset($_SESSION['id'])) {
	$user_id=$_SESSION['id'];
//	echo "USER_ID $user_id<br>\n";
//	exit(0);
}
else {
	echo "NO USER_ID<br>\n";
	echo "AUTH U/P $_SERVER[PHP_AUTH_USER] $_SERVER[PHP_AUTH_PW]<br>\n";
	$un = (isset($_SERVER['PHP_AUTH_USER']) ? $_SERVER['PHP_AUTH_USER'] : null);
	$pswd = (isset($_SERVER['PHP_AUTH_PW']) ? $_SERVER['PHP_AUTH_PW'] : null);

	if($users_from_db){
		$id = check_user($un,$pswd);
		if($id<0){
			$result=false;
		}
		else {
			$result=true;
            if (is_array($id)) {
                $uid = $id['id'];
            }
            else {
                $uid = $id;
            }
			$_SESSION['id']=$uid;
		}
	}
	else if (file_exists($etcpath . 'users.json')) {
		$users_s = file_get_contents($etcpath . 'users.json',true);
		$users = json_decode ($users_s,true);
		$result = false;
		for($i=0;$i<count($users);$i++) {
			if ($users[$i]['name']==$un) {
				$result = ($users[$i]['password']==$pswd);
				if($result){
					$_SESSION['id']=$i;
				}
			}
		}
	}
	else {
		$result = (( $un == $login) && ($pswd == $password)) ? true : false;
	}
	$user_id=$_SESSION['id'];
//	echo "USER_ID $user_id<br>\n";
//	exit(0);
}

$dbg = ( isset($_REQUEST['debug']) ? true : false );

$env = ( isset($_REQUEST['env']) ? $_REQUEST['env'] : '0' );
$mode = ( isset($dinamic_setup) ? $dinamic_setup : false );
if ($mode) {
	if ($dbg) 
		echo "<b>MODE true</b> $user_id,$env<br>";
	$dataset_s= blddatasets($user_id,$env);
}
else {
	if ($dbg) 
		echo "<b>MODE false</b><br>";
	if(file_exists($etcpath . 'users.json')){
		$users_s = file_get_contents($etcpath . 'users.json');
		$users=json_decode($users_s,true);
		$datasets=$users[$user_id]["datasets"];
	}
	else {
		$datasets="datasets.json";
	}
	$dataset_f = "$etcpath$datasets";
	$dataset_s = file_get_contents($dataset_f);
}

$datasets = json_decode($dataset_s,true);
$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();

$layers = [];
collect_edtl($datasets,$layers);

//require_once('config.php');
//echo "<b>CONNECTION</b> $connection<br>";
$conn = pg_connect($connection);


/*

echo "<b>SERVER</b> " . json_encode($_SERVER) . "<br>";
echo "<b>DOCROOT</b> $_SERVER[DOCUMENT_ROOT]<br>";
echo "<b>FILE</b> " . __FILE__ . "<br>";
echo "<b>DIR</b> " . __DIR__ . "<br>";
echo "<b>DIRNAME</b> " . dirname(__FILE__) . "<br>";
echo "<b>USER_ID</b> $user_id<br>\n";
echo "<b>DATASETS_SZ</b> " . count($datasets) . "<br>";
echo "<b>REQ</b> " . json_encode($_REQUEST) . "<br>";
echo "<b>DS</b> " . json_encode($datasets) . "<br>";
echo "<b>EDTLAY</b> ". json_encode($layers) . "<br>";
exit(0);

*/

/*
$tbl = 'test_1';					// destination table
$lay = 'test_1';					// GS layer name
$dstsrid = '32633';
$idfld = 'gid';
$geomfld = 'the_geom';
$namefld = 'name';

$dataflds = [
	['variety'  , "'N/A'"            ,'!'],
	['crop'     , "'N/A'"            ,'!'],
	['name'     , "name"             ,'S']
];

$gloprequery = '';
$glopostquery = '';
$prequery = '';
$postquery = 'UPDATE {tbl} SET "area (ha)"=st_area(the_geom) WHERE {idfld}={idval}';


*/
// lista dei layer "editabili"
/*
$layersx = [
	'test_1'=> [
		'tbl'=> 'test_1',
		'lay'=>'test_1',
		'dstprj'=>'32633',
		'idfld'=> 'gid',
		'geomfld'=>'the_geom',
		'geomtype'=>'polygon',
		'namefld'=>'name',
		'dataflds'=> [
			['variety'  , "'N/A'"            ,'!'],
			['crop'     , "'N/A'"            ,'!'],
			['name'     , "name"             ,'S']
		],
		'gloprequery' => '',
		'glopostquery' => '',
		'prequery' => '',
		'postquery' => 'UPDATE {tbl} SET "area (ha)"=st_area(the_geom) WHERE {idfld}={idval}'
	],
	'test_2'=> [
		'tbl'=> 'test_2',
		'lay'=>'test_2',
		'dstprj'=>'32633',
		'idfld'=> 'gid',
		'geomfld'=>'the_geom',
		'geomtype'=>'polygon',
		'namefld'=>'name',
		'dataflds'=> [
			['variety'  , "'N/A'"            ,'!'],
			['crop'     , "'N/A'"            ,'!'],
			['name'     , "name"             ,'S']
		],
		'gloprequery' => '',
		'glopostquery' => '',
		'prequery' => '',
		'postquery' => 'UPDATE {tbl} SET "area (ha)"=st_area(the_geom) WHERE {idfld}={idval}'
	],
];				
*/

$act = $_REQUEST['act'];
$sub = $_REQUEST['sub'];
$table = (isset($_REQUEST['table']) ? $_REQUEST['table'] : '' ); 

switch($act) {
case 'usergeom':
	switch($sub) {
	case '':
	case 'read':
		$sql = "SELECT * FROM $tbl WHERE true";
		$reply = dataset($sql);
	break;
	case 'create':
		$geojson = json_decode($_REQUEST['geojson'],true);
		$feat = $geojson['features'];
		$ln = $_REQUEST['layername'];
		$lnx = pg_escape_string($ln);
		$ss = $geojson['crs']['properties']['name'];
		$ss1 = explode(':',$ss);
		$srcsrid = $ss1[1];
		$success = true;
		$ree = '';
		if ($table=='') {
			$lay = $layers[$ln];
//			echo "<b>LN</b> $ln<br>";
//			echo "<b>LAY</b> " .json_encode($lay) . "<br>";
//			exit(0);
			for($i=0;$i<count($feat);$i++) {
				$geom = $feat[$i]['geometry'];
				$geoms = json_encode($geom);
				$prop = $feat[$i]['properties'];
//				unset($prop['gid']);
				$props = json_encode($prop);
//				var_dump($prop);echo "<br>";
				$flds = "$lay[geomfld]";

				$values = "st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])";
				if (true) {
					$flds .= ',"' . $lay['namefld'] . '"';
					$values .= ",'" . pg_escape_string($prop['name']) . "'";
				}
				else {
					for($j=0;$j<count($dataflds);$j++) {
						$flds .= ',"' . $dataflds[$j][0] . '"';
						if ($dataflds[$j][2]=='!') {
							$values .= "," . $dataflds[$j][1];
						}
						else if ($dataflds[$j][2]=='S') {
							$values .= ",'" . pg_escape_string($prop[$dataflds[$j][1]]) . "'";
						}
						else if ($dataflds[$j][2]=='D') {
							$values .= ",'" . pg_escape_string($prop[$dataflds[$j][1]]) . "'";
						}
						else if ($dataflds[$j][2]=='N') {
							$values .= "," . $prop[$dataflds[$j][1]];
						}
						else if ($dataflds[$j][2]=='B') {
							$values .= "," . $prop[$dataflds[$j][1]];
						}
					}		
				}
//	 			if ($prequery!='') {
//					$preq = $prequery;
//					$res = pg_query($conn,$preq);
//				}
				$sqlt = "SELECT st_isvalid(st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])) as isvalid,st_isvalidreason(st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])) as reason";
				$sql = "INSERT INTO $lay[tbl]($flds) VALUES ($values) RETURNING $lay[idfld]";
				$sqls[] = $sql;
				if (true || $dbg) {
					echo "<b>SQLT</b> $sqlt<br>";
					echo "<b>SQL</b> $sql<br>";
				}
				$rest = pg_query($conn,$sqlt);
				$rt = pg_fetch_assoc($rest);
				if ($rt['isvalid']!='t') {
					$success = false;
					$err .= " '$prop[name]' Geometry error: $rt[reason]";
				}
			}
		}
		else {
			$lay = [
				'namefld' => 'name',
				'layfld' => 'layername'
				'tbl' => $table,
				'idfld' => 'gid',
				'geomfld' => 'the_geom',
				'dstsrid' => '32633',
			];
//			echo "<b>LN</b> $ln<br>";
//			echo "<b>LAY</b> " .json_encode($lay) . "<br>";
//			exit(0);
			for($i=0;$i<count($feat);$i++) {
				$geom = $feat[$i]['geometry'];
				$geoms = json_encode($geom);
				$prop = $feat[$i]['properties'];
//				unset($prop['gid']);
				$props = json_encode($prop);
//				var_dump($prop);echo "<br>";
				$flds = "$lay[geomfld]";

				$values = "st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])";
				if (true) {
					$flds .= ',"' . $lay['namefld'] . '"';
					$flds .= ',"' . $lay['layfld'] . '"'; 
					$values .= ",'" . pg_escape_string($prop['name']) . "'";
					$values .= ",'" . pg_escape_string($ln) . "'";
				}
				else {
					for($j=0;$j<count($dataflds);$j++) {
						$flds .= ',"' . $dataflds[$j][0] . '"';
						if ($dataflds[$j][2]=='!') {
							$values .= "," . $dataflds[$j][1];
						}
						else if ($dataflds[$j][2]=='S') {
							$values .= ",'" . pg_escape_string($prop[$dataflds[$j][1]]) . "'";
						}
						else if ($dataflds[$j][2]=='D') {
							$values .= ",'" . pg_escape_string($prop[$dataflds[$j][1]]) . "'";
						}
						else if ($dataflds[$j][2]=='N') {
							$values .= "," . $prop[$dataflds[$j][1]];
						}
						else if ($dataflds[$j][2]=='B') {
							$values .= "," . $prop[$dataflds[$j][1]];
						}
					}		
				}
//	 			if ($prequery!='') {
//					$preq = $prequery;
//					$res = pg_query($conn,$preq);
//				}
				$sqlt = "SELECT st_isvalid(st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])) as isvalid,st_isvalidreason(st_transform(st_setsrid(st_geomfromgeojson('$geoms'),$srcsrid),$lay[dstsrid])) as reason";
				$sql = "INSERT INTO $lay[tbl]($flds) VALUES ($values) RETURNING $lay[idfld]";
				$sqls[] = $sql;
//				echo "<b>SQL</b> $sql<br>";
				$rest = pg_query($conn,$sqlt);
				$rt = pg_fetch_assoc($rest);
				if ($rt['isvalid']!='t') {
					$success = false;
					$err .= " '$prop[name]' Geometry error: $rt[reason]";
				}
			}
		}

		if ($success) {
			for($i=0;$i<count($sqls);$i++) {
				$sql = $sqls[$i];
				$res = pg_query($conn,$sql);
				$r = pg_fetch_assoc($res);
				$idv = $r[$lay['idfld']];
//				if ($postquery!='') {
//					$postq = str_replace(['{tbl}','{idfld}','{idval}'],[$tbl,$idfld,$idv],$postquery);
//					echo "<b> PSQL</b> $postq<br>";
//					$res = pg_query($conn,$postq);
//				}
				$gid[] = $idv;
			}
		}
		else {
			$err = "Layer $ln - $err"; 
		}
//		$reply['req'] = $_REQUEST;
//		$reply['json'] = $geojson;
//		$reply['srcsrid'] = $srcsrid;
		$reply['gid'] = $gid;
		$reply['layname'] = $ln;
		$reply['success'] = $success;
		$reply['errors']['reason'] = $err;
	break;
	case 'update':
		$id = (isset($_REQUEST[$idfld]) ? $_REQUEST[$idfld] : -1);
		$values = '';
		$sql = "UPDATE $tbl SET $values WHERE $idfld=$id";
//		$res = pg_query($conn,$sql);
		$reply['gid'] = $id;
		$reply['success'] = true;
	break;
	case 'hide':
		$id = (isset($_REQUEST[$idfld]) ? $_REQUEST[$idfld] : -1);
		$sql = "UPDATE $tbl SET deleted=true WHERE $idfld=$id";
		$res = pg_query($conn,$sql);
		$reply['gid'] = $id;
		$reply['success'] = true;
	break;
	case 'unhide':
		$id = (isset($_REQUEST[$idfld]) ? $_REQUEST[$idfld] : -1);
		$sql = "UPDATE $tbl SET deleted=false WHERE $idfld=$id";
		$res = pg_query($conn,$sql);
		$reply['gid'] = $id;
		$reply['success'] = true;
	break;
	case 'delete':
		$id = (isset($_REQUEST[$idfld]) ? $_REQUEST[$idfld] : -1);
		$sql = "DELETE FROM $tbl WHERE $idfld=$id";
//		$res = pg_query($conn,$sql);
		$reply['gid'] = $id;
		$reply['success'] = true;
	break;
	default:
		$reply['success'] = false;
		$reply['sub'] = $sub;
		$reply['act'] = $act;
		$reply['errors']['reason'] = "SUB sconosciuta '$sub'"; 
	break;	
	}
break;
case 'combo':
	switch($sub) {
	case 'layers':
		$gt = (isset($_REQUEST['geometrytype']) ? $_REQUEST['geometrytype'] : '' );
		$clayers = [];
		if (count($layers)>0) {
			foreach($layers as $idx=>$v) {
				if ($gt=='' || $v['geomtype']==$gt) {
					$clayers[] = ['id'=> $idx,'name'=>$v['title']];
				}
			}
		}
		$reply['data'] = $clayers;
		$reply['totaldata'] = count($clayers);
		$reply['success'] = true;
	break;
	default:
		$reply['success'] = false;
		$reply['sub'] = $sub;
		$reply['act'] = $act;
		$reply['errors']['reason'] = "SUB sconosciuta '$sub'"; 
	break;	
	}
break;
default:
	$reply['success'] = false;
	$reply['sub'] = $sub;
	$reply['act'] = $act;
	$reply['errors']['reason'] = "ACT sconosciuta '$act'"; 
break;	
}

echo json_encode($reply);


?>
