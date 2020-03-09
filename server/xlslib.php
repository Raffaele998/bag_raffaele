<?php

function xls_pragmas() {
    header('Pragma: public');
    header('Expires: 0');
    header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
    header('Content-Type: application/force-download');
    header('Content-Type: application/octet-stream');
    header('Content-Type: application/download');;
    header("Content-Disposition: attachment;filename=exported.xls");
    header('Content-Transfer-Encoding: binary ');
}

function xls_footer() {
//	echo "footer ";
    $xml  = '           </Table>'."\n";
    $xml .= '       </Worksheet>'."\n";
    $xml .= '   </Workbook>'."\n";
	return $xml;
}

function xls_head($data) {
//	echo "head ";
    $xml = '            <Row>'."\n";
	foreach($data as $name=>$value) {
    	$xml .= '                <Cell>'."\n";
        $xml .= '                    <Data ss:Type="String">' . $name . '</Data>'."\n";
        $xml .= '                </Cell>'."\n";

	}	
    $xml .= '            </Row>'."\n";
	return $xml;
}

function xls_row($data) {
//	echo "row ";
    $xml = '            <Row>'."\n";
	foreach($data as $name=>$value) {
// XML escaped char
// "   &quot;
// '   &apos;
// <   &lt;
// >   &gt;
// &   &amp;
		$valuex = htmlspecialchars($value, ENT_QUOTES|ENT_XML1);
		$type = 'String';
    	$xml .= '                <Cell>'."\n";
        $xml .= '                    <Data ss:Type="'. $type .'">' . $valuex . '</Data>'."\n";
        $xml .= '                </Cell>'."\n";
    }
    $xml .= '            </Row>'."\n";
	return $xml;
}

function xls_header()
{
//	echo "header ";
	$title = '01';
    $xml ='<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
                <Workbook  xmlns="urn:schemas-microsoft-com:office:spreadsheet" 
                    xmlns:o="urn:schemas-microsoft-com:office:office" 
                    xmlns:x="urn:schemas-microsoft-com:office:excel" 
                    xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" 
                    xmlns:html="http://www.w3.org/TR/REC-html40">

                    <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
                        <Title> </Title>
                        <Author> </Author>
                        <Created> </Created>
                        <Manager> </Manager>
                        <Company> </Company>
                        <Version> </Version>
                    </DocumentProperties>
                    <ExcelWorkbook xmlns="urn:schemas-microsoft-com:office:excel" />'."\n";
    $xml .= '       <Worksheet ss:Name="'.$title.'">'."\n";
    $xml .= '           <Table>'."\n";
    return $xml;
}

?>
