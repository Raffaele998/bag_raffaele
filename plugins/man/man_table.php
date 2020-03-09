<?php
//
//http://188.213.169.177/sardegna2/plugins/man/man.php?act=odl&sub=create&id=&activity_id=1&activitydetail=prova&protocol=aaaa&executor_id=%5B1%5D&vehicle_id=%5B1%5D&equipment_id=%5B6%2C8%5D&material_id=%5B2%2C3%5D&scheduleddatestart=&scheduleddateend=&executiondatestart=&executiondateend=&weather=&note=
//

// b boolean true/false
// c character string
// d date/timestamp
// n number
// N number constant
// B boolean constant
// C character constant
// ! literal SQL on create ONLY
$table_meta = [
	'activity' => [
		'table' => 'manutenzione.activity',
		'id' => 'id',
		'fields' => [
  			['code1','code1','c'],
  			['code2','code2','C',''],
  			['description1','description1','c'],
  			['description2','description2','C',''],
  			['activitiestype_id','activitiestype_id','N',1],
  			['notes','notes','C',''],
  			['obbligolegge','obbligolegge','B','false'],
  			['durationum_id','durationum_id','N',1],
  			['duration','duration','N',1],
  			['avalore','avalore','B','false'],
  			['activitystate_id','activitystate_id','C',1],
  			['valorenom','valorenom','C',''],
  			['special','special','B','false'],
  			['numexecutor','numexecutor','N',1]
		]
	],
	'equipment' => [
		'table' => 'manutenzione.equipment',
		'id' => 'id',
		'fields' => [
  			['code','code','c'],
  			['description','description','c'],
		]
	],
	'executor' => [
		'table' => 'manutenzione.executor',
		'id' => 'id',
		'fields' => [
  			['title','title','C',''],
  			['name','name','c'],
  			['surname','surname','c'],
  			['address','address','C',''],
  			['cf','cf','C',''],
  			['phone','phone','c'],
  			['otherphone','otherphone','C',''],
  			['mobile','mobile','C',''],
  			['fax','fax','C',''],
  			['email','email','c'],
  			['pec','pec','C',''],
  			['web','web','C',''],
  			['notes','notes','C',''],
  			['picture','picture','C',''],
  			['company_id','company_id','N',0],
  			['comuni_pro_com','comuni_pro_com','N',0],
  			['cap','cap','C',''],
  			['defaultexecutor','defaultexecutor','B','false']
		]
	],
	'material' => [
		'table' => 'manutenzione.material',
		'id' => 'id',
		'fields' => [
  			['code','code','c'],
  			['description','description','c'],
		]
	],
	'odl' => [
		'table' => 'manutenzione.odl',
		'id' => 'id',
		'fields' => [
  			['description','description','C',''],
  			['activity_id','activity_id','n'],
  			['item_id','item_id','N',0],
  			['creationdate','creationdate','!','now()'],
  			['scheduleddatestart','scheduleddatestart','d'],
  			['executiondatestart','executiondatestart','d'],
  			['user_id','user_id','N',0],
  			['odlstatus_id','odlstatus_id','N',1],
  			['scheduleddateend','scheduleddateend','d'],
  			['executiondateend','executiondateend','d'],
  			['executor_id','executor_id','N',-1],			// in tabella 1->N
  			['result','result','C',''],
  			['note','note','c'],
  			['execution_description','execution_description','C',''],
  			['fault_cause','fault_cause','C',''],
  			['odltype_id','odltype_id','N',0],
  			['openrdlcount','openrdlcount','N',0],
  			['totalrdlcount','totalrdlcount','N',0],
  			['company_id','company_id','N',0],
  			['billable','billable','B','false'],
  			['rdl_id','rdl_id','n'],
  			['activitydetail','activitydetail','c'],
  			['protocol','protocol','c'],
  			['weather','weather','c'],
			['system_id','system_id','n']
		],
		'sub' => [
			'executor' => [
				'table' => 'manutenzione.odl_executor',
				'id' => 'id',
				'key' => 'odl_id',
				'fields' =>[
					['executor_id','executor_id','n']
				]
			],
			'equipment' => [
				'table' => 'manutenzione.odl_equipment',
				'id' => 'id',
				'key' => 'odl_id',
				'fields' =>[
					['equipment_id','equipment_id','n']
				]
			],
			'material' => [
				'table' => 'manutenzione.odl_material',
				'id' => 'id',
				'key' => 'odl_id',
				'fields' =>[
					['material_id','material_id','n']
				]
			],
			'vehicle'=> [
				'table' => 'manutenzione.odl_vehicle',
				'id' => 'id',
				'key' => 'odl_id',
				'fields' =>[
					['vehicle_id','vehicle_id','n']
				]
			]

		]
	],
	'rdl' => [
		'table' => 'manutenzione.rdl',
		'id' => 'id',
		'fields' => [
  			['requestdate','requestdate','d'],
			['priority_id','priority_id','n'],
			['rdlstatus_id','rdlstatus_id','N',6],
			['description','description','c'],
			['requester_id','requester_id','n'],
			['executiondate','executiondate','d']
		]
	],
	'requester' => [
		'table' => 'manutenzione.requester',
		'id' => 'id',
		'fields' => [
			['name','name','c'],
			['surname','surname','c'],
			['phone','phone','c'],
			['email','email','c'],
			['internal','internal','b']
		]
	],
	'vehicle' => [
		'table' => 'manutenzione.vehicle',
		'id' => 'id',
		'fields' => [
  			['code','code','c'],
  			['description','description','c'],
		]
	]
];

// costruisce la query per il create di un record
function create_query($src,$parms) {
	global $table_meta;
	$info = $table_meta[$src];
	$fields = '';
	$values = '';
	for($i=0;$i<count($info['fields']);$i++) {
		$fields .= $info['fields'][$i][1] . ',' ;
		if ($info['fields'][$i][2]=='b') {
			$values .= $parms[$info['fields'][$i][0]];
		}
		else if ($info['fields'][$i][2]=='B') {
			$values .= $info['fields'][$i][3];
		}
		else if ($info['fields'][$i][2]=='c') {
			$values .= "'" . pg_escape_string($parms[$info['fields'][$i][0]]) . "'";
		}
		else if ($info['fields'][$i][2]=='C') {
			$values .= "'" . pg_escape_string($info['fields'][$i][3]) . "'";
		}
		else if ($info['fields'][$i][2]=='d') {
			if ($parms[$info['fields'][$i][0]]=='')
				$values .= "null";
			else
				$values .= "'" . pg_escape_string($parms[$info['fields'][$i][0]]) . "'";
		}
		else if ($info['fields'][$i][2]=='n') {
			if ($parms[$info['fields'][$i][0]]=='')
				$values .= "null";
			else 
				$values .= $parms[$info['fields'][$i][0]];
		}
		else if ($info['fields'][$i][2]=='N') {
			$values .= $info['fields'][$i][3];
		}
		else if ($info['fields'][$i][2]=='!') {
			$values .= $info['fields'][$i][3];
		}
	
		$values .= ',';
	}
	$fields = substr($fields,0,-1); 
	$values = substr($values,0,-1);
	$sql = "INSERT INTO $info[table]($fields) VALUES($values)";
	$sql .= " RETURNING $info[id]";
	return $sql;
}

// !!!versione SEMPLIFICATA un solo campo numerico!!!
function createsub_query($src,$parms,$idv) {
	global $table_meta;
	$infox = $table_meta[$src];
//	var_dump($parms);echo '<br>';
	$sqls = [];
	if (isset($infox['sub']) && count($infox['sub'])>0) {
		foreach($infox['sub'] as $idx=>$info) {
//			var_dump($info);echo '<br>';
			$fields = $info['key'] . ',';
			$values = '';
			$i=0;
			$fields .= $info['fields'][$i][1] . ',';
			$xp = json_decode($parms[$info['fields'][$i][0]]);
			for($k=0;$k<count($xp);$k++) {
				$values .= '('. $idv . ',' . $xp[$k] . '),'; 
			}
			$fields = substr($fields,0,-1); 
			$values = substr($values,0,-1);
			$sql = "INSERT INTO $info[table]($fields) VALUES $values";
			// $sql .= " RETURNING $info[id]";
//			echo "<b>$sql</b><br>";
			if (count($xp)>0)
				$sqls[] = $sql;
		}
	}
	return $sqls;
}

// costruisce la query per l'update di un record
function update_query($src,$parms) {
	global $table_meta;
	$info = $table_meta[$src];
	$id = $parms[$info['id']];
//	echo "<b> UPDATE $src $id</b><br>";
//	var_dump($parms);echo "<br>";
	$pairs = '';
	for($i=0;$i<count($info['fields']);$i++) {
		$skip = false;
		$fields .= $info['fields'][$i][1] . ',' ;
		if ($info['fields'][$i][2]=='b') {
			$value = $parms[$info['fields'][$i][0]];
		}
		else if ($info['fields'][$i][2]=='B') {
			$value = $info['fields'][$i][3];
		}
		else if ($info['fields'][$i][2]=='c') {
			$value = "'" . pg_escape_string($parms[$info['fields'][$i][0]]) . "'";
		}
		else if ($info['fields'][$i][2]=='C') {
			$value = "'" . pg_escape_string($info['fields'][$i][3]) . "'";
		}
		else if ($info['fields'][$i][2]=='d') {
			if ($parms[$info['fields'][$i][0]]=='')
				$value = "null";
			else
				$value = "'" . pg_escape_string($parms[$info['fields'][$i][0]]) . "'";
		}
		else if ($info['fields'][$i][2]=='n') {
			if ($parms[$info['fields'][$i][0]]=='')
				$value = "null";
			else 
				$value = $parms[$info['fields'][$i][0]];
		}
		else if ($info['fields'][$i][2]=='N') {
			$value = $info['fields'][$i][3];
		}
		else if ($info['fields'][$i][2]=='!') {
			$skip = true;
		}
		else {
			echo "BOH!<br>";
		}
		if (!$skip)
			$pairs .= $info['fields'][$i][1] . '=' . $value . ',';
	}
	$pairs = substr($pairs,0,-1);
	$sql = "UPDATE $info[table] SET $pairs WHERE $info[id]=$id";
	return  $sql;
}

// !!!versione SEMPLIFICATA un solo campo numerico!!!
function updatesub_query($src,$parms,$idv) {
	global $table_meta;
	$infox = $table_meta[$src];
	$id = $parms[$infox['id']];
//	echo "<b>UPDATESUB $src $idv</b><br>";
//	var_dump($parms);echo '<br>';
	$sqls = [];
	if (isset($infox['sub']) && count($infox['sub'])>0) {
		foreach($infox['sub'] as $idx=>$info) {
//			var_dump($info);echo '<br>';
			$fields = $info['key'] . ',';
			$values = '';
			$i=0;
			$fields .= $info['fields'][$i][1] . ',';
			$xp = json_decode($parms[$info['fields'][$i][0]]);
			for($k=0;$k<count($xp);$k++) {
				$values .= '('. $id . ',' . $xp[$k] . '),'; 
			}
			$fields = substr($fields,0,-1); 
			$values = substr($values,0,-1);
			$sql = "DELETE FROM $info[table] WHERE $info[key]=$id";
			$sqls[] = $sql;
			$sql = "INSERT INTO $info[table]($fields) VALUES $values";
			// $sql .= " RETURNING $info[id]";
//			echo "<b>$sql</b><br>";
			if (count($xp)>0)
				$sqls[] = $sql;
		}
	}
	return $sqls;

}

// costruisce la query per il delete di un record
function delete_query($src,$parms) {
	global $table_meta;
	$info = $table_meta[$src];
	$id = -1;
	$sql = "DELETE FROM $info[table] WHERE $info[id]=$id";
	return $sql;
}

function candelete_test($src,$parms) {
global $conn;
global $table_meta;
	$info = $table_meta[$src];
	$id = $parms[$info['id']];	

	return false;
}

// esegue la spacifica query, secondo necessita estrae un risultato
function run_query($sql,$retfld='') {
global $conn;
	if ($sql=='')
		return null;
	$res = pg_query($conn,$sql);
	if ($retfld!='') {
		$r = pg_fetch_assoc($res);
		return $r[$retfld];
	}
	else {
		return null;
	}
}

?>
