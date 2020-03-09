<?php
// https://app.landsupport.eu/server/graph.php?layer=EU_IMP&x=1095801.2374962866&y=5987771.0477475645&srs=EPSG%3A3857&pixels=0&start=&end=

$url =  "http://rasdaman:9009/rasdaman/ows?&service=WCS&version=2.0.1&request=GetCoverage&coverageId=EU_IMP&subset=ansi(%222006-01-01%22)&";
$url .= "subset=Lon(5987771.0477475645,5987771.0477475645)&";
$url .= "subset=Lat(1095801.2374962866,1095801.2374962866)&";
$url .= "subsettingCrs=http://www.opengis.net/def/crs/EPSG/0/3857&format=text/csv";

$url1 = $url;
echo "URL '$url1'<br>";
$rs = file_get_contents($url1);
echo "RS '$rs'<br>";

echo "CURL $url<br>";
$ch = curl_init($url);
curl_setopt($ch,CURLOPT_RETURNTRANSFER,true); 
$rs = curl_exec($ch);
echo "RS '$rs'<br>";
curl_close($ch);


$url2 = "http://143.225.214.167:8090/rasdaman/ows?&SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=EU_IMP&SUBSET=ansi(%222006-01-01T00:00:00.000Z%22)&SUBSET=Lat(30,30)&SUBSET=Lon(40,40)&subsettingCrs=http://www.opengis.net/def/crs/EPSG/0/4326&FORMAT=text/csv";
echo "CURL $url2<br>";
$ch = curl_init($url2);
curl_setopt($ch,CURLOPT_RETURNTRANSFER,true); 
$rs = curl_exec($ch);
echo "RS '$rs'<br>";
curl_close($ch);

?>
