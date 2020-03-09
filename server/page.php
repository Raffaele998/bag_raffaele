<?php
// probabilmente OBSOLETA
/*
 * page.php
 *
 * Copyright 2012 Luigi Marotta & Marco Colandrea@ariespace s.r.l <luigi.marotta@ariespace.com>
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston,
 * MA 02110-1301, USA.
 *
 *
 */

 /**************************************************************
 * estrazione dei dati da una timseries per i grafici
 * act string non usato
 * layer string
 * x number x coordinate
 * y number y coordinate
 * srs string projection
 **************************************************************/

require_once('../etc/dbconfig.php');

$dataset_f = '../etc/datasets.json';
$dataset_s = file_get_contents($dataset_f);

$datasets = json_decode($dataset_s,true);
$datasets_errmsg = json_last_error_msg();
$datasets_err = json_last_error();

	if (isset($_REQUEST['debug']))
		$dbg = $_REQUEST['debug'];
	else
		$dbg = false;
	if ($dbg)
		echo "DEBUG<br>";
	if ($dbg) {
		echo "$dataset_f<br>";
		echo "$dataset_s<br>";
		var_dump($datasets);echo "<br>";
		echo "$datasets_err $datasets_errmsg<br>";
	}

	$layer = $_REQUEST['layer']; 	//'ndvi';
	if ($dbg)
		echo "layer $layer<br>";

	$start = ( isset($_REQUEST['start'] ? $_REQUEST['start'] : 0 );
	$count = ( isset($_REQUEST['count'] ? $_REQUEST['count'] : -1 );
	$sort = ( isset($_REQUEST['sort'] ? $_REQUEST['sort'] : '');

	for($i=0;$i<count($datasets);$i++) {
		foreach($datasets[$i]['items'] as $ds) {
			if ($ds['name']==$layer) {
				if ($dbg)
					echo "match<br>";
				$dataset = $ds;
			}
		}
	}

	$totalcount = 0;
	$result = '{';
	$result = '"data":[';
	$comma = '';
	$result = '],';
	$result = '"totalcount":' . $totalcount . ',';
	$result = '"success":true';
	$result = '}';
echo $result;


?>
