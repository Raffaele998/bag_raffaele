<?php
/**
 * Created by PhpStorm.
 * Luigi Marotta & Marco Colandrea @ariespace.com
 * Date: 25/05/15
 * Time: 17.54
 */

function xls($data)
{
    header('Pragma: public');
    header('Expires: 0');
    header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
    header('Content-Type: application/force-download');
    header('Content-Type: application/octet-stream');
    header('Content-Type: application/download');;
    header("Content-Disposition: attachment;filename=exported.xls");
    header('Content-Transfer-Encoding: binary ');

    $title = '01';//$data->data->title

    /*$xml = '<?xml version="1.0"?>'."\n";*/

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

    //$xml .= '<ss:Workbook xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'."\n";
    $xml .= '       <Worksheet ss:Name="'.$title.'">'."\n";
    $xml .= '           <Table>'."\n";

    for($i=0;$i<count($data->data->rows);$i++) {
        $xml .= '            <Row>'."\n";
        for($j=0;$j<count($data->data->rows[$i]);$j++) {
            //echo $data->data->rows[$i][$j]->type." - ".$data->data->rows[$i][$j]->value."<br/>";
            $xml .= '                <Cell>'."\n";
            $xml .= '                    <Data ss:Type="'.ucfirst($data->data->rows[$i][$j]->type).'">' . $data->data->rows[$i][$j]->value . '</Data>'."\n";
            $xml .= '                </Cell>'."\n";
        }
        $xml .= '            </Row>'."\n";
    }

    $xml .= '           </Table>'."\n";
    $xml .= '       </Worksheet>'."\n";
    $xml .= '   </Workbook>'."\n";

    echo $xml;
}
/********************************************************/
$data=json_decode($_REQUEST['data']);

xls($data);
