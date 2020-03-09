<?php
// entry point per man ( gestione manutenzione )

session_start();

require_once('../../etc/dbconfig.php');
require_once('man_table.php');

//
// funzioni di supporto per i pdf
//

use setasign\Fpdi\Fpdi;
use setasign\Fpdi\PdfReader;
require_once('lib/fpdf.php');
require_once('lib/autoload.php');

// initiate FPDI with memimage extension
class VariableStream {
    private $varname;
    private $position;

    function stream_open($path, $mode, $options, &$opened_path) {
        $url = parse_url($path);
        $this->varname = $url['host'];
        if(!isset($GLOBALS[$this->varname]))
        {
            trigger_error('Global variable '.$this->varname.' does not exist', E_USER_WARNING);
            return false;
        }
        $this->position = 0;
        return true;
    }

    function stream_read($count) {
        $ret = substr($GLOBALS[$this->varname], $this->position, $count);
        $this->position += strlen($ret);
        return $ret;
    }

    function stream_eof() {
        return $this->position >= strlen($GLOBALS[$this->varname]);
    }

    function stream_tell() {
        return $this->position;
    }

    function stream_seek($offset, $whence) {
        if($whence==SEEK_SET)
        {
            $this->position = $offset;
            return true;
        }
        return false;
    }
    
    function stream_stat() {
        return array();
    }
}

class PDF_MemImage extends Fpdi {
	public function WriteAt($x,$y,$h,$txt) {
		$this->SetXY($x, $y);
		$this->Write($h,$txt);
	}
	function __construct($orientation='P', $unit='mm', $size='A4') {
		parent::__construct($orientation, $unit, $size);
		// Register var stream protocol
		stream_wrapper_register('var', 'VariableStream');
	}
	function MemImage($data, $x=null, $y=null, $w=0, $h=0, $link='') {
		// Display the image contained in $data
		$v = 'img'.md5($data);
		$GLOBALS[$v] = $data;
		$a = getimagesize('var://'.$v);
		if(!$a)
		    $this->Error('Invalid image data');
		$type = substr(strstr($a['mime'],'/'),1);
		$this->Image('var://'.$v, $x, $y, $w, $h, $type, $link);
		unset($GLOBALS[$v]);
	}
	function GDImage($im, $x=null, $y=null, $w=0, $h=0, $link='') {
		// Display the GD image associated with $im
		ob_start();
		imagepng($im);
		$data = ob_get_clean();
		$this->MemImage($data, $x, $y, $w, $h, $link);
	}
}

function pdf_setup($fontst,$fontsz,$pdfmm) {
	$pdf = new Fpdi();
	$pageCount = $pdf->setSourceFile($pdfmm['banner']);
	$pageId = $pdf->importPage(1, PdfReader\PageBoundaries::MEDIA_BOX);
	$pdf->addPage();
	$pdf->useImportedPage($pageId,0, 0, 210);	
	$pdf->SetFont('Arial',$fontst,$fontsz);
	$pdf->SetXY(10,60);

	return $pdf;
}

function pdf_header($pdf,$txt,$fc='') {
	$h = 8;
	if ($fc=='') {
		$pdf->SetFillColor(0,128,80);
		$xx = ' FC';
	}
	else {
		$pdf->SetFillColor($fc[0],$fc[1],$fc[2]);
		$xx = " UC '$fc[0]','$fc[1]','$fc[2]'";
	}
	$pdf->SetTextColor(255,255,255);
	$pdf->Cell(190,$h,$txt /* . $xx */,0,0,'C',true);
	$pdf->SetFillColor(0,0,0);
	$pdf->SetTextColor(0,0,0);
	$pdf->ln();
}

function pdf_header0($pdf,$txt) {
	$h = 8;
	$pdf->Cell(190,$h,$txt,0,0,'C',false);
	$pdf->ln();
}

// gestione griglia multicella sul primo campo ( versione a 1 o 2 colonne dati ) 
function pdf_multicell2($pdf,$h,$txt1,$txt2,$w1,$w2) {
	$y = $pdf->GetY();
	$pdf->MultiCell($w1,$h,$txt1,1);
	$y1 = $pdf->GetY();
	$pdf->SetXY($w1+15,$y);
	$pdf->Cell($w2,$h,$txt2);
	$pdf->Rect($w1+10,$y,5+$w2,$y1-$y);
	$pdf->SetY($y1);
}

function pdf_multicell2_nb($pdf,$h,$txt1,$txt2,$w1,$w2) {
	$y = $pdf->GetY();
	$pdf->MultiCell($w1,$h,$txt1,0);
	$y1 = $pdf->GetY();
	$pdf->SetXY($w1+15,$y);
	$pdf->Cell($w2,$h,$txt2);
	//$pdf->Rect($w1+10,$y,5+$w2,$y1-$y);
	$pdf->SetY($y1);
}

function pdf_multicell3($pdf,$h,$txt1,$txt2,$txt3,$w1,$w2,$w3) {
	$y = $pdf->GetY();
	$pdf->MultiCell($w1,$h,$txt1,1);
	$y1 = $pdf->GetY();
	$pdf->SetXY($w1+15,$y);
	$pdf->Cell($w2,$h,$txt2);
	$pdf->Cell($w3,$h,$txt3);
	$pdf->Rect($w1+10,$y,5+$w2,$y1-$y);
	$pdf->Rect($w1+$w2+10,$y,5+$w3,$y1-$y);
	$pdf->SetY($y1);
}

function pdf_multicell3_nb($pdf,$h,$txt1,$txt2,$txt3,$w1,$w2,$w3,$border=1) {

	$y = $pdf->GetY();
	$pdf->MultiCell($w1,$h,$txt1,$border);
	$y1 = $pdf->GetY();
	$pdf->SetXY($w1+10,$y);
	$pdf->Cell($w2,$h,$txt2);
	$pdf->Cell($w3,$h,$txt3);
	if ($border==1) {
		$pdf->Rect($w1+10,$y,$w2,$y1-$y);
		$pdf->Rect($w1+$w2+10,$y,$w3,$y1-$y);
	}
	$pdf->SetY($y1);
}

function round_area($v) {
	return round($v/10000,3) . ' [ha]'; 
}

function round_perc($v) {
	return round(100*$v,1) . ' %'; 
}

// estrazione dei dati da una query output store-compatibile
function dataset($sql) {
	global $conn;
	//do_txt_log('dataset','');
	$res = pg_query($conn,$sql);
	$n = 0;
	$data=array();
	while($r = pg_fetch_assoc($res)) {
		foreach($r as $idx=>$val)
			$r1[$idx] = $val; // iconv('UTF-8','LATIN1',$val);
		$data[] = $r1;
		$n++;
	}
	$response['totaldata']= $n;
	$response['data'] = $data;
	$response['success'] = true;
	return $response;
}


function dataset_hash($sql) {
	global $conn;
	//do_txt_log('dataset','');
	$res = pg_query($conn,$sql);
	$n = 0;
	$data=array();
	while($r = pg_fetch_assoc($res)) {
		foreach($r as $idx=>$val)
			$r1[$idx] = $val; // iconv('UTF-8','LATIN1',$val);
		$data[] = $r1;
		$n++;
	}
	$x = hash('md5',json_encode($data));
	$response['totaldata']= $n;
	$response['hash'] = $x;
	$response['data'] = array();
	$response['success'] = true;
	return $response;
}

function dataarray($d,$nx='') {
	$data = array();
	$n = 0;
	for($i=0;$i<count($d);$i++) {
		$v = $d[$i];
		$nm = ($nx=='' ? $v : $nx[$i]);
		$data[] = array('id'=>$v,'name'=>$nm);
		$n++;
	}
	$response['totaldata']= $n;
	$response['data'] = $data;
	$response['success'] = true;
	return $response;
}


function sort_parser($sort){
	$order=" ORDER BY ";
	$grid_sort=json_decode($sort,true);
	for ($i=0; $i<count($grid_sort); $i++){
		if($i==0){
			$order.=$grid_sort[$i]["property"]." ".$grid_sort[$i]["direction"];
		}
		else{
			$order.=", ".$grid_sort[$i]["property"]." ".$grid_sort[$i]["direction"];
		}
	}
	return $order;
}

function sanitize($ar)
{
	$return;
	foreach($ar as $key=>$value){
		$return[$key]=pg_escape_string(trim($value));
	}
	return $return;
}

$conn = pg_connect($connection);

// gestione dell'autenticazione utente
if (!isset($_SESSION['id'])) {
}
else {
	$id_utente = $_SESSION['id'];
}

$delete_enable = false;		// impedisce la cancellazione dei record

$act = (isset($_REQUEST['act']) ? $_REQUEST['act'] : '');
$sub = (isset($_REQUEST['sub']) ? $_REQUEST['sub'] : '');

switch($act) {
	case 'runs':
		$tbl = "NOWHERE";
		switch($sub) {
		case '':
		case 'read':
		break;
		case 'create':
		break;
		case 'update':
			$id = $_REQUEST['id'];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = "DELETE FROM $tbl WHERE id=$id";
			pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'requester':
		$tbl = "manutenzione.requester";
		switch($sub) {
		case '':
		case 'read':
			$sql = "SELECT requester.* FROM $tbl";
			$reply = dataset($sql);
		break;
		case 'create':
			$sql = create_query('requester',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = updatE_query('requester',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('requester',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		}
	break;
	case 'rdl':
		$tbl = "manutenzione.rdl";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT rdl.*,priority.descr as priority_descr,rdlstatus.descr as rdlstatus_descr,requester.surname as requester_surname,requester.name as requester_name,requester.internal as requester_internal 
				FROM manutenzione.rdl 
				INNER JOIN manutenzione.priority ON priority.id=rdl.priority_id
				INNER JOIN manutenzione.rdlstatus ON rdlstatus.id=rdl.rdlstatus_id
				INNER JOIN manutenzione.requester ON requester.id=rdl.requester_id
				ORDER BY rdl.id DESC";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('rdl',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('rdl',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('rdl',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'odl':
		$tbl = "manutenzione.odl";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="with 
				ex as (SELECT odl_id,'[' || string_agg(executor_id::TEXT,',') || ']' as exx from manutenzione.odl_executor group by odl_id),
				eq as (SELECT odl_id,'[' || string_agg(equipment_id::TEXT,',') || ']' as eqq from manutenzione.odl_equipment group by odl_id),
				ma as (SELECT odl_id,'[' || string_agg(material_id::TEXT,',') || ']' as maa from manutenzione.odl_material group by odl_id),
				ve as (SELECT odl_id,'[' || string_agg(vehicle_id::TEXT,',') || ']' as vee from manutenzione.odl_vehicle group by odl_id)
				SELECT odl.*,odlstatus.descr as odlstatus_descr,activity.description1 as activity_description1,system.description as system_description,ex.exx as executors_id,eq.eqq as equipments_id,ma.maa as materials_id,ve.vee as vehicles_id  
				FROM $tbl
				INNER JOIN manutenzione.activity on odl.activity_id=activity.id
				INNER JOIN manutenzione.odlstatus on odl.odlstatus_id=odlstatus.id
				LEFT JOIN manutenzione.system on odl.system_id=system.id 
				LEFT JOIN ex on ex.odl_id=odl.id
				LEFT JOIN eq on eq.odl_id=odl.id
				LEFT JOIN ma on ma.odl_id=odl.id
				LEFT JOIN ve on ve.odl_id=odl.id
				ORDER BY odl.id DESC";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('odl',$_REQUEST);
			$id = run_query($sql,'id');
			$sqls = createsub_query('odl',$_REQUEST,$id);
			for($i=0;$i<count($sqls);$i++) {
				$ids = run_query($sqls[$i],'id');
			}
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('odl',$_REQUEST);
			$id = run_query($sql);
//			echo "$sql<br>";
			$sqls = updatesub_query('odl',$_REQUEST,$id);
			for($i=0;$i<count($sqls);$i++) {
				$ids = run_query($sqls[$i],'id');
//				echo $sqls[$i];echo '<br>';
			}
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = "DELETE FROM $tbl WHERE id=$id";
			$sqla= "DELETE FROM";
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		case 'detail':
			$id = $_REQUEST['id'];
			$sqla = "SELECT equipment.* FROM manutenzione.odl_equipment INNER JOIN manutenzione.equipment on odl_equipment.equipment_id=equipment.id WHERE odl_id=$id";
			$sqlb = "SELECT executor.* FROM manutenzione.odl_executor INNER JOIN manutenzione.executor on odl_executor.executor_id=executor.id WHERE odl_id=$id";
			$sqlc = "SELECT material.* FROM manutenzione.odl_material INNER JOIN manutenzione.material on odl_material.material_id=material.id WHERE odl_id=$id";
			$sqld = "SELECT vehicle.* FROM manutenzione.odl_vehicle INNER JOIN manutenzione.vehicle on odl_vehicle.vehicle_id=vehicle.id WHERE odl_id=$id";			
			$a = dataset($sqla); 
			$b = dataset($sqlb); 
			$c = dataset($sqlc); 
			$d = dataset($sqld); 
			$reply['success'] = true;
			$reply['equipment'] = $a;
			$reply['executor'] = $b;
			$reply['material'] = $c;
			$reply['vehicle'] = $d;
		break;
		} 
	break;
	case 'activity':
		$tbl = "manutenzione.activity";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT activity.* 
				FROM $tbl";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('activity',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('activity',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('activity',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'executor':
		$tbl = "manutenzione.executor";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT executor.* 
				FROM $tbl";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('executor',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('executor',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('executor',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'equipment':
		$tbl = "manutenzione.equipment";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT equipment.* 
				FROM $tbl";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('equipment',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('equipment',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('equipment',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'material':
		$tbl = "manutenzione.material";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT material.* 
				FROM $tbl";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('material',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('material',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('material',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'vehicle':
		$tbl = "manutenzione.vehicle";
		switch($sub) {
		case '':
		case 'read':
			$sql  ="SELECT vehicle.* 
				FROM $tbl";
			$reply = dataset($sql);			
		break;
		case 'create':
			$sql = create_query('vehicle',$_REQUEST);
			$id = run_query($sql,'id');
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'update':
			$id = $_REQUEST['id'];
			$sql = update_query('vehicle',$_REQUEST);
			$id = run_query($sql);
			$reply = ['success'=> true,'errors'=> ['reason' =>'OK'],'id'=> $id,'parms'=>$_REQUEST,'sql'=>$sql];
		break;
		case 'delete':
			$id = $_REQUEST['id'];
			$sql = delete_query('vehicle',$_REQUEST);
			if ($delete_enable) pg_query($conn,$sql);
			$reply['success'] = true;
		break;
		} 
	break;
	case 'combo':
		switch($sub) {
		case 'activity':	
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else 
				$ww = "code1 ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,code1 AS name FROM manutenzione.activity WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'equipment':
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else
				$ww = "code ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,code AS name FROM manutenzione.equipment WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'executor':	
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else 
				$ww = "surname || ' ' || name ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,surname || ' ' || name AS name FROM manutenzione.executor WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'material':
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else
				$ww = "code ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,code AS name FROM manutenzione.material WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'priority':	
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else 
				$ww = "descr ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,descr AS name FROM manutenzione.priority WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'rdlstatus':	
			$sql = "SELECT id,descr AS name FROM manutenzione.rdlstatus ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'requester':
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else
				$ww = "surname || ' ' || name ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,surname || ' ' || name AS name FROM manutenzione.requester WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'system':
			$sql = "SELECT id,description AS name FROM manutenzione.system ORDER BY id"; 
			$reply = dataset($sql);
		break;
		case 'vehicle':
			$qq = ( isset($_REQUEST['query']) ? $_REQUEST['query'] : '' );
			if ($qq=='')
				$ww = 'true';
			else
				$ww = "code ilike '%" . pg_escape_string($qq) . "%'";
			$sql = "SELECT id,code AS name FROM manutenzione.vehicle WHERE $ww ORDER BY id"; 
			$reply = dataset($sql);
		break;
		default:
			$reply['success'] = false;
			$reply['act'] = $act;
			$reply['errors']['reason'] = "SUB sconosciuta '$sub'"; 
		break;
		}
	break;
	case 'user':
		switch($sub){
			case 'read':
			default:
				$sql = "SELECT * FROM manutenzione.users WHERE id=$id_utente";
				$reply = dataset($sql);
			break;
			case 'write':
				$sany=sanitize(array('name'=>$_REQUEST['name'], 'surname'=>$_REQUEST['surname'], 'login'=>$_REQUEST['login'], 'email'=>$_REQUEST['email']));
				$sql = "UPDATE manutenzione.users SET name='$sany[name]', surname='$sany[surname]', login='$sany[login]', email='$sany[email]' WHERE id=$id_utente";
				$reply = dataset($sql);
			break;
			case 'chkpswd':
				$sql="SELECT CASE WHEN passwd='$_REQUEST[value]' THEN 'true' ELSE 'false' END AS chkpswd 
					FROM manutenzione.users 
					WHERE id=$id_utente";
				$reply=dataset($sql);
			break;
			case 'pswd':
				$sql="UPDATE manutenzione.users SET passwd='$_REQUEST[newpwd]' WHERE id=$id_utente";
				$reply=dataset($sql);
			break;
		}
	break;
	default:
		$reply['success'] = false;
		$reply['act'] = $act;
		$reply['errors']['reason'] = "ACT sconosciuta '$act'"; 
	break;
}
echo json_encode($reply);

?>
