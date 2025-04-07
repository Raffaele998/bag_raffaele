

<?php
function xls($data)
{
    header('Pragma: public');
    header('Expires: 0');
    header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
    header('Content-Type: application/force-download');
    header('Content-Type: application/octet-stream');
    header('Content-Type: application/download');;
    header("Content-Disposition: attachment;filename=exported_test.xls");
    header('Content-Transfer-Encoding: binary ');

    $title = '01';//$data->data->title

    // Opzioni per la combobox
    $options = array("Stile 1", "Stile 2", "Stile 3", "Stile 4", "Stile 5");
    
    // Genera un ID univoco per la lista di validazione
    $validationListId = "lista_stili_" . uniqid();

    $xml ='<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
                <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" 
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
                    <ExcelWorkbook xmlns="urn:schemas-microsoft-com:office:excel" />
                    
                    <!-- Foglio nascosto per la lista di validazione -->
                    <Worksheet ss:Name="ValoriCombobox" ss:Hidden="1">
                        <Table>
                            <Row>';
    
    // Aggiungi i valori per la combobox nel foglio nascosto
    foreach ($options as $option) {
        $xml .= '<Cell><Data ss:Type="String">' . htmlspecialchars($option) . '</Data></Cell>';
    }
    
    $xml .= '        </Row>
                        </Table>
                        <Names>
                            <NamedRange ss:Name="' . $validationListId . '" 
                                        ss:RefersTo="=ValoriCombobox!R1C1:R1C' . count($options) . '" />
                        </Names>
                    </Worksheet>'."\n";

    $xml .= '       <Worksheet ss:Name="'.$title.'">'."\n";
    $xml .= '           <Table>'."\n";

    // Prepara l'header con una colonna in più per "Stile"
    $xml .= '            <Row>'."\n";
    
    // Se ci sono righe, usa il numero di colonne dalla prima riga per calcolare le intestazioni
    $numCols = 0;
    if(count($data->data->rows) > 0) {
        $numCols = count($data->data->rows[0]);
        
        // Aggiungi le celle dell'header esistente
        for($j=0; $j<$numCols; $j++) {
            $xml .= '                <Cell>'."\n";
            $xml .= '                    <Data ss:Type="String">Colonna ' . ($j+1) . '</Data>'."\n";
            $xml .= '                </Cell>'."\n";
        }
    }
    
    // Aggiungi l'intestazione per la combobox
    $xml .= '                <Cell>'."\n";
    $xml .= '                    <Data ss:Type="String">Stile</Data>'."\n";
    $xml .= '                </Cell>'."\n";
    $xml .= '            </Row>'."\n";

    // Aggiungi i dati delle righe
    for($i=0; $i<count($data->data->rows); $i++) {
        $xml .= '            <Row>'."\n";
        
        // Aggiungi le celle con i dati esistenti
        for($j=0; $j<count($data->data->rows[$i]); $j++) {
            $xml .= '                <Cell>'."\n";
            $xml .= '                    <Data ss:Type="'.ucfirst($data->data->rows[$i][$j]->type).'">' . 
                      htmlspecialchars($data->data->rows[$i][$j]->value) . '</Data>'."\n";
            $xml .= '                </Cell>'."\n";
        }
        
        // Aggiungi la cella con la combobox
        $xml .= '                <Cell ss:StyleID="ComboBox">'."\n";
        $xml .= '                    <Data ss:Type="String"></Data>'."\n";
        $xml .= '                    <DataValidation xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'."\n";
        $xml .= '                        <Type>List</Type>'."\n";
        $xml .= '                        <Formula1>' . $validationListId . '</Formula1>'."\n";
        $xml .= '                        <ShowDropDown/>'."\n";
        $xml .= '                    </DataValidation>'."\n";
        $xml .= '                </Cell>'."\n";
        
        $xml .= '            </Row>'."\n";
    }

    $xml .= '           </Table>'."\n";
    $xml .= '       </Worksheet>'."\n";
    $xml .= '   </Workbook>'."\n";

    echo $xml;
}

/********************************************************/
$data = json_decode($_REQUEST['data']);
xls($data);
