<?php

//Modify constants with data needed to access your own database
$host = '188.213.169.177';
$dbport = '5432';
$dbname = 'sardegna';
$dbuser = 'postgres';
$dbpwd = 'ariespac3';
$schema = '';
$gsworkspace = 'sardegna';

//Non usare path assolute!
$datapath = 'raster';

//login
$login='sardegna';
$password='ariespace';

//True per la costruzione dinamica di custom.json e dataset.json
$dinamic_setup = false;
$users_from_db = false;

// linguaggio di default
$default_lang = 'it';

/************************ NON MODIFICARE ****************************************/
$connection="host=$host port=$dbport user=$dbuser password=$dbpwd dbname=$dbname";
$GMKey="ABQIAAAA0_hi-gB0ZBtaU4Pwh-BIaRR7X1qNgjMjN2TJCAx1VLXx-RwXKBRnlD9jM0X_v9M1DZIqYiMaWn0gcw";

$txlat_objectid = false;

?>