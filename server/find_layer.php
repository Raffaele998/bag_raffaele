<?php

function naive_find($datasets,$layer) {
	$found = false;
	$dsshp = null;
        for($i=0;$i<count($datasets);$i++) {							// trova il riferimento allo shape
                foreach($datasets[$i]['items'] as $ds) {
                        if ($ds['name']==$layer) {
                                $dsshp = $ds;
                                $found = true;
                        }
                }
        }
	return [$found,$dsshp];
}

function recursive_find($datasets,$layer) {
        for($i=0;$i<count($datasets);$i++) {	
                if ( isset($datasets[$i]['items']) ) {
                        $rc = recursive_find($datasets[$i]['items'],$layer);
                        if ($rc[0]) {
                                return $rc;
                        }
                }
                else {
                        if ($datasets[$i]['name']==$layer) {
                                return [true,$datasets[$i]];
                        }
                }
        }
        return [false,null];
}

?>

