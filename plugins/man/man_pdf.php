<?php

session_start();


require_once('../../etc/dbconfig.php');
require_once('man_table.php');

// generazione dei PDF
//use setasign\Fpdi\Fpdi;
//use setasign\Fpdi\PdfReader;
require_once('lib/fpdf.php');
//require_once('lib/autoload.php');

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
$idv = (isset($_REQUEST['idv']) ? $_REQUEST['idv'] : -1);

$fontst = '';
$fontsz = 10;
$h = 8;

$err = false;
switch($act) {
case 'pdf':
	switch($sub) {
	case 'odl':
		$sql = "SELECT * FROM manutenzione.odl WHERE id=$idv";
		$sqle = "SELECT * FROM manutenzione.odl_equipment WHERE odl_id=$idv";
		$sqlm = "SELECT * FROM manutenzione.odl_material WHERE odl_id=$idv";
		$sqlv = "SELECT * FROM manutenzione.odl_vehicle WHERE odl_id=$idv"; 
		$res = pg_query($conn,$sql);
		$rese = pg_query($conn,$sqle);
		$resm = pg_query($conn,$sqlm);
		$resv = pg_query($conn,$sqlv);
	
		$pdf = new fpdf();
		$pdf->addPage();
		$pdf->SetFont('Arial',$fontst,$fontsz);
		$pdf->SetXY(10,10);
		$pdf->Cell(100,$h,'O.D.L.',1,0,'L');
		$pdf->Cell(50,$h,$idv,1,0,'L');
		$pdf->ln();

		$pdf->ln();
		$pdf->Cell(100,$h,'Equipaggiamenti',1,0,'L');
		$pdf->ln();

		$pdf->ln();

		$pdf->Cell(100,$h,'Materiali',1,0,'L');
		$pdf->ln();

		$pdf->ln();

		$pdf->Cell(100,$h,'Veicoli',1,0,'L');
		$pdf->ln();

		$pdf->ln();

		$pdf->Output();
	break;
	default:
		$err = true; 
		$reply['success'] = false;
		$reply['act'] = $act;
		$reply['sub'] = $sub;
		$reply['errors']['reason'] = "SUB sconosciuta '$sub'"; 
	}
	
break;
case 'xls':
	switch($sub) {
	default:
		$err = true; 
		$reply['success'] = false;
		$reply['act'] = $act;
		$reply['sub'] = $sub;
		$reply['errors']['reason'] = "SUB sconosciuta '$sub'"; 
	}
break;
default:
	$err = true; 
	$reply['success'] = false;
	$reply['act'] = $act;
	$reply['errors']['reason'] = "ACT sconosciuta '$act'"; 
break;

}

if ($err) {
	echo json_encode($reply);	
}
 

?>
